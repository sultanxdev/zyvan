// ─────────────────────────────────────────────────────────────
// Zyvan Real-World End-to-End Pipeline Verification Suite
// Tests live PostgreSQL + Redis + RabbitMQ + API + Worker flow:
//   1. Health, Readiness, & OpenAPI 3.1 contract
//   2. Ephemeral Sandbox Inbox raw payload + HMAC header capture
//   3. SSRF protection blocking private/metadata targets
//   4. Authenticated tenant/destination setup, idempotency,
//      transient 500 -> 200 RabbitMQ retry + HMAC verification
//   5. DLQ exhaustion & Idempotency-Key guarded replay recovery
//
// Enable with: RUN_E2E=true ZYVAN_API_URL=http://localhost:4000 vitest run tests/e2e-pipeline.test.ts
// ─────────────────────────────────────────────────────────────

import http from 'node:http';
import crypto from 'node:crypto';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { constructWebhookEvent, ZyvanClient } from '../packages/sdk/src';

const RUN_E2E = process.env.RUN_E2E === 'true';
const API_URL = (process.env.ZYVAN_API_URL || 'http://localhost:4000').replace(/\/$/, '');
const DEMO_EMAIL = process.env.ZYVAN_E2E_EMAIL || 'founder@zyvan.dev';
const DEMO_PASSWORD = process.env.ZYVAN_E2E_PASSWORD || 'ZyvanDemo2026!';

interface CapturedWebhook {
  headers: http.IncomingHttpHeaders;
  rawBody: string;
}

async function waitFor<T>(
  fn: () => Promise<T | null | undefined>,
  timeoutMs = 20000,
  intervalMs = 350
): Promise<T> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const val = await fn();
    if (val) return val;
    await new Promise((r) => setTimeout(r, intervalMs));
  }
  throw new Error(`Timed out after ${timeoutMs}ms waiting for condition`);
}

describe.runIf(RUN_E2E)('Zyvan Real-World End-to-End Pipeline', () => {
  let server: http.Server;
  let receiverBaseUrl = '';
  let responseMode: 'always_200' | 'fail_once_then_200' | 'always_500' = 'always_200';
  let failureCount = 0;
  const captured: CapturedWebhook[] = [];

  let apiKey = process.env.ZYVAN_API_KEY || '';
  let sdk: ZyvanClient;

  beforeAll(async () => {
    server = http.createServer((req, res) => {
      const chunks: Buffer[] = [];
      req.on('data', (c: Buffer) => chunks.push(c));
      req.on('end', () => {
        const rawBody = Buffer.concat(chunks).toString('utf8');
        captured.push({ headers: req.headers, rawBody });

        if (responseMode === 'always_500') {
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'simulated_outage' }));
          return;
        }

        if (responseMode === 'fail_once_then_200' && failureCount === 0) {
          failureCount += 1;
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'transient_failure' }));
          return;
        }

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: true }));
      });
    });

    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        if (addr && typeof addr === 'object') {
          receiverBaseUrl = `http://127.0.0.1:${addr.port}`;
        }
        resolve();
      });
    });

    if (!apiKey) {
      // Authenticate via seeded Better Auth / v1/auth session and create a temporary E2E key
      const loginRes = await fetch(`${API_URL}/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: DEMO_EMAIL, password: DEMO_PASSWORD }),
      });

      if (!loginRes.ok) {
        throw new Error(`Failed E2E login (${loginRes.status}): ${await loginRes.text()}`);
      }

      const setCookies = typeof loginRes.headers.getSetCookie === 'function'
        ? loginRes.headers.getSetCookie()
        : (loginRes.headers.get('set-cookie') ? [loginRes.headers.get('set-cookie') as string] : []);
      const cookieHeader = setCookies.map((c) => c.split(';')[0]).join('; ');
      const projectsRes = await fetch(`${API_URL}/v1/projects`, {
        headers: { Cookie: cookieHeader },
      });
      const projectsJson = (await projectsRes.json()) as { data: Array<{ id: string }> };
      const projectId = projectsJson.data[0]?.id;

      const keyRes = await fetch(`${API_URL}/v1/api-keys`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: cookieHeader,
        },
        body: JSON.stringify({
          name: `E2E Run ${Date.now()}`,
          projectId,
          scopes: [
            'events:write',
            'events:read',
            'destinations:read',
            'destinations:manage',
            'delivery:read',
            'delivery:replay',
            'delivery:manage',
            'tenants:read',
            'tenants:manage',
            'projects:read',
          ],
        }),
      });

      if (!keyRes.ok) {
        throw new Error(`Failed to mint E2E API key (${keyRes.status}): ${await keyRes.text()}`);
      }

      const keyJson = (await keyRes.json()) as { key: string };
      apiKey = keyJson.key;
    }

    sdk = new ZyvanClient({
      apiKey,
      baseUrl: API_URL,
      timeoutMs: 10000,
    });
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => server?.close(() => resolve()));
  });

  it('serves healthy liveness, readiness, and OpenAPI 3.1 schema', async () => {
    const health = await fetch(`${API_URL}/health`);
    expect(health.status).toBe(200);

    const ready = await fetch(`${API_URL}/ready`);
    expect(ready.status).toBe(200);

    const openapiRes = await fetch(`${API_URL}/openapi.json`);
    expect(openapiRes.status).toBe(200);
    const spec = (await openapiRes.json()) as { openapi: string; paths: Record<string, unknown> };
    expect(spec.openapi).toBe('3.1.0');
    expect(spec.paths['/v1/events']).toBeDefined();
  });

  it('captures raw webhook payloads in ephemeral sandbox inbox', async () => {
    const createRes = await fetch(`${API_URL}/v1/sandbox/inboxes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ label: 'E2E Inbox', statusCode: 202 }),
    });
    expect(createRes.status).toBe(201);
    const created = (await createRes.json()) as { data: { token: string } };

    const ingestRes = await fetch(`${API_URL}/sandbox/${created.data.token}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Zyvan-Event': 'sandbox.probe',
      },
      body: JSON.stringify({ hello: 'world' }),
    });
    expect(ingestRes.status).toBe(202);

    const inspectRes = await fetch(`${API_URL}/v1/sandbox/inboxes/${created.data.token}`);
    expect(inspectRes.status).toBe(200);
    const inspected = (await inspectRes.json()) as {
      data: { requests: Array<{ rawBody: string; method: string }> };
    };
    expect(inspected.data.requests.length).toBeGreaterThanOrEqual(1);
    expect(inspected.data.requests[0].rawBody).toContain('"hello":"world"');
  });

  it('blocks SSRF metadata destinations', async () => {
    await expect(
      sdk.destinations.create({
        name: 'Forbidden Metadata SSRF',
        url: 'http://169.254.169.254/latest/meta-data/',
      })
    ).rejects.toThrow();
  });

  it('enforces idempotency, retries transient 500s, verifies HMAC, and recovers via DLQ replay', async () => {
    const uniqueSuffix = crypto.randomBytes(4).toString('hex');
    const tenant = await sdk.tenants.create({
      externalId: `e2e_tenant_${uniqueSuffix}`,
      name: `E2E Tenant ${uniqueSuffix}`,
      concurrencyLimit: 5,
      rateLimit: 100,
    });

    const destination = await sdk.destinations.create({
      name: `E2E Webhook ${uniqueSuffix}`,
      tenantId: tenant.id,
      url: `${receiverBaseUrl}/webhooks/e2e`,
      eventTypes: ['e2e.*'],
      retryPolicy: {
        maxAttempts: 2,
        baseDelay: 1,
        maxDelay: 3,
      },
    });

    const rotated = await sdk.destinations.rotateSecret(destination.id);
    expect(rotated.secret).toMatch(/^whsec_/);

    // 1. Idempotency check (202 -> 200 duplicate -> 409 mismatch)
    responseMode = 'always_200';
    const idemKey = `e2e_idem_${uniqueSuffix}`;
    const first = await sdk.events.send({
      type: 'e2e.idempotency',
      tenantId: tenant.externalId,
      idempotencyKey: idemKey,
      payload: { step: 1 },
    });
    expect(first.duplicate).toBe(false);

    const second = await sdk.events.send({
      type: 'e2e.idempotency',
      tenantId: tenant.externalId,
      idempotencyKey: idemKey,
      payload: { step: 1 },
    });
    expect(second.duplicate).toBe(true);
    expect(second.event_id).toBe(first.event_id);

    await expect(
      sdk.events.send({
        type: 'e2e.idempotency',
        tenantId: tenant.externalId,
        idempotencyKey: idemKey,
        payload: { step: 2 },
      })
    ).rejects.toThrow();

    // Wait for first signed delivery & cryptographically verify HMAC signature
    const signedWebhook = await waitFor(async () =>
      captured.find((c) => c.rawBody.includes('e2e.idempotency'))
    );
    const verifiedEvent = constructWebhookEvent({
      payload: signedWebhook.rawBody,
      headers: signedWebhook.headers,
      secret: rotated.secret,
      toleranceSec: 300,
    });
    expect(verifiedEvent).toBeDefined();

    // 2. Transient 500 -> RabbitMQ retry -> 200 OK
    responseMode = 'fail_once_then_200';
    failureCount = 0;
    const retryEvent = await sdk.events.send({
      type: 'e2e.retry_recovery',
      tenantId: tenant.externalId,
      idempotencyKey: `e2e_retry_${uniqueSuffix}`,
      payload: { attemptTarget: 2 },
    });

    const deliveredDetail = await waitFor(async () => {
      const ev = await sdk.events.get(retryEvent.event_id);
      return ev.deliveries.find((d) => d.status === 'delivered');
    });
    expect(deliveredDetail.attemptsCount).toBe(2);

    // 3. Always 500 -> Dead Letter Queue -> Switch receiver to 200 -> Replay
    responseMode = 'always_500';
    const dlqEvent = await sdk.events.send({
      type: 'e2e.dlq_test',
      tenantId: tenant.externalId,
      idempotencyKey: `e2e_dlq_${uniqueSuffix}`,
      payload: { mustRecover: true },
    });

    const dlqRecord = await waitFor(async () => {
      const list = await sdk.deadLetters.list({ destinationId: destination.id, status: 'open' });
      return list.data.find((item) => item.eventId === dlqEvent.event_id);
    }, 25000);

    responseMode = 'always_200';
    await sdk.deadLetters.replay(dlqRecord.id, {
      idempotencyKey: `e2e_replay_${uniqueSuffix}`,
    });

    const recovered = await waitFor(async () => {
      const ev = await sdk.events.get(dlqEvent.event_id);
      return ev.deliveries.find((d) => d.status === 'delivered');
    });
    expect(recovered.status).toBe('delivered');
  }, 60000);
});
