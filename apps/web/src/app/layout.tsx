import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { AuthProvider } from '@/lib/auth-context';
import { SITE_SEO, getGeoOtherMeta } from '@/lib/seo';

const inter = Inter({
  variable: '--font-inter',
  subsets: ['latin'],
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_SEO.url),
  applicationName: SITE_SEO.name,
  title: {
    default: SITE_SEO.title,
    template: `%s | ${SITE_SEO.name}`,
  },
  description: SITE_SEO.description,
  keywords: SITE_SEO.keywords,
  authors: [{ name: 'Zyvan Engineering', url: SITE_SEO.url }],
  creator: SITE_SEO.name,
  publisher: SITE_SEO.name,
  category: 'Developer Tools',
  alternates: {
    canonical: SITE_SEO.url,
    types: {
      'text/plain': `${SITE_SEO.url}/llms.txt`,
    },
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: SITE_SEO.url,
    siteName: SITE_SEO.name,
    title: SITE_SEO.title,
    description: SITE_SEO.description,
    images: [
      {
        url: SITE_SEO.ogImage,
        width: 1200,
        height: 630,
        alt: SITE_SEO.title,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    site: SITE_SEO.twitterHandle,
    creator: SITE_SEO.twitterHandle,
    title: SITE_SEO.title,
    description: SITE_SEO.description,
    images: [SITE_SEO.ogImage],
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
    google: SITE_SEO.verification.google,
    other: SITE_SEO.verification.bing
      ? { 'msvalidate.01': SITE_SEO.verification.bing }
      : undefined,
  },
  other: getGeoOtherMeta(),
  icons: {
    icon: [
      { url: '/icon.png', type: 'image/png' },
      { url: '/logo.png', type: 'image/png' },
    ],
    shortcut: '/icon.png',
    apple: '/icon.png',
  },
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
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${inter.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground antialiased">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
