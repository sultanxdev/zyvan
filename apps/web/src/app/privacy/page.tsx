import type { Metadata } from 'next';
import Link from 'next/link';
import { buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'Privacy Policy',
  description:
    'How Zyvan processes account metadata, encrypts webhook signing secrets with AES-256-GCM, and manages payload retention.',
  path: '/privacy',
});

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-background py-16 px-4 sm:px-8">
      <div className="max-w-3xl mx-auto space-y-6 bg-white border border-border rounded-2xl p-8 shadow-xs">
        <div className="border-b border-border pb-4 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Privacy Policy</h1>
            <p className="text-xs font-mono text-muted-foreground mt-1">Effective Date: December 2026</p>
          </div>
          <Link href="/" className="text-xs font-mono text-zinc-600 hover:text-zinc-950 underline">
            Back to Home
          </Link>
        </div>

        <section className="space-y-2 text-sm text-zinc-700 leading-relaxed">
          <h2 className="text-base font-semibold text-zinc-950">1. Data We Process</h2>
          <p>
            Zyvan collects account authentication metadata (email, name, OAuth provider identifier), workspace audit logs, and webhook payload metadata required to deliver events reliably.
          </p>
        </section>

        <section className="space-y-2 text-sm text-zinc-700 leading-relaxed">
          <h2 className="text-base font-semibold text-zinc-950">2. Encryption &amp; Security</h2>
          <p>
            Destination signing secrets are encrypted at rest with AES-256-GCM. Machine API keys are salted/peppered and hashed using SHA-256 before storage. Sensitive headers and secrets are redacted from structured application logs.
          </p>
        </section>

        <section className="space-y-2 text-sm text-zinc-700 leading-relaxed">
          <h2 className="text-base font-semibold text-zinc-950">3. Retention Controls</h2>
          <p>
            Event payloads and delivery attempt histories are retained according to your workspace plan window (7 days on Developer, 30 days on Scale, 90 days on Enterprise) and pruned automatically afterward.
          </p>
        </section>
      </div>
    </div>
  );
}
