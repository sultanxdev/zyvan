import React from 'react';

export interface HighlightedToken {
  text: string;
  className?: string;
}

const TS_KEYWORDS = new Set([
  'import',
  'from',
  'export',
  'default',
  'const',
  'let',
  'var',
  'async',
  'await',
  'function',
  'return',
  'if',
  'else',
  'try',
  'catch',
  'throw',
  'new',
  'type',
  'interface',
  'true',
  'false',
  'null',
  'undefined',
  'instanceof',
  'switch',
  'case',
  'break',
  'for',
  'of',
  'in',
  'class',
  'extends',
  'def',
  'package',
  'func',
  'defer',
  'SELECT',
  'FROM',
  'WHERE',
  'CREATE',
  'UNIQUE',
  'INDEX',
  'ON',
  'INSERT',
  'INTO',
  'VALUES',
  'AND',
  'OR',
  'NOW',
  'INTERVAL',
]);

const MASTER_TOKEN_REGEX =
  /(\/\/[^\n]*|#[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\b\d+(?:\.\d+)?\b|\b[A-Za-z_][A-Za-z0-9_]*\b(?=\s*:)|\b[A-Z][A-Za-z0-9_]*\b|\b[A-Za-z_][A-Za-z0-9_]*\b(?=\s*\()|\b[A-Za-z_][A-Za-z0-9_]*\b)/g;

function classifyToken(token: string, nextChar: string, lang: string): string | undefined {
  if (token.startsWith('//') || token.startsWith('/*')) return 'tok-cm';
  if (token.startsWith('#') && !['ts', 'tsx', 'js', 'jsx', 'typescript', 'javascript'].includes(lang)) {
    return 'tok-cm';
  }
  if (token.startsWith('"') || token.startsWith("'") || token.startsWith('`')) {
    return nextChar === ':' && lang === 'json' ? 'tok-type' : 'tok-str';
  }
  if (/^\d/.test(token)) return 'tok-num';
  if (TS_KEYWORDS.has(token)) return 'tok-kw';
  if (nextChar === ':') return 'tok-prop';
  if (nextChar === '(') return 'tok-fn';
  if (/^[A-Z]/.test(token)) return 'tok-type';
  return undefined;
}

export function highlightCodeLine(
  line: string,
  language = 'text'
): React.ReactNode {
  const normLang = language.toLowerCase().replace(/^language-/, '');
  if (!line || normLang === 'text' || normLang === 'mermaid') {
    return line;
  }

  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  MASTER_TOKEN_REGEX.lastIndex = 0;

  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = MASTER_TOKEN_REGEX.exec(line)) !== null) {
    if (match.index > lastIndex) {
      parts.push(line.slice(lastIndex, match.index));
    }

    const token = match[0];
    const afterSlice = line.slice(match.index + token.length).trimStart();
    const nextChar = afterSlice[0] || '';
    const cls = classifyToken(token, nextChar, normLang);

    if (cls) {
      parts.push(React.createElement('span', { key: keyIdx++, className: cls }, token));
    } else {
      parts.push(token);
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < line.length) {
    parts.push(line.slice(lastIndex));
  }

  return parts.length > 0 ? parts : line;
}

export function renderHighlightedCode(code: string | undefined | null, language = 'text'): React.ReactNode {
  const safeCode = typeof code === 'string' ? code : '';
  if (!safeCode) return '';
  const lines = safeCode.trimEnd().split('\n');
  return lines.map((line, i) =>
    React.createElement(
      React.Fragment,
      { key: i },
      highlightCodeLine(line, language),
      i < lines.length - 1 ? '\n' : null
    )
  );
}
