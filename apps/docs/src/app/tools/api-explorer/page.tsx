'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import { FileCode, ArrowLeft, RefreshCw, ExternalLink, Search, Terminal } from 'lucide-react';
import { DOCS_BASE_PATH, SITE_CONFIG } from '@/lib/constants';
import { ApiPlayground } from '@/components/mdx/ApiPlayground';

interface OpenApiOperation {
  method: string;
  path: string;
  tag: string;
  summary: string;
}

const FALLBACK_ENDPOINTS: OpenApiOperation[] = [
  { method: 'POST', path: '/v1/events', tag: 'Events', summary: 'Ingest event with idempotency guarantee and fan-out' },
  { method: 'GET', path: '/v1/events', tag: 'Events', summary: 'List ingested events with cursor pagination & delivery summaries' },
  { method: 'GET', path: '/v1/events/{id}', tag: 'Events', summary: 'Inspect event payload, deliveries, and per-attempt timeline' },
  { method: 'POST', path: '/v1/events/{id}/replay', tag: 'Events', summary: 'Replay deliveries for an event' },
  { method: 'POST', path: '/v1/destinations', tag: 'Destinations', summary: 'Create SSRF-validated destination endpoint' },
  { method: 'GET', path: '/v1/destinations', tag: 'Destinations', summary: 'List webhook destinations' },
  { method: 'POST', path: '/v1/destinations/{id}/test', tag: 'Destinations', summary: 'Send live signed endpoint.ping test delivery' },
  { method: 'POST', path: '/v1/destinations/{id}/rotate-secret', tag: 'Destinations', summary: 'Zero-downtime signing secret rotation' },
  { method: 'GET', path: '/v1/destinations/{destinationId}/deliveries', tag: 'Deliveries', summary: 'List deliveries for a destination' },
  { method: 'GET', path: '/v1/dead-letters', tag: 'Dead Letters', summary: 'List dead-letter items with status & reason filtering' },
  { method: 'GET', path: '/v1/dead-letters/summary', tag: 'Dead Letters', summary: 'Aggregated DLQ operational summary counts' },
  { method: 'POST', path: '/v1/dead-letters/{id}/replay', tag: 'Dead Letters', summary: 'Safely replay a dead letter (requires Idempotency-Key)' },
  { method: 'POST', path: '/v1/tenants', tag: 'Tenants', summary: 'Create customer tenant with isolated rate/concurrency quotas' },
  { method: 'GET', path: '/v1/usage', tag: 'Usage & Audit', summary: 'Get delivery KPIs, SQL time-series buckets, and p50/p95/p99 latency percentiles' },
  { method: 'GET', path: '/v1/audit-logs', tag: 'Usage & Audit', summary: 'List organization security audit logs' },
  { method: 'GET', path: '/v1/billing/plans', tag: 'Billing', summary: 'Public plan limits & pricing matrix' },
  { method: 'POST', path: '/v1/sandbox/inboxes', tag: 'Sandbox', summary: 'Create ephemeral webhook receiver inbox' },
];

const METHOD_COLORS: Record<string, string> = {
  GET: 'bg-emerald-950/50 border-emerald-500/35 text-emerald-400',
  POST: 'bg-blue-950/50 border-blue-500/35 text-blue-400',
  PATCH: 'bg-orange-950/50 border-orange-500/35 text-orange-400',
  DELETE: 'bg-red-950/50 border-red-500/35 text-red-400',
};

export default function ApiExplorerPage() {
  const [operations, setOperations] = useState<OpenApiOperation[]>(FALLBACK_ENDPOINTS);
  const [specSource, setSpecSource] = useState<'live' | 'fallback'>('fallback');
  const [loadingSpec, setLoadingSpec] = useState(false);
  const [filterText, setFilterText] = useState('');
  const [selectedTag, setSelectedTag] = useState<string>('All');

  const fetchLiveSpec = async () => {
    setLoadingSpec(true);
    try {
      const res = await fetch(`${DOCS_BASE_PATH}/api/proxy/openapi.json`);
      if (!res.ok) throw new Error('Spec unavailable');
      const spec = (await res.json()) as {
        paths?: Record<string, Record<string, { tags?: string[]; summary?: string }>>;
      };
      if (spec.paths) {
        const parsed: OpenApiOperation[] = [];
        for (const [routePath, methods] of Object.entries(spec.paths)) {
          for (const [method, meta] of Object.entries(methods)) {
            parsed.push({
              method: method.toUpperCase(),
              path: routePath,
              tag: meta.tags?.[0] || 'General',
              summary: meta.summary || routePath,
            });
          }
        }
        if (parsed.length > 0) {
          setOperations(parsed);
          setSpecSource('live');
        }
      }
    } catch {
      setSpecSource('fallback');
    } finally {
      setLoadingSpec(false);
    }
  };

  useEffect(() => {
    fetchLiveSpec();
  }, []);

  const tags = useMemo(() => {
    const unique = Array.from(new Set(operations.map((o) => o.tag)));
    return ['All', ...unique];
  }, [operations]);

  const filteredOps = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    return operations.filter((op) => {
      const tagOk = selectedTag === 'All' || op.tag === selectedTag;
      const textOk =
        !q ||
        op.path.toLowerCase().includes(q) ||
        op.summary.toLowerCase().includes(q) ||
        op.method.toLowerCase().includes(q);
      return tagOk && textOk;
    });
  }, [operations, selectedTag, filterText]);

  return (
    <div className="min-h-screen bg-[var(--t-bg)] text-[var(--t-text)] font-sans py-8 px-4 sm:px-8">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--t-border)] pb-5">
          <div className="space-y-1.5">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs text-[var(--t-muted)] hover:text-[var(--t-green)] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Docs Home
            </Link>
            <h1 className="font-heading text-2xl sm:text-3xl font-medium text-[var(--t-heading)] flex items-center gap-2.5">
              <FileCode className="w-6 h-6 text-[var(--t-green)]" />
              <span>OpenAPI 3.1 &amp; Interactive API Explorer</span>
            </h1>
            <p className="text-sm text-[var(--t-muted)]">
              Browse live route contracts from <code className="font-mono text-[var(--t-green)]">/openapi.json</code> and test endpoints against your connected Zyvan workspace.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`font-mono rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                specSource === 'live'
                  ? 'border-[#22C55E]/35 bg-[#22C55E]/10 text-[#22C55E]'
                  : 'border-amber-500/35 bg-amber-500/10 text-amber-400'
              }`}
            >
              {specSource === 'live' ? '● Live API Spec Loaded' : 'Cached Route Catalog (Start API for Live Spec)'}
            </span>
            <button
              type="button"
              onClick={fetchLiveSpec}
              disabled={loadingSpec}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#1B241F] bg-[#0B0D0C] px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-[#22C55E]/40 transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingSpec ? 'motion-safe:animate-spin' : ''}`} />
              <span>Refresh Spec</span>
            </button>
            <a
              href={`${SITE_CONFIG.apiUrl}/openapi.json`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#1B241F] bg-[#0B0D0C] px-3 py-1.5 text-xs font-mono text-zinc-300 hover:border-[#22C55E]/40 hover:text-[#22C55E] transition-colors"
            >
              <span>openapi.json</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>

        {/* OpenAPI Catalog Grid */}
        <section className="rounded-xl border border-[#1B241F] bg-[#080A09] p-5 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {tags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setSelectedTag(tag)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    selectedTag === tag
                      ? 'bg-[#22C55E] text-black font-semibold'
                      : 'bg-[#0B0D0C] border border-[#1B241F] text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-64">
              <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-2.5" />
              <input
                type="text"
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                placeholder="Filter endpoints..."
                className="w-full rounded-lg border border-[#1B241F] bg-[#0B0D0C] pl-8 pr-3 py-1.5 text-xs text-zinc-200 placeholder-zinc-500 focus:border-[#22C55E]/50 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-80 overflow-y-auto pr-1 scrollbar-thin">
            {filteredOps.map((op) => (
              <motion.div
                key={`${op.method}-${op.path}`}
                whileHover={{ x: 2 }}
                className="rounded-lg border border-[#141A17] bg-[#0B0D0C] p-3 flex items-start justify-between gap-3 hover:border-[#22C55E]/35 transition-colors"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`font-mono rounded border px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                        METHOD_COLORS[op.method] || METHOD_COLORS.GET
                      }`}
                    >
                      {op.method}
                    </span>
                    <code className="font-mono text-xs text-zinc-100 font-semibold truncate">
                      {op.path}
                    </code>
                  </div>
                  <p className="text-xs text-zinc-400 truncate">{op.summary}</p>
                </div>
                <span className="font-mono text-[10px] text-zinc-500 shrink-0 uppercase">
                  {op.tag}
                </span>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Live Request Playground */}
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-[#22C55E]" />
            <h2 className="font-heading text-base font-medium tracking-tight text-[var(--t-heading)]">
              Live Request Runner
            </h2>
          </div>
          <ApiPlayground />
        </section>
      </div>
    </div>
  );
}
