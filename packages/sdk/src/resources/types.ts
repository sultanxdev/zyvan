// ─────────────────────────────────────────────────────────────
// Zyvan SDK — Public API DTO Types
// Strongly typed contracts representing the Zyvan public API.
// ─────────────────────────────────────────────────────────────

export interface PaginationCursor {
  nextCursor?: string | null;
  hasMore?: boolean;
}

// ─── Projects ────────────────────────────────────────────────

export interface Project {
  id: string;
  organizationId: string;
  name: string;
  slug?: string;
  plan?: string;
  status: string;
  createdAt: string | Date;
  updatedAt?: string | Date;
}

export interface CreateProjectInput {
  name: string;
  plan?: string;
}

export interface UpdateProjectInput {
  name?: string;
  status?: 'active' | 'disabled';
}

// ─── API Keys ────────────────────────────────────────────────

export interface ApiKey {
  id: string;
  organizationId: string;
  projectId: string;
  name: string;
  keyPrefix: string;
  scopes: string[];
  expiresAt?: string | Date | null;
  revokedAt?: string | Date | null;
  lastUsedAt?: string | Date | null;
  createdAt: string | Date;
}

export interface CreateApiKeyInput {
  name: string;
  scopes: string[];
  expiresAt?: string;
}

export interface CreatedApiKey extends ApiKey {
  rawKey: string;
}

// ─── Events ──────────────────────────────────────────────────

export interface SendEventInput {
  type: string;
  payload: Record<string, unknown>;
  idempotencyKey?: string;
  tenantId?: string;
  headers?: Record<string, string>;
  projectId?: string;
}

export interface SendEventOptions {
  /**
   * Explicit idempotency key for this logical send operation.
   * If omitted, the SDK generates a unique key.
   */
  idempotencyKey?: string;
}

export interface IngestResponse {
  event_id: string;
  status: string;
  created_at: string;
  duplicate: boolean;
}

export interface EventFilterInput {
  eventType?: string;
  tenantId?: string;
  status?: string;
  from?: string;
  to?: string;
  search?: string;
  cursor?: string;
  limit?: number;
}

export interface EventSummary {
  id: string;
  eventType: string;
  tenantId?: string | null;
  externalTenantId?: string | null;
  status: string;
  createdAt: string | Date;
  idempotencyKey?: string;
  deliveryCount?: number;
  deliveries?: Array<{
    id: string;
    destinationId: string;
    status: string;
    attemptCount: number;
    lastStatusCode?: number | null;
    destination?: { id: string; url: string; name?: string | null };
  }>;
}

export interface DeliveryAttemptSummary {
  id: string;
  attemptNo: number;
  outcome: 'success' | 'failed' | 'timeout' | 'error' | string;
  statusCode?: number | null;
  latencyMs?: number | null;
  errorMessage?: string | null;
  startedAt: string | Date;
  endedAt?: string | Date | null;
}

export interface EventDeliverySummary {
  id: string;
  destinationId: string;
  destinationName?: string | null;
  destinationUrl?: string;
  status: string;
  attemptCount: number;
  lastStatusCode?: number | null;
  nextRetryAt?: string | Date | null;
  createdAt?: string | Date;
  attempts: DeliveryAttemptSummary[];
}

export interface EventDetail {
  id: string;
  organizationId: string;
  projectId: string;
  tenantId?: string | null;
  externalTenantId?: string | null;
  eventType: string;
  idempotencyKey: string;
  payload: Record<string, unknown>;
  headers?: Record<string, string>;
  status: string;
  createdAt: string | Date;
  deliveries: EventDeliverySummary[];
}

export interface PaginatedEventsResponse {
  data: EventSummary[];
  pagination: PaginationCursor;
}

export interface ReplayEventInput {
  destinationId?: string;
}

export interface ReplayEventResponse {
  event_id?: string;
  replay_count?: number;
  deliveries?: Array<{ id: string; destinationId: string; status: string }>;
  [key: string]: unknown;
}

// ─── Destinations ────────────────────────────────────────────

export interface RetryPolicy {
  maxAttempts?: number;
  baseDelay?: number;
  maxDelay?: number;
}

export interface CreateDestinationInput {
  url: string;
  name?: string;
  projectId?: string;
  tenantId?: string;
  eventTypes?: string[];
  secret?: string;
  retryPolicy?: RetryPolicy;
  rateLimit?: number;
  concurrencyLimit?: number;
}

export interface UpdateDestinationInput {
  name?: string;
  tenantId?: string | null;
  url?: string;
  eventTypes?: string[];
  secret?: string;
  retryPolicy?: RetryPolicy;
  rateLimit?: number;
  concurrencyLimit?: number;
  active?: boolean;
}

export interface Destination {
  id: string;
  organizationId: string;
  projectId: string;
  tenantId?: string | null;
  name?: string | null;
  url: string;
  eventTypes?: string[];
  secretConfigured?: boolean;
  secretRotatedAt?: string | Date | null;
  active: boolean;
  disabledReason?: string | null;
  rateLimit?: number;
  concurrencyLimit?: number;
  retryPolicy?: RetryPolicy | null;
  createdAt: string | Date;
  updatedAt?: string | Date;
}

export interface DestinationListInput {
  projectId?: string;
}

export interface TestDestinationInput {
  [key: string]: unknown;
}

export interface TestDestinationResponse {
  success: boolean;
  destinationUrl?: string;
  statusCode?: number | null;
  latencyMs?: number;
  outcome?: string;
  responseBody?: string | null;
  error?: string | null;
  message?: string;
}

export interface RotateSecretResponse {
  id: string;
  secret: string;
  secretRotatedAt: string | Date;
  previousSecretRetained: boolean;
}

// ─── Tenants ─────────────────────────────────────────────────

export interface Tenant {
  id: string;
  organizationId: string;
  projectId: string;
  externalId: string;
  name: string;
  concurrencyLimit: number;
  rateLimit: number;
  status: 'active' | 'paused' | 'suspended' | string;
  metadata?: Record<string, unknown>;
  createdAt: string | Date;
  updatedAt?: string | Date;
  _count?: {
    destinations: number;
    events: number;
  };
}

export interface CreateTenantInput {
  externalId: string;
  name: string;
  projectId?: string;
  concurrencyLimit?: number;
  rateLimit?: number;
  metadata?: Record<string, unknown>;
}

export interface UpdateTenantInput {
  name?: string;
  concurrencyLimit?: number;
  rateLimit?: number;
  status?: 'active' | 'paused' | 'suspended';
  metadata?: Record<string, unknown>;
}

export interface TenantListInput {
  projectId?: string;
}

// ─── Usage & Analytics ───────────────────────────────────────

export interface UsageFilterInput {
  projectId?: string;
  from?: string;
  to?: string;
  interval?: 'hour' | 'day';
}

export interface UsageThroughputPoint {
  bucket: string;
  delivered: number;
  failed: number;
  retrying: number;
  queued: number;
  total: number;
}

export interface UsageSummary {
  events: {
    total: number;
    byStatus: Record<string, number>;
  };
  deliveries: {
    total: number;
    byStatus: Record<string, number>;
  };
  attempts: {
    total: number;
    byOutcome: Record<string, number>;
    averageLatencyMs: number;
    percentiles?: {
      p50: number;
      p95: number;
      p99: number;
      avg: number;
    };
  };
  deadLetters: {
    total: number;
  };
  throughputSeries?: UsageThroughputPoint[];
  period: {
    from: string | null;
    to: string | null;
    interval?: 'hour' | 'day';
  };
}

// ─── Deliveries ──────────────────────────────────────────────

export interface Delivery {
  id: string;
  organizationId: string;
  destinationId: string;
  eventId: string;
  status: string;
  attemptCount: number;
  lastStatusCode?: number | null;
  lastDeliveredAt?: string | Date | null;
  createdAt: string | Date;
  updatedAt?: string | Date;
}

export interface ListDeliveriesInput {
  cursor?: string;
  limit?: number;
}

export interface PaginatedDeliveriesResponse {
  data: Delivery[];
  pagination: PaginationCursor;
}

// ─── Dead Letters (DLQ) ──────────────────────────────────────

export interface DeadLetter {
  id: string;
  organizationId: string;
  eventId: string;
  deliveryId: string;
  destinationId: string;
  status: 'open' | 'replaying' | 'resolved' | 'dismissed' | string;
  reason: string;
  errorMessage?: string | null;
  statusCode?: number | null;
  attemptCount: number;
  replayedAt?: string | Date | null;
  resolvedAt?: string | Date | null;
  resolvedBy?: string | null;
  dismissedAt?: string | Date | null;
  dismissedBy?: string | null;
  dismissalReason?: string | null;
  resolution?: string | null;
  createdAt: string | Date;
}

export interface DLQFilterInput {
  projectId?: string;
  destinationId?: string;
  eventType?: string;
  status?: string;
  reason?: string;
  search?: string;
  from?: string;
  to?: string;
  cursor?: string;
  limit?: number;
}

export interface DLQSummaryFilterInput {
  projectId?: string;
  destinationId?: string;
  eventType?: string;
  status?: string;
  reason?: string;
  search?: string;
  from?: string;
  to?: string;
}

export interface DLQSummaryResponse {
  total: number;
  byStatus: {
    open: number;
    replaying: number;
    resolved: number;
    dismissed: number;
  };
  byReason: Record<string, number>;
  topDestinations: Array<{
    destinationId: string;
    destinationUrl?: string;
    count: number;
  }>;
}

export interface DeadLetterDetail extends DeadLetter {
  event: {
    id: string;
    eventType: string;
    idempotencyKey?: string;
    payload?: unknown;
    headers?: unknown;
    status: string;
    project?: unknown;
    createdAt: string | Date;
  };
  destination?: {
    id: string;
    url: string;
    active: boolean;
  };
  delivery: {
    id: string;
    status: string;
    attemptCount: number;
    lastStatusCode?: number | null;
    attempts: DeliveryAttemptSummary[];
  };
}

export interface PaginatedDeadLettersResponse {
  data: DeadLetter[];
  pagination: PaginationCursor;
}

export interface ReplayDeadLetterOptions {
  /**
   * Required Idempotency-Key header for single dead-letter replay.
   */
  idempotencyKey: string;
}

export interface ReplayResponse {
  status: 'created' | 'existing';
  replayId: string;
  deliveryId: string;
  deadLetterId: string;
  replayStatus: string;
  createdAt: string | Date;
}

export interface ReplayBulkFilter {
  projectId?: string;
  destinationId?: string;
  reason?: string;
  eventType?: string;
  from?: string;
  to?: string;
}

export interface ReplayBulkInput {
  filter?: ReplayBulkFilter;
  ids?: string[];
  limit?: number;
}

export interface ReplayBulkResponse {
  status: 'created' | 'existing';
  batchId: string;
  requested: number;
  accepted: number;
  skipped: number;
  batchStatus: string;
  replays: Array<{
    replayId: string;
    deliveryId: string;
    deadLetterId: string;
    status: string;
    createdAt: string | Date;
  }>;
}

export interface DismissDLQInput {
  reason?: string;
}

export interface DismissBulkDLQInput {
  filter?: ReplayBulkFilter;
  ids?: string[];
  reason?: string;
  limit?: number;
}

export interface ResolveDLQInput {
  resolution: string;
}

export interface ResolveBulkDLQInput {
  filter?: ReplayBulkFilter;
  ids?: string[];
  resolution: string;
  limit?: number;
}

export interface BulkMutationResponse {
  requested: number;
  affected: number;
  dismissed?: number;
  resolved?: number;
  skipped: number;
  ids: string[];
  status: string;
}

// ─── Sandbox Inboxes ─────────────────────────────────────────

export interface SandboxRequestRecord {
  id: string;
  method: string;
  path: string;
  headers: Record<string, string>;
  body: string;
  query?: Record<string, string>;
  signatureHeader?: string | null;
  timestampHeader?: string | null;
  signatureVerified: boolean | null;
  respondedStatus: number;
  receivedAt: string | Date;
}

export interface SandboxInbox {
  id: string;
  token: string;
  name: string;
  receiverUrl: string;
  responseStatus: number;
  responseDelayMs: number;
  responseBody: string;
  signingSecret?: string | null;
  expiresAt: string | Date;
  createdAt?: string | Date;
  requests?: SandboxRequestRecord[];
}

export interface CreateSandboxInboxInput {
  name?: string;
  responseStatus?: number;
  responseDelayMs?: number;
  responseBody?: string;
  signingSecret?: string;
  ttlHours?: number;
}

export type UpdateSandboxInboxInput = Partial<CreateSandboxInboxInput>;
