// ─────────────────────────────────────────────────────────────
// Zyvan CLI — Core Command Engine
// Supports: login, trigger, dlq list, dlq replay, listen
// Zero external dependencies beyond Node.js 22 built-ins.
// ─────────────────────────────────────────────────────────────

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';

export interface ZyvanCliConfig {
  baseUrl: string;
  apiKey?: string;
  projectId?: string;
}

export interface CliDeps {
  configPath?: string;
  fetchImpl?: typeof fetch;
  stdout?: (line: string) => void;
  stderr?: (line: string) => void;
}

const DEFAULT_CONFIG_PATH = path.join(os.homedir(), '.zyvan', 'config.json');

export function loadCliConfig(configPath = DEFAULT_CONFIG_PATH): ZyvanCliConfig {
  try {
    if (!fs.existsSync(configPath)) {
      return { baseUrl: process.env.ZYVAN_API_URL || 'http://localhost:4000' };
    }
    const raw = fs.readFileSync(configPath, 'utf8');
    const parsed = JSON.parse(raw) as Partial<ZyvanCliConfig>;
    return {
      baseUrl: (parsed.baseUrl || process.env.ZYVAN_API_URL || 'http://localhost:4000').replace(/\/+$/, ''),
      apiKey: parsed.apiKey,
      projectId: parsed.projectId,
    };
  } catch {
    return { baseUrl: 'http://localhost:4000' };
  }
}

export function saveCliConfig(cfg: ZyvanCliConfig, configPath = DEFAULT_CONFIG_PATH): void {
  const dir = path.dirname(configPath);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(configPath, JSON.stringify(cfg, null, 2), { encoding: 'utf8', mode: 0o600 });
}

export function parseFlags(args: string[]): { positional: string[]; flags: Record<string, string | boolean> } {
  const positional: string[] = [];
  const flags: Record<string, string | boolean> = {};

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg.startsWith('--')) {
      const eqIdx = arg.indexOf('=');
      if (eqIdx !== -1) {
        flags[arg.slice(2, eqIdx)] = arg.slice(eqIdx + 1);
      } else {
        const key = arg.slice(2);
        const next = args[i + 1];
        if (next && !next.startsWith('--')) {
          flags[key] = next;
          i++;
        } else {
          flags[key] = true;
        }
      }
    } else if (arg === '-h') {
      flags['help'] = true;
    } else {
      positional.push(arg);
    }
  }

  return { positional, flags };
}

function buildHeaders(cfg: ZyvanCliConfig, extra: Record<string, string> = {}): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...extra,
  };
  if (cfg.apiKey) headers['Authorization'] = `Bearer ${cfg.apiKey}`;
  if (cfg.projectId) headers['X-Project-Id'] = cfg.projectId;
  return headers;
}

function printHelp(out: (line: string) => void): void {
  out(
    [
      'Zyvan CLI (v0.1.0)',
      '',
      'Usage:',
      '  zyvan login --api-key <zyvan_live_...> [--base-url http://localhost:4000] [--project <uuid>]',
      '  zyvan whoami',
      '  zyvan trigger <eventType> [--data <json>] [--tenant <externalId>] [--idempotency-key <key>]',
      '  zyvan events list [--status queued|delivering|retrying|delivered|dead_letter] [--limit 20]',
      '  zyvan events get <eventId>',
      '  zyvan events replay <eventId>',
      '  zyvan destinations list',
      '  zyvan destinations test <destinationId>',
      '  zyvan dlq list [--status open|replaying|resolved|dismissed]',
      '  zyvan dlq summary',
      '  zyvan dlq replay <deadLetterId>',
      '  zyvan dlq dismiss <deadLetterId> [--reason <text>]',
      '  zyvan dlq resolve <deadLetterId> --note <resolution>',
      '  zyvan listen --forward-to http://localhost:3000/webhooks [--interval-ms 1500]',
      '',
    ].join('\n')
  );
}

export async function runCli(argv: string[], deps: CliDeps = {}): Promise<number> {
  const configPath = deps.configPath || DEFAULT_CONFIG_PATH;
  const fetchFn = deps.fetchImpl || globalThis.fetch;
  const out = deps.stdout || ((s: string) => console.log(s));
  const errOut = deps.stderr || ((s: string) => console.error(s));

  const { positional, flags } = parseFlags(argv);
  if (flags['help'] || positional.length === 0) {
    printHelp(out);
    return 0;
  }

  const command = positional[0];
  const cfg = loadCliConfig(configPath);
  if (typeof flags['base-url'] === 'string') {
    cfg.baseUrl = flags['base-url'].replace(/\/+$/, '');
  }
  if (typeof flags['api-key'] === 'string') {
    cfg.apiKey = flags['api-key'];
  }

  if (command === 'login') {
    const apiKey = typeof flags['api-key'] === 'string' ? flags['api-key'] : positional[1];
    if (!apiKey) {
      errOut('Error: --api-key is required (e.g. zyvan login --api-key zyvan_live_...)');
      return 1;
    }
    const nextCfg: ZyvanCliConfig = {
      baseUrl: cfg.baseUrl,
      apiKey: apiKey.trim(),
      ...(typeof flags['project'] === 'string' ? { projectId: flags['project'] } : cfg.projectId ? { projectId: cfg.projectId } : {}),
    };
    saveCliConfig(nextCfg, configPath);
    out(`Saved Zyvan CLI credentials to ${configPath} (baseUrl=${nextCfg.baseUrl})`);
    return 0;
  }

  if (command === 'whoami') {
    const maskedKey = cfg.apiKey
      ? `${cfg.apiKey.slice(0, 14)}${'•'.repeat(Math.max(0, Math.min(8, cfg.apiKey.length - 14)))}`
      : null;
    out(
      JSON.stringify(
        {
          configPath,
          baseUrl: cfg.baseUrl,
          projectId: cfg.projectId || null,
          authenticated: Boolean(cfg.apiKey),
          apiKey: maskedKey,
        },
        null,
        2
      )
    );
    return 0;
  }

  if (command === 'events') {
    const sub = positional[1];
    if (!cfg.apiKey) {
      errOut('Error: Not logged in. Run "zyvan login --api-key <key>" first.');
      return 1;
    }

    if (sub === 'list') {
      const qs = new URLSearchParams();
      if (typeof flags['status'] === 'string') qs.set('status', flags['status']);
      if (typeof flags['event-type'] === 'string') qs.set('eventType', flags['event-type']);
      if (typeof flags['limit'] === 'string') qs.set('limit', flags['limit']);
      const suffix = qs.toString() ? `?${qs.toString()}` : '';
      const res = await fetchFn(`${cfg.baseUrl}/v1/events${suffix}`, {
        method: 'GET',
        headers: buildHeaders(cfg),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        errOut(`Failed (${res.status}): ${JSON.stringify(json)}`);
        return 1;
      }
      out(JSON.stringify(json, null, 2));
      return 0;
    }

    if (sub === 'get') {
      const eventId = positional[2];
      if (!eventId) {
        errOut('Error: eventId is required (zyvan events get <eventId>)');
        return 1;
      }
      const res = await fetchFn(`${cfg.baseUrl}/v1/events/${encodeURIComponent(eventId)}`, {
        method: 'GET',
        headers: buildHeaders(cfg),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        errOut(`Failed (${res.status}): ${JSON.stringify(json)}`);
        return 1;
      }
      out(JSON.stringify(json, null, 2));
      return 0;
    }

    if (sub === 'replay') {
      const eventId = positional[2];
      if (!eventId) {
        errOut('Error: eventId is required (zyvan events replay <eventId>)');
        return 1;
      }
      const idempotencyKey = `cli_evt_replay_${eventId}_${Date.now()}`;
      const res = await fetchFn(`${cfg.baseUrl}/v1/events/${encodeURIComponent(eventId)}/replay`, {
        method: 'POST',
        headers: buildHeaders(cfg, { 'Idempotency-Key': idempotencyKey }),
        body: JSON.stringify({}),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        errOut(`Failed (${res.status}): ${JSON.stringify(json)}`);
        return 1;
      }
      out(JSON.stringify(json, null, 2));
      return 0;
    }

    errOut(`Unknown events subcommand '${sub || ''}'. Use 'events list', 'events get <id>', or 'events replay <id>'.`);
    return 1;
  }

  if (command === 'destinations') {
    const sub = positional[1];
    if (!cfg.apiKey) {
      errOut('Error: Not logged in. Run "zyvan login --api-key <key>" first.');
      return 1;
    }

    if (sub === 'list') {
      const res = await fetchFn(`${cfg.baseUrl}/v1/destinations`, {
        method: 'GET',
        headers: buildHeaders(cfg),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        errOut(`Failed (${res.status}): ${JSON.stringify(json)}`);
        return 1;
      }
      out(JSON.stringify(json, null, 2));
      return 0;
    }

    if (sub === 'test') {
      const destId = positional[2];
      if (!destId) {
        errOut('Error: destinationId is required (zyvan destinations test <destinationId>)');
        return 1;
      }
      const res = await fetchFn(`${cfg.baseUrl}/v1/destinations/${encodeURIComponent(destId)}/test`, {
        method: 'POST',
        headers: buildHeaders(cfg),
        body: JSON.stringify({}),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        errOut(`Failed (${res.status}): ${JSON.stringify(json)}`);
        return 1;
      }
      out(JSON.stringify(json, null, 2));
      return 0;
    }

    errOut(`Unknown destinations subcommand '${sub || ''}'. Use 'destinations list' or 'destinations test <id>'.`);
    return 1;
  }

  if (command === 'trigger') {
    const eventType = positional[1];
    if (!eventType) {
      errOut('Error: eventType is required (e.g. zyvan trigger invoice.paid --data \'{"amount":500}\')');
      return 1;
    }
    if (!cfg.apiKey) {
      errOut('Error: Not logged in. Run "zyvan login --api-key <key>" first.');
      return 1;
    }

    let data: Record<string, unknown> = { triggered_by: 'zyvan-cli' };
    if (typeof flags['data'] === 'string') {
      try {
        data = JSON.parse(flags['data']) as Record<string, unknown>;
      } catch {
        errOut('Error: --data must be valid JSON');
        return 1;
      }
    }

    const idempotencyKey =
      typeof flags['idempotency-key'] === 'string'
        ? flags['idempotency-key']
        : `cli_${crypto.randomUUID()}`;

    const res = await fetchFn(`${cfg.baseUrl}/v1/events`, {
      method: 'POST',
      headers: buildHeaders(cfg, { 'Idempotency-Key': idempotencyKey }),
      body: JSON.stringify({
        type: eventType,
        idempotency_key: idempotencyKey,
        ...(typeof flags['tenant'] === 'string' ? { tenant_id: flags['tenant'] } : {}),
        data,
      }),
    });

    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      errOut(`Failed (${res.status}): ${JSON.stringify(json)}`);
      return 1;
    }
    out(JSON.stringify(json, null, 2));
    return 0;
  }

  if (command === 'dlq') {
    const sub = positional[1];
    if (!cfg.apiKey) {
      errOut('Error: Not logged in. Run "zyvan login --api-key <key>" first.');
      return 1;
    }

    if (sub === 'list') {
      const status = typeof flags['status'] === 'string' ? flags['status'] : 'open';
      const res = await fetchFn(`${cfg.baseUrl}/v1/dead-letters?status=${encodeURIComponent(status)}`, {
        method: 'GET',
        headers: buildHeaders(cfg),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        errOut(`Failed (${res.status}): ${JSON.stringify(json)}`);
        return 1;
      }
      out(JSON.stringify(json, null, 2));
      return 0;
    }

    if (sub === 'replay') {
      const dlqId = positional[2];
      if (!dlqId) {
        errOut('Error: deadLetterId is required (zyvan dlq replay <id>)');
        return 1;
      }
      const idempotencyKey = `cli_replay_${dlqId}_${Date.now()}`;
      const res = await fetchFn(`${cfg.baseUrl}/v1/dead-letters/${encodeURIComponent(dlqId)}/replay`, {
        method: 'POST',
        headers: buildHeaders(cfg, { 'Idempotency-Key': idempotencyKey }),
        body: JSON.stringify({}),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        errOut(`Failed (${res.status}): ${JSON.stringify(json)}`);
        return 1;
      }
      out(JSON.stringify(json, null, 2));
      return 0;
    }

    if (sub === 'summary') {
      const res = await fetchFn(`${cfg.baseUrl}/v1/dead-letters/summary`, {
        method: 'GET',
        headers: buildHeaders(cfg),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        errOut(`Failed (${res.status}): ${JSON.stringify(json)}`);
        return 1;
      }
      out(JSON.stringify(json, null, 2));
      return 0;
    }

    if (sub === 'dismiss') {
      const dlqId = positional[2];
      if (!dlqId) {
        errOut('Error: deadLetterId is required (zyvan dlq dismiss <id>)');
        return 1;
      }
      const reason = typeof flags['reason'] === 'string' ? flags['reason'] : 'Dismissed via Zyvan CLI';
      const res = await fetchFn(`${cfg.baseUrl}/v1/dead-letters/${encodeURIComponent(dlqId)}/dismiss`, {
        method: 'POST',
        headers: buildHeaders(cfg),
        body: JSON.stringify({ reason }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        errOut(`Failed (${res.status}): ${JSON.stringify(json)}`);
        return 1;
      }
      out(JSON.stringify(json, null, 2));
      return 0;
    }

    if (sub === 'resolve') {
      const dlqId = positional[2];
      const note = typeof flags['note'] === 'string' ? flags['note'] : undefined;
      if (!dlqId || !note) {
        errOut('Error: deadLetterId and --note are required (zyvan dlq resolve <id> --note "...")');
        return 1;
      }
      const res = await fetchFn(`${cfg.baseUrl}/v1/dead-letters/${encodeURIComponent(dlqId)}/resolve`, {
        method: 'POST',
        headers: buildHeaders(cfg),
        body: JSON.stringify({ resolution: note }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        errOut(`Failed (${res.status}): ${JSON.stringify(json)}`);
        return 1;
      }
      out(JSON.stringify(json, null, 2));
      return 0;
    }

    errOut(`Unknown dlq subcommand '${sub || ''}'. Use 'dlq list', 'dlq summary', 'dlq replay <id>', 'dlq dismiss <id>', or 'dlq resolve <id> --note <text>'.`);
    return 1;
  }

  if (command === 'listen') {
    const forwardTo = typeof flags['forward-to'] === 'string' ? flags['forward-to'] : undefined;
    if (!forwardTo) {
      errOut('Error: --forward-to is required (e.g. zyvan listen --forward-to http://localhost:3000/webhooks)');
      return 1;
    }

    const createRes = await fetchFn(`${cfg.baseUrl}/v1/sandbox/inboxes`, {
      method: 'POST',
      headers: buildHeaders(cfg),
      body: JSON.stringify({ name: 'Zyvan CLI Tunnel Receiver' }),
    });
    const created = (await createRes.json().catch(() => ({}))) as {
      data?: { token: string; receiverUrl: string; signingSecret?: string };
      message?: string;
    };
    if (!createRes.ok || !created.data) {
      errOut(`Unable to create sandbox inbox (${createRes.status}): ${created.message || ''}`);
      return 1;
    }

    const { token, receiverUrl, signingSecret } = created.data;
    out(`Zyvan CLI listener active!`);
    out(`  Sandbox Receiver URL : ${receiverUrl}`);
    if (signingSecret) out(`  Signing Secret       : ${signingSecret}`);
    out(`  Forwarding to        : ${forwardTo}`);
    out(`Press Ctrl+C to stop listening.\n`);

    const seen = new Set<string>();
    const intervalMs = typeof flags['interval-ms'] === 'string' ? parseInt(flags['interval-ms'], 10) : 1500;
    const maxPolls = typeof flags['max-polls'] === 'string' ? parseInt(flags['max-polls'], 10) : Infinity;

    let polls = 0;
    while (polls < maxPolls) {
      polls++;
      try {
        const pollRes = await fetchFn(`${cfg.baseUrl}/v1/sandbox/inboxes/${encodeURIComponent(token)}`, {
          headers: buildHeaders(cfg),
        });
        if (pollRes.ok) {
          const pollJson = (await pollRes.json()) as {
            data?: {
              requests?: Array<{
                id: string;
                method: string;
                body: string;
                signatureHeader?: string | null;
                timestampHeader?: string | null;
              }>;
            };
          };
          const items = (pollJson.data?.requests || []).slice().reverse();
          for (const item of items) {
            if (seen.has(item.id)) continue;
            seen.add(item.id);
            const fwdHeaders: Record<string, string> = { 'Content-Type': 'application/json' };
            if (item.signatureHeader) fwdHeaders['X-Zyvan-Signature'] = item.signatureHeader;
            if (item.timestampHeader) fwdHeaders['X-Zyvan-Timestamp'] = item.timestampHeader;
            const fwd = await fetchFn(forwardTo, {
              method: item.method || 'POST',
              headers: fwdHeaders,
              body: item.body,
            });
            out(`[${new Date().toLocaleTimeString()}] ${item.method} -> ${forwardTo} [${fwd.status}]`);
          }
        }
      } catch (err: any) {
        errOut(`Forwarding poll error: ${err?.message || String(err)}`);
      }
      if (polls < maxPolls) {
        await new Promise((r) => setTimeout(r, intervalMs));
      }
    }
    return 0;
  }

  errOut(`Unknown command '${command}'. Run 'zyvan --help' for usage.`);
  return 1;
}
