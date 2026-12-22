// ─────────────────────────────────────────────────────────────
// Zyvan Shared Schemas
// Zod validation schemas and inferred TypeScript types used
// across API, Worker, and Frontend.
// ─────────────────────────────────────────────────────────────

import { z } from 'zod';

// ─── Enums ───────────────────────────────────────────────────

export const ProjectStatusEnum = z.enum(['active', 'disabled']);
export const TenantStatusEnum = z.enum(['active', 'paused', 'suspended']);
export const EventStatusEnum = z.enum([
  'queued',
  'delivering',
  'retrying',
  'delivered',
  'dead_letter',
  'expired',
  'cancelled',
]);
export const DeliveryStatusEnum = z.enum([
  'queued',
  'delivering',
  'retrying',
  'delivered',
  'failed',
  'cancelled',
]);
export const AttemptOutcomeEnum = z.enum(['success', 'failed', 'timeout', 'error']);
export const ReplayStatusEnum = z.enum(['queued', 'delivering', 'delivered', 'resolved', 'failed']);
export const DeadLetterReasonEnum = z.enum([
  'terminal_4xx',
  'retries_exhausted',
  'ssrf_blocked',
  'timeout',
  'other',
]);
export const DeadLetterStatusEnum = z.enum([
  'open',
  'replaying',
  'resolved',
  'dismissed',
]);

export type ProjectStatus = z.infer<typeof ProjectStatusEnum>;
export type TenantStatus = z.infer<typeof TenantStatusEnum>;
export type EventStatus = z.infer<typeof EventStatusEnum>;
export type DeliveryStatus = z.infer<typeof DeliveryStatusEnum>;
export type AttemptOutcome = z.infer<typeof AttemptOutcomeEnum>;
export type ReplayStatus = z.infer<typeof ReplayStatusEnum>;
export type DeadLetterReason = z.infer<typeof DeadLetterReasonEnum>;
export type DeadLetterStatus = z.infer<typeof DeadLetterStatusEnum>;

// ─── User Schemas ────────────────────────────────────────────

export const SignupSchema = z.object({
  name: z.string().min(1, 'Name is required').max(255),
  email: z.string().email('Valid email is required').max(255),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
});

export const LoginSchema = z.object({
  email: z.string().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

export const UpdateUserSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  avatar: z.string().url().max(512).optional(),
});

export type SignupInput = z.infer<typeof SignupSchema>;
export type LoginInput = z.infer<typeof LoginSchema>;
export type UpdateUserInput = z.infer<typeof UpdateUserSchema>;

// ─── Project Schemas ─────────────────────────────────────────

export const CreateProjectSchema = z.object({
  name: z.string().min(1).max(255),
  plan: z.string().max(50).optional().default('free'),
});

export const UpdateProjectSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  status: ProjectStatusEnum.optional(),
});

export type CreateProjectInput = z.infer<typeof CreateProjectSchema>;
export type UpdateProjectInput = z.infer<typeof UpdateProjectSchema>;

// ─── API Key Schemas ─────────────────────────────────────────

export const API_KEY_SCOPES = [
  'events:write',
  'events:read',
  'destinations:read',
  'destinations:manage',
  'tenants:read',
  'tenants:manage',
  'api-keys:manage',
  'projects:read',
  'projects:manage',
  'usage:read',
  'delivery:read',
  'delivery:replay',
  'delivery:manage',
  'deliveries:read',
  'deliveries:manage',
  'audit_logs:read',
] as const;

export const CreateApiKeySchema = z.object({
  name: z.string().min(1).max(255),
  scopes: z.array(z.enum(API_KEY_SCOPES)).min(1),
  expiresAt: z.string().datetime().optional(),
});

export type CreateApiKeyInput = z.infer<typeof CreateApiKeySchema>;

// ─── Tenant Schemas ──────────────────────────────────────────

export const CreateTenantSchema = z.object({
  projectId: z.string().uuid().optional(),
  externalId: z.string().trim().min(1).max(255),
  name: z.string().trim().min(1).max(255),
  concurrencyLimit: z.number().int().min(1).max(100).optional().default(5),
  rateLimit: z.number().int().min(1).max(10000).optional().default(100),
  metadata: z.record(z.unknown()).optional().default({}),
});

export const UpdateTenantSchema = z.object({
  name: z.string().trim().min(1).max(255).optional(),
  concurrencyLimit: z.number().int().min(1).max(100).optional(),
  rateLimit: z.number().int().min(1).max(10000).optional(),
  status: TenantStatusEnum.optional(),
  metadata: z.record(z.unknown()).optional(),
});

export type CreateTenantInput = z.infer<typeof CreateTenantSchema>;
export type UpdateTenantInput = z.infer<typeof UpdateTenantSchema>;

// ─── Destination Schemas ─────────────────────────────────────

export const RetryPolicySchema = z.object({
  maxAttempts: z.number().int().min(1).max(20).optional().default(5),
  baseDelay: z.number().int().min(1).max(3600).optional().default(1), // seconds
  maxDelay: z.number().int().min(1).max(86400).optional().default(3600), // seconds
});

export const CreateDestinationSchema = z.object({
  projectId: z.string().uuid().optional(),
  tenantId: z.string().uuid().optional(),
  name: z.string().trim().min(1).max(255).optional(),
  url: z.string().url().max(2048),
  eventTypes: z.array(z.string().trim().min(1).max(255)).max(100).optional().default([]),
  secret: z.string().min(16).max(512).optional(),
  retryPolicy: RetryPolicySchema.optional().default({}),
  rateLimit: z.number().int().min(1).max(1000).optional().default(20),
  concurrencyLimit: z.number().int().min(1).max(100).optional().default(5),
});

export const UpdateDestinationSchema = z.object({
  name: z.string().trim().min(1).max(255).optional(),
  tenantId: z.string().uuid().nullable().optional(),
  url: z.string().url().max(2048).optional(),
  eventTypes: z.array(z.string().trim().min(1).max(255)).max(100).optional(),
  secret: z.string().min(16).max(512).optional(),
  retryPolicy: RetryPolicySchema.optional(),
  rateLimit: z.number().int().min(1).max(1000).optional(),
  concurrencyLimit: z.number().int().min(1).max(100).optional(),
});

export const RotateSecretSchema = z.object({
  secret: z.string().min(16).max(512).optional(),
});

export type RetryPolicy = z.infer<typeof RetryPolicySchema>;
export type CreateDestinationInput = z.infer<typeof CreateDestinationSchema>;
export type UpdateDestinationInput = z.infer<typeof UpdateDestinationSchema>;
export type RotateSecretInput = z.infer<typeof RotateSecretSchema>;

// ─── Event Schemas ───────────────────────────────────────────

export const CreateEventSchema = z.object({
  type: z.string().min(1).max(255),
  tenant_id: z.string().min(1).max(255).optional(),
  idempotency_key: z.string().min(1).max(255),
  data: z.record(z.unknown()).optional().default({}),
  headers: z.record(z.string()).optional().default({}),
});

export type CreateEventInput = z.infer<typeof CreateEventSchema>;

// ─── Sandbox Inbox Schemas ───────────────────────────────────

export const CreateSandboxInboxSchema = z.object({
  name: z.string().trim().min(1).max(255).optional().default('Ephemeral Webhook Inbox'),
  responseStatus: z.number().int().min(100).max(599).optional().default(200),
  responseDelayMs: z.number().int().min(0).max(10000).optional().default(0),
  responseBody: z.string().max(16384).optional().default('{"ok":true}'),
  signingSecret: z.string().max(512).optional(),
  ttlHours: z.number().int().min(1).max(168).optional().default(24),
});

export const UpdateSandboxInboxSchema = CreateSandboxInboxSchema.partial();

export type CreateSandboxInboxInput = z.infer<typeof CreateSandboxInboxSchema>;
export type UpdateSandboxInboxInput = z.infer<typeof UpdateSandboxInboxSchema>;

// ─── Replay Schema ───────────────────────────────────────────

export const CreateReplaySchema = z.object({
  destinationId: z.string().uuid().optional(), // If omitted, replay to all original destinations
});

export type CreateReplayInput = z.infer<typeof CreateReplaySchema>;

export const DLQMutationFilterSchema = z.object({
  projectId: z.string().uuid().optional(),
  destinationId: z.string().uuid().optional(),
  reason: DeadLetterReasonEnum.optional(),
  eventType: z.string().trim().min(1).optional(),
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
});

// Alias for replay compatibility
export const ReplayBulkFilterSchema = DLQMutationFilterSchema;
export type ReplayBulkFilterInput = z.infer<typeof ReplayBulkFilterSchema>;
export type DLQMutationFilterInput = z.infer<typeof DLQMutationFilterSchema>;

export const ReplayBulkSchema = z
  .object({
    filter: ReplayBulkFilterSchema.optional(),
    ids: z
      .array(z.string().uuid())
      .min(1)
      .max(100)
      .optional()
      .transform((ids) => (ids ? Array.from(new Set(ids)) : undefined)),
    limit: z
      .number()
      .int()
      .positive()
      .max(100)
      .optional()
      .default(100),
  })
  .superRefine((data, ctx) => {
    const hasIds = Array.isArray(data.ids) && data.ids.length > 0;
    const hasFilter =
      data.filter !== undefined &&
      typeof data.filter === 'object' &&
      data.filter !== null &&
      Object.values(data.filter).some((v) => v !== undefined && v !== null && v !== '');
    if (hasIds && hasFilter) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Cannot provide both "ids" and "filter". Provide only one targeting mode',
        path: ['filter'],
      });
    }
  });

export type ReplayBulkInput = z.infer<typeof ReplayBulkSchema>;

// ─── DLQ Dismissal & Resolution Schemas ───────────────────────

export const DismissDLQSchema = z.object({
  reason: z
    .string()
    .trim()
    .max(500)
    .optional()
    .default('Dismissed by operator'),
});

export const ResolveDLQSchema = z.object({
  resolution: z
    .string()
    .trim()
    .min(3, 'Resolution note must be at least 3 characters')
    .max(1000),
});

export function validateExclusiveTarget<T extends { ids?: string[]; filter?: Record<string, unknown> }>(
  data: T,
  ctx: z.RefinementCtx
) {
  const hasIds = Array.isArray(data.ids) && data.ids.length > 0;
  const hasFilter =
    data.filter !== undefined &&
    typeof data.filter === 'object' &&
    data.filter !== null &&
    Object.values(data.filter).some((v) => v !== undefined && v !== null && v !== '');

  if (!hasIds && !hasFilter) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Must provide exactly one targeting mode: either "ids" or "filter"',
      path: ['ids'],
    });
  } else if (hasIds && hasFilter) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Cannot provide both "ids" and "filter". Provide only one targeting mode',
      path: ['filter'],
    });
  }
}

export const DismissBulkDLQSchema = z
  .object({
    filter: DLQMutationFilterSchema.optional(),
    ids: z
      .array(z.string().uuid())
      .min(1)
      .max(100)
      .optional()
      .transform((ids) => (ids ? Array.from(new Set(ids)) : undefined)),
    reason: z
      .string()
      .trim()
      .max(500)
      .optional()
      .default('Dismissed in bulk by operator'),
    limit: z
      .number()
      .int()
      .positive()
      .max(100)
      .optional()
      .default(100),
  })
  .superRefine(validateExclusiveTarget);

export const ResolveBulkDLQSchema = z
  .object({
    filter: DLQMutationFilterSchema.optional(),
    ids: z
      .array(z.string().uuid())
      .min(1)
      .max(100)
      .optional()
      .transform((ids) => (ids ? Array.from(new Set(ids)) : undefined)),
    resolution: z
      .string()
      .trim()
      .min(3, 'Resolution note must be at least 3 characters')
      .max(1000),
    limit: z
      .number()
      .int()
      .positive()
      .max(100)
      .optional()
      .default(100),
  })
  .superRefine(validateExclusiveTarget);

export type DismissDLQInput = z.infer<typeof DismissDLQSchema>;
export type ResolveDLQInput = z.infer<typeof ResolveDLQSchema>;
export type DismissBulkDLQInput = z.infer<typeof DismissBulkDLQSchema>;
export type ResolveBulkDLQInput = z.infer<typeof ResolveBulkDLQSchema>;

// ─── Pagination Schema ───────────────────────────────────────

export const PaginationSchema = z.object({
  cursor: z.string().optional(),
  limit: z.number().int().min(1).max(100).optional().default(50),
});

export type PaginationInput = z.infer<typeof PaginationSchema>;

// ─── Event Filter Schema ─────────────────────────────────────

export const EventFilterSchema = PaginationSchema.extend({
  eventType: z.string().optional(),
  tenantId: z.string().optional(),
  destinationId: z.string().optional(),
  status: EventStatusEnum.optional(),
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
  search: z.string().optional(),
});

export type EventFilterInput = z.infer<typeof EventFilterSchema>;

// ─── Dead Letter Queue (DLQ) Schemas ──────────────────────────

export const DLQFilterSchema = PaginationSchema.extend({
  projectId: z.string().uuid().optional(),
  destinationId: z.string().uuid().optional(),
  eventType: z.string().optional(),
  status: DeadLetterStatusEnum.optional().default('open'),
  reason: DeadLetterReasonEnum.optional(),
  search: z.string().optional(),
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
});

export const DLQSummaryFilterSchema = z.object({
  projectId: z.string().uuid().optional(),
  destinationId: z.string().uuid().optional(),
  eventType: z.string().optional(),
  status: DeadLetterStatusEnum.optional(),
  reason: DeadLetterReasonEnum.optional(),
  search: z.string().optional(),
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
});

export type DLQFilterInput = z.infer<typeof DLQFilterSchema>;
export type DLQSummaryFilterInput = z.infer<typeof DLQSummaryFilterSchema>;

// ─── Error Contract ──────────────────────────────────────────

export const ERROR_CODES = [
  'invalid_request',
  'authentication_failed',
  'authorization_denied',
  'duplicate_idempotency_key',
  'quota_exceeded',
  'rate_limited',
  'not_found',
  'conflict',
  'payload_too_large',
  'internal_error',
] as const;

export const ErrorResponseSchema = z.object({
  code: z.enum(ERROR_CODES),
  message: z.string(),
  request_id: z.string(),
  details: z.record(z.unknown()).optional().default({}),
});

export type ErrorCode = (typeof ERROR_CODES)[number];
export type ErrorResponse = z.infer<typeof ErrorResponseSchema>;
