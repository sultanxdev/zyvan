'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/lib/auth-context';
import {
  apiClient,
  WebhookDestination,
  TenantRecord,
  DestinationPingResult,
} from '@/lib/api-client';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Icon } from '@/components/ui/icon';
import {
  ServerIcon,
  PlusSignIcon,
  RefreshIcon,
  PlayIcon,
  CheckmarkCircle02Icon,
  CopyIcon,
  Tick01Icon,
  Cancel01Icon,
  ShieldCheckIcon,
  Delete02Icon,
  Alert01Icon,
  RotateRight01Icon,
} from '@hugeicons/core-free-icons';

export default function DestinationsPage() {
  const { project, organization } = useAuth();
  const [destinations, setDestinations] = useState<WebhookDestination[]>([]);
  const [tenants, setTenants] = useState<TenantRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  // Create form fields
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [eventTypesRaw, setEventTypesRaw] = useState('');
  const [selectedTenantId, setSelectedTenantId] = useState('');
  const [rateLimit, setRateLimit] = useState(25);
  const [maxAttempts, setMaxAttempts] = useState(5);
  const [submitting, setSubmitting] = useState(false);

  // Per-destination operational state
  const [pingResults, setPingResults] = useState<Record<string, { loading: boolean; result?: DestinationPingResult }>>({});
  const [rotatedSecret, setRotatedSecret] = useState<{ destId: string; secret: string } | null>(null);
  const [copiedSecret, setCopiedSecret] = useState(false);

  const fetchDestinations = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [dests, tenantList] = await Promise.all([
        apiClient.getDestinations(),
        apiClient.getTenants().catch(() => [] as TenantRecord[]),
      ]);
      setDestinations(dests);
      setTenants(tenantList);
    } catch (err: any) {
      setError(err?.message || 'Unable to load destinations.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDestinations();
  }, [fetchDestinations, project?.id, organization?.id]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      const eventTypes = eventTypesRaw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      await apiClient.createDestination({
        name: name.trim() || undefined,
        url: url.trim(),
        eventTypes,
        tenantId: selectedTenantId || undefined,
        rateLimit,
        maxAttempts,
      });
      setName('');
      setUrl('');
      setEventTypesRaw('');
      setSelectedTenantId('');
      setModalOpen(false);
      await fetchDestinations();
    } catch (err: any) {
      setError(err?.message || 'Failed to create destination');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTestPing = async (destId: string) => {
    setPingResults((prev) => ({ ...prev, [destId]: { loading: true } }));
    try {
      const result = await apiClient.testDestination(destId);
      setPingResults((prev) => ({ ...prev, [destId]: { loading: false, result } }));
    } catch (err: any) {
      setPingResults((prev) => ({
        ...prev,
        [destId]: {
          loading: false,
          result: {
            success: false,
            destinationUrl: '',
            statusCode: null,
            latencyMs: 0,
            outcome: 'error',
            error: err?.message || 'Test ping failed',
          },
        },
      }));
    }
  };

  const handleTogglePause = async (dest: WebhookDestination) => {
    setError(null);
    try {
      if (dest.active) {
        await apiClient.pauseDestination(dest.id);
      } else {
        await apiClient.resumeDestination(dest.id);
      }
      await fetchDestinations();
    } catch (err: any) {
      setError(err?.message || 'Failed to update destination status');
    }
  };

  const handleRotateSecret = async (destId: string) => {
    setError(null);
    try {
      const rotated = await apiClient.rotateDestinationSecret(destId);
      setRotatedSecret({ destId, secret: rotated.secret });
      await fetchDestinations();
    } catch (err: any) {
      setError(err?.message || 'Failed to rotate signing secret');
    }
  };

  const handleDelete = async (destId: string) => {
    if (!confirm('Delete this webhook destination? Pending deliveries cannot continue to it.')) return;
    setError(null);
    try {
      await apiClient.deleteDestination(destId);
      await fetchDestinations();
    } catch (err: any) {
      setError(err?.message || 'Failed to delete destination');
    }
  };

  const copySecret = (secret: string) => {
    navigator.clipboard.writeText(secret);
    setCopiedSecret(true);
    setTimeout(() => setCopiedSecret(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-border/80">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Webhook Destinations
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Registered endpoints receiving AES-256-GCM encrypted HMAC-SHA256 signed deliveries
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={fetchDestinations} className="text-xs bg-white h-9">
            <Icon icon={RefreshIcon} size={14} className={loading ? 'animate-spin' : ''} />
          </Button>
          <Button variant="glow" size="sm" onClick={() => setModalOpen(true)} className="flex items-center gap-1.5 text-xs h-9">
            <Icon icon={PlusSignIcon} size={15} />
            <span>Add Destination</span>
          </Button>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-mono text-red-700 flex items-center gap-2">
          <Icon icon={Alert01Icon} size={16} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {rotatedSecret && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 font-mono text-xs space-y-2">
          <div className="flex items-center justify-between">
            <strong className="text-emerald-900">New Signing Secret Rotated (shown once)</strong>
            <button onClick={() => setRotatedSecret(null)} className="text-emerald-700 hover:text-emerald-950 cursor-pointer">
              <Icon icon={Cancel01Icon} size={14} />
            </button>
          </div>
          <p className="text-emerald-800 text-[11px]">
            Update your consumer webhook verification secret. Previous secret remains active in{' '}
            <code>X-Zyvan-Signature-Previous</code> until the next rotation.
          </p>
          <div className="p-2.5 rounded-lg bg-zinc-950 text-zinc-100 flex items-center justify-between gap-2">
            <span className="truncate">{rotatedSecret.secret}</span>
            <button
              onClick={() => copySecret(rotatedSecret.secret)}
              className="p-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-white cursor-pointer shrink-0"
            >
              <Icon icon={copiedSecret ? Tick01Icon : CopyIcon} size={14} className={copiedSecret ? 'text-[#00DC5A]' : ''} />
            </button>
          </div>
        </div>
      )}

      {destinations.length === 0 && !loading ? (
        <Card className="bg-white border-border shadow-xs py-14 text-center">
          <Icon icon={ServerIcon} size={36} className="mx-auto mb-3 text-zinc-400" />
          <CardTitle className="text-base">No Webhook Destinations Configured</CardTitle>
          <CardDescription className="text-xs mt-1">
            Add an HTTPS webhook endpoint (or spin up a Sandbox Inbox in Simulator) to start receiving events.
          </CardDescription>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {destinations.map((dest) => {
            const pingState = pingResults[dest.id];
            const tenant = tenants.find((t) => t.id === dest.tenantId);

            return (
              <Card key={dest.id} className="bg-white border-border shadow-xs flex flex-col justify-between">
                <CardHeader className="p-5 pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <CardTitle className="text-base text-foreground font-semibold flex items-center gap-2">
                        <span className="truncate">{dest.name || 'Webhook Endpoint'}</span>
                        <span
                          title={dest.active ? 'Active' : dest.disabledReason || 'Paused'}
                          className={`size-2 rounded-full shrink-0 ${dest.active ? 'bg-[#00DC5A]' : 'bg-amber-500'}`}
                        />
                        {!dest.active && (
                          <Badge variant="warning" className="text-[10px]">
                            Paused
                          </Badge>
                        )}
                      </CardTitle>
                      <CardDescription className="font-mono text-xs text-zinc-600 pt-1 truncate">
                        {dest.url}
                      </CardDescription>
                    </div>
                    <Badge variant="pill" className="text-[10px] shrink-0">
                      {dest.rateLimit} req/s
                    </Badge>
                  </div>
                </CardHeader>

                <CardContent className="px-5 py-3 space-y-3">
                  <div className="p-3 rounded-xl border border-border bg-secondary/30 font-mono text-xs flex items-center justify-between">
                    <div className="flex items-center gap-2 truncate pr-2">
                      <Icon icon={ShieldCheckIcon} size={16} className="text-[#00DC5A] shrink-0" />
                      <span className="text-zinc-500 text-[11px] shrink-0">SECRET STATUS:</span>
                      <span className="text-zinc-800 truncate">
                        {dest.secretConfigured ? 'AES-256 Encrypted (whsec_••••••••)' : 'Not configured'}
                      </span>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleRotateSecret(dest.id)}
                      className="h-7 px-2 text-[11px] bg-white shrink-0"
                    >
                      <Icon icon={RotateRight01Icon} size={12} className="mr-1" />
                      Rotate
                    </Button>
                  </div>

                  <div className="flex flex-wrap gap-1.5 text-[11px] font-mono">
                    {dest.eventTypes && dest.eventTypes.length > 0 ? (
                      dest.eventTypes.map((et) => (
                        <span key={et} className="px-2 py-0.5 rounded bg-zinc-100 text-zinc-800 border border-zinc-200">
                          {et}
                        </span>
                      ))
                    ) : (
                      <span className="px-2 py-0.5 rounded bg-zinc-100 text-zinc-600">All event types (*)</span>
                    )}
                    {tenant && (
                      <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200">
                        tenant: {tenant.externalId}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[11px] font-mono text-muted-foreground pt-1">
                    <div>
                      Retry Policy:{' '}
                      <strong className="text-zinc-800">{dest.retryPolicy?.maxAttempts || 5} attempts</strong>
                    </div>
                    <div>
                      Created: <span className="text-zinc-700">{new Date(dest.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>

                  {pingState?.result && (
                    <div
                      className={`p-2.5 rounded-lg border font-mono text-[11px] ${
                        pingState.result.success
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                          : 'bg-red-50 border-red-200 text-red-700'
                      }`}
                    >
                      {pingState.result.success ? (
                        <span>
                          ✓ Live ping returned HTTP {pingState.result.statusCode} in {pingState.result.latencyMs}ms
                        </span>
                      ) : (
                        <span>
                          ✕ Ping failed ({pingState.result.statusCode || pingState.result.outcome}):{' '}
                          {pingState.result.error || 'Error'}
                        </span>
                      )}
                    </div>
                  )}
                </CardContent>

                <CardFooter className="p-5 pt-3 border-t border-border/60 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleTogglePause(dest)}
                      className="h-8 text-xs bg-white"
                    >
                      {dest.active ? 'Pause' : 'Resume'}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDelete(dest.id)}
                      className="h-8 px-2.5 text-xs text-red-600 hover:bg-red-50 bg-white"
                      title="Delete destination"
                    >
                      <Icon icon={Delete02Icon} size={14} />
                    </Button>
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleTestPing(dest.id)}
                    disabled={pingState?.loading}
                    className="h-8 text-xs bg-white"
                  >
                    {pingState?.loading ? (
                      <span className="flex items-center gap-1.5">
                        <Icon icon={RefreshIcon} size={13} className="animate-spin" />
                        Pinging...
                      </span>
                    ) : (
                      <span className="flex items-center gap-1.5">
                        <Icon icon={PlayIcon} size={13} />
                        Send Test Ping
                      </span>
                    )}
                  </Button>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
          <div className="w-full max-w-lg bg-white rounded-2xl border border-border p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-border/80 pb-3">
              <div>
                <h3 className="text-base font-bold text-foreground">Register Webhook Destination</h3>
                <p className="text-xs text-muted-foreground">SSRF-checked HTTPS delivery target</p>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="size-8 rounded-lg border border-border flex items-center justify-center text-zinc-500 hover:text-foreground cursor-pointer"
              >
                <Icon icon={Cancel01Icon} size={16} />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4 font-mono text-xs">
              <div>
                <label className="block text-zinc-800 font-semibold mb-1">DESTINATION NAME</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Production Billing Receiver"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-white text-foreground focus:outline-none focus:ring-2 focus:ring-zinc-950 font-mono text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-zinc-800 font-semibold mb-1">TARGET WEBHOOK URL</label>
                <input
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://api.merchant.com/v1/webhooks"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-white text-foreground focus:outline-none focus:ring-2 focus:ring-zinc-950 font-mono text-xs"
                  required
                />
                <p className="text-[11px] text-zinc-500 mt-1">
                  Protected by Zyvan SSRF DNS Guard (private IP &amp; loopback ranges are rejected).
                </p>
              </div>

              <div>
                <label className="block text-zinc-800 font-semibold mb-1">
                  EVENT SUBSCRIPTIONS (COMMA-SEPARATED, OPTIONAL)
                </label>
                <input
                  type="text"
                  value={eventTypesRaw}
                  onChange={(e) => setEventTypesRaw(e.target.value)}
                  placeholder="e.g. invoice.*, customer.updated (blank = all)"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-white text-foreground focus:outline-none focus:ring-2 focus:ring-zinc-950 font-mono text-xs"
                />
              </div>

              {tenants.length > 0 && (
                <div>
                  <label className="block text-zinc-800 font-semibold mb-1">
                    SCOPED TENANT (OPTIONAL)
                  </label>
                  <select
                    value={selectedTenantId}
                    onChange={(e) => setSelectedTenantId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-white text-foreground focus:outline-none focus:ring-2 focus:ring-zinc-950 font-mono text-xs"
                  >
                    <option value="">All project events (unscoped)</option>
                    {tenants.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.externalId})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-zinc-800 font-semibold mb-1">RATE LIMIT (REQ/S)</label>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={rateLimit}
                    onChange={(e) => setRateLimit(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-white text-foreground focus:outline-none focus:ring-2 focus:ring-zinc-950 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-zinc-800 font-semibold mb-1">MAX RETRIES</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={maxAttempts}
                    onChange={(e) => setMaxAttempts(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-white text-foreground focus:outline-none focus:ring-2 focus:ring-zinc-950 text-xs font-mono"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-border flex items-center justify-end gap-2">
                <Button variant="outline" size="sm" type="button" onClick={() => setModalOpen(false)}>
                  Cancel
                </Button>
                <Button variant="glow" size="sm" type="submit" disabled={submitting}>
                  {submitting ? 'Creating...' : 'Save Destination'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
