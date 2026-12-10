import type { Metadata, Viewport } from 'next';
import { Geist, Inter, JetBrains_Mono } from 'next/font/google';
import { MotionConfig } from 'motion/react';
import './globals.css';
import { DOCS_BASE_PATH, SITE_CONFIG, getDocsGeoOtherMeta } from '@/lib/constants';
import { getNavigation, getSearchIndex } from '@/lib/content';
import { DocsShell } from '@/components/layout/DocsShell';

const inter = Inter({
  variable: '--font-inter',
  subsets: ['latin'],
  display: 'swap',
});

const geist = Geist({
  variable: '--font-geist',
  subsets: ['latin'],
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  variable: '--font-jetbrains-mono',
  subsets: ['latin'],
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_CONFIG.url),
  title: {
    default: SITE_CONFIG.title,
    template: '%s — Zyvan Docs',
  },
  description: SITE_CONFIG.description,
  keywords: [
    'webhooks',
    'event delivery',
    'webhook infrastructure',
    'idempotency',
    'dead-letter queue',
    'retry engine',
    'Node.js SDK',
    'OpenAPI',
    'Zyvan',
  ],
  authors: [{ name: 'Zyvan Team', url: SITE_CONFIG.appUrl }],
  creator: 'Zyvan',
  publisher: 'Zyvan',
  category: 'Developer Documentation',
  alternates: {
    canonical: SITE_CONFIG.url,
    types: {
      'text/plain': `${SITE_CONFIG.url}/llms.txt`,
    },
  },
  icons: {
    icon: [
      { url: `${DOCS_BASE_PATH}/icon.png`, type: 'image/png' },
      { url: `${DOCS_BASE_PATH}/logo.png`, type: 'image/png' },
    ],
    shortcut: `${DOCS_BASE_PATH}/logo.png`,
    apple: `${DOCS_BASE_PATH}/logo.png`,
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: SITE_CONFIG.url,
    title: SITE_CONFIG.title,
    description: SITE_CONFIG.description,
    siteName: 'Zyvan Documentation',
    images: [
      {
        url: SITE_CONFIG.ogImage,
        width: 1200,
        height: 630,
        alt: SITE_CONFIG.title,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    site: SITE_CONFIG.twitterHandle,
    creator: SITE_CONFIG.twitterHandle,
    title: SITE_CONFIG.title,
    description: SITE_CONFIG.description,
    images: [SITE_CONFIG.ogImage],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  verification: {
    google: SITE_CONFIG.verification.google,
    other: SITE_CONFIG.verification.bing
      ? { 'msvalidate.01': SITE_CONFIG.verification.bing }
      : undefined,
  },
  other: getDocsGeoOtherMeta(),
};

export const viewport: Viewport = {
  themeColor: '#0A0A0A',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const groups = getNavigation();
  const searchIndex = getSearchIndex();

  return (
    <html
      lang="en"
      className={`dark ${inter.variable} ${geist.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <body className="bg-[var(--t-bg)] text-[var(--t-text)] font-sans antialiased min-h-screen flex flex-col">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:px-3 focus:py-2 focus:bg-[#22C55E] focus:text-black focus:rounded focus:font-semibold text-xs"
        >
          Skip to content
        </a>
        <MotionConfig reducedMotion="user">
          <DocsShell groups={groups} searchIndex={searchIndex}>
            {children}
          </DocsShell>
        </MotionConfig>
      </body>
    </html>
  );
}
