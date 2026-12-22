// ─────────────────────────────────────────────────────────────
// Zyvan SDK — Official TypeScript / Node.js Client
// ─────────────────────────────────────────────────────────────

export { ZyvanClient } from './client';
export { HttpTransport } from './transport';

// Webhook Verification Engine
export {
  Webhooks,
  webhooks,
  WebhookVerificationError,
  verifyWebhookSignature,
  verifyWebhookSignatureOrThrow,
  constructWebhookEvent,
} from './webhooks';

export type {
  WebhookVerificationErrorCode,
  WebhookVerificationErrorOptions,
  WebhookHeaderBag,
  WebhookVerifyOptions,
  WebhookConstructEventOptions,
} from './webhooks';

// Resources
export {
  Resource,
  ProjectsResource,
  ApiKeysResource,
  TenantsResource,
  EventsResource,
  DestinationsResource,
  DeliveriesResource,
  DeadLettersResource,
  UsageResource,
  SandboxResource,
} from './resources';

// Errors
export {
  ZyvanError,
  AuthenticationError,
  AuthorizationError,
  ValidationError,
  NotFoundError,
  ConflictError,
  RateLimitError,
  ServerError,
  NetworkError,
  parseRetryAfter,
  createZyvanErrorFromResponse,
} from './errors';

export type {
  ZyvanErrorOptions,
  RateLimitErrorOptions,
  NetworkErrorCode,
  NetworkErrorOptions,
} from './errors';

// Transport & Client Types
export type {
  ZyvanClientOptions,
  RequestOptions,
  ApiResponse,
  HttpMethod,
  ZyvanApiErrorBody,
  RetrySafety,
  RetryOptions,
  RetryContext,
} from './types';

// Public API DTOs & Resource Types
export type {
  PaginationCursor,
  Project,
  CreateProjectInput,
  UpdateProjectInput,
  ApiKey,
  CreateApiKeyInput,
  CreatedApiKey,
  SendEventInput,
  SendEventOptions,
  IngestResponse,
  EventFilterInput,
  EventSummary,
  DeliveryAttemptSummary,
  EventDeliverySummary,
  EventDetail,
  PaginatedEventsResponse,
  ReplayEventInput,
  ReplayEventResponse,
  RetryPolicy,
  CreateDestinationInput,
  UpdateDestinationInput,
  Destination,
  DestinationListInput,
  TestDestinationInput,
  TestDestinationResponse,
  RotateSecretResponse,
  Tenant,
  CreateTenantInput,
  UpdateTenantInput,
  TenantListInput,
  UsageFilterInput,
  UsageThroughputPoint,
  UsageSummary,
  Delivery,
  ListDeliveriesInput,
  PaginatedDeliveriesResponse,
  DeadLetter,
  DeadLetterDetail,
  DLQFilterInput,
  DLQSummaryFilterInput,
  DLQSummaryResponse,
  PaginatedDeadLettersResponse,
  ReplayDeadLetterOptions,
  ReplayResponse,
  ReplayBulkFilter,
  ReplayBulkInput,
  ReplayBulkResponse,
  DismissDLQInput,
  DismissBulkDLQInput,
  ResolveDLQInput,
  ResolveBulkDLQInput,
  BulkMutationResponse,
  SandboxRequestRecord,
  SandboxInbox,
  CreateSandboxInboxInput,
  UpdateSandboxInboxInput,
} from './resources';
