import type { Metadata } from 'next';
import { buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'Accept Invitation',
  description: 'Accept an organization invitation on Zyvan.',
  path: '/accept-invite',
  noIndex: true,
});

export default function AcceptInviteLayout({ children }: { children: React.ReactNode }) {
  return children;
}
