import type { Metadata } from 'next';
import Link from 'next/link';
import { buildPageMetadata } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildPageMetadata({
  title: 'System Status',
  description:
    'Real-time operational status of Zyvan web, documentation, API gateway, PostgreSQL, Redis, and RabbitMQ delivery pipelines.',
  path: '/status',
});

interface ServiceCheck {
  name: string;
  endpoint: string;
  status: 'operational' | 'degraded' | 'unavailable';
  detail: string;
}

async function checkBackendReadiness(): Promise<{
  apiStatus: 'operational' | 'degraded' | 'unavailable';
  database: 'operational' | 'unavailable';
  rabbitmq: 'operational' | 'unavailable';
  redis: 'operational' | 'unavailable';
  detail: string;
}> {
  const apiBase = (process.env.BACKEND_API_URL || '').replace(/\/+$/, '');
  if (!apiBase) {
    return {
      apiStatus: 'unavailable',
      database: 'unavailable',
      rabbitmq: 'unavailable',
      redis: 'unavailable',
      detail: 'BACKEND_API_URL not configured',
    };
  }

  try {
    const res = await fetch(`${apiBase}/ready`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(4000),
    });
    const body = (await res.json().catch(() => ({}))) as {
      database?: string;
      rabbitmq?: string;
      redis?: string;
    };

    const dbOk = body.database === 'ok';
    const mqOk = body.rabbitmq === 'ok';
    const redisOk = body.redis === 'ok';
    const allOk = res.ok && dbOk && mqOk && redisOk;

    return {
      apiStatus: allOk ? 'operational' : res.ok ? 'degraded' : 'unavailable',
      database: dbOk ? 'operational' : 'unavailable',
      rabbitmq: mqOk ? 'operational' : 'unavailable',
      redis: redisOk ? 'operational' : 'unavailable',
      detail: res.ok ? `HTTP ${res.status}` : `HTTP ${res.status}`,
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Connection failed';
    return {
      apiStatus: 'unavailable',
      database: 'unavailable',
      rabbitmq: 'unavailable',
      redis: 'unavailable',
      detail: msg,
    };
  }
}

export default async function StatusPage() {
  const backend = await checkBackendReadiness();
  const checkedAt = new Date().toISOString();

  const services: ServiceCheck[] = [
    {
      name: 'Web & Dashboard Edge',
      endpoint: 'zyvan.dev / app.zyvan.dev',
      status: 'operational',
      detail: 'Cloudflare Workers Edge',
    },
    {
      name: 'Developer Documentation',
      endpoint: 'docs.zyvan.dev',
      status: 'operational',
      detail: 'Cloudflare Workers Edge',
    },
    {
      name: 'Ingestion API Gateway',
      endpoint: process.env.BACKEND_API_URL || 'api.zyvan.dev',
      status: backend.apiStatus,
      detail: backend.detail,
    },
    {
      name: 'PostgreSQL Outbox Store',
      endpoint: 'Primary Database',
      status: backend.database,
      detail: backend.database === 'operational' ? 'Connected' : 'Waiting for API backend',
    },
    {
      name: 'RabbitMQ Delivery Broker',
      endpoint: 'AMQP DLX / Retry Queues',
      status: backend.rabbitmq,
      detail: backend.rabbitmq === 'operational' ? 'Connected' : 'Waiting for API backend',
    },
    {
      name: 'Redis Rate Limit & Cache',
      endpoint: 'Token Bucket & Locks',
      status: backend.redis,
      detail: backend.redis === 'operational' ? 'Connected' : 'Waiting for API backend',
    },
  ];

  const badgeClass = (status: ServiceCheck['status']) => {
    if (status === 'operational') {
      return 'bg-emerald-500/10 text-emerald-700 border-emerald-500/30';
    }
    if (status === 'degraded') {
      return 'bg-amber-500/10 text-amber-700 border-amber-500/30';
    }
    return 'bg-zinc-100 text-zinc-600 border-zinc-300';
  };

  return (
    <div className="min-h-screen bg-background py-16 px-4 sm:px-8">
      <div className="max-w-3xl mx-auto space-y-6 bg-white border border-border rounded-2xl p-8 shadow-xs">
        <div className="border-b border-border pb-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Zyvan System Status</h1>
            <p className="text-xs font-mono text-muted-foreground mt-1">
              Last checked: {checkedAt}
            </p>
          </div>
          <Link href="/" className="text-xs font-mono text-zinc-600 hover:text-zinc-950 underline">
            Back to Home
          </Link>
        </div>

        <div className="divide-y divide-border border border-border rounded-xl overflow-hidden">
          {services.map((svc) => (
            <div key={svc.name} className="flex flex-wrap items-center justify-between gap-3 p-4 bg-white">
              <div>
                <div className="text-sm font-semibold text-zinc-950">{svc.name}</div>
                <div className="text-xs font-mono text-zinc-500">{svc.endpoint}</div>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs text-zinc-500 font-mono">{svc.detail}</span>
                <span
                  className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${badgeClass(svc.status)}`}
                >
                  {svc.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
