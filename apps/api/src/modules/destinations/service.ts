// ─────────────────────────────────────────────────────────────
// Zyvan API — Destination Service
// Business logic for destination management scoped to organization.
// Handles SSRF validation, AES-256-GCM secret encryption & rotation,
// plan quota enforcement, real test pings, and pause/resume.
// ─────────────────────────────────────────────────────────────

import crypto from 'node:crypto';
import { validateUrl, encrypt, sendSignedWebhook } from '@zyvan/crypto';
import { logAuditEvent } from '@zyvan/auth';
import { getPrismaClient } from '@zyvan/db';
import type { Destination } from '@zyvan/db';
import { config } from '../../config';
import * as billingService from '../billing/service';
import * as destRepo from './repository';

export interface SafeDestination {
  id: string;
  organizationId: string;
  projectId: string;
  tenantId: string | null;
  name: string | null;
  url: string;
  eventTypes: string[];
  secretConfigured: boolean;
  secretRotatedAt: Date | null;
  retryPolicy: any;
  rateLimit: number;
  concurrencyLimit: number;
  active: boolean;
  disabledReason: string | null;
  createdAt: Date;
  updatedAt: Date;
  project?: { id: string; name: string };
}

function toSafeDestination(
  dest: Destination & { project?: { id: string; name: string } }
): SafeDestination {
  return {
    id: dest.id,
    organizationId: dest.organizationId,
    projectId: dest.projectId,
    tenantId: (dest as any).tenantId ?? null,
    name: (dest as any).name ?? null,
    url: dest.url,
    eventTypes: Array.isArray((dest as any).eventTypes) ? (dest as any).eventTypes : [],
    secretConfigured: !!dest.secretRef,
    secretRotatedAt: (dest as any).secretRotatedAt ?? null,
    retryPolicy: dest.retryPolicy,
    rateLimit: dest.rateLimit,
    concurrencyLimit: (dest as any).concurrencyLimit ?? 5,
    active: dest.active,
    disabledReason: (dest as any).disabledReason ?? null,
    createdAt: dest.createdAt,
    updatedAt: dest.updatedAt,
    ...(dest.project ? { project: dest.project } : {}),
  };
}

export async function createDestination(
  organizationId: string,
  projectId: string,
  url: string,
  secret?: string,
  retryPolicy?: { maxAttempts?: number; baseDelay?: number; maxDelay?: number },
  rateLimit?: number,
  options: {
    name?: string;
    eventTypes?: string[];
    tenantId?: string;
    concurrencyLimit?: number;
    actorUserId?: string | null;
  } = {}
): Promise<SafeDestination> {
  await billingService.checkDestinationQuota(organizationId);

  const ssrfCheck = await validateUrl(url);
  if (!ssrfCheck.safe) {
    const err = new Error(`SSRF blocked: ${ssrfCheck.reason}`);
    (err as any).code = 'invalid_request';
    throw err;
  }

  if (options.tenantId) {
    const prisma = getPrismaClient() as any;
    if (prisma?.tenant?.findFirst) {
      const tenant = await prisma.tenant.findFirst({
        where: { id: options.tenantId, organizationId, projectId },
      });
      if (!tenant) {
        const err = new Error('Tenant not found in this project');
        (err as any).code = 'not_found';
        throw err;
      }
    }
  }

  // Generate a strong whsec_ secret if caller did not provide one so every webhook can be verified
  const effectiveSecret = secret || `whsec_${crypto.randomBytes(24).toString('hex')}`;
  const secretRef = encrypt(effectiveSecret, config.encryptionKey);

  const destination = await destRepo.create({
    organizationId,
    projectId,
    tenantId: options.tenantId ?? null,
    name: options.name ?? null,
    url,
    eventTypes: options.eventTypes ?? [],
    secretRef,
    retryPolicy,
    rateLimit,
    concurrencyLimit: options.concurrencyLimit ?? 5,
  });

  await logAuditEvent({
    organizationId,
    userId: options.actorUserId,
    action: 'destination.created',
    resourceType: 'destination',
    resourceId: destination.id,
    metadata: { url, projectId, eventTypes: options.eventTypes ?? [] },
  });

  return toSafeDestination(destination);
}

export async function listDestinations(
  organizationId: string,
  projectId?: string
): Promise<SafeDestination[]> {
  const destinations = await destRepo.listByOrganization(organizationId, projectId);
  return destinations.map(toSafeDestination);
}

export async function getDestination(
  id: string,
  organizationId: string
): Promise<SafeDestination | null> {
  const destination = await destRepo.findById(id, organizationId);
  return destination ? toSafeDestination(destination) : null;
}

export async function updateDestination(
  id: string,
  organizationId: string,
  data: {
    name?: string;
    tenantId?: string | null;
    url?: string;
    eventTypes?: string[];
    secret?: string;
    retryPolicy?: any;
    rateLimit?: number;
    concurrencyLimit?: number;
  }
): Promise<SafeDestination | null> {
  if (data.url) {
    const ssrfCheck = await validateUrl(data.url);
    if (!ssrfCheck.safe) {
      const err = new Error(`SSRF blocked: ${ssrfCheck.reason}`);
      (err as any).code = 'invalid_request';
      throw err;
    }
  }

  let secretRef: string | undefined = undefined;
  if (data.secret) {
    secretRef = encrypt(data.secret, config.encryptionKey);
  }

  const updated = await destRepo.update(id, organizationId, {
    ...(data.name !== undefined ? { name: data.name } : {}),
    ...(data.tenantId !== undefined ? { tenantId: data.tenantId } : {}),
    url: data.url,
    ...(data.eventTypes !== undefined ? { eventTypes: data.eventTypes } : {}),
    secretRef,
    retryPolicy: data.retryPolicy,
    rateLimit: data.rateLimit,
    ...(data.concurrencyLimit !== undefined ? { concurrencyLimit: data.concurrencyLimit } : {}),
  });

  return updated ? toSafeDestination(updated) : null;
}

export async function pauseDestination(
  id: string,
  organizationId: string
): Promise<SafeDestination | null> {
  const updated = await destRepo.setActive(id, organizationId, false, 'paused_by_user');
  return updated ? toSafeDestination(updated) : null;
}

export async function resumeDestination(
  id: string,
  organizationId: string
): Promise<SafeDestination | null> {
  const updated = await destRepo.setActive(id, organizationId, true, null);
  return updated ? toSafeDestination(updated) : null;
}

export async function deleteDestination(
  id: string,
  organizationId: string,
  actorUserId?: string | null
): Promise<boolean> {
  const result = await destRepo.remove(id, organizationId);
  if (result) {
    await logAuditEvent({
      organizationId,
      userId: actorUserId,
      action: 'destination.deleted',
      resourceType: 'destination',
      resourceId: id,
      metadata: { url: result.url },
    });
  }
  return !!result;
}

export async function rotateDestinationSecret(
  id: string,
  organizationId: string,
  providedSecret?: string,
  actorUserId?: string | null
): Promise<{
  id: string;
  secret: string;
  secretRotatedAt: Date;
  previousSecretRetained: boolean;
} | null> {
  const existing = await destRepo.findById(id, organizationId);
  if (!existing) return null;

  const newSecret = providedSecret || `whsec_${crypto.randomBytes(24).toString('hex')}`;
  const encryptedNew = encrypt(newSecret, config.encryptionKey);
  const rotatedAt = new Date();

  await destRepo.update(id, organizationId, {
    previousSecretRef: existing.secretRef ?? null,
    secretRef: encryptedNew,
    secretRotatedAt: rotatedAt,
  });

  await logAuditEvent({
    organizationId,
    userId: actorUserId,
    action: 'destination.secret_rotated',
    resourceType: 'destination',
    resourceId: id,
  });

  return {
    id,
    secret: newSecret,
    secretRotatedAt: rotatedAt,
    previousSecretRetained: Boolean(existing.secretRef),
  };
}

export async function sendTestPing(id: string, organizationId: string) {
  const dest = await destRepo.findById(id, organizationId);
  if (!dest) return null;

  const pingEventId = `evt_ping_${crypto.randomUUID()}`;
  const pingDeliveryId = `dlv_ping_${crypto.randomUUID()}`;
  const payload = JSON.stringify({
    id: pingEventId,
    type: 'endpoint.ping',
    created_at: new Date().toISOString(),
    data: {
      message: 'Zyvan destination health verification ping',
      destination_id: dest.id,
      project_id: dest.projectId,
    },
  });

  const result = await sendSignedWebhook({
    url: dest.url,
    payload,
    deliveryId: pingDeliveryId,
    eventId: pingEventId,
    encryptedSecret: dest.secretRef,
    encryptionKey: config.encryptionKey,
    hmacVersion: config.hmacKeyVersion,
    timeoutMs: 5000,
    extraHeaders: {
      'X-Zyvan-Event': 'endpoint.ping',
    },
  });

  return {
    success: result.success,
    destinationUrl: dest.url,
    statusCode: result.statusCode,
    latencyMs: result.latencyMs,
    outcome: result.outcome,
    responseBody: result.responseBody,
    error: result.error,
  };
}
