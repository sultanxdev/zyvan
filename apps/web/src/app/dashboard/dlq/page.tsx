'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/lib/auth-context';
import { apiClient, WebhookDeadLetter, DLQSummary } from '@/lib/api-client';
import { Card, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Icon } from '@/components/ui/icon';
import {
  Alert01Icon,
  RotateRight01Icon,
  RefreshIcon,
  CheckmarkCircle02Icon,
  ServerIcon,
  ShieldCheckIcon,
} from '@hugeicons/core-free-icons';

export default function DeadLetterQueuePage() {
  const { project, organization } = useAuth();
  const [deadLetters, setDeadLetters] = useState<WebhookDeadLetter[]>([]);
  const [summary, setSummary] = useState<DLQSummary | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('open');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchDLQ = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [items, sum] = await Promise.all([
        apiClient.getDeadLetters({ status: statusFilter }),
        apiClient.getDLQSummary().catch(() => null),
      ]);
      setDeadLetters(items);
      setSummary(sum);
      setSelectedIds([]);
    } catch (err: any) {
      setError(err?.message || 'Failed to load Dead-Letter Queue');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    fetchDLQ();
  }, [fetchDLQ, project?.id, organization?.id]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleReplay = async (dlqId: string) => {
    setBusyId(dlqId);
    setMessage(null);
    setError(null);
    try {
      await apiClient.replayDeadLetter(dlqId);
      setMessage(`Replay scheduled for dead letter ${dlqId}`);
      await fetchDLQ();
    } catch (err: any) {
      setError(err?.message || 'Replay failed');
    } finally {
      setBusyId(null);
    }
  };

  const handleDismiss = async (dlqId: string) => {
    setBusyId(dlqId);
    setError(null);
    try {
      await apiClient.dismissDeadLetter(dlqId, 'Dismissed from console triage');
      setMessage(`Dismissed dead letter ${dlqId}`);
      await fetchDLQ();
    } catch (err: any) {
      setError(err?.message || 'Dismiss failed');
    } finally {
      setBusyId(null);
    }
  };

  const handleResolve = async (dlqId: string) => {
    const resolution = prompt('Enter resolution note (min 3 characters):', 'Fixed downstream endpoint');
    if (!resolution || resolution.trim().length < 3) return;
    setBusyId(dlqId);
    setError(null);
    try {
      await apiClient.resolveDeadLetter(dlqId, resolution.trim());
      setMessage(`Resolved dead letter ${dlqId}`);
      await fetchDLQ();
    } catch (err: any) {
      setError(err?.message || 'Resolve failed');
    } finally {
      setBusyId(null);
    }
  };

  const handleBulkAction = async (action: 'replay' | 'dismiss' | 'resolve') => {
    if (selectedIds.length === 0) return;
    setBulkBusy(true);
    setError(null);
    setMessage(null);
    try {
      if (action === 'replay') {
        await apiClient.replayBulkDeadLetters(selectedIds);
        setMessage(`Scheduled bulk replay for ${selectedIds.length} item(s).`);
      } else if (action === 'dismiss') {
        await apiClient.dismissBulkDeadLetters(selectedIds, 'Bulk dismissed from console');
        setMessage(`Dismissed ${selectedIds.length} item(s).`);
      } else {
        await apiClient.resolveBulkDeadLetters(selectedIds, 'Bulk resolved via console');
        setMessage(`Resolved ${selectedIds.length} item(s).`);
      }
      await fetchDLQ();
    } catch (err: any) {
      setError(err?.message || `Bulk ${action} failed`);
    } finally {
      setBulkBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-border/80">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Dead-Letter Queue (DLQ)
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Inspect terminal failures, trigger idempotent replays, and triage incidents safely
          </p>
        </div>

        <Button variant="outline" size="sm" onClick={fetchDLQ} className="text-xs bg-white h-9">
          <Icon icon={RefreshIcon} size={14} className={loading ? 'animate-spin mr-1.5' : 'mr-1.5'} />
          <span>Refresh DLQ</span>
        </Button>
      </div>

      {summary && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-xs">
          {(['open', 'replaying', 'resolved', 'dismissed'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                statusFilter === st
                  ? 'border-zinc-950 bg-zinc-950 text-white'
                  : 'border-border bg-white text-foreground hover:bg-secondary/40'
              }`}
            >
              <span className="text-[10px] uppercase opacity-75 block">{st}</span>
              <strong className="text-xl">{summary.byStatus?.[st] ?? 0}</strong>
            </button>
          ))}
        </div>
      )}

      {message && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-mono text-emerald-800 flex items-center gap-2">
          <Icon icon={CheckmarkCircle02Icon} size={16} className="text-emerald-600 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-mono text-red-700 flex items-center gap-2">
          <Icon icon={Alert01Icon} size={16} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {selectedIds.length > 0 && (
        <div className="p-3 rounded-xl bg-zinc-950 text-white font-mono text-xs flex flex-wrap items-center justify-between gap-3">
          <span>{selectedIds.length} dead letter(s) selected</span>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="glow" disabled={bulkBusy} onClick={() => handleBulkAction('replay')}>
              Replay Selected
            </Button>
            <Button size="sm" variant="outline" disabled={bulkBusy} className="text-zinc-900 bg-white" onClick={() => handleBulkAction('resolve')}>
              Resolve Selected
            </Button>
            <Button size="sm" variant="outline" disabled={bulkBusy} className="text-zinc-900 bg-white" onClick={() => handleBulkAction('dismiss')}>
              Dismiss Selected
            </Button>
          </div>
        </div>
      )}

      <div className="p-4 rounded-xl border border-zinc-200 bg-white shadow-xs font-mono text-xs flex items-start gap-3">
        <Icon icon={ShieldCheckIcon} size={20} className="text-[#00DC5A] mt-0.5 shrink-0" />
        <div>
          <strong className="text-zinc-950 font-bold block mb-0.5">Zero-Overwrite DLQ Guarantee</strong>
          <span className="text-muted-foreground leading-relaxed">
            Replays preserve original failed deliveries and attempt logs in PostgreSQL while creating fresh replay delivery lineages with strict <code className="text-zinc-800 font-bold">Idempotency-Key</code> deduplication.
          </span>
        </div>
      </div>

      <div className="space-y-4">
        {deadLetters.length === 0 ? (
          <Card className="bg-white border-border shadow-xs py-16 text-center">
            <Icon icon={CheckmarkCircle02Icon} size={40} className="mx-auto mb-3 text-emerald-500" />
            <CardTitle className="text-base text-foreground">No {statusFilter} dead letters</CardTitle>
            <CardDescription className="text-xs pt-1">
              Switch status tabs above or trigger a failing endpoint to inspect DLQ recovery.
            </CardDescription>
          </Card>
        ) : (
          deadLetters.map((dlq) => {
            const isChecked = selectedIds.includes(dlq.id);
            const destUrl = dlq.destination?.url || dlq.destinationId;

            return (
              <Card key={dlq.id} className="bg-white border-border shadow-xs overflow-hidden">
                <CardContent className="p-5 font-mono text-xs space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/70 pb-3">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      {dlq.status === 'open' && (
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleSelect(dlq.id)}
                          aria-label={`Select dead letter ${dlq.id}`}
                          className="size-4 accent-zinc-950 cursor-pointer"
                        />
                      )}
                      <span className="font-bold text-zinc-950">{dlq.event?.eventType || dlq.eventId}</span>
                      <Badge variant="destructive" className="text-[10px]">
                        {dlq.attemptCount} attempts · {dlq.reason}
                      </Badge>
                      {dlq.statusCode && (
                        <Badge variant="pill" className="text-[10px]">
                          HTTP {dlq.statusCode}
                        </Badge>
                      )}
                    </div>
                    <span className="text-[11px] text-muted-foreground">
                      {new Date(dlq.createdAt).toLocaleString()}
                    </span>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-zinc-700">
                      <Icon icon={ServerIcon} size={15} className="text-zinc-500 shrink-0" />
                      <span className="truncate">{destUrl}</span>
                    </div>

                    {dlq.errorMessage && (
                      <div className="p-3 rounded-xl bg-red-50/60 border border-red-200/80 text-red-700 text-xs">
                        <strong>Error:</strong> {dlq.errorMessage}
                      </div>
                    )}
                  </div>

                  {dlq.status === 'open' && (
                    <div className="pt-2 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] text-muted-foreground">
                        Event ID: <code>{dlq.eventId}</code>
                      </span>

                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={busyId === dlq.id}
                          onClick={() => handleDismiss(dlq.id)}
                          className="h-8 text-xs bg-white"
                        >
                          Dismiss
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={busyId === dlq.id}
                          onClick={() => handleResolve(dlq.id)}
                          className="h-8 text-xs bg-white"
                        >
                          Resolve
                        </Button>
                        <Button
                          variant="glow"
                          size="sm"
                          onClick={() => handleReplay(dlq.id)}
                          disabled={busyId === dlq.id}
                          className="flex items-center gap-1.5 text-xs h-8 px-4"
                        >
                          <Icon
                            icon={RotateRight01Icon}
                            size={14}
                            className={busyId === dlq.id ? 'animate-spin' : ''}
                          />
                          <span>{busyId === dlq.id ? 'Dispatching...' : 'Replay'}</span>
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
