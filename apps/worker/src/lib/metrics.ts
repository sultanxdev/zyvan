// ─────────────────────────────────────────────────────────────
// Zyvan Worker — Prometheus Metrics & Health HTTP Server
// Zero-dependency Prometheus exposition endpoint on port 4001.
// ─────────────────────────────────────────────────────────────

import http from 'node:http';

const attemptCounts = new Map<string, number>();
const retryCounts = new Map<string, number>();
const dlqCounts = new Map<string, number>();
let durationSumSeconds = 0;
let durationCount = 0;
const DURATION_BUCKETS = [0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10];
const durationBucketCounts = new Array<number>(DURATION_BUCKETS.length).fill(0);

export function recordDeliveryAttempt(outcome: string, statusCode: number | null, latencyMs: number): void {
  const code = statusCode !== null ? String(statusCode) : '0';
  const attemptKey = `outcome="${outcome}",status_code="${code}"`;
  attemptCounts.set(attemptKey, (attemptCounts.get(attemptKey) || 0) + 1);

  const sec = Math.max(0, latencyMs / 1000);
  durationSumSeconds += sec;
  durationCount += 1;
  for (let i = 0; i < DURATION_BUCKETS.length; i++) {
    if (sec <= DURATION_BUCKETS[i]) {
      durationBucketCounts[i] += 1;
    }
  }
}

export function recordRetryScheduled(tier: string, reason: string): void {
  const key = `tier="${tier}",reason="${reason}"`;
  retryCounts.set(key, (retryCounts.get(key) || 0) + 1);
}

export function recordDeadLetter(reason: string): void {
  const key = `reason="${reason}"`;
  dlqCounts.set(key, (dlqCounts.get(key) || 0) + 1);
}

export function renderPrometheusMetrics(): string {
  const lines: string[] = [
    '# HELP zyvan_worker_delivery_attempts_total Total webhook delivery attempts executed by worker',
    '# TYPE zyvan_worker_delivery_attempts_total counter',
  ];

  for (const [labels, count] of attemptCounts.entries()) {
    lines.push(`zyvan_worker_delivery_attempts_total{${labels}} ${count}`);
  }

  lines.push(
    '# HELP zyvan_worker_retries_scheduled_total Total delivery retries scheduled into DLX delay queues',
    '# TYPE zyvan_worker_retries_scheduled_total counter'
  );
  for (const [labels, count] of retryCounts.entries()) {
    lines.push(`zyvan_worker_retries_scheduled_total{${labels}} ${count}`);
  }

  lines.push(
    '# HELP zyvan_worker_dead_letters_total Total deliveries moved to Dead Letter Queue by worker',
    '# TYPE zyvan_worker_dead_letters_total counter'
  );
  for (const [labels, count] of dlqCounts.entries()) {
    lines.push(`zyvan_worker_dead_letters_total{${labels}} ${count}`);
  }

  lines.push(
    '# HELP zyvan_worker_delivery_duration_seconds Webhook HTTP delivery latency distribution',
    '# TYPE zyvan_worker_delivery_duration_seconds histogram'
  );
  for (let i = 0; i < DURATION_BUCKETS.length; i++) {
    lines.push(`zyvan_worker_delivery_duration_seconds_bucket{le="${DURATION_BUCKETS[i]}"} ${durationBucketCounts[i]}`);
  }
  lines.push(`zyvan_worker_delivery_duration_seconds_bucket{le="+Inf"} ${durationCount}`);
  lines.push(`zyvan_worker_delivery_duration_seconds_sum ${durationSumSeconds.toFixed(6)}`);
  lines.push(`zyvan_worker_delivery_duration_seconds_count ${durationCount}`);
  lines.push(`zyvan_worker_up 1`);

  return lines.join('\n') + '\n';
}

export function startWorkerMetricsServer(port: number, logger: any): http.Server {
  const server = http.createServer((req, res) => {
    if (req.url === '/metrics') {
      res.writeHead(200, { 'Content-Type': 'text/plain; version=0.0.4; charset=utf-8' });
      res.end(renderPrometheusMetrics());
      return;
    }

    if (req.url === '/health' || req.url === '/ready') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ status: 'ok', service: 'zyvan-worker' }));
      return;
    }

    res.writeHead(404);
    res.end();
  });

  server.listen(port, () => {
    logger.info({ port }, `Worker metrics/health endpoint listening on :${port}`);
  });

  return server;
}
