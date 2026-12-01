// ─────────────────────────────────────────────────────────────
// Zyvan API — Destination Repository
// Multi-tenant data access layer for webhook destinations.
// All queries scoped by organizationId.
// ─────────────────────────────────────────────────────────────

import { getPrismaClient } from '@zyvan/db';
import type { Destination } from '@zyvan/db';

export interface CreateDestinationData {
  organizationId: string;
  projectId: string;
  tenantId?: string | null;
  name?: string | null;
  url: string;
  eventTypes?: string[];
  secretRef?: string | null;
  retryPolicy?: any;
  rateLimit?: number;
  concurrencyLimit?: number;
}

export interface UpdateDestinationData {
  name?: string | null;
  tenantId?: string | null;
  url?: string;
  eventTypes?: string[];
  secretRef?: string | null;
  previousSecretRef?: string | null;
  secretRotatedAt?: Date | null;
  retryPolicy?: any;
  rateLimit?: number;
  concurrencyLimit?: number;
  active?: boolean;
  disabledReason?: string | null;
}

export async function create(data: CreateDestinationData): Promise<Destination> {
  const prisma = getPrismaClient();
  return prisma.destination.create({
    data: {
      organizationId: data.organizationId,
      projectId: data.projectId,
      tenantId: data.tenantId ?? null,
      name: data.name ?? null,
      url: data.url,
      eventTypes: data.eventTypes ?? [],
      secretRef: data.secretRef || null,
      retryPolicy: data.retryPolicy || {},
      rateLimit: data.rateLimit ?? 20,
      concurrencyLimit: data.concurrencyLimit ?? 5,
      active: true,
    },
  });
}

export async function findById(id: string, organizationId: string): Promise<Destination | null> {
  const prisma = getPrismaClient();
  return prisma.destination.findFirst({
    where: { id, organizationId },
    include: {
      project: { select: { id: true, name: true } },
    },
  });
}

export async function listByOrganization(organizationId: string, projectId?: string): Promise<Destination[]> {
  const prisma = getPrismaClient();
  return prisma.destination.findMany({
    where: {
      organizationId,
      ...(projectId ? { projectId } : {}),
    },
    include: {
      project: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function update(
  id: string,
  organizationId: string,
  data: UpdateDestinationData
): Promise<Destination | null> {
  const prisma = getPrismaClient();
  const existing = await prisma.destination.findFirst({ where: { id, organizationId } });
  if (!existing) return null;

  return prisma.destination.update({
    where: { id },
    data,
  });
}

export async function setActive(
  id: string,
  organizationId: string,
  active: boolean,
  disabledReason?: string | null
): Promise<Destination | null> {
  const prisma = getPrismaClient();
  const existing = await prisma.destination.findFirst({ where: { id, organizationId } });
  if (!existing) return null;

  return prisma.destination.update({
    where: { id },
    data: {
      active,
      disabledReason: active ? null : (disabledReason ?? 'paused_by_user'),
    },
  });
}

export async function remove(id: string, organizationId: string): Promise<Destination | null> {
  const prisma = getPrismaClient();
  const existing = await prisma.destination.findFirst({ where: { id, organizationId } });
  if (!existing) return null;

  return prisma.destination.delete({
    where: { id },
  });
}
