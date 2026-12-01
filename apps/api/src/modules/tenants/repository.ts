// ─────────────────────────────────────────────────────────────
// Zyvan API — Tenant Repository
// Project-scoped data access for end-customer webhook tenants.
// All queries strictly enforce organizationId isolation.
// ─────────────────────────────────────────────────────────────

import { Prisma, getPrismaClient } from '@zyvan/db';
import type { Tenant, TenantStatus } from '@zyvan/db';

export interface CreateTenantData {
  organizationId: string;
  projectId: string;
  externalId: string;
  name: string;
  concurrencyLimit?: number;
  rateLimit?: number;
  metadata?: Record<string, unknown>;
}

export interface UpdateTenantData {
  name?: string;
  concurrencyLimit?: number;
  rateLimit?: number;
  status?: TenantStatus;
  metadata?: Record<string, unknown>;
}

export type TenantWithCounts = Tenant & {
  _count?: {
    destinations: number;
    events: number;
  };
};

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function create(data: CreateTenantData): Promise<Tenant> {
  const prisma = getPrismaClient();
  return prisma.tenant.create({
    data: {
      organizationId: data.organizationId,
      projectId: data.projectId,
      externalId: data.externalId,
      name: data.name,
      concurrencyLimit: data.concurrencyLimit ?? 10,
      rateLimit: data.rateLimit ?? 50,
      metadata: (data.metadata ?? {}) as Prisma.InputJsonValue,
    },
  });
}

export async function listByOrganization(
  organizationId: string,
  projectId?: string
): Promise<TenantWithCounts[]> {
  const prisma = getPrismaClient();
  return prisma.tenant.findMany({
    where: {
      organizationId,
      ...(projectId ? { projectId } : {}),
    },
    include: {
      _count: {
        select: {
          destinations: true,
          events: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function findByIdOrExternalId(
  identifier: string,
  organizationId: string,
  projectId?: string
): Promise<TenantWithCounts | null> {
  const prisma = getPrismaClient();
  return prisma.tenant.findFirst({
    where: {
      organizationId,
      ...(projectId ? { projectId } : {}),
      ...(UUID_REGEX.test(identifier)
        ? { OR: [{ id: identifier }, { externalId: identifier }] }
        : { externalId: identifier }),
    },
    include: {
      _count: {
        select: {
          destinations: true,
          events: true,
        },
      },
    },
  });
}

export async function update(
  id: string,
  organizationId: string,
  data: UpdateTenantData
): Promise<Tenant | null> {
  const prisma = getPrismaClient();
  const existing = await prisma.tenant.findFirst({ where: { id, organizationId } });
  if (!existing) return null;

  return prisma.tenant.update({
    where: { id: existing.id },
    data: {
      ...(data.name !== undefined ? { name: data.name } : {}),
      ...(data.concurrencyLimit !== undefined ? { concurrencyLimit: data.concurrencyLimit } : {}),
      ...(data.rateLimit !== undefined ? { rateLimit: data.rateLimit } : {}),
      ...(data.status !== undefined ? { status: data.status } : {}),
      ...(data.metadata !== undefined ? { metadata: data.metadata as Prisma.InputJsonValue } : {}),
    },
  });
}

export async function remove(id: string, organizationId: string): Promise<Tenant | null> {
  const prisma = getPrismaClient();
  const existing = await prisma.tenant.findFirst({ where: { id, organizationId } });
  if (!existing) return null;

  return prisma.tenant.delete({
    where: { id: existing.id },
  });
}
