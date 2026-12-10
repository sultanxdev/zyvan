'use client';

import React, { useState, useCallback } from 'react';
import Link from 'next/link';
import { DOCS_BASE_PATH } from '@/lib/constants';
import { Server, RefreshCw, Copy, Check, ArrowLeft, Trash2, CheckCircle2 } from 'lucide-react';

interface SandboxData {
  token: string;
  name: string;
  receiverUrl: string;
  responseStatus: number;
  responseDelayMs: number;
  signingSecret?: string | null;
  requests?: Array<{
    id: string;
    method: string;
    headers: Record<string, string>;
    body: string;
    signatureHeader?: string | null;
    signatureVerified: boolean | null;
    respondedStatus: number;
    receivedAt: string;
  }>;
}

export default function WebhookInboxPage() {
  const [inbox, setInbox] = useState<SandboxData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const createInbox = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${DOCS_BASE_PATH}/api/proxy/v1/sandbox/inboxes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Docs Ephemeral Webhook Inspector' }),
      });
      const json = (await res.json()) as { data?: SandboxData; message?: string; error?: { message?: string } };
      if (!res.ok) throw new Error(json?.message || json?.error?.message || 'Unable to create sandbox inbox');
      if (json.data) setInbox(json.data);
    } catch (err: any) {
      setError(err?.message || 'API gateway unavailable on port 4000');
    } finally {
      setLoading(false);
    }
  };

  const refreshInbox = useCallback(async () => {
    if (!inbox) return;
    setLoading(true);
    try {
      const res = await fetch(`${DOCS_BASE_PATH}/api/proxy/v1/sandbox/inboxes/${encodeURIComponent(inbox.token)}`);
      const json = (await res.json()) as { data?: SandboxData };
      if (res.ok && json.data) {
        setInbox(json.data);
      }
    } finally {
      setLoading(false);
    }
  }, [inbox]);

  const setStatus = async (status: number) => {
    if (!inbox) return;
    const res = await fetch(`${DOCS_BASE_PATH}/api/proxy/v1/sandbox/inboxes/${encodeURIComponent(inbox.token)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ responseStatus: status }),
    });
    const json = (await res.json()) as { data?: { responseStatus: number } };
    if (res.ok && json.data) {
      setInbox((prev) => (prev ? { ...prev, responseStatus: json.data!.responseStatus } : prev));
    }
  };

  const clearRequests = async () => {
    if (!inbox) return;
    await fetch(`${DOCS_BASE_PATH}/api/proxy/v1/sandbox/inboxes/${encodeURIComponent(inbox.token)}/requests`, {
      method: 'DELETE',
    });
    await refreshInbox();
  };

  return (
    <div className="min-h-screen bg-[var(--t-bg)] text-[var(--t-text)] font-sans py-10 px-4 sm:px-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--t-border)] pb-5">
          <div className="space-y-1">
            <Link href="/" className="inline-flex items-center gap-1.5 text-xs text-[var(--t-muted)] hover:text-[var(--t-green)] transition-colors">
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Docs Home
            </Link>
            <h1 className="font-heading text-2xl sm:text-3xl font-medium text-[var(--t-heading)] flex items-center gap-2.5">
              <Server className="w-6 h-6 text-[var(--t-green)]" />
              Webhook Sandbox Inbox
            </h1>
            <p className="text-sm text-[var(--t-muted)]">
              Spin up an ephemeral HTTP test endpoint, simulate <code className="font-mono text-[var(--t-green)]">200/404/500</code> responses, and inspect HMAC headers live.
            </p>
          </div>

          <button
            type="button"
            onClick={createInbox}
            disabled={loading}
            className="rounded-lg bg-[#22C55E] px-4 py-2 text-xs font-bold text-black hover:bg-[#16A34A] transition-colors cursor-pointer"
          >
            {loading ? 'Provisioning...' : inbox ? 'New Ephemeral Inbox' : 'Create Webhook Inbox'}
          </button>
        </div>

        {error && (
          <div className="p-3.5 rounded-lg bg-red-950/40 border border-red-800/50 text-xs text-red-300">
            {error}
          </div>
        )}

        {inbox && (
          <div className="space-y-5">
            <div className="rounded-xl border border-[#1B241F] bg-[#0B0D0C] p-4 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-zinc-400">ENDPOINT URL:</span>
                <div className="flex items-center gap-2">
                  <span className="text-zinc-500">Respond HTTP:</span>
                  {[200, 404, 500].map((code) => (
                    <button
                      key={code}
                      onClick={() => setStatus(code)}
                      className={`px-2 py-0.5 rounded border cursor-pointer ${
                        inbox.responseStatus === code
                          ? 'bg-[#22C55E] text-black border-[#22C55E] font-bold'
                          : 'bg-[#050505] text-zinc-400 border-[#1B241F]'
                      }`}
                    >
                      {code}
                    </button>
                  ))}
                  <button
                    onClick={refreshInbox}
                    className="p-1.5 rounded border border-[#1B241F] text-zinc-300 hover:text-white cursor-pointer"
                    title="Refresh requests"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                  </button>
                  <button
                    onClick={clearRequests}
                    className="p-1.5 rounded border border-[#1B241F] text-red-400 hover:text-red-300 cursor-pointer"
                    title="Clear requests"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-[#050606] border border-[#141A17]">
                <code className="font-mono text-[#22C55E] truncate">{inbox.receiverUrl}</code>
                <button
                  onClick={async () => {
                    await navigator.clipboard.writeText(inbox.receiverUrl);
                    setCopiedUrl(true);
                    setTimeout(() => setCopiedUrl(false), 2000);
                  }}
                  className="p-1 text-zinc-400 hover:text-white cursor-pointer shrink-0"
                >
                  {copiedUrl ? <Check className="w-4 h-4 text-[#22C55E]" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>

              {inbox.signingSecret && (
                <div className="text-[11px] text-zinc-400">
                  Inbox Verification Secret: <code className="text-zinc-200">{inbox.signingSecret}</code>
                </div>
              )}
            </div>

            <div className="space-y-3">
              <h2 className="font-heading text-sm font-medium text-[var(--t-heading)]">
                Captured Requests ({inbox.requests?.length ?? 0})
              </h2>
              {(!inbox.requests || inbox.requests.length === 0) ? (
                <div className="rounded-xl border border-dashed border-[#1B241F] p-10 text-center text-xs text-zinc-500">
                  Send a POST request or register this URL as a Zyvan Destination, then click Refresh above.
                </div>
              ) : (
                inbox.requests.map((req) => (
                  <div key={req.id} className="rounded-xl border border-[#1B241F] bg-[#0B0D0C] p-4 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 font-bold">
                          {req.method}
                        </span>
                        <span className="text-zinc-400">Returned {req.respondedStatus}</span>
                        {req.signatureVerified === true && (
                          <span className="inline-flex items-center gap-1 text-[#22C55E]">
                            <CheckCircle2 className="w-3.5 h-3.5" /> HMAC Verified
                          </span>
                        )}
                      </div>
                      <span className="text-zinc-500">{new Date(req.receivedAt).toLocaleTimeString()}</span>
                    </div>
                    <pre className="font-mono p-3 rounded bg-[#050606] border border-[#141A17] text-zinc-200 overflow-x-auto max-h-56">
                      {req.body || '(empty body)'}
                    </pre>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
