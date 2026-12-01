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
});
