// ─────────────────────────────────────────────────────────────────────────────
// Zyvan Database Seed — Idempotent Demo & Development Workspace Setup
// Seeds Better Auth User + scrypt Credential Account, Organization, Member,
// Project, Tenants, API Key, Encrypted Destinations, Events, Deliveries,
// Attempts, DeadLetter, AuditLog, and UsageRollup.
// ─────────────────────────────────────────────────────────────────────────────

import crypto from 'crypto';
import { getPrismaClient, disconnectPrisma } from '../src/index';

const DEV_PEPPER = 'a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2';
const DEV_ENCRYPTION_KEY = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

function hashApiKey(rawKey: string, pepper: string): string {
  return crypto.createHash('sha256').update(`${rawKey}${pepper}`).digest('hex');
}

/**
 * Generates a Better Auth–compatible scrypt password hash (`${salt}:${hash}`).
 */
function hashBetterAuthPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const key = crypto.scryptSync(password, salt, 64, {
    N: 16384,
    r: 16,
    p: 1,
    maxmem: 128 * 16384 * 16 * 2,
  });
  return `${salt}:${key.toString('hex')}`;
}

/**
 * Encrypts plaintext using AES-256-GCM matching `@zyvan/crypto` (`base64(iv + ciphertext + tag)`).
 */
function encryptSecret(plaintext: string, encryptionKey: string): string {
  const key = Buffer.from(encryptionKey, 'hex');
  if (key.length !== 32) {
    throw new Error('ENCRYPTION_KEY must be 64 hex characters (32 bytes)');
  }
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, encrypted, tag]).toString('base64');
}

async function main() {
  console.log('🌱 Starting Zyvan database seed...');
  const prisma = getPrismaClient();

  const apiKeyPepper = process.env.API_KEY_PEPPER || DEV_PEPPER;
  const encryptionKey = /^[a-fA-F0-9]{64}$/.test(process.env.ENCRYPTION_KEY || '')
    ? (process.env.ENCRYPTION_KEY as string)
    : DEV_ENCRYPTION_KEY;

  const passwordHash = hashBetterAuthPassword('zyvan_secure_2026');
  const demoUserId = 'usr_demo_zyvan_dev_001';
  const demoOrgId = 'org_demo_zyvan_001';

  // 1. Upsert Demo User (Better Auth core User model)
  const demoUser = await prisma.user.upsert({
    where: { email: 'developer@zyvan.dev' },
    update: {
      name: 'Zyvan Developer',
      emailVerified: true,
    },
    create: {
      id: demoUserId,
      email: 'developer@zyvan.dev',
      name: 'Zyvan Developer',
      emailVerified: true,
      image: 'https://api.dicebear.com/7.x/bottts/svg?seed=developer@zyvan.dev',
    },
  });
  console.log(`👤 Demo User ready: ${demoUser.email} (${demoUser.id})`);

  // 2. Ensure Better Auth Credential Account
  const existingAccount = await prisma.account.findFirst({
    where: { userId: demoUser.id, providerId: 'credential' },
  });
  if (!existingAccount) {
    await prisma.account.create({
      data: {
        id: 'acc_demo_zyvan_credential_001',
        accountId: demoUser.id,
        providerId: 'credential',
        userId: demoUser.id,
        password: passwordHash,
      },
    });
  } else if (!existingAccount.password?.includes(':')) {
    await prisma.account.update({
      where: { id: existingAccount.id },
      data: { password: passwordHash },
    });
  }

  // 3. Upsert Demo Organization
  const organization = await prisma.organization.upsert({
    where: { id: demoOrgId },
    update: { plan: 'scale', billingStatus: 'active' },
    create: {
      id: demoOrgId,
      name: 'Acme Webhook Engineering',
      slug: 'acme-webhooks',
      plan: 'scale',
      billingStatus: 'active',
    },
  });

  // 4. Ensure Owner Membership
  await prisma.member.upsert({
    where: {
      organizationId_userId: {
        organizationId: organization.id,
        userId: demoUser.id,
      },
    },
    update: { role: 'owner' },
    create: {
      id: 'mem_demo_zyvan_owner_001',
      organizationId: organization.id,
      userId: demoUser.id,
      role: 'owner',
    },
  });
  console.log(`🏢 Organization ready: ${organization.name} (${organization.id})`);

  // 5. Ensure Production Project
  const project = await prisma.project.upsert({
    where: {
      organizationId_slug: {
        organizationId: organization.id,
        slug: 'production',
      },
    },
    update: { plan: 'scale', status: 'active' },
    create: {
      organizationId: organization.id,
      name: 'Production',
      slug: 'production',
      plan: 'scale',
      status: 'active',
    },
  });
  console.log(`📦 Project ready: ${project.name} (${project.id})`);

  // 6. Ensure Multi-Tenant End Customers
  const acmeTenant = await prisma.tenant.upsert({
    where: {
      projectId_externalId: {
        projectId: project.id,
        externalId: 'tenant_acme',
      },
    },
    update: {},
    create: {
      organizationId: organization.id,
      projectId: project.id,
      externalId: 'tenant_acme',
      name: 'Acme Retail Inc',
      concurrencyLimit: 10,
      rateLimit: 100,
      status: 'active',
    },
  });

  await prisma.tenant.upsert({
    where: {
      projectId_externalId: {
        projectId: project.id,
        externalId: 'tenant_default',
      },
    },
    update: {},
    create: {
      organizationId: organization.id,
      projectId: project.id,
      externalId: 'tenant_default',
      name: 'Default Platform Tenant',
      concurrencyLimit: 10,
      rateLimit: 50,
      status: 'active',
    },
  });

  // 7. Ensure Demo API Key
  const rawDemoKey = 'zyvan_live_e891c01b2a98f128c94e09f872';
  const keyHash = hashApiKey(rawDemoKey, apiKeyPepper);

  await prisma.apiKey.upsert({
    where: { keyHash },
    update: { revokedAt: null },
    create: {
      organizationId: organization.id,
      projectId: project.id,
      keyHash,
      keyPrefix: rawDemoKey.slice(0, 16),
      name: 'Default Production Key',
      scopes: [
        'events:write',
        'events:read',
        'destinations:read',
        'destinations:manage',
        'deliveries:read',
        'deliveries:manage',
        'dlq:read',
        'dlq:manage',
        'tenants:read',
        'tenants:manage',
        'projects:read',
        'projects:manage',
        'api_keys:read',
        'api_keys:manage',
        'usage:read',
        'audit_logs:read',
      ],
    },
  });
  console.log(`🔑 Demo API Key ready: ${rawDemoKey}`);

  // 8. Ensure Destinations with AES-256-GCM Encrypted Secrets
  let dest1 = await prisma.destination.findFirst({
    where: { projectId: project.id, url: 'https://api.merchant.example/v1/webhooks/billing' },
  });
  if (!dest1) {
    dest1 = await prisma.destination.create({
      data: {
        organizationId: organization.id,
        projectId: project.id,
        tenantId: acmeTenant.id,
        name: 'Billing Receiver',
        url: 'https://api.merchant.example/v1/webhooks/billing',
        eventTypes: ['payment_intent.*', 'invoice.*'],
        secretRef: encryptSecret(`whsec_seed_${crypto.randomBytes(16).toString('hex')}`, encryptionKey),
        rateLimit: 50,
        concurrencyLimit: 5,
        active: true,
        retryPolicy: { maxAttempts: 5, baseDelay: 1000, maxDelay: 60000 },
      },
    });
  }

  let dest2 = await prisma.destination.findFirst({
    where: { projectId: project.id, url: 'https://orders.customer-hub.example/events/shopify' },
  });
  if (!dest2) {
    dest2 = await prisma.destination.create({
      data: {
        organizationId: organization.id,
        projectId: project.id,
        name: 'Order Fulfillment Sync',
        url: 'https://orders.customer-hub.example/events/shopify',
        eventTypes: ['order.*'],
        secretRef: encryptSecret(`whsec_seed_${crypto.randomBytes(16).toString('hex')}`, encryptionKey),
        rateLimit: 25,
        concurrencyLimit: 5,
        active: true,
        retryPolicy: { maxAttempts: 3, baseDelay: 2000, maxDelay: 30000 },
      },
    });
  }
  console.log('🎯 Seed destinations ready:', dest1.name, '&', dest2.name);

  // 9. Create Idempotent Sample Events, Deliveries, Attempts & DeadLetter
  const sampleEvents = [
    {
      eventType: 'payment_intent.succeeded',
      idempotencyKey: 'seed_pi_9901_succeeded',
      payload: { id: 'pi_9901', amount: 49900, currency: 'usd', status: 'succeeded' },
      status: 'delivered' as const,
      deliveryStatus: 'delivered' as const,
      statusCode: 200,
      outcome: 'success' as const,
      latencyMs: 94,
    },
    {
      eventType: 'order.created',
      idempotencyKey: 'seed_ord_5521_created',
      payload: { order_id: 'ord_5521', items_count: 3, total: 129.5 },
      status: 'delivered' as const,
      deliveryStatus: 'delivered' as const,
      statusCode: 200,
      outcome: 'success' as const,
      latencyMs: 118,
    },
    {
      eventType: 'customer.subscription_deleted',
      idempotencyKey: 'seed_sub_1029_deleted',
      payload: { sub_id: 'sub_1029', reason: 'customer_request' },
      status: 'dead_letter' as const,
      deliveryStatus: 'failed' as const,
      statusCode: 404,
      outcome: 'failed' as const,
      latencyMs: 63,
    },
  ];

  for (const s of sampleEvents) {
    const existingEvt = await prisma.event.findUnique({
      where: {
        projectId_idempotencyKey: {
          projectId: project.id,
          idempotencyKey: s.idempotencyKey,
        },
      },
    });

    if (!existingEvt) {
      const evt = await prisma.event.create({
        data: {
          organizationId: organization.id,
          projectId: project.id,
          tenantId: acmeTenant.id,
          externalTenantId: acmeTenant.externalId,
          eventType: s.eventType,
          idempotencyKey: s.idempotencyKey,
          payload: s.payload,
          status: s.status,
          deliveries: {
            create: {
              organizationId: organization.id,
              destinationId: dest1.id,
              status: s.deliveryStatus,
              attemptCount: s.status === 'dead_letter' ? 4 : 1,
              lastStatusCode: s.statusCode,
              attempts: {
                create: {
                  attemptNo: 1,
                  statusCode: s.statusCode,
                  latencyMs: s.latencyMs,
                  outcome: s.outcome,
                  errorMessage: s.status === 'dead_letter' ? 'HTTP 404 Not Found from destination' : null,
                },
              },
            },
          },
        },
        include: { deliveries: true },
      });

      if (s.status === 'dead_letter' && evt.deliveries[0]) {
        await prisma.deadLetter.create({
          data: {
            organizationId: organization.id,
            eventId: evt.id,
            deliveryId: evt.deliveries[0].id,
            destinationId: dest1.id,
            reason: 'terminal_4xx',
            status: 'open',
            statusCode: 404,
            errorMessage: 'Destination returned terminal HTTP 404 Not Found',
            attemptCount: 4,
          },
        });
      }
    }
  }

  // 10. Current-Month Usage Rollup
  const periodMonth = new Date().toISOString().slice(0, 7);
  await prisma.usageRollup.upsert({
    where: {
      organizationId_periodMonth: {
        organizationId: organization.id,
        periodMonth,
      },
    },
    update: {},
    create: {
      organizationId: organization.id,
      projectId: project.id,
      periodMonth,
      eventsIngested: 3,
      deliveriesSent: 3,
      deliveriesFailed: 1,
    },
  });

  console.log('✅ Zyvan database seed finished successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await disconnectPrisma();
  });
