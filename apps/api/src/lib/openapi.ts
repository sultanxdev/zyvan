// ─────────────────────────────────────────────────────────────
// Zyvan API — OpenAPI 3.1 Specification Generator
// Serves machine-readable API contracts consumed by Docs Explorer,
// SDKs, Postman/Insomnia imports, and contract tests.
// ─────────────────────────────────────────────────────────────

export function getOpenApiSpec(serverUrl = 'http://localhost:4000') {
  return {
    openapi: '3.1.0',
    info: {
      title: 'Zyvan Webhook Infrastructure API',
      version: '0.1.0',
      description:
        'Multi-tenant Webhook-as-a-Service API for reliable event ingestion, HMAC-SHA256 signed delivery, SSRF enforcement, tiered RabbitMQ retries, Dead-Letter Queue triage, and developer sandbox inspection.',
    },
    servers: [{ url: serverUrl, description: 'Zyvan API Gateway' }],
    security: [{ bearerAuth: [] }],
    tags: [
      { name: 'System', description: 'Health, readiness, and API discovery' },
      { name: 'Projects', description: 'Environment boundaries inside an organization' },
      { name: 'API Keys', description: 'Scoped machine-to-machine Bearer API keys' },
      { name: 'Tenants', description: 'Project-scoped end-customer tenants with isolated limits' },
      { name: 'Destinations', description: 'HTTPS webhook consumer endpoints & signing secrets' },
      { name: 'Events', description: 'Idempotent webhook event ingestion & timelines' },
      { name: 'Deliveries', description: 'Per-destination delivery logs & attempt metrics' },
      { name: 'Dead Letters', description: 'DLQ inspection, single/bulk replay, dismiss, resolve' },
      { name: 'Usage & Audit', description: 'Delivery analytics, percentiles, and audit trail' },
      { name: 'Billing', description: 'Subscription plans, usage quotas, Stripe Checkout' },
      { name: 'Sandbox', description: 'Ephemeral webhook receiver inbox & header inspector' },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'zyvan_live_<token>',
          description: 'Machine API key (Authorization: Bearer zyvan_live_...) or Better Auth session cookie',
        },
      },
      schemas: {
        ErrorResponse: {
          type: 'object',
          required: ['code', 'message', 'request_id'],
          properties: {
            code: {
              type: 'string',
              enum: [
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
              ],
            },
            message: { type: 'string' },
            request_id: { type: 'string' },
            details: { type: 'object' },
          },
        },
        RetryPolicy: {
          type: 'object',
          properties: {
            maxAttempts: { type: 'integer', minimum: 1, maximum: 20, default: 5 },
            baseDelay: { type: 'integer', minimum: 1, maximum: 3600, default: 1 },
            maxDelay: { type: 'integer', minimum: 1, maximum: 86400, default: 3600 },
          },
        },
        CreateEventRequest: {
          type: 'object',
          required: ['type', 'idempotency_key'],
          properties: {
            type: { type: 'string', example: 'invoice.payment_succeeded' },
            tenant_id: { type: 'string', example: 'cust_acme' },
            idempotency_key: { type: 'string', example: 'idem_inv_01J9' },
            data: { type: 'object', additionalProperties: true },
            headers: { type: 'object', additionalProperties: { type: 'string' } },
          },
        },
        CreateDestinationRequest: {
          type: 'object',
          required: ['url'],
          properties: {
            name: { type: 'string', example: 'Production Billing Receiver' },
            url: { type: 'string', format: 'uri', example: 'https://api.merchant.com/webhooks' },
            tenantId: { type: 'string', format: 'uuid' },
            eventTypes: { type: 'array', items: { type: 'string' }, example: ['invoice.*'] },
            secret: { type: 'string', minLength: 16 },
            rateLimit: { type: 'integer', minimum: 1, maximum: 1000, default: 20 },
            concurrencyLimit: { type: 'integer', minimum: 1, maximum: 100, default: 5 },
            retryPolicy: { $ref: '#/components/schemas/RetryPolicy' },
          },
        },
        CreateTenantRequest: {
          type: 'object',
          required: ['externalId', 'name'],
          properties: {
            externalId: { type: 'string', example: 'cust_acme_01' },
            name: { type: 'string', example: 'Acme Corp' },
            rateLimit: { type: 'integer', minimum: 1, maximum: 10000, default: 100 },
            concurrencyLimit: { type: 'integer', minimum: 1, maximum: 100, default: 5 },
          },
        },
      },
    },
    paths: {
      '/health': {
        get: {
          tags: ['System'],
          summary: 'API liveness probe',
          security: [],
          responses: { '200': { description: 'Service is healthy' } },
        },
      },
      '/ready': {
        get: {
          tags: ['System'],
          summary: 'Infrastructure dependency readiness (PostgreSQL, Redis, RabbitMQ)',
          security: [],
          responses: {
            '200': { description: 'All dependencies connected' },
            '503': { description: 'One or more dependencies unavailable' },
          },
        },
      },
      '/openapi.json': {
        get: {
          tags: ['System'],
          summary: 'OpenAPI 3.1 machine specification',
          security: [],
          responses: { '200': { description: 'OpenAPI JSON document' } },
        },
      },
      '/v1/projects': {
        get: {
          tags: ['Projects'],
          summary: 'List projects in organization',
          responses: { '200': { description: 'Array of projects' } },
        },
        post: {
          tags: ['Projects'],
          summary: 'Create a project',
          responses: { '201': { description: 'Created project' } },
        },
      },
      '/v1/projects/{id}': {
        get: {
          tags: ['Projects'],
          summary: 'Get project by ID',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { '200': { description: 'Project record' } },
        },
        patch: {
          tags: ['Projects'],
          summary: 'Update project name or status',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { '200': { description: 'Updated project' } },
        },
      },
      '/v1/api-keys': {
        get: {
          tags: ['API Keys'],
          summary: 'List project API keys (prefix only; secrets are never returned)',
          responses: { '200': { description: 'Array of API keys' } },
        },
        post: {
          tags: ['API Keys'],
          summary: 'Create a scoped API key (rawKey returned once)',
          responses: { '201': { description: 'Created API key with one-time rawKey' } },
        },
      },
      '/v1/api-keys/{id}': {
        delete: {
          tags: ['API Keys'],
          summary: 'Revoke an API key immediately',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { '200': { description: 'Revoked' } },
        },
      },
      '/v1/tenants': {
        get: {
          tags: ['Tenants'],
          summary: 'List project-scoped customer tenants',
          responses: { '200': { description: 'Array of tenants' } },
        },
        post: {
          tags: ['Tenants'],
          summary: 'Create customer tenant with isolated rate/concurrency quotas',
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { $ref: '#/components/schemas/CreateTenantRequest' } } },
          },
          responses: { '201': { description: 'Created tenant' } },
        },
      },
      '/v1/tenants/{id}': {
        get: {
          tags: ['Tenants'],
          summary: 'Get tenant by UUID or externalId',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { '200': { description: 'Tenant record' } },
        },
        patch: {
          tags: ['Tenants'],
          summary: 'Update tenant status or limits',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { '200': { description: 'Updated tenant' } },
        },
        delete: {
          tags: ['Tenants'],
          summary: 'Delete tenant',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { '200': { description: 'Deleted' } },
        },
      },
      '/v1/destinations': {
        get: {
          tags: ['Destinations'],
          summary: 'List webhook destinations',
          responses: { '200': { description: 'Array of destinations' } },
        },
        post: {
          tags: ['Destinations'],
          summary: 'Create SSRF-validated destination endpoint',
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { $ref: '#/components/schemas/CreateDestinationRequest' } } },
          },
          responses: { '201': { description: 'Created destination' } },
        },
      },
      '/v1/destinations/{id}/test': {
        post: {
          tags: ['Destinations'],
          summary: 'Send live signed endpoint.ping test delivery',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { '200': { description: 'Live ping latency, status code, and response preview' } },
        },
      },
      '/v1/destinations/{id}/rotate-secret': {
        post: {
          tags: ['Destinations'],
          summary: 'Zero-downtime signing secret rotation',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { '200': { description: 'Returns new secret once; retains previousSecretRef for X-Zyvan-Signature-Previous' } },
        },
      },
      '/v1/destinations/{id}/pause': {
        post: {
          tags: ['Destinations'],
          summary: 'Pause deliveries to destination',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { '200': { description: 'Paused destination' } },
        },
      },
      '/v1/destinations/{id}/resume': {
        post: {
          tags: ['Destinations'],
          summary: 'Resume deliveries to destination',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { '200': { description: 'Resumed destination' } },
        },
      },
      '/v1/events': {
        get: {
          tags: ['Events'],
          summary: 'List ingested events with cursor pagination & delivery summaries',
          responses: { '200': { description: 'Paginated event summaries' } },
        },
        post: {
          tags: ['Events'],
          summary: 'Ingest event with idempotency guarantee and fan-out',
          parameters: [
            { name: 'Idempotency-Key', in: 'header', required: false, schema: { type: 'string' } },
          ],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { $ref: '#/components/schemas/CreateEventRequest' } } },
          },
          responses: {
            '202': { description: 'Accepted for asynchronous delivery' },
            '200': { description: 'Idempotent duplicate returned' },
          },
        },
      },
      '/v1/events/{id}': {
        get: {
          tags: ['Events'],
          summary: 'Inspect event payload, deliveries, and per-attempt timeline',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { '200': { description: 'Detailed event timeline' } },
        },
      },
      '/v1/events/{id}/replay': {
        post: {
          tags: ['Events'],
          summary: 'Replay deliveries for an event',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { '202': { description: 'Replay accepted' } },
        },
      },
      '/v1/destinations/{destinationId}/deliveries': {
        get: {
          tags: ['Deliveries'],
          summary: 'List deliveries for a destination',
          parameters: [{ name: 'destinationId', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { '200': { description: 'Paginated delivery records' } },
        },
      },
      '/v1/dead-letters': {
        get: {
          tags: ['Dead Letters'],
          summary: 'List dead-letter items with status & reason filtering',
          responses: { '200': { description: 'Paginated DLQ entries' } },
        },
      },
      '/v1/dead-letters/summary': {
        get: {
          tags: ['Dead Letters'],
          summary: 'Aggregated DLQ operational summary counts',
          responses: { '200': { description: 'DLQ breakdown by status, reason, and top destinations' } },
        },
      },
      '/v1/dead-letters/{id}/replay': {
        post: {
          tags: ['Dead Letters'],
          summary: 'Safely replay a dead letter (requires Idempotency-Key header)',
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
            { name: 'Idempotency-Key', in: 'header', required: true, schema: { type: 'string' } },
          ],
          responses: { '202': { description: 'Replay created' } },
        },
      },
      '/v1/dead-letters/replay-bulk': {
        post: {
          tags: ['Dead Letters'],
          summary: 'Bulk replay open dead letters by ids or filter (max 100, requires Idempotency-Key)',
          parameters: [
            { name: 'Idempotency-Key', in: 'header', required: true, schema: { type: 'string' } },
          ],
          responses: { '202': { description: 'Replay batch accepted' } },
        },
      },
      '/v1/dead-letters/dismiss-bulk': {
        post: {
          tags: ['Dead Letters'],
          summary: 'Bulk dismiss open dead letters by ids or filter (max 100)',
          responses: { '200': { description: 'Dismissal summary' } },
        },
      },
      '/v1/dead-letters/resolve-bulk': {
        post: {
          tags: ['Dead Letters'],
          summary: 'Bulk resolve open dead letters by ids or filter (max 100)',
          responses: { '200': { description: 'Resolution summary' } },
        },
      },
      '/v1/dead-letters/{id}/dismiss': {
        post: {
          tags: ['Dead Letters'],
          summary: 'Dismiss an open dead letter',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { '200': { description: 'Dismissed' } },
        },
      },
      '/v1/dead-letters/{id}/resolve': {
        post: {
          tags: ['Dead Letters'],
          summary: 'Resolve an open dead letter with an operational note',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { '200': { description: 'Resolved' } },
        },
      },
      '/v1/usage': {
        get: {
          tags: ['Usage & Audit'],
          summary: 'Get delivery KPIs, SQL time-series buckets, and p50/p95/p99 latency percentiles',
          parameters: [
            { name: 'interval', in: 'query', schema: { type: 'string', enum: ['hour', 'day'] } },
          ],
          responses: { '200': { description: 'Aggregated analytics' } },
        },
      },
      '/v1/audit-logs': {
        get: {
          tags: ['Usage & Audit'],
          summary: 'List organization security audit logs',
          responses: { '200': { description: 'Paginated audit log entries' } },
        },
      },
      '/v1/billing/plans': {
        get: {
          tags: ['Billing'],
          summary: 'Public plan limits & pricing matrix',
          security: [],
          responses: { '200': { description: 'Available plans' } },
        },
      },
      '/v1/sandbox/inboxes': {
        post: {
          tags: ['Sandbox'],
          summary: 'Create ephemeral webhook receiver inbox for testing signatures & retries',
          security: [],
          responses: { '201': { description: 'Created ephemeral inbox with receiverUrl' } },
        },
      },
      '/v1/sandbox/inboxes/{token}': {
        get: {
          tags: ['Sandbox'],
          summary: 'Inspect requests captured by ephemeral sandbox inbox',
          security: [],
          parameters: [{ name: 'token', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { '200': { description: 'Inbox config and received HTTP requests' } },
        },
        patch: {
          tags: ['Sandbox'],
          summary: 'Update sandbox inbox simulated HTTP status, delay, or body',
          security: [],
          parameters: [{ name: 'token', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { '200': { description: 'Updated inbox config' } },
        },
      },
      '/v1/sandbox/inboxes/{token}/requests': {
        delete: {
          tags: ['Sandbox'],
          summary: 'Clear captured requests in a sandbox inbox',
          security: [],
          parameters: [{ name: 'token', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { '200': { description: 'Requests cleared' } },
        },
      },
    },
  };
}
