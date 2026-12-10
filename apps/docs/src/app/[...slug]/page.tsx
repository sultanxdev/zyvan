import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronRight, Clock, ArrowLeft, ArrowRight } from 'lucide-react';
import {
  getAllDocSlugs,
  getDocBySlug,
  getAdjacentDocs,
} from '@/lib/content';
import { MdxRenderer } from '@/components/mdx/MdxRenderer';
import { TableOfContents } from '@/components/layout/TableOfContents';
import { ReadingProgress } from '@/components/layout/ReadingProgress';
import { PageActionsBar, PageFeedback } from '@/components/layout/PageActionsBar';
import { BackLinkButton } from '@/components/layout/BackLinkButton';
import { SITE_CONFIG } from '@/lib/constants';
import { detectSectionFromPathname } from '@/lib/navigation';

interface PageProps {
  params: Promise<{ slug: string[] }>;
}

export async function generateStaticParams() {
  const slugs = getAllDocSlugs();
  return slugs.map((slug) => ({
    slug: slug.split('/'),
  }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const resolvedParams = await params;
  const doc = getDocBySlug(resolvedParams.slug);

  if (!doc) {
    return {
      title: 'Not Found',
    };
  }

  const canonicalUrl = `${SITE_CONFIG.url}/${doc.slug}`;

  return {
    title: doc.frontmatter.title,
    description: doc.frontmatter.description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: `${doc.frontmatter.title} — Zyvan Docs`,
      description: doc.frontmatter.description,
      url: canonicalUrl,
      type: 'article',
      siteName: 'Zyvan Documentation',
      images: [
        {
          url: SITE_CONFIG.ogImage,
          width: 1200,
          height: 630,
          alt: `${doc.frontmatter.title} — Zyvan Docs`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      site: SITE_CONFIG.twitterHandle,
      creator: SITE_CONFIG.twitterHandle,
      title: `${doc.frontmatter.title} — Zyvan Docs`,
      description: doc.frontmatter.description,
      images: [SITE_CONFIG.ogImage],
    },
  };
}

export default async function DocPage({ params }: PageProps) {
  const resolvedParams = await params;
  const doc = getDocBySlug(resolvedParams.slug);

  if (!doc) {
    notFound();
  }

  const { prev, next } = getAdjacentDocs(doc.slug);
  const category =
    doc.frontmatter.sidebar?.group || doc.frontmatter.category || 'Documentation';
  const sectionKey = detectSectionFromPathname(`/${doc.slug}`);
  const sectionRootHref =
    sectionKey === 'api' ? '/api' : sectionKey === 'guides' ? '/guides' : '/';
  const sectionLabel =
    sectionKey === 'api' ? 'API Reference' : sectionKey === 'guides' ? 'Guides' : 'Docs';

  return (
    <>
      <ReadingProgress />
      <div className="flex w-full justify-center gap-6 xl:gap-10 font-sans">
        <div className="min-w-0 w-full max-w-[780px] mx-auto flex-1 px-5 sm:px-8 lg:px-10 py-8 sm:py-10">
          {/* Back Button + Breadcrumb + Reading Time */}
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--t-muted)] mb-5">
            <div className="flex flex-wrap items-center gap-3 min-w-0">
              <BackLinkButton fallbackHref={sectionRootHref} />

              <nav aria-label="Breadcrumbs" className="flex items-center gap-1.5 min-w-0">
                <Link href={sectionRootHref} className="hover:text-[var(--t-text)] transition-colors">
                  {sectionLabel}
                </Link>
                <ChevronRight className="w-3.5 h-3.5 text-[var(--t-muted-dim)] shrink-0" />
                <span className="truncate">{category}</span>
                <ChevronRight className="w-3.5 h-3.5 text-[var(--t-muted-dim)] shrink-0" />
                <span className="text-[var(--t-green)] font-medium truncate">
                  {doc.frontmatter.title}
                </span>
              </nav>
            </div>

            <div className="flex items-center gap-1 font-mono text-[var(--t-muted-dim)] shrink-0">
              <Clock className="w-3.5 h-3.5" />
              <span>{doc.readingTime}</span>
            </div>
          </div>

          {/* Document Header matching Trigger.dev: H1 left + [Copy Markdown] [Open v] right */}
          <header className="mb-8 border-b border-[var(--t-border)] pb-6 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <h1 className="font-heading text-2xl sm:text-3xl font-medium tracking-tight text-[var(--t-heading)]">
                {doc.frontmatter.title}
              </h1>
              <PageActionsBar
                title={doc.frontmatter.title}
                description={doc.frontmatter.description}
                slug={doc.slug}
                rawMarkdown={doc.content}
              />
            </div>

            {doc.frontmatter.description && (
              <p className="text-[15px] text-[var(--t-muted)] leading-relaxed">
                {doc.frontmatter.description}
              </p>
            )}
          </header>

          {/* MDX Body Content */}
          <main id="main-content">
            <MdxRenderer source={doc.content} />
          </main>

          <PageFeedback slug={doc.slug} />

          {/* Prev / Next Navigation */}
          <nav
            aria-label="Previous and Next documents"
            className="mt-8 pt-6 border-t border-[var(--t-border)] grid grid-cols-1 sm:grid-cols-2 gap-4"
          >
            {prev ? (
              <Link
                href={prev.slug ? `/${prev.slug}` : '/'}
                className="flex flex-col rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] p-4 text-left hover:border-[var(--t-active-border)] hover:bg-[var(--t-elevated)] transition-all group"
              >
                <span className="flex items-center gap-1 text-xs text-[var(--t-muted)] mb-1">
                  <ArrowLeft className="w-3.5 h-3.5" /> Previous
                </span>
                <span className="text-sm font-semibold text-[var(--t-heading)] group-hover:text-[var(--t-green)] transition-colors truncate">
                  {prev.title}
                </span>
              </Link>
            ) : (
              <div />
            )}

            {next && (
              <Link
                href={`/${next.slug}`}
                className="flex flex-col items-end rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] p-4 text-right hover:border-[var(--t-active-border)] hover:bg-[var(--t-elevated)] transition-all group"
              >
                <span className="flex items-center gap-1 text-xs text-[var(--t-muted)] mb-1">
                  Next <ArrowRight className="w-3.5 h-3.5" />
                </span>
                <span className="text-sm font-semibold text-[var(--t-heading)] group-hover:text-[var(--t-green)] transition-colors truncate">
                  {next.title}
                </span>
              </Link>
            )}
          </nav>
        </div>

        <TableOfContents toc={doc.toc} slug={doc.slug} />
      </div>
    </>
  );
}
