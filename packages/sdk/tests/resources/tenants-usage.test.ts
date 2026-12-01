import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ZyvanClient } from '../../src/client';
import { TenantsResource } from '../../src/resources/tenants';
import { UsageResource } from '../../src/resources/usage';

describe('Tenants & Usage SDK Resources', () => {
  const apiKey = 'zyvan_test_api_key_123';
  let mockFetch: ReturnType<typeof vi.fn>;
  let client: ZyvanClient;

  beforeEach(() => {
    vi.clearAllMocks();
    mockFetch = vi.fn();
    client = new ZyvanClient({
      apiKey,
      fetch: mockFetch as unknown as typeof fetch,
    });
  });

  it('exposes tenants and usage resources on ZyvanClient', () => {
    expect(client.tenants).toBeInstanceOf(TenantsResource);
    expect(client.usage).toBeInstanceOf(UsageResource);
  });

  it('creates, lists, and rotates destination secret', async () => {
    const mockTenant = {
      id: 't_1',
      organizationId: 'org_1',
      projectId: 'proj_1',
      externalId: 'cust_acme',
      name: 'Acme Corp',
      concurrencyLimit: 10,
      rateLimit: 50,
      status: 'active',
      createdAt: '2026-12-01T00:00:00.000Z',
    };

    mockFetch.mockResolvedValueOnce(
      new Response(JSON.stringify({ data: mockTenant }), { status: 201 })
    );
    const created = await client.tenants.create({
      externalId: 'cust_acme',
      name: 'Acme Corp',
    });
    expect(created.externalId).toBe('cust_acme');

    mockFetch.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          data: {
            id: 'dest_1',
            secret: 'whsec_rotated_secret',
            secretRotatedAt: '2026-12-01T00:00:00.000Z',
            previousSecretRetained: true,
          },
        }),
        { status: 200 }
      )
    );
    const rotated = await client.destinations.rotateSecret('dest_1');
    expect(rotated.secret).toBe('whsec_rotated_secret');
  });

  it('fetches usage summary with interval parameter', async () => {
    const mockUsage = {
      events: { total: 12, byStatus: { delivered: 12 } },
      deliveries: { total: 12, byStatus: { delivered: 12 } },
      attempts: { total: 12, byOutcome: { success: 12 }, averageLatencyMs: 85 },
      deadLetters: { total: 0 },
      period: { from: null, to: null, interval: 'hour' },
    };

    mockFetch.mockResolvedValueOnce(
      new Response(JSON.stringify({ data: mockUsage }), { status: 200 })
    );

    const usage = await client.usage.get({ interval: 'hour' });
    expect(usage.events.total).toBe(12);
    expect(mockFetch.mock.calls[0][0]).toBe('https://api.zyvan.dev/v1/usage?interval=hour');
  });
});
