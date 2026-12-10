import type { Metadata } from 'next';
import { SITE_CONFIG } from '@/lib/constants';

export const metadata: Metadata = {
  title: 'Webhook Inbox',
  description:
    'Ephemeral webhook receiver sandbox to capture, inspect, and verify live Zyvan webhook payloads.',
  alternates: {
    canonical: `${SITE_CONFIG.url}/tools/webhook-inbox`,
  },
};

export default function WebhookInboxLayout({ children }: { children: React.ReactNode }) {
  return children;
}
