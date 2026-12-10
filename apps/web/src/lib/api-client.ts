// ─────────────────────────────────────────────────────────────
// Zyvan Web — API Client
// Real HTTP client wired directly to Express API v1 endpoints
// via the same-origin Next.js proxy (/api/proxy) for seamless
// Better Auth cookie forwarding and strict tenant isolation.
// ─────────────────────────────────────────────────────────────

export interface SystemHealth {
  api: boolean;
  postgres: boolean;
  rabbitmq: boolean;
  redis: boolean;
  timestamp: string;
  latencyMs: number;
}

export interface ProjectRecord {
  id: string;
  organizationId: string;
  name: string;
  slug?: string | null;
  plan: string;
  status: 'active' | 'disabled';
  createdAt?: string;
}

export interface TenantRecord {
  id: string;
  organizationId: string;
  projectId: string;
  externalId: string;
  name: string;
  concurrencyLimit: number;
  rateLimit: number;
  status: 'active' | 'paused' | 'suspended';
  createdAt: string;
  _count?: {
    destinations: number;
    events: number;
  };
}

export interface WebhookAttempt {
  id: string;
  deliveryId?: string;
  attemptNo: number;
  statusCode: number | null;
  latencyMs: number | null;
  outcome: 'success' | 'failed' | 'timeout' | 'error';
  errorMessage?: string | null;
  startedAt: string;
  endedAt?: string | null;
}

export interface WebhookDelivery {
  id: string;
  eventId?: string;
  destinationId: string;
  destinationName?: string | null;
  destinationUrl?: string;
  destination?: { id: string; url: string; name?: string | null };
  status: 'queued' | 'processing' | 'delivering' | 'retrying' | 'delivered' | 'failed' | 'cancelled';
  attemptCount: number;
  lastStatusCode?: number | null;
  nextRetryAt?: string | null;
  attempts?: WebhookAttempt[];
}

export interface WebhookEvent {
  id: string;
  projectId: string;
  tenantId?: string | null;
  externalTenantId?: string | null;
  eventType: string;
  idempotencyKey: string;
  payload: Record<string, any>;
  headers: Record<string, string>;
  status: 'queued' | 'delivering' | 'retrying' | 'delivered' | 'dead_letter' | 'expired' | 'cancelled';
  createdAt: string;
  deliveries?: WebhookDelivery[];
}

export interface WebhookDestination {
  id: string;
  organizationId: string;
  projectId: string;
  tenantId?: string | null;
  name?: string | null;
  url: string;
  eventTypes: string[];
  secretConfigured: boolean;
  secretRotatedAt?: string | null;
  rateLimit: number;
  concurrencyLimit: number;
  active: boolean;
  disabledReason?: string | null;
  createdAt: string;
  retryPolicy: {
    maxAttempts?: number;
    baseDelay?: number;
    maxDelay?: number;
  };
}

export interface DestinationPingResult {
  success: boolean;
  destinationUrl: string;
  statusCode: number | null;
  latencyMs: number;
  outcome: string;
  responseBody?: string | null;
  error?: string | null;
}

export interface WebhookApiKey {
  id: string;
  name: string;
  keyPrefix: string;
  scopes: string[];
  createdAt: string;
  revokedAt?: string | null;
  lastUsedAt?: string | null;
}

export interface WebhookDeadLetter {
  id: string;
  organizationId: string;
  eventId: string;
  deliveryId: string;
  destinationId: string;
  status: 'open' | 'replaying' | 'resolved' | 'dismissed';
  reason: string;
  errorMessage?: string | null;
  statusCode?: number | null;
  attemptCount: number;
  createdAt: string;
  event?: {
    id: string;
    eventType: string;
    idempotencyKey?: string;
    createdAt: string;
  };
  destination?: {
    id: string;
    url: string;
    name?: string | null;
    active: boolean;
  };
}

export interface DLQSummary {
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

export interface ThroughputPoint {
  timeLabel: string;
  timestamp: string;
  delivered: number;
  retrying: number;
  failed: number;
  total: number;
}

export interface LatencyMetric {
  p50: number;
  p95: number;
  p99: number;
  avg: number;
  history: { time: string; value: number }[];
}

export interface UsageAnalytics {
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
  throughputSeries?: Array<{
    bucket: string;
    delivered: number;
    failed: number;
    retrying: number;
    queued: number;
    total: number;
  }>;
  period: {
    from: string | null;
    to: string | null;
    interval?: 'hour' | 'day';
  };
}

export interface OrganizationInfo {
  id: string;
  name: string;
  slug: string;
  role: string;
  plan?: string;
}

export interface OrganizationMember {
  id: string;
  userId: string;
  role: 'OWNER' | 'ADMIN' | 'MEMBER' | 'VIEWER' | string;
  createdAt: string;
  user: {
    id: string;
    name: string;
    email: string;
    image?: string | null;
  };
}

export interface AuditLogEntry {
  id: string;
  organizationId: string;
  userId?: string | null;
  action: string;
  resourceType: string;
  resourceId?: string | null;
  metadata?: Record<string, unknown> | null;
  createdAt: string;
  user?: {
    id: string;
    name: string;
    email: string;
  } | null;
}

export interface BillingSummary {
  organizationId: string;
  plan: {
    id: 'developer' | 'scale' | 'enterprise';
    name: string;
    description: string;
    priceMonthlyUsd: number | null;
    priceAnnualUsd: number | null;
    monthlyDeliveries: number | null;
    maxDestinations: number | null;
    maxRetries: number;
    retentionDays: number;
    features: string[];
  };
  billingStatus: string;
  stripeConfigured: boolean;
  hasStripeCustomer: boolean;
  periodMonth: string;
  usage: {
    eventsIngested: number;
    deliveriesSent: number;
    deliveriesFailed: number;
    destinationsCount: number;
    monthlyDeliveryLimit: number | null;
    maxDestinationsLimit: number | null;
  };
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
  expiresAt: string;
  requests?: Array<{
    id: string;
    method: string;
    path: string;
    headers: Record<string, string>;
    body: string;
    signatureHeader?: string | null;
    timestampHeader?: string | null;
    signatureVerified: boolean | null;
    respondedStatus: number;
    receivedAt: string;
  }>;
}

class ZyvanApiClient {
  private token: string | null = null;
  private currentProjectId: string | null = null;
  private currentOrganizationId: string | null = null;

  setAuthToken(token: string | null) {
    this.token = token;
  }

  setProjectId(projectId: string | null) {
    this.currentProjectId = projectId;
  }

  setOrganizationId(orgId: string | null) {
    this.currentOrganizationId = orgId;
  }

  private getBaseUrl(): string {
    if (typeof window !== 'undefined') {
      return process.env.NEXT_PUBLIC_API_URL || '/api/proxy';
    }
    return process.env.BACKEND_API_URL || 'http://localhost:4000';
  }

  private getAuthHeaders(): Record<string, string> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    if (this.currentOrganizationId) {
      headers['X-Organization-Id'] = this.currentOrganizationId;
    }

    if (this.currentProjectId) {
      headers['X-Project-Id'] = this.currentProjectId;
    }

    return headers;
  }

  private async requestJson<T>(path: string, init: RequestInit = {}): Promise<T> {
    const baseUrl = this.getBaseUrl();
    const res = await fetch(`${baseUrl}${path}`, {
      ...init,
      headers: {
        ...this.getAuthHeaders(),
        ...(init.headers as Record<string, string> | undefined),
      },
      credentials: 'include',
      cache: 'no-store',
      signal: init.signal || AbortSignal.timeout(10000),
    });

    const json = (await res.json().catch(() => ({}))) as { message?: string; error?: string };
    if (!res.ok) {
      throw new Error(json?.message || json?.error || `Request failed (${res.status})`);
    }
    return json as T;
  }

  // ─── Health & Readiness Check ──────────────────────────────
  async checkHealth(): Promise<SystemHealth> {
    const start = Date.now();
    const baseUrl = this.getBaseUrl();

    try {
      const [healthRes, readyRes] = await Promise.allSettled([
        fetch(`${baseUrl}/health`, { method: 'GET', cache: 'no-store', signal: AbortSignal.timeout(3000) }),
        fetch(`${baseUrl}/ready`, { method: 'GET', cache: 'no-store', signal: AbortSignal.timeout(3000) }),
      ]);

      const isHealthOk = healthRes.status === 'fulfilled' && healthRes.value.ok;
      let isDbOk = false;
      let isMqOk = false;
      let isRedisOk = false;

      if (readyRes.status === 'fulfilled') {
        const readyData = (await readyRes.value.json().catch(() => ({}))) as {
          database?: string;
          rabbitmq?: string;
          redis?: string;
        };
        isDbOk = readyData.database === 'ok';
        isMqOk = readyData.rabbitmq === 'ok';
        isRedisOk = readyData.redis === 'ok';
      }

      return {
        api: isHealthOk,
        postgres: isDbOk,
        rabbitmq: isMqOk,
        redis: isRedisOk,
        timestamp: new Date().toISOString(),
        latencyMs: Date.now() - start,
      };
    } catch {
      return {
        api: false,
        postgres: false,
        rabbitmq: false,
        redis: false,
        timestamp: new Date().toISOString(),
        latencyMs: Date.now() - start,
      };
    }
  }

  // ─── Usage & Analytics ─────────────────────────────────────
  async getUsage(interval: 'hour' | 'day' = 'hour'): Promise<UsageAnalytics> {
    const res = await this.requestJson<{ data: UsageAnalytics }>(`/v1/usage?interval=${interval}`);
    return res.data;
  }

  formatThroughputSeries(usage: UsageAnalytics | null, range: '24h' | '7d'): ThroughputPoint[] {
    if (!usage?.throughputSeries || usage.throughputSeries.length === 0) {
      return [];
    }
    return usage.throughputSeries.map((pt) => {
      const dt = new Date(pt.bucket);
      const timeLabel =
        range === '24h'
          ? dt.toLocaleTimeString([], { hour: 'numeric', hour12: true }).toLowerCase()
          : dt.toLocaleDateString([], { weekday: 'short' });
      return {
        timeLabel,
        timestamp: pt.bucket,
        delivered: pt.delivered,
        retrying: pt.retrying,
        failed: pt.failed,
        total: pt.total,
      };
    });
  }

  formatLatencyMetric(usage: UsageAnalytics | null): LatencyMetric {
    const p = usage?.attempts?.percentiles;
    return {
      p50: p?.p50 ?? usage?.attempts?.averageLatencyMs ?? 0,
      p95: p?.p95 ?? usage?.attempts?.averageLatencyMs ?? 0,
      p99: p?.p99 ?? usage?.attempts?.averageLatencyMs ?? 0,
      avg: p?.avg ?? usage?.attempts?.averageLatencyMs ?? 0,
      history: (usage?.throughputSeries || []).slice(-6).map((pt) => ({
        time: new Date(pt.bucket).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        value: pt.total,
      })),
    };
  }

  // ─── Events ────────────────────────────────────────────────
  async getEvents(filters?: { status?: string; eventType?: string; search?: string }): Promise<WebhookEvent[]> {
    const params = new URLSearchParams({ limit: '50' });
    if (filters?.status) params.set('status', filters.status);
    if (filters?.eventType) params.set('eventType', filters.eventType);
    if (filters?.search) params.set('search', filters.search);
    const res = await this.requestJson<{ data: WebhookEvent[] }>(`/v1/events?${params.toString()}`);
    return res.data || [];
  }

  async getEvent(eventId: string): Promise<WebhookEvent> {
    const res = await this.requestJson<{ data: WebhookEvent }>(`/v1/events/${encodeURIComponent(eventId)}`);
    return res.data;
  }

  async sendEvent(data: {
    eventType: string;
    payload: Record<string, any>;
    tenantId?: string;
    idempotencyKey?: string;
    headers?: Record<string, string>;
  }): Promise<{ event_id: string; status: string; created_at: string; duplicate: boolean }> {
    const idempotencyKey =
      data.idempotencyKey || `idem_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    return this.requestJson('/v1/events', {
      method: 'POST',
      headers: {
        'Idempotency-Key': idempotencyKey,
      },
      body: JSON.stringify({
        type: data.eventType,
        ...(data.tenantId ? { tenant_id: data.tenantId } : {}),
        idempotency_key: idempotencyKey,
        data: data.payload,
        ...(data.headers ? { headers: data.headers } : {}),
      }),
    });
  }

  async replayEvent(eventId: string): Promise<{ success: boolean; message: string }> {
    const idempotencyKey = `replay_evt_${eventId}_${Date.now()}`;
    await this.requestJson(`/v1/events/${encodeURIComponent(eventId)}/replay`, {
      method: 'POST',
      headers: { 'Idempotency-Key': idempotencyKey },
      body: JSON.stringify({}),
    });
    return {
      success: true,
      message: `Replay job created for event ${eventId} in RabbitMQ`,
    };
  }

  // ─── Destinations ──────────────────────────────────────────
  async getDestinations(): Promise<WebhookDestination[]> {
    const res = await this.requestJson<{ data: WebhookDestination[] }>('/v1/destinations');
    return res.data || [];
  }

  async createDestination(data: {
    name?: string;
    url: string;
    eventTypes?: string[];
    tenantId?: string;
    secret?: string;
    rateLimit?: number;
    maxAttempts?: number;
    concurrencyLimit?: number;
  }): Promise<WebhookDestination> {
    const res = await this.requestJson<{ data: WebhookDestination }>('/v1/destinations', {
      method: 'POST',
      body: JSON.stringify({
        ...(data.name ? { name: data.name } : {}),
        ...(data.tenantId ? { tenantId: data.tenantId } : {}),
        url: data.url,
        eventTypes: data.eventTypes ?? [],
        ...(data.secret ? { secret: data.secret } : {}),
        rateLimit: data.rateLimit ?? 25,
        concurrencyLimit: data.concurrencyLimit ?? 5,
        retryPolicy: {
          maxAttempts: data.maxAttempts ?? 5,
          baseDelay: 1,
          maxDelay: 3600,
        },
      }),
    });
    return res.data;
  }

  async pauseDestination(id: string): Promise<WebhookDestination> {
    const res = await this.requestJson<{ data: WebhookDestination }>(`/v1/destinations/${id}/pause`, {
      method: 'POST',
    });
    return res.data;
  }

  async resumeDestination(id: string): Promise<WebhookDestination> {
    const res = await this.requestJson<{ data: WebhookDestination }>(`/v1/destinations/${id}/resume`, {
      method: 'POST',
    });
    return res.data;
  }

  async rotateDestinationSecret(
    id: string
  ): Promise<{ id: string; secret: string; secretRotatedAt: string; previousSecretRetained: boolean }> {
    const res = await this.requestJson<{
      data: { id: string; secret: string; secretRotatedAt: string; previousSecretRetained: boolean };
    }>(`/v1/destinations/${id}/rotate-secret`, {
      method: 'POST',
      body: JSON.stringify({}),
    });
    return res.data;
  }

  async testDestination(id: string): Promise<DestinationPingResult> {
    const res = await this.requestJson<{ data: DestinationPingResult }>(`/v1/destinations/${id}/test`, {
      method: 'POST',
      body: JSON.stringify({}),
    });
    return res.data;
  }

  async deleteDestination(id: string): Promise<void> {
    await this.requestJson(`/v1/destinations/${id}`, { method: 'DELETE' });
  }

  // ─── Tenants ───────────────────────────────────────────────
  async getTenants(): Promise<TenantRecord[]> {
    const res = await this.requestJson<{ data: TenantRecord[] }>('/v1/tenants');
    return res.data || [];
  }

  async createTenant(data: {
    externalId: string;
    name: string;
    rateLimit?: number;
    concurrencyLimit?: number;
  }): Promise<TenantRecord> {
    const res = await this.requestJson<{ data: TenantRecord }>('/v1/tenants', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return res.data;
  }

  async deleteTenant(id: string): Promise<void> {
    await this.requestJson(`/v1/tenants/${encodeURIComponent(id)}`, { method: 'DELETE' });
  }

  // ─── API Keys ──────────────────────────────────────────────
  async getApiKeys(): Promise<WebhookApiKey[]> {
    const res = await this.requestJson<{ data: WebhookApiKey[] }>('/v1/api-keys');
    return res.data || [];
  }

  async createApiKey(data: {
    name: string;
    scopes: string[];
  }): Promise<{ key: WebhookApiKey; rawKey: string }> {
    const res = await this.requestJson<{ data: { rawKey: string } & WebhookApiKey }>('/v1/api-keys', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return {
      key: res.data,
      rawKey: res.data.rawKey,
    };
  }

  async revokeApiKey(id: string): Promise<void> {
    await this.requestJson(`/v1/api-keys/${id}`, { method: 'DELETE' });
  }

  // ─── Dead-Letter Queue (DLQ) ───────────────────────────────
  async getDeadLetters(filters?: { status?: string; reason?: string }): Promise<WebhookDeadLetter[]> {
    const params = new URLSearchParams({ limit: '50' });
    if (filters?.status) params.set('status', filters.status);
    if (filters?.reason) params.set('reason', filters.reason);
    const res = await this.requestJson<{ data: WebhookDeadLetter[] }>(
      `/v1/dead-letters?${params.toString()}`
    );
    return res.data || [];
  }

  async getDLQSummary(): Promise<DLQSummary> {
    const res = await this.requestJson<{ data: DLQSummary }>('/v1/dead-letters/summary');
    return res.data;
  }

  async replayDeadLetter(deadLetterId: string): Promise<any> {
    const idempotencyKey = `dlq_replay_${deadLetterId}_${Date.now()}`;
    const res = await this.requestJson(`/v1/dead-letters/${encodeURIComponent(deadLetterId)}/replay`, {
      method: 'POST',
      headers: { 'Idempotency-Key': idempotencyKey },
      body: JSON.stringify({}),
    });
    return res;
  }

  async dismissDeadLetter(deadLetterId: string, reason?: string): Promise<void> {
    await this.requestJson(`/v1/dead-letters/${encodeURIComponent(deadLetterId)}/dismiss`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
  }

  async resolveDeadLetter(deadLetterId: string, resolution: string): Promise<void> {
    await this.requestJson(`/v1/dead-letters/${encodeURIComponent(deadLetterId)}/resolve`, {
      method: 'POST',
      body: JSON.stringify({ resolution }),
    });
  }

  async replayBulkDeadLetters(ids: string[]): Promise<any> {
    const idempotencyKey = `dlq_bulk_${Date.now()}_${ids.length}`;
    return this.requestJson('/v1/dead-letters/replay-bulk', {
      method: 'POST',
      headers: { 'Idempotency-Key': idempotencyKey },
      body: JSON.stringify({ ids }),
    });
  }

  async dismissBulkDeadLetters(ids: string[], reason?: string): Promise<any> {
    return this.requestJson('/v1/dead-letters/dismiss-bulk', {
      method: 'POST',
      body: JSON.stringify({ ids, reason }),
    });
  }

  async resolveBulkDeadLetters(ids: string[], resolution: string): Promise<any> {
    return this.requestJson('/v1/dead-letters/resolve-bulk', {
      method: 'POST',
      body: JSON.stringify({ ids, resolution }),
    });
  }

  // ─── Projects ──────────────────────────────────────────────
  async listProjects(): Promise<ProjectRecord[]> {
    const res = await this.requestJson<{ data: ProjectRecord[] }>('/v1/projects');
    return res.data || [];
  }

  async createProject(name: string, plan = 'developer'): Promise<ProjectRecord> {
    const res = await this.requestJson<{ data: ProjectRecord }>('/v1/projects', {
      method: 'POST',
      body: JSON.stringify({ name, plan }),
    });
    return res.data;
  }

  async updateProject(id: string, name: string): Promise<ProjectRecord> {
    const res = await this.requestJson<{ data: ProjectRecord }>(`/v1/projects/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ name }),
    });
    return res.data;
  }

  // ─── Organizations & Team ──────────────────────────────────
  async listOrganizations(): Promise<OrganizationInfo[]> {
    const res = await this.requestJson<{ data: OrganizationInfo[] }>('/v1/organizations');
    return res.data || [];
  }

  async createOrganization(payload: { name: string; slug: string }): Promise<OrganizationInfo> {
    const res = await this.requestJson<{ data: OrganizationInfo }>('/v1/organizations', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  }

  async listMembers(orgId: string): Promise<OrganizationMember[]> {
    const res = await this.requestJson<{ data: OrganizationMember[] }>(
      `/v1/organizations/${encodeURIComponent(orgId)}/members`
    );
    return res.data || [];
  }

  async inviteMember(orgId: string, email: string, role: string): Promise<void> {
    await this.requestJson(`/v1/organizations/${encodeURIComponent(orgId)}/invitations`, {
      method: 'POST',
      body: JSON.stringify({ email, role }),
    });
  }

  async updateMemberRole(orgId: string, memberId: string, role: string): Promise<void> {
    await this.requestJson(
      `/v1/organizations/${encodeURIComponent(orgId)}/members/${encodeURIComponent(memberId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ role }),
      }
    );
  }

  async removeMember(orgId: string, memberId: string): Promise<void> {
    await this.requestJson(
      `/v1/organizations/${encodeURIComponent(orgId)}/members/${encodeURIComponent(memberId)}`,
      { method: 'DELETE' }
    );
  }

  // ─── Audit Logs & Billing ──────────────────────────────────
  async listAuditLogs(orgId: string, limit = 30): Promise<AuditLogEntry[]> {
    const res = await this.requestJson<{ data: AuditLogEntry[] }>(
      `/v1/organizations/${encodeURIComponent(orgId)}/audit-logs?limit=${limit}`
    );
    return res.data || [];
  }

  async getBillingSummary(): Promise<BillingSummary> {
    const res = await this.requestJson<{ data: BillingSummary }>('/v1/billing/subscription');
    return res.data;
  }

  async createBillingCheckout(billingCycle: 'monthly' | 'annual'): Promise<{ url: string }> {
    const res = await this.requestJson<{ data: { url: string } }>('/v1/billing/checkout', {
      method: 'POST',
      body: JSON.stringify({ billingCycle }),
    });
    return res.data;
  }

  async createBillingPortal(): Promise<{ url: string }> {
    const res = await this.requestJson<{ data: { url: string } }>('/v1/billing/portal', {
      method: 'POST',
      body: JSON.stringify({}),
    });
    return res.data;
  }

  // ─── Built-in Webhook Sandbox Inbox ────────────────────────
  async createSandboxInbox(name?: string): Promise<SandboxInbox> {
    const res = await this.requestJson<{ data: SandboxInbox }>('/v1/sandbox/inboxes', {
      method: 'POST',
      body: JSON.stringify({ name: name || 'Console Test Receiver' }),
    });
    return res.data;
  }

  async getSandboxInbox(token: string): Promise<SandboxInbox> {
    const res = await this.requestJson<{ data: SandboxInbox }>(
      `/v1/sandbox/inboxes/${encodeURIComponent(token)}`
    );
    return res.data;
  }

  async updateSandboxInbox(
    token: string,
    patch: { responseStatus?: number; responseDelayMs?: number; responseBody?: string }
  ): Promise<SandboxInbox> {
    const res = await this.requestJson<{ data: SandboxInbox }>(
      `/v1/sandbox/inboxes/${encodeURIComponent(token)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(patch),
      }
    );
    return res.data;
  }

  async clearSandboxInbox(token: string): Promise<void> {
    await this.requestJson(`/v1/sandbox/inboxes/${encodeURIComponent(token)}/requests`, {
      method: 'DELETE',
    });
  }
}

export const apiClient = new ZyvanApiClient();
