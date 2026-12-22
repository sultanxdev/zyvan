import { describe, it, expect, vi } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { runCli, loadCliConfig } from '../src/index';

describe('@zyvan/cli', () => {
  it('saves credentials with zyvan login and dispatches events with zyvan trigger', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'zyvan-cli-test-'));
    const configPath = path.join(tmpDir, 'config.json');
    const outputs: string[] = [];
    const errors: string[] = [];

    const exitLogin = await runCli(
      ['login', '--api-key', 'zyvan_live_cli_123', '--base-url', 'http://localhost:4000'],
      { configPath, stdout: (s) => outputs.push(s), stderr: (s) => errors.push(s) }
    );
    expect(exitLogin).toBe(0);
    expect(loadCliConfig(configPath).apiKey).toBe('zyvan_live_cli_123');

    const mockFetch = vi.fn().mockResolvedValueOnce(
      new Response(JSON.stringify({ event_id: 'evt_1', status: 'queued', duplicate: false }), {
        status: 202,
      })
    );

    const exitTrigger = await runCli(
      ['trigger', 'invoice.paid', '--data', '{"amount":4200}', '--tenant', 'cust_acme'],
      {
        configPath,
        fetchImpl: mockFetch as unknown as typeof fetch,
        stdout: (s) => outputs.push(s),
        stderr: (s) => errors.push(s),
      }
    );
    expect(exitTrigger).toBe(0);
    expect(errors).toEqual([]);
    expect(mockFetch).toHaveBeenCalledWith(
      'http://localhost:4000/v1/events',
      expect.objectContaining({ method: 'POST' })
    );
    const body = JSON.parse(mockFetch.mock.calls[0][1].body as string);
    expect(body.type).toBe('invoice.paid');
    expect(body.tenant_id).toBe('cust_acme');
    expect(body.data).toEqual({ amount: 4200 });

    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('forwards sandbox webhook requests to local URL in zyvan listen', async () => {
    const mockFetch = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: {
              token: 'sbx_tok1',
              receiverUrl: 'http://localhost:4000/sandbox/sbx_tok1',
              signingSecret: 'whsec_test',
            },
          }),
          { status: 201 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: {
              requests: [
                {
                  id: 'req_1',
                  method: 'POST',
                  body: '{"hello":"world"}',
                  signatureHeader: 'v1=abc',
                  timestampHeader: '1700000000',
                },
              ],
            },
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(new Response('ok', { status: 200 }));

    const outputs: string[] = [];
    const code = await runCli(
      ['listen', '--forward-to', 'http://localhost:3000/webhooks', '--max-polls', '1'],
      {
        fetchImpl: mockFetch as unknown as typeof fetch,
        stdout: (s) => outputs.push(s),
      }
    );
    expect(code).toBe(0);
    expect(mockFetch).toHaveBeenCalledTimes(3);
    expect(mockFetch.mock.calls[2][0]).toBe('http://localhost:3000/webhooks');
  });

  it('supports whoami, events, destinations, and dlq summary/dismiss/resolve commands', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'zyvan-cli-test2-'));
    const configPath = path.join(tmpDir, 'config.json');
    const outputs: string[] = [];
    const errors: string[] = [];

    await runCli(['login', '--api-key', 'zyvan_live_secret_999', '--base-url', 'http://localhost:4000'], {
      configPath,
      stdout: (s) => outputs.push(s),
    });

    const whoCode = await runCli(['whoami'], {
      configPath,
      stdout: (s) => outputs.push(s),
    });
    expect(whoCode).toBe(0);
    expect(outputs[outputs.length - 1]).toContain('zyvan_live_sec');
    expect(outputs[outputs.length - 1]).not.toContain('zyvan_live_secret_999');

    const mockFetch = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: [] }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: { success: true, statusCode: 200 } }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: { total: 3 } }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: { status: 'dismissed' } }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: { status: 'resolved' } }), { status: 200 }));

    const deps = {
      configPath,
      fetchImpl: mockFetch as unknown as typeof fetch,
      stdout: (s: string) => outputs.push(s),
      stderr: (s: string) => errors.push(s),
    };

    expect(await runCli(['events', 'list', '--status', 'delivered', '--limit', '10'], deps)).toBe(0);
    expect(await runCli(['destinations', 'test', 'dst_1'], deps)).toBe(0);
    expect(await runCli(['dlq', 'summary'], deps)).toBe(0);
    expect(await runCli(['dlq', 'dismiss', 'dlq_1', '--reason', 'Ignore'], deps)).toBe(0);
    expect(await runCli(['dlq', 'resolve', 'dlq_2', '--note', 'Fixed endpoint'], deps)).toBe(0);
    expect(errors).toEqual([]);

    expect(mockFetch.mock.calls[0][0]).toBe('http://localhost:4000/v1/events?status=delivered&limit=10');
    expect(mockFetch.mock.calls[1][0]).toBe('http://localhost:4000/v1/destinations/dst_1/test');
    expect(mockFetch.mock.calls[2][0]).toBe('http://localhost:4000/v1/dead-letters/summary');
    expect(mockFetch.mock.calls[3][0]).toBe('http://localhost:4000/v1/dead-letters/dlq_1/dismiss');
    expect(mockFetch.mock.calls[4][0]).toBe('http://localhost:4000/v1/dead-letters/dlq_2/resolve');

    fs.rmSync(tmpDir, { recursive: true, force: true });
  });
});
