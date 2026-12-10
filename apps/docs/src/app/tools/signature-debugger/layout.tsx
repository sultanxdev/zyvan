import type { Metadata } from 'next';
import { SITE_CONFIG } from '@/lib/constants';

export const metadata: Metadata = {
  title: 'Signature Debugger',
  description:
    'Verify and debug Zyvan HMAC-SHA256 webhook signatures, timestamps, and rotated secrets.',
  alternates: {
    canonical: `${SITE_CONFIG.url}/tools/signature-debugger`,
  },
};

export default function SignatureDebuggerLayout({ children }: { children: React.ReactNode }) {
  return children;
}
