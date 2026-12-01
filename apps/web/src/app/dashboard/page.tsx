'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import {
  apiClient,
  WebhookEvent,
  WebhookDestination,
  UsageAnalytics,
} from '@/lib/api-client';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Icon } from '@/components/ui/icon';
import {
  FlashIcon,
  ServerIcon,
  RotateRight01Icon,
  PlayIcon,
  ArrowRight01Icon,
  CheckmarkCircle02Icon,
  Tick01Icon,
  RefreshIcon,
  Alert01Icon,
} from '@hugeicons/core-free-icons';

import { DeliveryChart } from '@/components/dashboard/delivery-chart';
import { LatencyChart } from '@/components/dashboard/latency-chart';

export default function DashboardOverviewPage() {
  const { user, project, organization } = useAuth();
  const [events, setEvents] = useState<WebhookEvent[]>([]);
  const [destinations, setDestinations] = useState<WebhookDestination[]>([]);
  const [usage, setUsage] = useState<UsageAnalytics | null>(null);
  const [range, setRange] = useState<'24h' | '7d'>('24h');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dispatching, setDispatching] = useState(false);
  const [dispatchedSuccess, setDispatchedSuccess] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const interval = range === '24h' ? 'hour' : 'day';
      const [evts, dests, usageRes] = await Promise.all([
        apiClient.getEvents(),
        apiClient.getDestinations(),
        apiClient.getUsage(interval),
      ]);
      setEvents(evts);
      setDestinations(dests);
      setUsage(usageRes);
    } catch (err: any) {
      setError(err?.message || 'Unable to load dashboard telemetry from Zyvan API.');
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    loadData();
  }, [loadData, project?.id, organization?.id]);

  const handleQuickDispatch = async (eventType: string) => {
    setDispatching(true);
    setError(null);
    try {
      await apiClient.sendEvent({
        eventType,
        payload: {
          invoice_id: `inv_${Math.floor(100000 + Math.random() * 900000)}`,
          amount: Math.floor(Math.random() * 50000) + 1000,
          currency: 'USD',
          customer_email: user?.email || 'customer@acme.com',
          dispatched_by: user?.name || 'Dashboard Operator',
        },
      });
      setDispatchedSuccess(true);
      setTimeout(() => setDispatchedSuccess(false), 2500);
      await loadData();
    } catch (err: any) {
      setError(err?.message || 'Failed to dispatch test event');
    } finally {
      setDispatching(false);
    }
  };

  const totalEventsCount = usage?.events.total ?? events.length;
  const deliveredDeliveries = usage?.deliveries.byStatus?.delivered ?? 0;
  const totalDeliveries = usage?.deliveries.total ?? 0;
  const deliveryRate =
    totalDeliveries > 0 ? ((deliveredDeliveries / totalDeliveries) * 100).toFixed(1) : '100.0';
  const totalRetrying = usage?.deliveries.byStatus?.retrying ?? 0;
  const totalDlq = usage?.deadLetters.total ?? 0;

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-border/80">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Infrastructure Overview
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Real-time event delivery pipeline for{' '}
            <span className="font-semibold text-zinc-950">{project?.name || 'Workspace'}</span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="glow"
            size="sm"
            onClick={() => handleQuickDispatch('invoice.payment_succeeded')}
            disabled={dispatching}
            className="flex items-center gap-2 text-xs h-9 px-4"
          >
            {dispatching ? (
              <>
                <Icon icon={RefreshIcon} size={14} className="animate-spin" />
                <span>Queuing Event...</span>
              </>
            ) : dispatchedSuccess ? (
              <>
                <Icon icon={Tick01Icon} size={14} className="text-[#00DC5A]" />
                <span className="text-[#00DC5A]">Dispatched!</span>
              </>
            ) : (
              <>
                <Icon icon={PlayIcon} size={14} />
                <span>Trigger Quick Event</span>
              </>
            )}
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={loadData}
            className="size-9 p-0 flex items-center justify-center bg-white"
            title="Refresh dashboard state"
          >
            <Icon icon={RefreshIcon} size={16} className={loading ? 'animate-spin' : ''} />
          </Button>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-mono text-red-700 flex items-center gap-2">
          <Icon icon={Alert01Icon} size={16} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-white border-border shadow-xs">
          <CardHeader className="p-4 pb-2 flex flex-row items-center justify-between">
            <span className="text-xs font-mono font-semibold text-muted-foreground uppercase">
              Events Ingested
            </span>
            <div className="size-8 rounded-lg bg-secondary flex items-center justify-center">
              <Icon icon={FlashIcon} size={16} className="text-zinc-900" />
            </div>
          </CardHeader>
          <CardContent className="p-4 pt-1">
            <div className="text-2xl font-bold font-mono text-foreground tracking-tight">
              {totalEventsCount.toLocaleString()}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              {totalDeliveries.toLocaleString()} total deliveries queued
            </p>
          </CardContent>
        </Card>

        <Card className="bg-white border-border shadow-xs">
          <CardHeader className="p-4 pb-2 flex flex-row items-center justify-between">
            <span className="text-xs font-mono font-semibold text-muted-foreground uppercase">
              Success Rate
            </span>
            <div className="size-8 rounded-lg bg-secondary flex items-center justify-center">
              <Icon icon={CheckmarkCircle02Icon} size={16} className="text-[#00DC5A]" />
            </div>
          </CardHeader>
          <CardContent className="p-4 pt-1">
            <div className="text-2xl font-bold font-mono text-foreground tracking-tight">
              {deliveryRate}%
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              {deliveredDeliveries.toLocaleString()} successful deliveries
            </p>
          </CardContent>
        </Card>

        <Card className="bg-white border-border shadow-xs">
          <CardHeader className="p-4 pb-2 flex flex-row items-center justify-between">
            <span className="text-xs font-mono font-semibold text-muted-foreground uppercase">
              Configured Endpoints
            </span>
            <div className="size-8 rounded-lg bg-secondary flex items-center justify-center">
              <Icon icon={ServerIcon} size={16} className="text-zinc-900" />
            </div>
          </CardHeader>
          <CardContent className="p-4 pt-1">
            <div className="text-2xl font-bold font-mono text-foreground tracking-tight">
              {destinations.length}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              {destinations.filter((d) => d.active).length} active HMAC destinations
            </p>
          </CardContent>
        </Card>

        <Card className="bg-white border-border shadow-xs">
          <CardHeader className="p-4 pb-2 flex flex-row items-center justify-between">
            <span className="text-xs font-mono font-semibold text-muted-foreground uppercase">
              Retries / DLQ
            </span>
            <div className="size-8 rounded-lg bg-secondary flex items-center justify-center">
              <Icon icon={RotateRight01Icon} size={16} className="text-amber-600" />
            </div>
          </CardHeader>
          <CardContent className="p-4 pt-1">
            <div className="text-2xl font-bold font-mono text-foreground tracking-tight flex items-center gap-2">
              <span>{totalRetrying + totalDlq}</span>
              {totalDlq > 0 && (
                <Badge variant="destructive" className="text-[10px] px-1.5 py-0 font-mono">
                  {totalDlq} in DLQ
                </Badge>
              )}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              Tiered RabbitMQ backoff + DLQ safety
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8">
          <DeliveryChart
            data={apiClient.formatThroughputSeries(usage, range)}
            range={range}
            onRangeChange={setRange}
          />
        </div>
        <div className="lg:col-span-4">
          <LatencyChart metrics={apiClient.formatLatencyMetric(usage)} />
        </div>
      </div>

      <Card className="bg-white border-border shadow-sm overflow-hidden">
        <CardHeader className="p-5 border-b border-border/70 flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base text-foreground font-semibold">
              Recent Webhook Events
            </CardTitle>
            <CardDescription className="text-xs">
              Latest events recorded in PostgreSQL for {project?.name || 'your project'}
            </CardDescription>
          </div>
          <Button variant="outline" size="sm" asChild className="text-xs h-8 bg-white">
            <Link href="/dashboard/events" className="flex items-center gap-1.5">
              <span>View Full Ledger</span>
              <Icon icon={ArrowRight01Icon} size={14} />
            </Link>
          </Button>
        </CardHeader>

        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-secondary/40 border-b border-border text-zinc-600 text-[11px] uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4">Event ID</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Idempotency Key</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Deliveries</th>
                  <th className="py-3 px-4">Created</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {events.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-muted-foreground">
                      No events ingested yet. Click &quot;Trigger Quick Event&quot; above to start.
                    </td>
                  </tr>
                ) : (
                  events.slice(0, 6).map((evt) => {
                    const deliveryCount = evt.deliveries?.length ?? 0;
                    return (
                      <tr key={evt.id} className="hover:bg-secondary/20 transition-colors">
                        <td className="py-3.5 px-4 font-semibold text-zinc-950 truncate max-w-[140px]">
                          {evt.id}
                        </td>
                        <td className="py-3.5 px-4 text-zinc-800">
                          <span className="px-2 py-0.5 rounded bg-secondary font-semibold">
                            {evt.eventType}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-zinc-600 truncate max-w-[160px]">
                          {evt.idempotencyKey}
                        </td>
                        <td className="py-3.5 px-4">
                          <Badge
                            variant={
                              evt.status === 'delivered'
                                ? 'success'
                                : evt.status === 'retrying'
                                  ? 'warning'
                                  : evt.status === 'dead_letter'
                                    ? 'destructive'
                                    : 'default'
                            }
                            className="text-[10px]"
                          >
                            {evt.status}
                          </Badge>
                        </td>
                        <td className="py-3.5 px-4 text-zinc-700">
                          {deliveryCount} target{deliveryCount === 1 ? '' : 's'}
                        </td>
                        <td className="py-3.5 px-4 text-muted-foreground whitespace-nowrap">
                          {new Date(evt.createdAt).toLocaleTimeString()}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <Link
                            href="/dashboard/events"
                            className="text-xs text-zinc-900 font-semibold underline underline-offset-2 hover:text-black"
                          >
                            Inspect
                          </Link>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
