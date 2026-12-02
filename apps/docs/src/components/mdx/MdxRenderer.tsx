import React from 'react';
import Link from 'next/link';
import { MDXRemote } from 'next-mdx-remote/rsc';
import remarkGfm from 'remark-gfm';
import { MDX_COMPONENTS } from './index';
import { CodeBlock } from './CodeGroup';
import { MermaidDiagram } from './MermaidDiagram';

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9 -]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

function extractHeadingText(node: React.ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(extractHeadingText).join('');
  }
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
    return extractHeadingText(node.props.children);
  }
  return '';
}

function createHeading(level: 1 | 2 | 3 | 4) {
  const HeadingComponent = ({
    children,
    ...props
  }: React.HTMLAttributes<HTMLHeadingElement>) => {
    const text = extractHeadingText(children).trim();
    const id = props.id || slugify(text);

    const baseClasses = {
      1: 'text-2xl sm:text-3xl font-medium tracking-tight text-[var(--t-heading)] mb-4 mt-8 first:mt-0 font-heading [&_code]:text-[0.85em] [&_code]:font-mono',
      2: 'text-xl sm:text-2xl font-medium tracking-tight text-[var(--t-heading)] mb-3 mt-10 border-b border-[var(--t-border)] pb-2.5 font-heading group [&_code]:text-[0.82em] [&_code]:font-mono',
      3: 'text-base sm:text-lg font-medium text-[var(--t-heading)] mb-2 mt-8 font-heading group [&_code]:text-[0.85em] [&_code]:font-mono',
      4: 'text-sm sm:text-base font-medium text-[var(--t-heading)] mb-2 mt-6 font-heading [&_code]:text-[0.88em]',
    };

    const Tag = `h${level}` as 'h1' | 'h2' | 'h3' | 'h4';

    return React.createElement(
      Tag,
      {
        id,
        className: baseClasses[level],
        ...props,
      },
      React.createElement(
        React.Fragment,
        null,
        children,
        level === 2 || level === 3
          ? React.createElement(
              'a',
              {
                href: `#${id}`,
                className:
                  'ml-2 inline-block align-baseline opacity-0 group-hover:opacity-100 text-[var(--t-green)] font-mono text-sm transition-opacity no-underline focus:opacity-100',
                'aria-label': `Direct link to ${text}`,
              },
              '#'
            )
          : null
      )
    );
  };

  HeadingComponent.displayName = `Heading${level}`;
  return HeadingComponent;
}

const htmlComponents = {
  h1: createHeading(1),
  h2: createHeading(2),
  h3: createHeading(3),
  h4: createHeading(4),
  p: (props: React.HTMLAttributes<HTMLParagraphElement>) => (
    <p className="text-[15px] leading-7 text-[var(--t-text)]/90 my-4 font-sans" {...props} />
  ),
  strong: (props: React.HTMLAttributes<HTMLElement>) => (
    <strong className="font-semibold text-[var(--t-heading)]" {...props} />
  ),
  em: (props: React.HTMLAttributes<HTMLElement>) => (
    <em className="italic text-[var(--t-text)]/90" {...props} />
  ),
  a: ({ href, children, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement>) => {
    const isInternal = href && (href.startsWith('/') || href.startsWith('#'));
    if (isInternal) {
      return (
        <Link
          href={href || '#'}
          className="font-medium text-[#22C55E] hover:underline underline-offset-4 decoration-[#22C55E]/40 hover:decoration-[#22C55E] transition-colors"
          {...props}
        >
          {children}
        </Link>
      );
    }
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="font-medium text-[#22C55E] hover:underline underline-offset-4 decoration-[#22C55E]/40 hover:decoration-[#22C55E] transition-colors"
        {...props}
      >
        {children}
      </a>
    );
  },
  ul: (props: React.HTMLAttributes<HTMLUListElement>) => (
    <ul className="list-disc list-outside space-y-2 my-4 text-[15px] text-[var(--t-text)]/90 pl-5 font-sans" {...props} />
  ),
  ol: (props: React.HTMLAttributes<HTMLOListElement>) => (
    <ol className="list-decimal list-outside space-y-2 my-4 text-[15px] text-[var(--t-text)]/90 pl-5 font-sans" {...props} />
  ),
  li: (props: React.HTMLAttributes<HTMLLIElement>) => (
    <li className="leading-7 marker:text-[var(--t-green)]" {...props} />
  ),
  blockquote: (props: React.HTMLAttributes<HTMLQuoteElement>) => (
    <blockquote
      className="border-l-2 border-[var(--t-green)]/45 bg-[var(--t-surface)] pl-4 py-2.5 my-5 text-sm text-[var(--t-text)]/90 rounded-r-lg font-sans"
      {...props}
    />
  ),
  hr: () => <hr className="my-8 border-[var(--t-border)]" />,
  table: (props: React.HTMLAttributes<HTMLTableElement>) => (
    <div className="my-6 w-full overflow-x-auto rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)]">
      <table className="w-full text-left text-xs sm:text-[13px] font-sans" {...props} />
    </div>
  ),
  thead: (props: React.HTMLAttributes<HTMLTableSectionElement>) => (
    <thead className="border-b border-[var(--t-border)] bg-[var(--t-elevated)] text-[var(--t-heading)] font-semibold" {...props} />
  ),
  th: (props: React.ThHTMLAttributes<HTMLTableCellElement>) => (
    <th className="px-4 py-3 text-left font-semibold text-[var(--t-heading)]" {...props} />
  ),
  td: (props: React.TdHTMLAttributes<HTMLTableCellElement>) => (
    <td className="border-t border-[var(--t-border)] px-4 py-3 text-[var(--t-text)]/90 leading-relaxed" {...props} />
  ),
  code: ({ children, className, ...props }: React.HTMLAttributes<HTMLElement>) => {
    return (
      <code
        className="rounded-md bg-[var(--t-elevated)] border border-[var(--t-border)] px-1.5 py-0.5 text-[0.85em] text-[var(--t-heading)] font-mono"
        {...props}
      >
        {children}
      </code>
    );
  },
  pre: ({ children }: React.HTMLAttributes<HTMLPreElement>) => {
    const childEl = React.isValidElement<{ className?: string; children?: React.ReactNode }>(children)
      ? children
      : null;

    if (childEl) {
      const className = childEl.props.className || '';
      const langMatch = /language-([a-zA-Z0-9_-]+)/.exec(className);
      const language = langMatch ? langMatch[1] : 'text';
      const rawCode =
        typeof childEl.props.children === 'string'
          ? childEl.props.children
          : Array.isArray(childEl.props.children)
          ? childEl.props.children.join('')
          : '';

      if (language === 'mermaid' && rawCode) {
        return <MermaidDiagram chart={rawCode} />;
      }

      if (rawCode) {
        return <CodeBlock code={rawCode} language={language} />;
      }
    }

    return (
      <div className="my-5 rounded-xl border border-[var(--t-border)] bg-[var(--t-code-bg)] p-4 overflow-x-auto text-[13px] font-mono text-zinc-300">
        <pre>{children}</pre>
      </div>
    );
  },
};

export const combinedMdxComponents = {
  ...htmlComponents,
  ...MDX_COMPONENTS,
};

export function MdxRenderer({ source }: { source: string }) {
  return (
    <div className="mdx-body max-w-none text-[var(--t-text)]/90 font-sans">
      <MDXRemote
        source={source}
        components={combinedMdxComponents}
        options={{
          mdxOptions: {
            remarkPlugins: [remarkGfm],
          },
        }}
      />
    </div>
  );
}
