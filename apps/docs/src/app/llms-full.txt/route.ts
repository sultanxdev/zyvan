import { NextResponse } from 'next/server';
import { getAllDocs, getNavigation } from '@/lib/content';
import { SITE_CONFIG } from '@/lib/constants';

export const dynamic = 'force-static';

export async function GET() {
  const groups = getNavigation();
  const docs = getAllDocs();
  const docMap = new Map(docs.map((d) => [d.slug, d]));

  const sections: string[] = [
    `# Zyvan Developer Documentation — Full Reference`,
    ``,
    `> ${SITE_CONFIG.description}`,
    `> OpenAPI 3.1: ${SITE_CONFIG.apiUrl}/openapi.json`,
    ``,
  ];

  for (const group of groups) {
    for (const item of group.items) {
      const doc = docMap.get(item.slug);
      if (!doc) continue;
      sections.push(`================================================================`);
      sections.push(`SECTION: ${group.name} | PAGE: ${doc.frontmatter.title}`);
      sections.push(`URL: ${SITE_CONFIG.url}/${doc.slug}`);
      if (doc.frontmatter.description) {
        sections.push(`SUMMARY: ${doc.frontmatter.description}`);
      }
      sections.push(`================================================================`);
      sections.push('');
      sections.push(doc.content.trim());
      sections.push('');
    }
  }

  return new NextResponse(sections.join('\n'), {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
    },
  });
}
