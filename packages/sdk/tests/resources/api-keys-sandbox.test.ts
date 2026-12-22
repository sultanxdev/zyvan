import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ZyvanClient } from '../../src/client';

describe('SDK Resources: apiKeys, sandbox, projects mutations, events.replay', () => {
  const apiKey = 'zyvan_live_test_key_001';
  let mockFetch: ReturnType<typeof vi.fn>;
  let client: ZyvanClient;

  beforeEach(() => {
    mockFetch = vi.fn();
    client = new ZyvanClient({
      apiKey,
      baseUrl: 'http://localhost:4000',
      fetch: mockFetch as unknown as typeof fetch,
    });
  });

  it('manages apiKeys (list, create, revoke)', async () => {
    mockFetch
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: [{ id: 'k1', name: 'CI', keyPrefix: 'zyvan_live_ci', scopes: ['events:write'] }] }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: { id: 'k2', name: 'Prod', keyPrefix: 'zyvan_live_p', scopes: ['events:read'], rawKey: 'zyvan_live_secret' } }), { status: 201 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ message: 'Revoked' }), { status: 200 }));

    const list = await client.apiKeys.list();
    expect(list[0].id).toBe('k1');

    const created = await client.apiKeys.create({ name: 'Prod', scopes: ['events:read'] });
    expect(created.rawKey).toBe('zyvan_live_secret');

    await client.apiKeys.revoke('k2');
    expect(mockFetch.mock.calls[2][0]).toBe('http://localhost:4000/v1/api-keys/k2');
    expect(mockFetch.mock.calls[2][1].method).toBe('DELETE');
  });

  it('manages sandbox inboxes (create, get, update, clearRequests)', async () => {
    const inbox = {
      id: 'sbx_id',
      token: 'sbx_tok',
      name: 'Test Inbox',
      receiverUrl: 'http://localhost:4000/sandbox/sbx_tok',
      responseStatus: 200,
      responseDelayMs: 0,
      responseBody: '{"ok":true}',
      expiresAt: new Date().toISOString(),
    };
    mockFetch
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: inbox }), { status: 201 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: inbox }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: { ...inbox, responseStatus: 500 } }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ message: 'Cleared' }), { status: 200 }));

    const created = await client.sandbox.create({ name: 'Test Inbox' });
    expect(created.token).toBe('sbx_tok');

    const fetched = await client.sandbox.get('sbx_tok');
    expect(fetched.receiverUrl).toContain('/sandbox/sbx_tok');

    const updated = await client.sandbox.update('sbx_tok', { responseStatus: 500 });
    expect(updated.responseStatus).toBe(500);

    await client.sandbox.clearRequests('sbx_tok');
    expect(mockFetch.mock.calls[3][0]).toBe('http://localhost:4000/v1/sandbox/inboxes/sbx_tok/requests');
  });

  it('creates and updates projects and replays events', async () => {
    mockFetch
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: { id: 'p2', organizationId: 'org1', name: 'Staging', status: 'active', createdAt: '2026-01-01' } }), { status: 201 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: { id: 'p2', organizationId: 'org1', name: 'Staging v2', status: 'disabled', createdAt: '2026-01-01' } }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ event_id: 'evt_1', replay_count: 1 }), { status: 202 }));

    const created = await client.projects.create({ name: 'Staging' });
    expect(created.name).toBe('Staging');

    const updated = await client.projects.update('p2', { name: 'Staging v2', status: 'disabled' });
    expect(updated.status).toBe('disabled');

    const replay = await client.events.replay('evt_1', { destinationId: 'dst_1' }, { idempotencyKey: 'rp_1' });
    expect(replay.event_id).toBe('evt_1');
    const replayHeaders = mockFetch.mock.calls[2][1].headers as Headers;
    expect(replayHeaders.get('Idempotency-Key')).toBe('rp_1');
  });

  it('supports ids targeting on deadLetters.replayBulk', async () => {
    mockFetch.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          data: {
            status: 'created',
            batchId: 'b1',
            requested: 2,
            accepted: 2,
            skipped: 0,
            batchStatus: 'accepted',
            replays: [],
          },
        }),
        { status: 202 }
      )
    );

    const res = await client.deadLetters.replayBulk(
      { ids: ['dlq_1', 'dlq_2'] },
      { idempotencyKey: 'bulk_key_1' }
    );
    expect(res.accepted).toBe(2);
    expect(JSON.parse(mockFetch.mock.calls[0][1].body as string)).toEqual({ ids: ['dlq_1', 'dlq_2'] });
  });
});
