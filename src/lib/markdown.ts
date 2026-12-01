export type MarkdownBlock =
  | { type: 'heading'; level: 1 | 2 | 3; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'list'; items: string[] }
  | { type: 'code'; lang: string; code: string };

export function parseSafeMarkdown(markdown: string): MarkdownBlock[] {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const blocks: MarkdownBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      i++; // skip closing fence
      blocks.push({ type: 'code', lang, code: codeLines.join('\n') });
      continue;
    }

    if (trimmed.startsWith('### ')) {
      blocks.push({ type: 'heading', level: 3, text: trimmed.slice(4) });
      i++;
      continue;
    }
    if (trimmed.startsWith('## ')) {
      blocks.push({ type: 'heading', level: 2, text: trimmed.slice(3) });
      i++;
      continue;
    }
    if (trimmed.startsWith('# ')) {
      blocks.push({ type: 'heading', level: 1, text: trimmed.slice(2) });
      i++;
      continue;
    }

    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ''));
        i++;
      }
      blocks.push({ type: 'list', items });
      continue;
    }

    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !lines[i].trim().startsWith('#') &&
      !lines[i].trim().startsWith('```') &&
      !/^[-*]\s+/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim().replace(/^>\s?/, ''));
      i++;
    }
    blocks.push({ type: 'paragraph', text: paraLines.join(' ') });
  }

  return blocks;
}

export interface CodeToken {
  text: string;
  kind: 'plain' | 'keyword' | 'string' | 'comment' | 'number' | 'type';
}

const KEYWORDS = new Set([
  'import',
  'export',
  'from',
  'default',
  'function',
  'async',
  'await',
  'const',
  'let',
  'var',
  'return',
  'if',
  'else',
  'for',
  'while',
  'switch',
  'case',
  'break',
  'continue',
  'try',
  'catch',
  'throw',
  'new',
  'class',
  'interface',
  'type',
  'extends',
  'implements',
  'def',
  'fn',
  'pub',
  'struct',
  'enum',
  'use',
  'package',
  'func',
  'true',
  'false',
  'null',
  'undefined',
]);

export function tokenizeCodeLine(line: string): CodeToken[] {
  const commentIdx = line.indexOf('//');
  const pyCommentIdx = line.trimStart().startsWith('#') ? line.indexOf('#') : -1;
  const splitIdx = commentIdx >= 0 ? commentIdx : pyCommentIdx;

  const mainPart = splitIdx >= 0 ? line.slice(0, splitIdx) : line;
  const commentPart = splitIdx >= 0 ? line.slice(splitIdx) : '';

  const tokens: CodeToken[] = [];
  const regex = /('[^']*'|"[^"]*"|`[^`]*`|\b\d+(?:\.\d+)?\b|\b[A-Za-z_][A-Za-z0-9_]*\b)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(mainPart)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ text: mainPart.slice(lastIndex, match.index), kind: 'plain' });
    }
    const word = match[0];
    if (word.startsWith("'") || word.startsWith('"') || word.startsWith('`')) {
      tokens.push({ text: word, kind: 'string' });
    } else if (/^\d/.test(word)) {
      tokens.push({ text: word, kind: 'number' });
    } else if (KEYWORDS.has(word)) {
      tokens.push({ text: word, kind: 'keyword' });
    } else if (/^[A-Z][A-Za-z0-9_]*$/.test(word)) {
      tokens.push({ text: word, kind: 'type' });
    } else {
      tokens.push({ text: word, kind: 'plain' });
    }
    lastIndex = match.index + word.length;
  }

  if (lastIndex < mainPart.length) {
    tokens.push({ text: mainPart.slice(lastIndex), kind: 'plain' });
  }
  if (commentPart) {
    tokens.push({ text: commentPart, kind: 'comment' });
  }

  return tokens.length > 0 ? tokens : [{ text: ' ', kind: 'plain' }];
}
