// ─────────────────────────────────────────────────────────────
// Zyvan Auth — Automatic Idempotent Workspace Onboarding
// Provisions Organization, Member, Default Project, Default Tenant,
// and an initial ingestion API key on first signup or OAuth login.
// ─────────────────────────────────────────────────────────────

import crypto from 'node:crypto';
import { getPrismaClient } from '@zyvan/db';
import { getEnv } from '@zyvan/config';
import { generateApiKey, hashApiKey } from '@zyvan/crypto';
import { API_KEY_SCOPES } from '@zyvan/validation';

export interface OnboardingResult {
  organizationId: string;
  organizationName: string;
  organizationSlug: string;
  projectId: string;
  projectName: string;
  created: boolean;
  defaultApiKey?: {
    id: string;
    key: string;
    keyPrefix: string;
    name: string;
  };
}

function buildOrgSlug(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32) || 'workspace';
  const suffix = crypto.randomBytes(3).toString('hex');
  return `${base}-${suffix}`;
}

/**
 * Ensures the user belongs to at least one Organization and Project.
 * Safe to invoke from Better Auth databaseHooks AND login/signup flows.
 */
export async function ensureUserWorkspace(params: {
  userId: string;
  name: string;
  email: string;
}): Promise<OnboardingResult> {
  const prisma = getPrismaClient();

  const existingMember = await prisma.member.findFirst({
    where: { userId: params.userId },
    include: {
      organization: {
        include: {
          projects: { orderBy: { createdAt: 'asc' }, take: 1 },
        },
      },
    },
    orderBy: { createdAt: 'asc' },
  });

  if (existingMember?.organization) {
    let project = existingMember.organization.projects[0];
    if (!project) {
      project = await prisma.project.create({
        data: {
          organizationId: existingMember.organization.id,
          name: `${params.name}'s Project`,
          slug: 'production',
          plan: 'developer',
          status: 'active',
        },
      });
    }

    return {
      organizationId: existingMember.organization.id,
      organizationName: existingMember.organization.name,
      organizationSlug: existingMember.organization.slug || existingMember.organization.id,
      projectId: project.id,
      projectName: project.name,
      created: false,
    };
  }

  const env = getEnv();
  const { key, prefix } = generateApiKey();
  const keyHash = hashApiKey(key, env.API_KEY_PEPPER);
  const orgId = crypto.randomUUID();
  const memberId = crypto.randomUUID();
  const slug = buildOrgSlug(params.name || params.email.split('@')[0]);

  const created = await prisma.$transaction(async (tx) => {
    const organization = await tx.organization.create({
      data: {
        id: orgId,
        name: `${params.name}'s Workspace`,
        slug,
        plan: 'developer',
        billingStatus: 'active',
      },
    });

    await tx.member.create({
      data: {
        id: memberId,
        organizationId: organization.id,
        userId: params.userId,
        role: 'owner',
      },
    });

    const project = await tx.project.create({
      data: {
        organizationId: organization.id,
        name: 'Default Production Project',
        slug: 'production',
        plan: 'developer',
        status: 'active',
      },
    });

    await tx.tenant.create({
      data: {
        organizationId: organization.id,
        projectId: project.id,
        externalId: 'default',
        name: 'Default Tenant',
        concurrencyLimit: 10,
        rateLimit: 50,
        status: 'active',
      },
    });

    const apiKey = await tx.apiKey.create({
      data: {
        organizationId: organization.id,
        projectId: project.id,
        keyHash,
        keyPrefix: prefix,
        name: 'Default Ingestion Key',
        scopes: [...API_KEY_SCOPES],
      },
    });

    return { organization, project, apiKey };
  });

  return {
    organizationId: created.organization.id,
    organizationName: created.organization.name,
    organizationSlug: created.organization.slug || created.organization.id,
    projectId: created.project.id,
    projectName: created.project.name,
    created: true,
    defaultApiKey: {
      id: created.apiKey.id,
      key,
      keyPrefix: created.apiKey.keyPrefix,
      name: created.apiKey.name,
    },
  };
}
