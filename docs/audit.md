# Zyvan — Codebase Audit, SaaS Completion Action Plan & Real-World Testing Blueprint

> **Goal:** Turn Zyvan from a strong portfolio prototype (with half-migrated schemas, mocked UI fallbacks, and fragmented docs) into a verifiable, end-to-end **real SaaS product** with real multi-tenancy, billing, observability, clean developer documentation, and developer tooling.

---

## 1. Current Codebase Audit (Verified Baseline)

### 1.1 Automated Checks Run Today

| Package / App | Test Suite | Result | TypeScript (`tsc`) | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `@zyvan/crypto` | `vitest run` | **13 / 13 passed** | Pass | AES-256-GCM, HMAC-SHA256, API key hashing, SSRF |
| `@zyvan/auth` | `vitest run` | **10 / 10 passed** | **Fail (2 errors)** | `src/__tests__/auth.test.ts` lines 56–57 pass `undefined`/`null` to `string` |
| `@zyvan/sdk` | `vitest run` | **183 / 183 passed** | Pass | Transport, retries, webhook verifier, resources |
| `@zyvan/api` | `vitest run` | **126 / 126 passed** | **Fail (13 errors)** | Tests use mocked DB/MQ/Redis; `tsc` fails in `rate-limit.ts` & `pipeline-acceptance.test.ts` |
| `@zyvan/worker` | `vitest run` | **50 / 50 passed** | Pass | State machine, SSRF, concurrency, rate limit, retries |
| `@zyvan/docs` | `vitest run` | **45 / 45 passed** | Pass | Contract/link checks across 39 MDX files |
| `apps/web` (`web`) | *No test suite* | — | Pass (`tsc --noEmit`) | `next.config.ts` sets `ignoreBuildErrors: true` |
| `@zyvan/types`, `config`, `db`, `logger`, `queue`, `validation` | *No test suite* | — | Pass | All compile cleanly |

> [!WARNING]
> **Tests pass with mocks, not real infrastructure.** For example, `apps/api/src/__tests__/integration/pipeline-acceptance.test.ts` mocks `@zyvan/db` and `rabbitmq`. In addition, `docker` is not currently on your local PATH, and `packages/db/prisma/` contains **no `migrations/` directory** yet.

---

### 1.2 What Is Genuinely Working & Production-Grade

Your backend core architecture is much stronger than typical resume projects:
1. **Transactional Outbox + Reconciler** ([events/service.ts](file:///d:/All%20Projects/Resume%20project/zyvan/apps/api/src/modules/events/service.ts), [outbox-reconciler.ts](file:///d:/All%20Projects/Resume%20project/zyvan/apps/api/src/services/outbox-reconciler.ts)): Commits `Event` + `Delivery` + `OutboxMessage` in one Postgres transaction, publishes via RabbitMQ publisher confirms, and uses `FOR UPDATE SKIP LOCKED` with a 60s lease + 20s heartbeat to recover orphaned jobs.
2. **Worker Delivery Engine** ([delivery-service.ts](file:///d:/All%20Projects/Resume%20project/zyvan/apps/worker/src/services/delivery-service.ts), [http-client.ts](file:///d:/All%20Projects/Resume%20project/zyvan/apps/worker/src/services/http-client.ts)): Atomic DB claim (`processing` + 60s lease), crash-window recovery, DNS-all-record SSRF checks + socket IP pinning + 3-hop redirect re-validation + 4KB response body truncation, Redis sliding-window rate limits, Redis slot-lease concurrency (`SET NX PX` + Lua release), and RabbitMQ TTL+DLX retry tiers (`10s → 1m → 5m → 15m → 1h`).
3. **DLQ Lifecycle & Auditability** ([dlq/service.ts](file:///d:/All%20Projects/Resume%20project/zyvan/apps/api/src/modules/dlq/service.ts), [dlq/repository.ts](file:///d:/All%20Projects/Resume%20project/zyvan/apps/api/src/modules/dlq/repository.ts)): Non-destructive replay (`Replay` + `ReplayBatch` idempotency, new `Delivery` lineage), dismiss/resolve single & bulk, composite cursor pagination, and sanitized `AuditLog`.
4. **TypeScript SDK** ([packages/sdk](file:///d:/All%20Projects/Resume%20project/zyvan/packages/sdk/src/index.ts)): Zero-dependency fetch transport, operation-safe retries (won't retry unkeyed mutations), and timing-safe webhook verification (`webhooks.constructEvent`) with key-rotation array support.

---

### 1.3 What Is Broken, Mocked, or Half-Migrated (Root Causes)

#### A. Broken Tooling, Dockerfiles, Seed & Config
1. **Stale package path `packages/database` & `packages/schemas`**:
   - Root [package.json](file:///d:/All%20Projects/Resume%20project/zyvan/package.json#L20-L25) runs `prisma ... --schema=packages/database/prisma/schema.prisma`, but the directory is `packages/db`.
   - [apps/api/Dockerfile](file:///d:/All%20Projects/Resume%20project/zyvan/apps/api/Dockerfile), [apps/worker/Dockerfile](file:///d:/All%20Projects/Resume%20project/zyvan/apps/worker/Dockerfile), and [apps/web/Dockerfile](file:///d:/All%20Projects/Resume%20project/zyvan/apps/web/Dockerfile) all reference non-existent `packages/database` and `packages/schemas`, and omit `@zyvan/auth`, `@zyvan/config`, `@zyvan/logger`, `@zyvan/queue`, `@zyvan/types`, `@zyvan/validation`. Production Docker builds fail right now.
   - Both `package-lock.json` and `pnpm-lock.yaml` exist, while root scripts use `npm --workspace=...` and internal packages use `"workspace:*"` (which requires `pnpm`).
2. **Broken Database Seed** ([seed.ts](file:///d:/All%20Projects/Resume%20project/zyvan/packages/db/prisma/seed.ts)): Written for an older schema (`prisma.tenant`, `Project.ownerId`, `User.passwordHash`, `Destination.tenantId`, free-text `DeadLetter.reason`). It fails completely against [schema.prisma](file:///d:/All%20Projects/Resume%20project/zyvan/packages/db/prisma/schema.prisma).
3. **`JWT_SECRET` vs Better Auth Config Mismatch**:
   - [apps/api/src/config/index.ts](file:///d:/All%20Projects/Resume%20project/zyvan/apps/api/src/config/index.ts#L37-L50) throws at startup if `JWT_SECRET` is missing, yet [.env.example](file:///d:/All%20Projects/Resume%20project/zyvan/.env.example) does **not** contain `JWT_SECRET` (it uses `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `CLIENT_ORIGIN`).
   - [docker-compose.prod.yml](file:///d:/All%20Projects/Resume%20project/zyvan/docker-compose.prod.yml#L73-L82) passes `JWT_SECRET` to `api` but omits `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, and `CLIENT_ORIGIN`.

#### B. Runtime & TypeScript Bugs in API
1. **Identity Rate Limiter Bug** ([rate-limit.ts](file:///d:/All%20Projects/Resume%20project/zyvan/apps/api/src/middleware/rate-limit.ts#L219-L221)): Checks `if (auth?.type === 'apiKey')`, but [guards.ts](file:///d:/All%20Projects/Resume%20project/zyvan/apps/api/src/auth/guards.ts#L62) sets `type: 'api_key'`. API keys never get per-key rate-limit buckets, and `tsc` errors out here.
2. **Fake Destination Test Endpoint** ([destinations/controller.ts](file:///d:/All%20Projects/Resume%20project/zyvan/apps/api/src/modules/destinations/controller.ts#L216-L240)): `POST /v1/destinations/:id/test` performs no HTTP call or SSRF check—it just returns `{ success: true, message: 'Test ping dispatched...' }`.
3. **Events List Missing Deliveries** ([events/repository.ts](file:///d:/All%20Projects/Resume%20project/zyvan/apps/api/src/modules/events/repository.ts#L183-L188)): `GET /v1/events` returns `Event` rows without `deliveries`/`attempts`, while the dashboard expects `deliveries` to render attempt counts and inspect timelines.
4. **Unused `tenant_id` / `/v1/tenants` Alias**: `CreateEventSchema` ([packages/validation/src/index.ts](file:///d:/All%20Projects/Resume%20project/zyvan/packages/validation/src/index.ts#L163-L169)) still requires `tenant_id`, and [events/controller.ts](file:///d:/All%20Projects/Resume%20project/zyvan/apps/api/src/modules/events/controller.ts#L26) defaults it to `'default'`, then drops it. Meanwhile `/v1/tenants` ([tenants/routes.ts](file:///d:/All%20Projects/Resume%20project/zyvan/apps/api/src/modules/tenants/routes.ts)) is just an alias for `/v1/organizations`, not customer-level sub-tenants.
5. **Prometheus Metrics Never Incremented** ([metrics.ts](file:///d:/All%20Projects/Resume%20project/zyvan/apps/api/src/lib/metrics.ts)): `webhookDeliveryDuration`, `deliveryAttemptsTotal`, `eventIngestionTotal`, `retryScheduledTotal`, `deadLettersTotal`, and `outboxDepthGauge` are defined, but only `metricsMiddleware` (`apiHttpDuration`, `apiErrorsTotal`) is wired—delivery pipeline metrics stay `0`.

#### C. Frontend Mock Fallbacks & Broken Auth/UI Flows (`apps/web`)
1. **Empty Real Accounts Show Fake Seed Data** ([api-client.ts](file:///d:/All%20Projects/Resume%20project/zyvan/apps/web/src/lib/api-client.ts#L724-L1096)): `getEvents()`, `getDestinations()`, `getApiKeys()`, and `getDeadLetters()` check `if (rawList.length > 0)`—so if a real user has `0` items or an API error occurs, it silently serves `SEED_EVENTS`, `SEED_DESTINATIONS`, `SEED_API_KEYS`, and `SEED_DEAD_LETTERS` from `localStorage`.
2. **Fake Charts & Simulators**:
   - Overview charts ([delivery-chart.tsx](file:///d:/All%20Projects/Resume%20project/zyvan/apps/web/src/components/dashboard/delivery-chart.tsx), [latency-chart.tsx](file:///d:/All%20Projects/Resume%20project/zyvan/apps/web/src/components/dashboard/latency-chart.tsx)) read `getThroughputData()` / `getLatencyMetrics()`, which generate `Math.random()`/`Math.sin()` values and never call `/v1/usage`.
   - [dashboard/simulator/page.tsx](file:///d:/All%20Projects/Resume%20project/zyvan/apps/web/src/app/dashboard/simulator/page.tsx#L68-L78) prints hardcoded `"Returned 200 OK (138ms)"` after `setTimeout(700)` regardless of actual worker outcome.
   - [destinations/page.tsx](file:///d:/All%20Projects/Resume%20project/zyvan/apps/web/src/app/dashboard/destinations/page.tsx#L67-L90) "Send Test Ping" calls `sendEvent` instead of `POST /v1/destinations/:id/test` and shows `"Verified 200 OK!"` immediately without verifying HTTP delivery.
3. **Auth & Multi-Org/Project Bugs**:
   - [login/page.tsx](file:///d:/All%20Projects/Resume%20project/zyvan/apps/web/src/app/login/page.tsx#L60-L66) `handleQuickDemo` calls `loginWithEmail(...)` instead of `loginWithDemo()` (and has no `try/catch`).
   - [auth-context.tsx](file:///d:/All%20Projects/Resume%20project/zyvan/apps/web/src/lib/auth-context.tsx#L46-L66) initializes with fake `DEFAULT_ORG` (`org_default`) and `DEFAULT_PROJECT` (`0198fa72-...`), and `switchOrganization()` does not reload the org's real projects—so requests send a non-existent `X-Project-Id`.
   - Dual auth systems (`/api/auth/*` Better Auth vs `/v1/auth/*` custom JWT) + `auth-client.ts` pointing at `NEXT_PUBLIC_API_URL` directly create cookie/CORS/proxy friction in production (`docker-compose.prod.yml` sets `NEXT_PUBLIC_API_URL=/api/proxy`).
4. **Contract Drift Between Web/SDK & API**:
   - `api-client.ts` `createDestination` sends `rate_limit` (snake_case), while [CreateDestinationSchema](file:///d:/All%20Projects/Resume%20project/zyvan/packages/validation/src/index.ts#L142-L148) expects `rateLimit` (camelCase); UI collects destination `name`, which doesn't exist in `Destination` schema.
   - `dlq/page.tsx` reads `d.delivery?.destination?.url`, while `dlq/service.ts` returns `d.destination.url`, and replays via `/v1/events/:eventId/replay` instead of `/v1/dead-letters/:id/replay` (leaving `DeadLetter.status` untouched). Also DLQ UI lacks `dismiss`, `resolve`, bulk triage, and summary KPIs even though the API & SDK already implement them.
   - [packages/sdk/src/resources/types.ts](file:///d:/All%20Projects/Resume%20project/zyvan/packages/sdk/src/resources/types.ts#L108-L146) defines `RetryPolicy` (`maxRetries`, `backoffRate`) and `RateLimitPolicy` (`{ limit, windowSeconds }`), whereas the API expects `{ maxAttempts, baseDelay, maxDelay }` and `rateLimit: number`. `EventDeliverySummary` expects `attemptNumber`/`durationMs` whereas API returns `attemptNo`/`latencyMs`.
5. **Missing SaaS Essentials**:
   - Pricing CTA buttons ([pricing.tsx](file:///d:/All%20Projects/Resume%20project/zyvan/apps/web/src/components/pricing.tsx)) do nothing; no Stripe billing, quota enforcement, or plan gating.
   - No Team/Member management UI, no Invitation email/accept flow, no Audit Log viewer, no Password Reset, no Project switcher/creation UI.

#### D. Documentation & Developer Tooling Fragmentation (3 Divergent Copies)
1. **`docs/`** (repo root markdown): Outdated `Tenants` schema and Fastify/old package names.
2. **`apps/web/src/app/docs` + `apps/web/content/docs/`**: 37 MDX files + an unused 1,061-line static file ([docs-content.ts](file:///d:/All%20Projects/Resume%20project/zyvan/apps/web/src/lib/docs-content.ts)) + a **fake `setTimeout` `ApiPlayground.tsx`** ([apps/web/src/components/docs/mdx/ApiPlayground.tsx](file:///d:/All%20Projects/Resume%20project/zyvan/apps/web/src/components/docs/mdx/ApiPlayground.tsx)).
3. **`apps/docs/`**: 39 MDX files + a real proxied [ApiPlayground.tsx](file:///d:/All%20Projects/Resume%20project/zyvan/apps/docs/src/components/mdx/ApiPlayground.tsx), **but** contains drifted examples (`zyv_live_` instead of `zyvan_live_`, `zyvan.events.create` / `zyvan.deliveries.listAttempts` / `zyvan.deadLetters.bulkReplay` / `ZyvanAuthenticationError` which don't match `@zyvan/sdk`, and `tenant_id` described as a separate customer entity).

---

## 2. Action Plan to Make Zyvan a Real SaaS Company

### Phase 0 — Stabilize Build, Config, Schema & Stop Faking Data (Week 1)
*Objective: Every existing feature works end-to-end against real Postgres, Redis, and RabbitMQ with zero mock fallbacks.*

1. **Standardize Monorepo Tooling & Fix Builds**:
   - Standardize on **pnpm** everywhere: remove `package-lock.json`, update root [package.json](file:///d:/All%20Projects/Resume%20project/zyvan/package.json) scripts to use `pnpm --filter @zyvan/db ...` and `pnpm -r ...`.
   - Create initial Prisma migration (`packages/db/prisma/migrations/...`) via `prisma migrate dev --name init` instead of relying on `db push`.
   - Fix `tsc` errors in `packages/auth/src/__tests__/auth.test.ts`, `apps/api/src/middleware/rate-limit.ts` (`auth?.type === 'api_key'`), and `apps/api/src/__tests__/integration/pipeline-acceptance.test.ts` (move cross-package worker integration tests to a root `tests/` Vitest workspace or test against compiled `@zyvan/*` packages).
   - Remove `ignoreBuildErrors: true` from [apps/web/next.config.ts](file:///d:/All%20Projects/Resume%20project/zyvan/apps/web/next.config.ts).
   - Rewrite `apps/api/Dockerfile`, `apps/worker/Dockerfile`, `apps/web/Dockerfile` (and add `apps/docs/Dockerfile`) using `pnpm deploy` / `turbo prune` so production containers build cleanly.
2. **Unify Auth & Config**:
   - Remove `JWT_SECRET` dependency from [apps/api/src/config/index.ts](file:///d:/All%20Projects/Resume%20project/zyvan/apps/api/src/config/index.ts) (use `@zyvan/config` `getEnv()` as the single source of truth for `BETTER_AUTH_SECRET`, `API_KEY_PEPPER`, `ENCRYPTION_KEY`).
   - Standardize interactive auth on **Better Auth** cookies (proxied cleanly through Next.js `/api/proxy/api/auth/*` or same-site subdomain `.zyvan.dev`) and keep `/v1/auth/demo` creating/logging into a real Better Auth session cookie rather than an unsigned `localStorage` fallback.
   - Fix `handleQuickDemo` in `apps/web/src/app/login/page.tsx` to call `loginWithDemo()` with proper error states.
   - Rewrite [packages/db/prisma/seed.ts](file:///d:/All%20Projects/Resume%20project/zyvan/packages/db/prisma/seed.ts) to create real `User`, `Account` (credential), `Organization`, `Member`, `Project`, `ApiKey`, `Destination`, `Event`, `Delivery`, `Attempt`, and `DeadLetter` records matching `schema.prisma`.
3. **Remove All Frontend Mock Fallbacks & Fix Real Flows**:
   - Remove `SEED_*` fallbacks and `localStorage` fake state from [apps/web/src/lib/api-client.ts](file:///d:/All%20Projects/Resume%20project/zyvan/apps/web/src/lib/api-client.ts). Show clean empty states + API error banners when requests fail or return `[]`.
   - Remove hardcoded `DEFAULT_ORG`/`DEFAULT_PROJECT` from `auth-context.tsx`; fetch real `/v1/organizations` and `/v1/projects` after login, and reload projects whenever `switchOrganization()` runs.
   - Make `POST /v1/destinations/:id/test` in `apps/api` perform a real SSRF-validated, HMAC-signed HTTP POST probe (with a 5s timeout) and return `{ success, statusCode, latencyMs, responseSnippet, error }`—and wire the dashboard "Send Test Ping" button directly to it.
   - Wire `apps/web/src/app/dashboard/simulator/page.tsx` to poll `GET /v1/events/:id` every 500ms (or stream via SSE) so the terminal displays **real** DB + RabbitMQ + Worker delivery attempts, actual HTTP status codes, and actual latencies.
   - Extend `GET /v1/usage` to return real PostgreSQL time-series buckets (`date_trunc('hour'|'day')`) and latency percentiles (`PERCENTILE_CONT(0.50/0.95/0.99)`), and wire `DeliveryChart` & `LatencyChart` to it.
4. **Fix Schema & Contract Alignment**:
   - Add `name` (optional display label) and `eventTypes String[] @default([])` to `Destination` in `schema.prisma` so users can subscribe destinations to specific events (`invoice.*`, `order.completed`)—and enforce event-type matching in `events/service.ts`!
   - Decide on **Customer Tenants** (see Section 4, Open Decision #1): either add a real `CustomerTenant` model (`projectId`, `externalId`, `rateLimit`, `concurrencyLimit`) or remove `tenant_id` & `/v1/tenants` and document `Organization → Project` cleanly.
   - Align `packages/sdk/src/resources/types.ts` (`RetryPolicy`, `RateLimitPolicy`, `EventDeliverySummary`) and `apps/api` (`events/repository.ts` list projections + `dlq` UI calling `/v1/dead-letters/:id/replay`).

---

### Phase 1 — Core Multi-Tenant SaaS Product Features (Week 2)
*Objective: Everything a real SaaS engineering team needs in the console.*

1. **Complete Console & RBAC Experience (`apps/web/src/app/dashboard`)**:
   - **Project Switcher & CRUD**: Create projects (`Production`, `Staging`), disable/enable projects, switch active project in sidebar.
   - **Team & Invitations UI**: List members, invite by email (`POST /v1/organizations/:id/invitations`), send real invitation email with token link (`/accept-invite?token=...`), change roles (`owner`, `admin`, `member`, `viewer`), remove members.
   - **Audit Log Viewer**: Expose `GET /v1/organizations/:id/audit-logs` (paginated, filterable by action/actor/date) in Settings -> Security & Audit Logs.
   - **Full DLQ Triage Console**: Expose `GET /v1/dead-letters/summary` KPIs, filters (reason, destination, date range), bulk selection checkboxes, `Replay Selected` (`replay-bulk`), `Dismiss` (`dismiss` / `dismiss-bulk`), `Resolve` with note (`resolve` / `resolve-bulk`), and full attempt response/error drawer.
   - **Destination Management**: Pause/Resume toggle, edit URL/rate-limit/retry-policy/subscribed event types, rotate signing secret with **zero-downtime dual-secret window** (`secretRef` + `previousSecretRef` + `secretRotatedAt`, signing with current and/or supporting verification for 24h), and view destination-level delivery logs.
2. **Real Auth Lifecycle**:
   - Enable email verification & password reset ("Forgot password?") in Better Auth using transactional email (Resend or Postmark, with Mailpit in local dev).
   - Add Next.js `middleware.ts` to protect `/dashboard/*` cleanly and handle onboarding when a user signs up via Google/GitHub OAuth (auto-create default Org + Project on first OAuth sign-in via Better Auth `databaseHooks.user.create.after`).

---

### Phase 2 — Real SaaS Monetization, Quotas & Reliability Guardrails (Weeks 3–4)
*Objective: Real billing, usage limits, and production webhook safety controls.*

1. **Billing & Subscription Engine (Stripe)**:
   - Add `BillingSubscription` / `Organization` billing fields (`stripeCustomerId`, `stripeSubscriptionId`, `plan`: `developer | scale | enterprise`, `billingCycle`, `currentPeriodStart/End`).
   - Implement `POST /v1/billing/checkout`, `POST /v1/billing/portal`, and `POST /v1/webhooks/stripe` (with Stripe signature verification & idempotency).
   - Wire [pricing.tsx](file:///d:/All%20Projects/Resume%20project/zyvan/apps/web/src/components/pricing.tsx) CTAs to `/signup?plan=scale` or `/dashboard/settings/billing`.
2. **Plan Quotas & Usage Metering**:
   - Track monthly deliveries per organization in Redis (`INCRBY` + periodic sync to Postgres `UsageRollup` table).
   - Enforce plan limits before ingestion/destination creation:
     - *Developer (Free)*: 100k deliveries/mo, max 10 destinations, max 3 retry attempts, 7-day retention.
     - *Scale (\$49/mo)*: 2.5M deliveries/mo, unlimited destinations, configurable retries, 30-day retention.
   - Return `402` / `429` (`quota_exceeded`) with upgrade guidance when hard-capped, and send 80% / 100% quota warning emails/notifications.
3. **Production Reliability Guardrails**:
   - **Destination Circuit Breaker**: Track consecutive failures per destination in Redis; auto-pause (`active = false`, `disabledReason = 'circuit_open'`) or degrade after e.g. 100 consecutive failures over 15 minutes and notify org admins via email / system webhook.
   - **Data Retention Worker**: Scheduled cron/worker job pruning `events` / `attempts` older than plan retention window (7d / 30d / custom).
   - **Inbound Webhook Payload Limits & Event Filtering**: Enforce body size limit per plan (e.g., 256KB) and wildcard routing (`eventTypes: ['invoice.*']`).

---

### Phase 3 — Clean Unified Docs & Real Developer Tools (Weeks 4–5)
*Objective: Eliminate the 3-way docs drift and ship developer tools on par with Svix / Resend / Stripe.*

*(Full architectural blueprint in **Section 4** below.)*

---

### Phase 4 — Production Observability, Security & CI/CD (Week 6)
*Objective: Prove reliability with real telemetry, real integration tests, and automated CI.*

1. **Real Worker & API Observability**:
   - Wire Prometheus metrics (`webhookDeliveryDuration`, `deliveryAttemptsTotal`, `retryScheduledTotal`, `deadLettersTotal`, `outboxDepthGauge`) in both API and Worker (expose worker `/metrics` on `:4001`).
   - Add a pre-configured `infra/monitoring/prometheus.yml` + Grafana dashboard JSON (ingestion p95, delivery success rate, retry queue depth, outbox lag, DLQ inflow).
2. **Real-Infrastructure Test Suite (No Mocks for Reliability Tests)**:
   - Add Vitest integration tests backed by real Postgres, Redis, and RabbitMQ (Docker / Testcontainers) verifying:
     - Concurrent `POST /v1/events` with identical `Idempotency-Key` yields exactly 1 Event + 1 Delivery.
     - Outbox crash recovery: insert unconfirmed `OutboxMessage`, verify `OutboxReconciler` publishes & deletes it.
     - Worker crash / redelivery lease recovery and DLQ transition on 404 vs retry tiers on 500/timeout.
     - Cross-org BOLA/IDOR tests via real HTTP requests (`Org A` key cannot read/replay `Org B` events/DLQ).
3. **GitHub Actions CI**:
   - Lint → Typecheck (`tsc --noEmit` across ALL workspaces) → Unit & SDK Tests → Real Postgres/Redis/RabbitMQ Service Container Integration Tests → Docker image build verification.

---

## 3. Clean Real Docs & Developer Tools Blueprint

### 3.1 Consolidate Docs to One Single Source of Truth

Right now you maintain **3 separate docs copies** (`docs/`, `apps/web/content/docs`, `apps/docs/content`) plus `apps/web/src/lib/docs-content.ts`. Pick **one** architecture:

- **Recommended SaaS Setup (`docs.zyvan.dev` via `apps/docs`):**
  1. Delete the duplicate `apps/web/content/docs/`, `apps/web/src/app/docs/`, `apps/web/src/components/docs/`, and `apps/web/src/lib/docs-content.ts`.
  2. Have `apps/web` Navbar/Dashboard "Documentation" link to `process.env.NEXT_PUBLIC_DOCS_URL` (`http://localhost:3001` locally, `https://docs.zyvan.dev` in production)—or configure Next.js `rewrites` in `apps/web/next.config.ts` so `/docs/:path*` transparently proxies to `apps/docs` on the same domain.
  3. Archive root `docs/*.md` into `docs/architecture-notes/` (internal ADRs/ER diagrams) so external developer docs live solely in `apps/docs/content/`.

### 3.2 Fix Every Documentation-to-Code Drift

Update `apps/docs/content/` and `apps/docs/src/__tests__/docs-contracts.test.ts` so every code snippet actually runs against your real API and SDK:
- Replace all `zyv_live_` examples with `zyvan_live_` (matching `@zyvan/crypto` `generateApiKey()`).
- Align SDK docs (`sdks/typescript-node.mdx`) with actual exports in `packages/sdk/src/index.ts`:
  - `zyvan.events.send(...)`, `zyvan.deliveries.list(destId)`, `zyvan.deadLetters.replayBulk(...)`, `AuthenticationError`, `RateLimitError`, `ConflictError` (remove non-existent `zyvan.events.create`, `zyvan.deliveries.listAttempts`, `zyvan.deadLetters.bulkReplay`, `ZyvanAuthenticationError`).
- Align API Reference MDX with real Express routes, error envelopes (`{ code, message, request_id, details }`), and lowercase status enums (`queued`, `processing`, `delivering`, `retrying`, `delivered`, `failed`, `open`, `resolved`, `dismissed`).
- Replace hardcoded `https://app.zyvan.dev` / `https://api.zyvan.dev` in `apps/docs/src/lib/constants.ts` with environment-configured URLs (`NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_API_URL`) so local dev links never jump to a non-existent domain.
- Upgrade `docs-contracts.test.ts` to validate against a **generated OpenAPI 3.1 JSON spec** (every documented `<EndpointBadge method path />` must exist in `openapi.json`, and every `@zyvan/sdk` code snippet identifier must exist in `packages/sdk/src/index.ts`).

### 3.3 High-Impact Developer Tools to Build

These developer tools turn Zyvan from "a webhook API" into a real developer platform (and look extraordinary in demos and interviews):

1. **Auto-Generated OpenAPI 3.1 Spec + Interactive API Explorer**:
   - Generate `openapi.json` directly from `@zyvan/validation` Zod schemas (`@asteasolutions/zod-to-openapi`) served at `GET /openapi.json` on the API.
   - Upgrade `apps/docs` `ApiPlayground.tsx` to read `openapi.json` dynamically so developers can test **every** endpoint (events, destinations, test ping, DLQ replay/dismiss/resolve, usage) with request/response schema validation and one-click cURL/TS/Python snippet generation.
2. **Built-In Webhook Inbox / Ephemeral Test Receiver (`/tools/inbox` or Dashboard "Test Endpoint")**:
   - Like Webhook.site built directly into Zyvan: one click creates an ephemeral destination URL (`https://api.zyvan.dev/v1/sandbox/inboxes/:token`) that logs incoming headers (`X-Zyvan-Signature`, `X-Zyvan-Timestamp`, `X-Zyvan-Delivery-Id`), verifies the HMAC signature live in the browser/server, and lets developers toggle response behavior (`200 OK`, `500 Error`, `404 Not Found`, `Timeout 20s`) to test retries & DLQ **without running ngrok or an external receiver**.
   - *(Note: exempt only the controlled internal sandbox inbox or run it as a separate micro-receiver container outside the API SSRF blocklist so SSRF protection stays 100% strict in production.)*
3. **Interactive HMAC Signature Verifier & Payload Debugger (in Docs)**:
   - A client-side tool in `apps/docs` (`/tools/signature-verifier`) where developers paste raw payload, `X-Zyvan-Timestamp`, `X-Zyvan-Signature`, and signing secret to inspect byte-for-byte canonical input `${ts}.${rawBody}`, clock skew, and exact constant-time verification result.
4. **Zyvan CLI (`packages/cli` — `zyvan`)**:
   - `zyvan login` (API key or device auth flow)
   - `zyvan trigger invoice.paid --data '{...}'` (send test events)
   - `zyvan listen --forward-to http://localhost:3000/api/webhooks` (connects via WebSocket/SSE to Zyvan's dev tunnel endpoint so local developers receive real signed Zyvan webhooks on `localhost` without exposing ports—just like `stripe listen`)
   - `zyvan dlq list` / `zyvan dlq replay <id>`
5. **Public System Status & Changelog (`status.zyvan.dev` or `/status` + `/changelog` in `apps/docs`)**:
   - Live status page backed by `/ready` + Prometheus uptime metrics, plus versioned API/SDK changelog.

---

## 4. Real-World Implementation, Build, Testing & Deployment Plan

### 4.1 Step-by-Step Local Real-World Build & Verification (No Mocks)

#### Step 1: Install Infrastructure Locally (Docker Desktop or Native Services)
Install Docker Desktop for Windows (currently missing from PATH), then boot the real dependencies:
```bash
docker compose up -d
# Verifies: PostgreSQL (:5432), Redis (:6379), RabbitMQ (:5672 + UI :15672)
docker compose ps
```

#### Step 2: Configure Environment & Initialize Database
1. Copy `.env.example` → `.env` and set strong local secrets:
   - `API_KEY_PEPPER` (64 hex chars)
   - `ENCRYPTION_KEY` (64 hex chars / 32 bytes for AES-256-GCM)
   - `BETTER_AUTH_SECRET` (32+ random chars)
   - Keep `NODE_ENV=development` (note: `packages/crypto/src/ssrf.ts` requires HTTPS unless `NODE_ENV=development`, and `apps/worker/src/services/ssrf-validator.ts` ALWAYS blocks `localhost` & `127.0.0.1`!).
2. Run migrations & fixed seed:
   ```bash
   pnpm --filter @zyvan/db generate
   pnpm --filter @zyvan/db migrate
   pnpm --filter @zyvan/db seed
   ```

#### Step 3: Start All 4 Services in Parallel
```bash
pnpm --filter @zyvan/api dev     # Express API on :4000
pnpm --filter @zyvan/worker dev  # RabbitMQ consumer worker
pnpm --filter web dev            # Next.js SaaS Console on :3000
pnpm --filter @zyvan/docs dev    # Docs Portal on :3001
```
Verify readiness: `curl http://localhost:4000/ready` must return `{"status":"ready","database":"ok","redis":"ok","rabbitmq":"ok"}`.

---

### 4.2 Real-World End-to-End Verification Matrix (How to Prove Every Claim)

Because `ssrf-validator.ts` intentionally blocks `127.0.0.1` and private LAN IPs, test real webhook delivery using either:
- **Option A (Recommended):** A real public HTTPS echo/chaos receiver (e.g., a tiny Cloudflare Worker / Vercel serverless route / Railway test receiver that returns `200`, `500`, `404`, or delays `20s` based on query param `?mode=500`, and logs/verifies `X-Zyvan-Signature` using `@zyvan/sdk`!).
- **Option B:** An ngrok / Cloudflare Tunnel (`cloudflared tunnel --url http://localhost:5050`) pointing to a local Express webhook receiver script (`scripts/test-receiver.ts`).

Run these **8 real-world verification tests** against live Postgres + Redis + RabbitMQ + Worker:

| # | Test Scenario | How to Execute | Expected Real-World Proof |
| :--- | :--- | :--- | :--- |
| **1** | **Happy Path + HMAC Verification** | Register public receiver URL with secret; `POST /v1/events` | API returns `202` in `<20ms`; Worker logs `Attempt #1: success (200)`; receiver validates `webhooks.constructEvent()` returns `true`; Postgres `events.status = 'delivered'`. |
| **2** | **Idempotency Under Concurrency** | Fire 10 simultaneous `POST /v1/events` with identical `Idempotency-Key` | 1 response `202 (duplicate: false)`, 9 responses `200 (duplicate: true)`; exactly 1 `Event` and 1 `Delivery` in Postgres; receiver receives exactly 1 webhook. |
| **3** | **Retry Tiers + Recovery** | Point receiver at `?mode=500` for 20s, then switch to `?mode=200` | Attempt #1 fails `500` → RabbitMQ `zyvan.delivery.retry.10s` (`delivery.status = 'retrying'`) → after 10s Attempt #2 succeeds `200`; `attempts` table shows **both** immutable Attempt #1 (`500`) and Attempt #2 (`200`). |
| **4** | **Terminal 4xx → DLQ → Replay** | Point receiver at `?mode=404`; send event; fix to `200`; call `POST /v1/dead-letters/:id/replay` | Attempt #1 (`404`) goes straight to `dead_letters (status='open')` without retry; Replay creates a **new** `Delivery` + `Replay` row, delivers `200`, marks `DeadLetter.status = 'resolved'` while preserving old failed attempt. |
| **5** | **Crash & Outbox Durability** | Stop RabbitMQ (`docker compose stop rabbitmq`), send 5 events, wait 5s, restart RabbitMQ (`docker compose start rabbitmq`) | API returns `202` even with RabbitMQ down (`outbox_messages` retains 5 rows); within ~5s after RabbitMQ restarts, `OutboxReconciler` publishes all 5, removes outbox rows, and Worker delivers all 5. |
| **6** | **Worker Crash Redelivery** | Kill `worker` process (`SIGKILL`) mid-flight during a slow (`5s`) receiver response, restart worker | Unacked RabbitMQ job + expired 60s DB lease allow restarted worker to re-claim and deliver without losing the event. |
| **7** | **SSRF Defense** | Create destination `http://169.254.169.254/latest/meta-data` and `http://127.0.0.1:4000/health` (and test 302 redirect from public URL to `127.0.0.1`) | API rejects direct private/localhost URLs (`400 invalid_request`); Worker blocks redirect hop (`ssrf_blocked` in DLQ) and never touches internal services. |
| **8** | **Load, Rate Limit & Tenant Isolation** | Set destination `rateLimit: 5`; burst 50 events with `autocannon`/`k6`; try reading `Org A` event with `Org B` API key | Redis sliding window throttles & reschedules excess to `retry.10s` without crashing receiver; `Org B` receives `404`/`403`. |

---

### 4.3 Production Cloud Deployment Topology (Real SaaS Hosting)

To run Zyvan live as a real portfolio SaaS with low monthly cost:

| Component | Recommended Host | Domain / Route | Notes |
| :--- | :--- | :--- | :--- |
| **Web Console + Landing** (`apps/web`) | Vercel | `zyvan.dev` / `app.zyvan.dev` | Set `BACKEND_API_URL=https://api.zyvan.dev`; remove `ignoreBuildErrors` |
| **Developer Docs** (`apps/docs`) | Vercel (separate project) | `docs.zyvan.dev` | Set `DOCS_API_BASE_URL=https://api.zyvan.dev` |
| **API + Worker** (`apps/api`, `apps/worker`) | Railway / Fly.io / Render (2 containers) | `api.zyvan.dev` (API public; Worker private) | Run `prisma migrate deploy` as release command before starting API |
| **PostgreSQL** | Neon / Supabase / Railway Postgres | Private internal URL | Automated daily backups; connection pooling |
| **Redis** | Upstash Redis / Railway Redis | TLS (`rediss://`) | Used for rate limits + concurrency slot leases |
| **RabbitMQ** | CloudAMQP (Little Lemur / Tough Tiger) or Railway | `amqps://` | Essential: ensure durable queues + publisher confirms enabled |
| **Transactional Email** | Resend | `noreply@zyvan.dev` | Org invites, email verification, password reset, circuit-breaker alerts |
| **Billing** | Stripe | Checkout + Portal + `/v1/webhooks/stripe` | Metered usage + tier plans |

---

## 5. Key Decisions Needed Before Coding

1. **Sub-Project Customer Tenants (`tenant_id`) vs. Organizations**:
   - Currently `schema.prisma` replaced `Tenant` with `Organization`, while `CreateEventSchema` still asks for `tenant_id` (and ignores it) and docs describe `tenant_id` as *your SaaS customer's ID* (`cust_acme_corp`).
   - **Option A (Recommended for a Webhook-as-a-Service SaaS like Svix):** Add a real `Tenant` (or `EndpointGroup` / `Consumer`) table under `Project` (`@@unique([projectId, externalId])`) so B2B SaaS users can route events to a specific customer (`tenant_id`) with per-customer destinations, rate limits, and concurrency caps.
   - **Option B (Simpler):** Remove `tenant_id` and `/v1/tenants` everywhere and scope destinations purely by `Project` + `eventTypes` subscription filters.
2. **Docs Hosting Topology**:
   - **Option A:** Keep `apps/docs` as standalone `docs.zyvan.dev` (and remove duplicate `apps/web/src/app/docs` + `apps/web/content/docs`), or proxy `/docs` from `apps/web` to `apps/docs`.
   - **Option B:** Merge `apps/docs`'s clean components & real `ApiPlayground` into `apps/web/src/app/docs` and remove `apps/docs` so you deploy 1 Next.js app instead of 2.
