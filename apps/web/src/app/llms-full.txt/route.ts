import { NextResponse } from 'next/server';
import { SITE_SEO } from '@/lib/seo';

export const dynamic = 'force-static';

export async function GET() {
  const content = `# ${SITE_SEO.name} — Complete Platform Overview

> ${SITE_SEO.description}

Website: ${SITE_SEO.url}
Documentation: ${SITE_SEO.docsUrl}
Full Documentation Corpus: ${SITE_SEO.docsUrl}/llms-full.txt

## Architecture

Client -> Express API (Auth / Validation / Idempotency) -> PostgreSQL (Source of Truth + Outbox) -> RabbitMQ (Direct + Exponential TTL/DLX Delay Queues) -> Delivery Worker (Rate Limit, Concurrency, Circuit Breaker, HMAC-SHA256) -> Webhook Destination.

## Security & Reliability Guarantees

1. Transactional persistence in PostgreSQL prior to async dispatch.
2. Composite database-level idempotency keys on event ingestion (\`POST /v1/events\`).
3. Per-tenant and per-destination token-bucket rate limits and concurrency caps.
4. Real-time DNS resolution pinning and SSRF blocking for private/link-local IP ranges.
5. AES-256-GCM encryption at rest for destination signing secrets with zero-downtime secret rotation.
6. Immutable delivery attempt timeline and Dead-Letter Queue (DLQ) safe replay.

## Pricing Tiers

- Developer ($0/month): 100,000 webhook deliveries/month, up to 10 active destinations, 7-day retention.
- Scale ($49/month, or $39/month billed annually): 2.5M webhook deliveries/month, unlimited destinations, configurable retries, DLQ replay, 30-day retention.
- Enterprise (Custom): Dedicated clusters, custom IP allowlisting, SSO/SAML, custom retention.

## FAQ

- How does Zyvan protect against event loss?
  Zyvan stores the event and its delivery records in PostgreSQL before delivery begins.
- How does Zyvan handle duplicate webhooks?
  Zyvan uses database-level idempotency keys to prevent the same request from creating duplicate delivery work.
- How does Zyvan handle retries?
  Temporary failures such as timeouts and 5xx responses are retried using configurable backoff.
- How does Zyvan protect webhook destinations?
  Zyvan validates destination URLs and applies real-time DNS pinning and anti-SSRF protections before allowing outbound delivery.
- Can I replay a failed webhook?
  Yes. Replay creates a new delivery attempt while preserving the original delivery and attempt history with full immutable audit trails.
`;

  return new NextResponse(content, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
    },
  });
}
