// ─────────────────────────────────────────────────────────────
// Zyvan API — Event Repository
// Multi-tenant data access layer for the events table.
// Idempotency is enforced via UNIQUE(project_id, idempotency_key).
// All records scoped to organizationId.
// ─────────────────────────────────────────────────────────────

import { getPrismaClient } from '@zyvan/db';
import type { Event, EventStatus, Delivery, OutboxMessage } from '@zyvan/db';

export interface CreateEventData {
  organizationId: string;
  projectId: string;
  tenantId?: string | null;
  externalTenantId?: string | null;
  eventType: string;
  idempotencyKey: string;
  payload: any;
  headers?: any;
}

export interface EventFilters {
  organizationId: string;
  projectId?: string;
  tenantId?: string;
  eventType?: string;
  status?: EventStatus;
  from?: Date;
  to?: Date;
  search?: string;
  cursor?: string;
  limit: number;
}

export interface EventWithDeliveries extends Event {
  deliveries: (Delivery & {
    destination: { id: string; url: string; name?: string | null };
    attempts: Array<{
      id: string;
      attemptNo: number;
      startedAt: Date;
      endedAt: Date | null;
      statusCode: number | null;
      latencyMs: number | null;
      outcome: string;
      errorMessage: string | null;
    }>;
  })[];
}

export interface CreateEventResult {
  event: Event;
  deliveries: Delivery[];
  outboxMessages: OutboxMessage[];
}

export async function createWithDeliveries(
  data: CreateEventData,
  destinationIds: string[]
): Promise<CreateEventResult> {
  const prisma = getPrismaClient();

  return prisma.$transaction(async (tx) => {
    const event = await tx.event.create({
      data: {
        organizationId: data.organizationId,
        projectId: data.projectId,
        ...(data.tenantId ? { tenantId: data.tenantId } : {}),
        ...(data.externalTenantId ? { externalTenantId: data.externalTenantId } : {}),
        eventType: data.eventType,
        idempotencyKey: data.idempotencyKey,
        payload: data.payload,
        headers: data.headers || {},
        status: 'queued',
      },
    });

    const deliveries: Delivery[] = [];
    const outboxMessages: OutboxMessage[] = [];
    for (const destId of destinationIds) {
      const delivery = await tx.delivery.create({
        data: {
          organizationId: data.organizationId,
          eventId: event.id,
          destinationId: destId,
          status: 'queued',
          attemptCount: 0,
        },
      });
      deliveries.push(delivery);

      const outbox = await tx.outboxMessage.create({
        data: {
          organizationId: data.organizationId,
          deliveryId: delivery.id,
        },
      });
      outboxMessages.push(outbox);
    }

    return { event, deliveries, outboxMessages };
  });
}

export async function findByIdempotencyKey(
  projectId: string,
  idempotencyKey: string
): Promise<Event | null> {
  const prisma = getPrismaClient();
  return prisma.event.findUnique({
    where: {
      projectId_idempotencyKey: {
        projectId,
        idempotencyKey,
      },
    },
  });
}

export async function findById(
  id: string,
  organizationId: string
): Promise<EventWithDeliveries | null> {
  const prisma = getPrismaClient();
  return prisma.event.findFirst({
    where: { id, organizationId },
    include: {
      deliveries: {
        include: {
          destination: { select: { id: true, url: true, name: true } },
          attempts: {
            orderBy: { attemptNo: 'asc' },
            select: {
              id: true,
              attemptNo: true,
              startedAt: true,
              endedAt: true,
              statusCode: true,
              latencyMs: true,
              outcome: true,
              errorMessage: true,
            },
          },
        },
        orderBy: { createdAt: 'asc' },
      },
    },
  }) as unknown as EventWithDeliveries | null;
}

export async function listWithFilters(
  filters: EventFilters
): Promise<{ events: Event[]; nextCursor: string | null }> {
  const prisma = getPrismaClient();

  const where: any = { organizationId: filters.organizationId };
  if (filters.projectId) where.projectId = filters.projectId;
  if (filters.tenantId) {
    where.OR = [
      ...(where.OR || []),
      { tenantId: filters.tenantId },
      { externalTenantId: filters.tenantId },
    ];
  }
  if (filters.eventType) where.eventType = filters.eventType;
  if (filters.status) where.status = filters.status;
  if (filters.from || filters.to) {
    where.createdAt = {};
    if (filters.from) where.createdAt.gte = filters.from;
    if (filters.to) where.createdAt.lte = filters.to;
  }
  if (filters.search) {
    where.AND = [
      ...(where.AND || []),
      {
        OR: [
          { id: { contains: filters.search } },
          { eventType: { contains: filters.search, mode: 'insensitive' } },
          { idempotencyKey: { contains: filters.search, mode: 'insensitive' } },
        ],
      },
    ];
  }

  const take = filters.limit + 1;

  const events = await prisma.event.findMany({
    where,
    include: {
      deliveries: {
        select: {
          id: true,
          destinationId: true,
          status: true,
          attemptCount: true,
          lastStatusCode: true,
          destination: { select: { id: true, url: true, name: true } },
        },
        orderBy: { createdAt: 'asc' },
      },
    },
    orderBy: { createdAt: 'desc' },
    take,
    ...(filters.cursor ? { cursor: { id: filters.cursor }, skip: 1 } : {}),
  });

  const hasNextPage = events.length > filters.limit;
  if (hasNextPage) events.pop();

  return {
    events,
    nextCursor: hasNextPage ? events[events.length - 1].id : null,
  };
}

export async function updateStatus(id: string, status: EventStatus): Promise<Event> {
  const prisma = getPrismaClient();
  return prisma.event.update({
    where: { id },
    data: { status },
  });
}
