import { NextResponse } from 'next/server';
import { SITE_SEO } from '@/lib/seo';

export const dynamic = 'force-static';

export async function GET() {
  const lines = [
    `# ${SITE_SEO.name}`,
    ``,
    `> ${SITE_SEO.description}`,
    ``,
    `- Website: ${SITE_SEO.url}`,
    `- Documentation: ${SITE_SEO.docsUrl}`,
    `- Docs LLM Index: ${SITE_SEO.docsUrl}/llms.txt`,
    `- Full Docs Corpus: ${SITE_SEO.docsUrl}/llms-full.txt`,
    `- GitHub: ${SITE_SEO.githubUrl}`,
    ``,
    `## Core Capabilities`,
    ``,
    `- Durable Ingestion: Events are persisted in PostgreSQL via a transactional outbox before asynchronous queue dispatch.`,
    `- Idempotency: Database-level composite idempotency keys prevent duplicate delivery jobs.`,
    `- Retries & Jitter: RabbitMQ DLX/TTL delay queues retry transient 5xx and timeout failures with exponential backoff and full jitter.`,
    `- Zero-Overwrite DLQ Replay: Permanently failed deliveries enter the Dead-Letter Queue with immutable attempt history and safe replay.`,
    `- Outbound Security: HMAC-SHA256 request signing (X-Zyvan-Timestamp, X-Zyvan-Signature, X-Zyvan-Signature-Previous), DNS pinning, and SSRF filtering.`,
    `- Multi-Tenant Isolation: Organization -> Projects -> Tenants -> Destinations -> Events -> Deliveries -> Attempts.`,
    ``,
    `## Key Pages`,
    ``,
    `- [Home](${SITE_SEO.url}/): Platform overview, architecture, features, pricing, and FAQ`,
    `- [Documentation](${SITE_SEO.docsUrl}): Quickstart, TypeScript SDK, REST API reference, and interactive tools`,
    `- [Privacy Policy](${SITE_SEO.url}/privacy): Data processing, encryption, and retention controls`,
    `- [Terms of Service](${SITE_SEO.url}/terms): Acceptable use, delivery guarantees, and quotas`,
  ];

  return new NextResponse(lines.join('\n'), {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
    },
  });
}
