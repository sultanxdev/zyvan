// ─────────────────────────────────────────────────────────────
// Zyvan API — Tenant Service
// Business logic for project-scoped end-customer tenants.
// ─────────────────────────────────────────────────────────────

import { Prisma, getPrismaClient } from '@zyvan/db';
import { logAuditEvent } from '@zyvan/auth';
import type { CreateTenantInput, UpdateTenantInput } from '@zyvan/validation';
import { createAppError } from '../../middleware/error-handler';
import * as tenantRepo from './repository';

async function resolveProjectId(organizationId: string, explicitProjectId?: string): Promise<string> {
  const prisma = getPrismaClient();
  if (explicitProjectId) {
    const project = await prisma.project.findFirst({
      where: { id: explicitProjectId, organizationId },
    });
    if (!project) {
      throw createAppError('not_found', 'Project not found in this organization');
    }
    return project.id;
  }

  const firstProject = await prisma.project.findFirst({
    where: { organizationId },
    orderBy: { createdAt: 'asc' },
  });
  if (!firstProject) {
    throw createAppError('invalid_request', 'Create a project before managing tenants');
  }
  return firstProject.id;
}

export async function createTenant(
  organizationId: string,
  input: CreateTenantInput,
  actorUserId?: string | null,
  explicitProjectId?: string
) {
  const projectId = await resolveProjectId(organizationId, input.projectId || explicitProjectId);

  try {
    const tenant = await tenantRepo.create({
      organizationId,
      projectId,
      externalId: input.externalId,
      name: input.name,
      concurrencyLimit: input.concurrencyLimit,
      rateLimit: input.rateLimit,
      metadata: input.metadata,
    });

    await logAuditEvent({
      organizationId,
      userId: actorUserId,
      action: 'tenant.created',
      resourceType: 'tenant',
      resourceId: tenant.id,
      metadata: { externalId: tenant.externalId, projectId },
    });

    return tenant;
  } catch (err: any) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      throw createAppError(
        'conflict',
        `Tenant with externalId '${input.externalId}' already exists in this project`
      );
    }
    throw err;
  }
}

export async function listTenants(organizationId: string, projectId?: string) {
  return tenantRepo.listByOrganization(organizationId, projectId);
}

export async function getTenant(identifier: string, organizationId: string, projectId?: string) {
  return tenantRepo.findByIdOrExternalId(identifier, organizationId, projectId);
}

export async function updateTenant(
  identifier: string,
  organizationId: string,
  input: UpdateTenantInput,
  actorUserId?: string | null,
  projectId?: string
) {
  const existing = await tenantRepo.findByIdOrExternalId(identifier, organizationId, projectId);
  if (!existing) return null;

  const updated = await tenantRepo.update(existing.id, organizationId, input);
  if (updated) {
    await logAuditEvent({
      organizationId,
      userId: actorUserId,
      action: 'tenant.updated',
      resourceType: 'tenant',
      resourceId: updated.id,
      metadata: input as Record<string, unknown>,
    });
  }
  return updated;
}

export async function deleteTenant(
  identifier: string,
  organizationId: string,
  actorUserId?: string | null,
  projectId?: string
): Promise<boolean> {
  const existing = await tenantRepo.findByIdOrExternalId(identifier, organizationId, projectId);
  if (!existing) return false;

  const deleted = await tenantRepo.remove(existing.id, organizationId);
  if (deleted) {
    await logAuditEvent({
      organizationId,
      userId: actorUserId,
      action: 'tenant.deleted',
      resourceType: 'tenant',
      resourceId: existing.id,
      metadata: { externalId: existing.externalId },
    });
  }
  return Boolean(deleted);
}
