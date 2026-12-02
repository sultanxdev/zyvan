import { NextResponse } from 'next/server';
import { getAllDocs, getNavigation } from '@/lib/content';
import { SITE_CONFIG } from '@/lib/constants';
import { TOOL_ITEMS } from '@/lib/navigation';

export const dynamic = 'force-static';

export async function GET() {
  const groups = getNavigation();
  const docs = getAllDocs();
  const docMap = new Map(docs.map((d) => [d.slug, d]));

  const lines: string[] = [
    `# Zyvan Documentation`,
    ``,
    `> ${SITE_CONFIG.description}`,
    ``,
    `- Documentation Base URL: ${SITE_CONFIG.url}`,
    `- Full LLM Text Corpus: ${SITE_CONFIG.url}/llms-full.txt`,
    `- OpenAPI 3.1 Specification: ${SITE_CONFIG.apiUrl}/openapi.json`,
    ``,
    `## Key Conventions`,
    ``,
    `- Machine API keys use \`zyvan_live_...\` and \`zyvan_test_...\` prefixes.`,
    `- Event ingestion endpoint is \`POST /v1/events\` (JSON field \`data\`, SDK \`zyvan.events.send\` maps \`payload\` -> \`data\`).`,
    `- Standard JSON errors use top-level \`{ code, message, request_id, details }\`.`,
    `- Outbound webhook signatures use \`X-Zyvan-Timestamp\` + \`X-Zyvan-Signature\` (\`v1=<hex>\`) and \`X-Zyvan-Signature-Previous\` during rotation.`,
    ``,
    `## Interactive Developer Tools`,
    ``,
  ];

  for (const tool of TOOL_ITEMS) {
    lines.push(`- [${tool.title}](${SITE_CONFIG.url}${tool.href}): ${tool.description}`);
  }

  lines.push('');

  for (const group of groups) {
    lines.push(`## ${group.name}`);
    lines.push('');
    for (const item of group.items) {
      const meta = docMap.get(item.slug);
      const desc = meta?.frontmatter.description ? `: ${meta.frontmatter.description}` : '';
      lines.push(`- [${item.title}](${SITE_CONFIG.url}/${item.slug})${desc}`);
    }
    lines.push('');
  }

  return new NextResponse(lines.join('\n'), {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
    },
  });
}
