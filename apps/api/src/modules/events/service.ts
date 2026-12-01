// ─────────────────────────────────────────────────────────────
// Zyvan API — Event Service
// Multi-tenant business logic for event ingestion and query.
// Ingestion pipeline:
//   1. Check idempotency (return existing event if duplicate)
//   2. Resolve optional Tenant & filter active matching Destinations
//   3. Enforce plan delivery quota & record monthly UsageRollup
//   4. Persist event + deliveries + outbox in one transaction
//   5. Publish delivery jobs to RabbitMQ
// ─────────────────────────────────────────────────────────────

import { Prisma, getPrismaClient } from '@zyvan/db';
import * as eventRepo from './repository';
import * as destRepo from '../destinations/repository';
import * as billingService from '../billing/service';
import { publishDeliveryJobsConfirmed } from '../../lib/rabbitmq';
import { eventIngestionTotal } from '../../lib/metrics';
import { logger } from '../../lib/logger';
import { createAppError } from '../../middleware/error-handler';

export interface IngestEventResult {
  event_id: string;
  status: string;
  created_at: string;
  duplicate: boolean;
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function matchesEventTypeSubscription(eventType: string, subscriptions: string[]): boolean {
  if (!subscriptions || subscriptions.length === 0) {
    return true;
  }

  for (const pattern of subscriptions) {
    if (pattern === '*' || pattern === eventType) {
      return true;
    }
    if (pattern.endsWith('.*')) {
      const prefix = pattern.slice(0, -1); // retains trailing dot
      if (eventType.startsWith(prefix)) {
        return true;
      }
    }
  }

  return false;
}

export async function ingestEvent(
  organizationId: string,
  projectId: string,
  eventType: string,
  idempotencyKey: string,
  data: Record<string, unknown>,
  headers: Record<string, string> = {},
  tenantIdentifier?: string
): Promise<IngestEventResult> {
  // 1. Idempotency check
  const existing = await eventRepo.findByIdempotencyKey(projectId, idempotencyKey);
  if (existing) {
    eventIngestionTotal.inc({ type: eventType, duplicate: 'true' });
    logger.info(
      { eventId: existing.id, idempotencyKey },
      'Duplicate idempotency key — returning existing event'
    );
    return {
      event_id: existing.id,
      status: existing.status,
      created_at: existing.createdAt.toISOString(),
      duplicate: true,
    };
  }

  // 2. Resolve optional Tenant record within this project
  let resolvedTenantId: string | null = null;
  let tenantPaused = false;
  const prisma = getPrismaClient() as any;

  if (tenantIdentifier && prisma?.tenant?.findFirst) {
    const tenant = await prisma.tenant.findFirst({
      where: {
        organizationId,
        projectId,
        ...(UUID_REGEX.test(tenantIdentifier)
          ? { OR: [{ id: tenantIdentifier }, { externalId: tenantIdentifier }] }
          : { externalId: tenantIdentifier }),
      },
    });
    if (tenant) {
      if (tenant.status === 'suspended') {
        throw createAppError('authorization_denied', `Tenant '${tenant.externalId}' is suspended`);
      }
      tenantPaused = tenant.status === 'paused';
      resolvedTenantId = tenant.id;
    }
  }

  // 3. Match active destinations scoped to tenant & eventType subscription
  const allDestinations = await destRepo.listByOrganization(organizationId, projectId);
  const matchingDestinations = tenantPaused
    ? []
    : allDestinations.filter((d) => {
        if (!d.active) return false;
        const destTenantId = (d as any).tenantId ?? null;
        if (destTenantId !== null && destTenantId !== resolvedTenantId) {
          return false;
        }
        const subscriptions: string[] = Array.isArray((d as any).eventTypes)
          ? (d as any).eventTypes
          : [];
        return matchesEventTypeSubscription(eventType, subscriptions);
      });

  // 4. Enforce monthly delivery quota and record rollup
  await billingService.enforceAndRecordEventUsage(
    organizationId,
    projectId,
    matchingDestinations.length
  );

  // 5. Persist event + delivery records in a single transaction
  let result: { event: any; deliveries: any[] };
  try {
    result = await eventRepo.createWithDeliveries(
      {
        organizationId,
        projectId,
        tenantId: resolvedTenantId,
        externalTenantId: tenantIdentifier ?? null,
        eventType,
        idempotencyKey,
        payload: data,
        headers,
      },
      matchingDestinations.map((d) => d.id)
    );
  } catch (err: any) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      const existingEvent = await eventRepo.findByIdempotencyKey(projectId, idempotencyKey);
      if (existingEvent) {
        eventIngestionTotal.inc({ type: eventType, duplicate: 'true' });
        return {
          event_id: existingEvent.id,
          status: existingEvent.status,
          created_at: existingEvent.createdAt.toISOString(),
          duplicate: true,
        };
      }
    }
    throw err;
  }

  eventIngestionTotal.inc({ type: eventType, duplicate: 'false' });

  // 6. Publish delivery jobs to RabbitMQ with publisher confirms
  if (result.deliveries.length > 0) {
    const jobs = result.deliveries.map((delivery) => ({
      deliveryId: delivery.id,
      attemptNo: 1,
    }));

    try {
      const { confirmed, failed } = await publishDeliveryJobsConfirmed(jobs);

      if (confirmed.length > 0 && prisma?.outboxMessage?.deleteMany) {
        await prisma.outboxMessage.deleteMany({
          where: {
            deliveryId: { in: confirmed },
          },
        });
        logger.debug(
          { confirmedCount: confirmed.length, eventId: result.event.id },
          'Confirmed delivery jobs published and removed from outbox'
        );
      }

      if (failed.length > 0) {
        logger.warn(
          { failedCount: failed.length, eventId: result.event.id },
          'Some delivery jobs failed broker confirmation — outbox reconciler will recover'
        );
      }
    } catch (err) {
      logger.error(
        { err, eventId: result.event.id },
        'Error during confirmed publish — outbox records remain for reconciler recovery'
      );
    }
  }

  logger.info(
    {
      eventId: result.event.id,
      organizationId,
      projectId,
      tenantId: resolvedTenantId,
      deliveryCount: result.deliveries.length,
    },
    'Event ingested successfully'
  );

  return {
    event_id: result.event.id,
    status: result.event.status,
    created_at: result.event.createdAt.toISOString(),
    duplicate: false,
  };
}

export async function getEvent(id: string, organizationId: string) {
  const event = await eventRepo.findById(id, organizationId);
  if (!event) return null;

  return {
    id: event.id,
    organizationId: event.organizationId,
    projectId: event.projectId,
    tenantId: (event as any).tenantId ?? null,
    externalTenantId: (event as any).externalTenantId ?? null,
    eventType: event.eventType,
    idempotencyKey: event.idempotencyKey,
    payload: event.payload,
    headers: event.headers,
    status: event.status,
    createdAt: event.createdAt,
    deliveries: event.deliveries.map((d) => ({
      id: d.id,
      destinationId: d.destinationId,
      destinationName: d.destination.name ?? null,
      destinationUrl: d.destination.url,
      status: d.status,
      attemptCount: d.attemptCount,
      lastStatusCode: d.lastStatusCode,
      nextRetryAt: d.nextRetryAt,
      createdAt: d.createdAt,
      attempts: d.attempts,
    })),
  };
}

export async function listEvents(
  organizationId: string,
  projectId?: string,
  filters: {
    eventType?: string;
    tenantId?: string;
    status?: string;
    from?: string;
    to?: string;
    search?: string;
    cursor?: string;
    limit?: number;
  } = {}
) {
  const { events, nextCursor } = await eventRepo.listWithFilters({
    organizationId,
    projectId,
    tenantId: filters.tenantId,
    eventType: filters.eventType,
    status: filters.status as any,
    from: filters.from ? new Date(filters.from) : undefined,
    to: filters.to ? new Date(filters.to) : undefined,
    search: filters.search,
    cursor: filters.cursor,
    limit: filters.limit || 50,
  });

  return {
    data: events,
    pagination: {
      nextCursor,
      hasMore: nextCursor !== null,
    },
  };
}
