import type { Metadata } from 'next';
import Link from 'next/link';
import { buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'Terms of Service',
  description:
    'Terms of service for Zyvan webhook reliability infrastructure, acceptable use, delivery guarantees, and plan quotas.',
  path: '/terms',
});

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-background py-16 px-4 sm:px-8">
      <div className="max-w-3xl mx-auto space-y-6 bg-white border border-border rounded-2xl p-8 shadow-xs">
        <div className="border-b border-border pb-4 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Terms of Service</h1>
            <p className="text-xs font-mono text-muted-foreground mt-1">Effective Date: December 2026</p>
          </div>
          <Link href="/" className="text-xs font-mono text-zinc-600 hover:text-zinc-950 underline">
            Back to Home
          </Link>
        </div>

        <section className="space-y-2 text-sm text-zinc-700 leading-relaxed">
          <h2 className="text-base font-semibold text-zinc-950">1. Acceptable Use</h2>
          <p>
            Zyvan webhook infrastructure may not be used to probe internal networks, bypass egress restrictions, launch denial-of-service traffic, or transmit unlawful payloads. Automated SSRF protection enforces private IP and metadata endpoint filtering.
          </p>
        </section>

        <section className="space-y-2 text-sm text-zinc-700 leading-relaxed">
          <h2 className="text-base font-semibold text-zinc-950">2. Delivery Guarantees</h2>
          <p>
            Zyvan guarantees at-least-once event delivery attempts with composite idempotency keys and Dead-Letter Queue preservation within your workspace quota limits.
          </p>
        </section>

        <section className="space-y-2 text-sm text-zinc-700 leading-relaxed">
          <h2 className="text-base font-semibold text-zinc-950">3. Billing &amp; Quotas</h2>
          <p>
            Usage beyond monthly plan limits may pause new ingestions with HTTP 402 quota errors until upgraded or until the next billing cycle resets.
          </p>
        </section>
      </div>
    </div>
  );
}
