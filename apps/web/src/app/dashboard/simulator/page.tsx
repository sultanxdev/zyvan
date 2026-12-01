'use client';

import React, { useState, useEffect, useRef } from 'react';
import { apiClient, WebhookEvent, SandboxInbox, TenantRecord } from '@/lib/api-client';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Icon } from '@/components/ui/icon';
import {
  PlayIcon,
  RefreshIcon,
  CheckmarkCircle02Icon,
  FlashIcon,
  CopyIcon,
  Tick01Icon,
  ServerIcon,
} from '@hugeicons/core-free-icons';

export default function DashboardSimulatorPage() {
  const [eventType, setEventType] = useState('invoice.payment_succeeded');
  const [tenantId, setTenantId] = useState('');
  const [tenants, setTenants] = useState<TenantRecord[]>([]);
  const [customPayload, setCustomPayload] = useState(
    JSON.stringify(
      {
        invoice_id: 'inv_882910',
        amount: 14900,
        currency: 'USD',
        customer: {
          id: 'cus_99120',
          email: 'finance@acmecorp.com',
        },
      },
      null,
      2
    )
  );
  const [isRunning, setIsRunning] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);
  const [liveEvent, setLiveEvent] = useState<WebhookEvent | null>(null);
  const [inbox, setInbox] = useState<SandboxInbox | null>(null);
  const [creatingInbox, setCreatingInbox] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const pollStopRef = useRef(false);

  useEffect(() => {
    apiClient.getTenants().then(setTenants).catch(() => {});
    return () => {
      pollStopRef.current = true;
    };
  }, []);

  const addLog = (msg: string) => {
    setLogs((prev) => [...prev, `[${new Date().toLocaleTimeString()}] ${msg}`]);
  };

  const handleDispatch = async () => {
    pollStopRef.current = false;
    setIsRunning(true);
    setLogs([]);
    setLiveEvent(null);

    addLog(`POST /v1/events (${eventType}) -> checking idempotency & matching destinations...`);

    try {
      let parsed: Record<string, unknown> = {};
      try {
        parsed = JSON.parse(customPayload);
      } catch {
        throw new Error('JSON payload is invalid JSON. Fix syntax before dispatching.');
      }

      const t0 = performance.now();
      const res = await apiClient.sendEvent({
        eventType,
        payload: parsed,
        tenantId: tenantId || undefined,
      });
      const apiMs = Math.round(performance.now() - t0);

      addLog(`202 Accepted: event_id=${res.event_id} (${apiMs}ms, status=${res.status})`);
      addLog('Polling GET /v1/events/:id for live PostgreSQL / RabbitMQ worker attempts...');

      const deadline = Date.now() + 20_000;
      let seenAttemptCount = 0;

      while (Date.now() < deadline && !pollStopRef.current) {
        await new Promise((r) => setTimeout(r, 700));
        const detail = await apiClient.getEvent(res.event_id);
        setLiveEvent(detail);

        const deliveries = detail.deliveries || [];
        if (deliveries.length === 0) {
          addLog('No active matching destinations for this project/eventType.');
          break;
        }

        const totalAttempts = deliveries.reduce((acc, d) => acc + (d.attempts?.length || 0), 0);
        if (totalAttempts > seenAttemptCount) {
          seenAttemptCount = totalAttempts;
          for (const d of deliveries) {
            const latest = d.attempts?.[d.attempts.length - 1];
            if (latest) {
              addLog(
                `Target ${d.destinationUrl || d.destinationId} -> Attempt #${latest.attemptNo}: ${latest.outcome} (HTTP ${latest.statusCode ?? 'N/A'}, ${latest.latencyMs ?? 0}ms)${latest.errorMessage ? ` - ${latest.errorMessage}` : ''}`
              );
            }
          }
        }

        if (detail.status === 'delivered' || detail.status === 'dead_letter' || detail.status === 'cancelled') {
          addLog(`Final event status: ${detail.status}`);
          break;
        }
      }

      if (inbox) {
        const refreshed = await apiClient.getSandboxInbox(inbox.token).catch(() => null);
        if (refreshed) setInbox(refreshed);
      }
    } catch (err: any) {
      addLog(`Error: ${err?.message || 'Dispatch failed'}`);
    } finally {
      setIsRunning(false);
    }
  };

  const handleCreateSandbox = async () => {
    setCreatingInbox(true);
    try {
      const created = await apiClient.createSandboxInbox('Simulator Ephemeral Receiver');
      setInbox(created);
    } finally {
      setCreatingInbox(false);
    }
  };

  const handleRefreshInbox = async () => {
    if (!inbox) return;
    const latest = await apiClient.getSandboxInbox(inbox.token);
    setInbox(latest);
  };

  const handleChangeSandboxStatus = async (status: number) => {
    if (!inbox) return;
    const updated = await apiClient.updateSandboxInbox(inbox.token, { responseStatus: status });
    setInbox((prev) => (prev ? { ...prev, responseStatus: updated.responseStatus } : prev));
  };

  return (
    <div className="space-y-6">
      <div className="pb-2 border-b border-border/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Live Webhook Dispatcher
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Inject real events into RabbitMQ and stream real PostgreSQL worker delivery attempts
          </p>
        </div>

        <Button variant="outline" size="sm" onClick={handleCreateSandbox} disabled={creatingInbox} className="bg-white text-xs h-9">
          <Icon icon={ServerIcon} size={14} className="mr-1.5" />
          <span>{creatingInbox ? 'Creating Inbox...' : 'New Sandbox Webhook Receiver'}</span>
        </Button>
      </div>

      {inbox && (
        <Card className="bg-white border-border shadow-xs">
          <CardHeader className="p-4 pb-2 flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-sm font-semibold">Ephemeral Sandbox Inbox</CardTitle>
              <CardDescription className="text-xs">
                Captures incoming HTTP requests &amp; verifies HMAC signatures in real time
              </CardDescription>
            </div>
            <div className="flex items-center gap-2 font-mono text-xs">
              <span className="text-zinc-500">Return HTTP:</span>
              {[200, 500, 404].map((code) => (
                <button
                  key={code}
                  onClick={() => handleChangeSandboxStatus(code)}
                  className={`px-2 py-1 rounded border cursor-pointer ${
                    inbox.responseStatus === code
                      ? 'bg-zinc-950 text-white border-zinc-950'
                      : 'bg-white text-zinc-700 border-border'
                  }`}
                >
                  {code}
                </button>
              ))}
              <Button variant="outline" size="sm" onClick={handleRefreshInbox} className="h-7 px-2 bg-white">
                <Icon icon={RefreshIcon} size={12} />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-4 pt-2 space-y-3 font-mono text-xs">
            <div className="p-2.5 rounded-lg bg-zinc-950 text-zinc-100 flex items-center justify-between gap-2">
              <span className="truncate">{inbox.receiverUrl}</span>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(inbox.receiverUrl);
                  setCopiedUrl(true);
                  setTimeout(() => setCopiedUrl(false), 2000);
                }}
                className="p-1 rounded bg-zinc-800 hover:bg-zinc-700 cursor-pointer shrink-0"
              >
                <Icon icon={copiedUrl ? Tick01Icon : CopyIcon} size={13} className={copiedUrl ? 'text-[#00DC5A]' : ''} />
              </button>
            </div>
            <div className="text-[11px] text-muted-foreground">
              Captured requests: <strong>{inbox.requests?.length ?? 0}</strong>{' '}
              {inbox.requests && inbox.requests[0] && (
                <span>
                  — Latest: <code>{inbox.requests[0].method}</code> returned{' '}
                  <code>{inbox.requests[0].respondedStatus}</code>{' '}
                  {inbox.requests[0].signatureVerified === true && '(HMAC Verified ✓)'}
                </span>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <Card className="lg:col-span-6 bg-white border-border shadow-xs">
          <CardHeader className="p-5 pb-3">
            <CardTitle className="text-base text-foreground font-semibold">Event Configuration</CardTitle>
            <CardDescription className="text-xs">Specify event type, optional tenant, and JSON body</CardDescription>
          </CardHeader>
          <CardContent className="p-5 space-y-4 font-mono text-xs">
            <div>
              <label className="block text-zinc-800 font-semibold mb-1.5">EVENT TYPE</label>
              <input
                type="text"
                value={eventType}
                onChange={(e) => setEventType(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-white text-foreground focus:outline-none focus:ring-2 focus:ring-zinc-950 font-mono text-xs"
              />
            </div>

            {tenants.length > 0 && (
              <div>
                <label className="block text-zinc-800 font-semibold mb-1.5">TENANT (OPTIONAL)</label>
                <select
                  value={tenantId}
                  onChange={(e) => setTenantId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-white text-foreground focus:outline-none focus:ring-2 focus:ring-zinc-950 font-mono text-xs"
                >
                  <option value="">Project-wide destinations</option>
                  {tenants.map((t) => (
                    <option key={t.id} value={t.externalId}>
                      {t.name} ({t.externalId})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-zinc-800 font-semibold mb-1.5">JSON PAYLOAD</label>
              <textarea
                rows={10}
                value={customPayload}
                onChange={(e) => setCustomPayload(e.target.value)}
                className="w-full p-3 rounded-lg border border-border bg-zinc-950 text-zinc-100 focus:outline-none focus:ring-2 focus:ring-zinc-800 font-mono text-xs leading-relaxed"
              />
            </div>

            <Button variant="glow" onClick={handleDispatch} disabled={isRunning} className="w-full h-10 font-semibold text-xs">
              {isRunning ? (
                <span className="flex items-center gap-2">
                  <Icon icon={RefreshIcon} size={15} className="animate-spin" />
                  <span>Streaming Real Worker Attempts...</span>
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <Icon icon={PlayIcon} size={15} />
                  <span>Dispatch Real Event</span>
                </span>
              )}
            </Button>
          </CardContent>
        </Card>

        <Card className="lg:col-span-6 bg-zinc-950 border-zinc-800 shadow-xl overflow-hidden font-mono text-xs text-white">
          <CardHeader className="p-4 bg-zinc-900/80 border-b border-zinc-800 flex flex-row items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="size-2.5 rounded-full bg-red-500/80" />
              <span className="size-2.5 rounded-full bg-amber-500/80" />
              <span className="size-2.5 rounded-full bg-emerald-500/80" />
              <span className="text-[11px] text-zinc-400 ml-2">zyvan.events — real delivery trace</span>
            </div>
            {liveEvent && (
              <Badge variant={liveEvent.status === 'delivered' ? 'success' : 'warning'} className="text-[10px]">
                {liveEvent.status}
              </Badge>
            )}
          </CardHeader>
          <CardContent className="p-5 min-h-[380px] flex flex-col justify-between space-y-4">
            <div className="space-y-2 text-zinc-300 leading-relaxed">
              {logs.length === 0 ? (
                <div className="py-24 text-center text-zinc-500">
                  <Icon icon={FlashIcon} size={28} className="mx-auto mb-2 text-zinc-600" />
                  <p>Click &quot;Dispatch Real Event&quot; to monitor PostgreSQL &amp; Worker execution.</p>
                </div>
              ) : (
                logs.map((log, i) => (
                  <div key={i} className="text-[11px] animate-fade-in break-all">
                    <span className="text-zinc-500">{log.slice(0, 11)}</span>
                    <span className="text-zinc-200">{log.slice(11)}</span>
                  </div>
                ))
              )}
            </div>

            {liveEvent && (
              <div className="p-3 rounded-lg bg-zinc-900 border border-zinc-800 text-[11px] flex items-center justify-between text-zinc-300">
                <span className="flex items-center gap-2 text-[#00DC5A]">
                  <Icon icon={CheckmarkCircle02Icon} size={15} />
                  <span>Persisted Event: {liveEvent.id}</span>
                </span>
                <span>{liveEvent.deliveries?.length ?? 0} delivery record(s)</span>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
