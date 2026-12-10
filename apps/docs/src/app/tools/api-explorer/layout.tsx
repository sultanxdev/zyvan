import type { Metadata } from 'next';
import { SITE_CONFIG } from '@/lib/constants';

export const metadata: Metadata = {
  title: 'OpenAPI Explorer',
  description:
    'Interactive OpenAPI 3.1 API explorer and live playground for Zyvan webhook endpoints.',
  alternates: {
    canonical: `${SITE_CONFIG.url}/tools/api-explorer`,
  },
};

export default function ApiExplorerLayout({ children }: { children: React.ReactNode }) {
  return children;
}
