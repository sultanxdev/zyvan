'use client';

import React, { useState } from 'react';
import { DOCS_BASE_PATH, DOCS_LINKS } from '@/lib/constants';
import { useDocsAuth } from '@/lib/docs-auth-context';
import {
  Terminal,
  Play,
  Copy,
  Check,
  Eye,
  EyeOff,
  AlertTriangle,
  RefreshCw,
  Server,
  Lock,
} from 'lucide-react';

interface PresetEndpoint {
  id: string;
  label: string;
  method: 'GET' | 'POST';
  path: string;
  defaultHeaders: Record<string, string>;
  defaultBody?: string;
  description: string;
}

const PRESET_ENDPOINTS: PresetEndpoint[] = [
  {
    id: 'send_event',
    label: 'Send Event',
    method: 'POST',
    path: '/v1/events',
    description: 'Ingest an event with atomic database deduplication and fan-out',
    defaultHeaders: { 'Content-Type': 'application/json' },
    defaultBody: JSON.stringify(
      {
        type: 'order.completed',
        tenant_id: 'tenant_acme',
        data: {
          order_id: 'ord_998124',
          amount: 14900,
          currency: 'USD',
          customer_email: 'buyer@example.com',
        },
      },
      null,
      2
    ),
  },
  {
    id: 'list_events',
    label: 'List Events',
    method: 'GET',
    path: '/v1/events?limit=10',
    description: 'Query historical events with cursor pagination',
    defaultHeaders: {},
  },
  {
    id: 'create_destination',
    label: 'Create Destination',
    method: 'POST',
    path: '/v1/destinations',
    description: 'Register an SSRF-validated HTTPS destination endpoint',
    defaultHeaders: { 'Content-Type': 'application/json' },
    defaultBody: JSON.stringify(
      {
        name: 'Orders Receiver',
        url: 'https://httpbin.org/post',
        eventTypes: ['order.*'],
        rateLimit: 25,
        retryPolicy: { maxAttempts: 5, baseDelay: 1, maxDelay: 3600 },
      },
      null,
      2
    ),
  },
  {
    id: 'list_destinations',
    label: 'List Destinations',
    method: 'GET',
    path: '/v1/destinations',
    description: 'List registered webhook endpoints',
    defaultHeaders: {},
  },
  {
    id: 'create_tenant',
    label: 'Create Tenant',
    method: 'POST',
    path: '/v1/tenants',
    description: 'Provision an end-customer tenant with isolated rate limits',
    defaultHeaders: { 'Content-Type': 'application/json' },
    defaultBody: JSON.stringify(
      {
        externalId: 'cust_acme_01',
        name: 'Acme Corporation',
        rateLimit: 100,
        concurrencyLimit: 10,
      },
      null,
      2
    ),
  },
  {
    id: 'list_tenants',
    label: 'List Tenants',
    method: 'GET',
    path: '/v1/tenants',
    description: 'List project-scoped customer tenants',
    defaultHeaders: {},
  },
  {
    id: 'dlq_summary',
    label: 'DLQ Summary',
    method: 'GET',
    path: '/v1/dead-letters/summary',
    description: 'Aggregated triage metrics across failed deliveries',
    defaultHeaders: {},
  },
  {
    id: 'usage_metrics',
    label: 'Usage Analytics',
    method: 'GET',
    path: '/v1/usage?interval=hour',
    description: 'SQL time-series delivery counts and p50/p95/p99 latencies',
    defaultHeaders: {},
  },
  {
    id: 'openapi_spec',
    label: 'OpenAPI 3.1 Spec',
    method: 'GET',
    path: '/openapi.json',
    description: 'Fetch machine-readable OpenAPI 3.1 specification (no API key required)',
    defaultHeaders: {},
  },
];

export function ApiPlayground() {
  const { isAuthenticated, user, activeProject } = useDocsAuth();
  const [selectedEndpointId, setSelectedEndpointId] = useState<string>('send_event');
  const [customPath, setCustomPath] = useState<string>(PRESET_ENDPOINTS[0].path);
  const [apiKey, setApiKey] = useState<string>('');
  const [showKey, setShowKey] = useState<boolean>(false);
  const [idempotencyKey, setIdempotencyKey] = useState<string>('tx_ord_998124_stripe');
  const [bodyText, setBodyText] = useState<string>(PRESET_ENDPOINTS[0].defaultBody || '');

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [responseStatus, setResponseStatus] = useState<number | null>(null);
  const [responseStatusText, setResponseStatusText] = useState<string>('');
  const [responseBody, setResponseBody] = useState<string | null>(null);
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [isBackendOffline, setIsBackendOffline] = useState<boolean>(false);
  const [copiedResponse, setCopiedResponse] = useState<boolean>(false);
  const [copiedCurl, setCopiedCurl] = useState<boolean>(false);

  const activePreset = PRESET_ENDPOINTS.find((p) => p.id === selectedEndpointId) || PRESET_ENDPOINTS[0];

  const handleSelectPreset = (presetId: string) => {
    setSelectedEndpointId(presetId);
    const preset = PRESET_ENDPOINTS.find((p) => p.id === presetId)!;
    setCustomPath(preset.path);
    setBodyText(preset.defaultBody || '');
    setResponseBody(null);
    setResponseStatus(null);
    setIsBackendOffline(false);
  };

  const generateUuid = () => {
    const key = `tx_evt_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
    setIdempotencyKey(key);
  };

  const buildCurlSnippet = () => {
    const cleanPath = customPath.startsWith('/') ? customPath : `/${customPath}`;
    const parts = [`curl -X ${activePreset.method} "http://localhost:4000${cleanPath}"`];
    if (apiKey.trim()) {
      parts.push(`  -H "Authorization: Bearer ${apiKey.trim()}"`);
    } else {
      parts.push(`  -H "Authorization: Bearer zyvan_live_..."`);
    }
    if (activePreset.method === 'POST') {
      parts.push(`  -H "Content-Type: application/json"`);
      if (idempotencyKey.trim()) {
        parts.push(`  -H "Idempotency-Key: ${idempotencyKey.trim()}"`);
      }
      parts.push(`  -d '${bodyText.replace(/\n\s*/g, ' ')}'`);
    }
    return parts.join(' \\\n');
  };

  const handleSendRequest = async () => {
    setIsLoading(true);
    setResponseStatus(null);
    setResponseBody(null);
    setIsBackendOffline(false);
    const startTime = performance.now();

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };

      if (apiKey.trim()) {
        headers['Authorization'] = `Bearer ${apiKey.trim()}`;
      }

      if (activeProject?.id) {
        headers['X-Project-Id'] = activeProject.id;
      }

      if (activePreset.method === 'POST' && idempotencyKey.trim()) {
        headers['Idempotency-Key'] = idempotencyKey.trim();
      }

      const normalizedPath = customPath.startsWith('/') ? customPath : `/${customPath}`;
      const proxyUrl = `${DOCS_BASE_PATH}/api/proxy${normalizedPath}`;

      const res = await fetch(proxyUrl, {
        method: activePreset.method,
        credentials: 'include',
        headers,
        body: activePreset.method === 'POST' ? bodyText : undefined,
      });

      const elapsed = Math.round(performance.now() - startTime);
      setLatencyMs(elapsed);
      setResponseStatus(res.status);
      setResponseStatusText(res.statusText);

      const data = await res.text();
      let formatted = data;
      try {
        const json = JSON.parse(data);
        formatted = JSON.stringify(json, null, 2);
        if (res.status === 503 && json?.error?.code === 'BACKEND_UNAVAILABLE') {
          setIsBackendOffline(true);
        }
      } catch {
        // plain text
      }

      setResponseBody(formatted);
    } catch (err: unknown) {
      const elapsed = Math.round(performance.now() - startTime);
      setLatencyMs(elapsed);
      setResponseStatus(503);
      setResponseStatusText('Service Unavailable');
      setIsBackendOffline(true);
      setResponseBody(
        JSON.stringify(
          {
            error: {
              code: 'CONNECTION_FAILED',
              message: 'Failed to connect to the documentation proxy.',
              details: err instanceof Error ? err.message : String(err),
            },
          },
          null,
          2
        )
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="my-8 rounded-xl border border-[#1B241F] bg-[#070908] p-5 font-mono shadow-2xl space-y-5">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-[#141A17] pb-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Terminal className="w-4 h-4 text-[#22C55E]" />
            <h3 className="font-heading font-medium text-sm text-zinc-100">Interactive OpenAPI Explorer</h3>
          </div>
          <p className="text-[11px] text-zinc-400">
            Execute real API requests via the Zyvan documentation proxy or test against /openapi.json.
          </p>
        </div>

        <button
          type="button"
          onClick={async () => {
            await navigator.clipboard.writeText(buildCurlSnippet());
            setCopiedCurl(true);
            setTimeout(() => setCopiedCurl(false), 2000);
          }}
          className="flex items-center gap-1.5 rounded-lg border border-[#1B241F] bg-[#0B0D0C] px-2.5 py-1 text-[11px] text-zinc-300 hover:text-white cursor-pointer"
        >
          {copiedCurl ? <Check className="w-3 h-3 text-[#22C55E]" /> : <Copy className="w-3 h-3" />}
          <span>{copiedCurl ? 'Copied cURL' : 'Copy cURL'}</span>
        </button>
      </div>

      <div>
        <label className="text-[11px] uppercase tracking-wider text-zinc-400 font-semibold mb-2 block">
          Select Target Endpoint
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {PRESET_ENDPOINTS.map((preset) => {
            const isSelected = preset.id === selectedEndpointId;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSelectPreset(preset.id)}
                className={`flex flex-col items-start p-2.5 rounded-lg border text-left transition-all cursor-pointer ${
                  isSelected
                    ? 'border-[#22C55E] bg-[#101412] shadow-[0_0_10px_rgba(34,197,94,0.1)]'
                    : 'border-[#1B241F] bg-[#0B0D0C] hover:border-zinc-700 text-zinc-400'
                }`}
              >
                <div className="flex items-center gap-1.5 mb-1">
                  <span
                    className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                      preset.method === 'POST'
                        ? 'bg-emerald-950 text-emerald-400 border border-emerald-800/40'
                        : 'bg-blue-950 text-blue-400 border border-blue-800/40'
                    }`}
                  >
                    {preset.method}
                  </span>
                  <span className={`text-xs font-semibold ${isSelected ? 'text-zinc-100' : 'text-zinc-300'}`}>
                    {preset.label}
                  </span>
                </div>
                <span className="text-[10px] text-zinc-500 truncate w-full">{preset.path}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-[11px] font-semibold text-zinc-300 flex items-center gap-1.5">
              <Lock className="w-3 h-3 text-[#22C55E]" />
              API Key
            </label>
            <span className="text-[10px] text-zinc-500 italic">
              {isAuthenticated && activeProject
                ? `Connected: ${user?.email} (${activeProject.name})`
                : 'Optional if signed in'}
            </span>
          </div>
          {!isAuthenticated && (
            <div className="mb-1.5 text-[10px] text-zinc-400">
              Using your console account?{' '}
              <a href={DOCS_LINKS.login} className="text-[#22C55E] hover:underline">
                Sign in to auto-authenticate
              </a>
            </div>
          )}
          <div className="relative">
            <input
              type={showKey ? 'text' : 'password'}
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="zyvan_live_... or zyvan_test_..."
              className="w-full rounded-lg border border-[#1B241F] bg-[#0B0D0C] px-3 py-2 pr-9 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-[#22C55E] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowKey(!showKey)}
              className="absolute right-2.5 top-2.5 text-zinc-400 hover:text-white cursor-pointer"
              aria-label={showKey ? 'Hide API key' : 'Show API key'}
            >
              {showKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {activePreset.method === 'POST' ? (
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-[11px] font-semibold text-zinc-300">Idempotency-Key</label>
              <button
                type="button"
                onClick={generateUuid}
                className="text-[10px] text-[#22C55E] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-2.5 h-2.5" />
                Regenerate
              </button>
            </div>
            <input
              type="text"
              value={idempotencyKey}
              onChange={(e) => setIdempotencyKey(e.target.value)}
              className="w-full rounded-lg border border-[#1B241F] bg-[#0B0D0C] px-3 py-2 text-xs text-zinc-100 focus:border-[#22C55E] focus:outline-none"
            />
          </div>
        ) : (
          <div>
            <label className="text-[11px] font-semibold text-zinc-300 mb-1.5 block">Request Path</label>
            <input
              type="text"
              value={customPath}
              onChange={(e) => setCustomPath(e.target.value)}
              className="w-full rounded-lg border border-[#1B241F] bg-[#0B0D0C] px-3 py-2 text-xs text-zinc-100 focus:border-[#22C55E] focus:outline-none"
            />
          </div>
        )}
      </div>

      {activePreset.method === 'POST' && (
        <div>
          <label className="text-[11px] font-semibold text-zinc-300 mb-1.5 block">JSON Request Body</label>
          <textarea
            rows={7}
            value={bodyText}
            onChange={(e) => setBodyText(e.target.value)}
            className="w-full rounded-lg border border-[#1B241F] bg-[#0B0D0C] p-3 text-xs text-zinc-200 font-mono focus:border-[#22C55E] focus:outline-none leading-relaxed"
          />
        </div>
      )}

      <div className="flex items-center justify-between pt-2 border-t border-[#141A17]">
        <div className="flex items-center gap-2 text-[11px] text-zinc-400 truncate pr-3">
          <span className="font-bold text-zinc-200">{activePreset.method}</span>
          <span className="text-[#22C55E] truncate">{customPath}</span>
        </div>

        <button
          type="button"
          onClick={handleSendRequest}
          disabled={isLoading}
          className="flex items-center gap-2 rounded-lg bg-[#22C55E] px-4 py-2 text-xs font-bold text-black hover:bg-[#16A34A] transition-all disabled:opacity-50 cursor-pointer shrink-0"
        >
          {isLoading ? (
            <>
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              <span>Sending...</span>
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5 fill-black" />
              <span>Send Request</span>
            </>
          )}
        </button>
      </div>

      {responseStatus !== null && (
        <div className="mt-4 rounded-lg border border-[#1B241F] bg-[#0B0D0C] p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-[#141A17] pb-2.5">
            <div className="flex items-center gap-3">
              <span
                className={`flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-bold ${
                  responseStatus >= 200 && responseStatus < 300
                    ? 'bg-emerald-950 text-emerald-400 border border-emerald-800/40'
                    : responseStatus === 401 || responseStatus === 403
                    ? 'bg-amber-950 text-amber-400 border border-amber-800/40'
                    : 'bg-red-950 text-red-400 border border-red-800/40'
                }`}
              >
                <span>{responseStatus >= 200 && responseStatus < 300 ? '✓' : '!'}</span>
                <span>
                  {responseStatus} {responseStatusText}
                </span>
              </span>
              {latencyMs !== null && <span className="text-[11px] text-zinc-500">{latencyMs}ms</span>}
            </div>

            <button
              type="button"
              onClick={async () => {
                if (responseBody) {
                  await navigator.clipboard.writeText(responseBody);
                  setCopiedResponse(true);
                  setTimeout(() => setCopiedResponse(false), 2000);
                }
              }}
              className="flex items-center gap-1.5 text-[11px] text-zinc-400 hover:text-zinc-200 cursor-pointer"
            >
              {copiedResponse ? <Check className="w-3.5 h-3.5 text-[#22C55E]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedResponse ? 'Copied' : 'Copy'}</span>
            </button>
          </div>

          {isBackendOffline && (
            <div className="rounded-lg bg-red-950/30 border border-red-800/40 p-3 flex items-start gap-2.5 text-xs text-red-300">
              <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <div className="space-y-1 text-[11px]">
                <p className="font-semibold text-red-200">Zyvan API Gateway Unavailable</p>
                <p className="text-red-300/80">
                  Run <code className="bg-black/40 px-1 rounded">pnpm --filter @zyvan/api dev</code> to test live API execution on port 4000.
                </p>
              </div>
            </div>
          )}

          <div className="relative">
            <div className="flex items-center gap-1.5 text-[10px] text-zinc-500 mb-1.5">
              <Server className="w-3 h-3 text-zinc-400" />
              <span>Real Proxy Response Payload</span>
            </div>
            <pre className="p-3 rounded-lg bg-[#050505] border border-[#141A17] text-[11px] text-zinc-200 overflow-x-auto max-h-72 leading-relaxed">
              <code>{responseBody}</code>
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
