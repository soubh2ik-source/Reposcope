'use client';

import React from 'react';
import { parseSafeMarkdown } from '@/lib/markdown';

function renderInlineText(text: string): React.ReactNode[] {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
      return <code key={idx}>{part.slice(1, -1)}</code>;
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length >= 4) {
      return <strong key={idx}>{part.slice(2, -2)}</strong>;
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export function MarkdownRenderer({ content }: { content: string }) {
  const blocks = parseSafeMarkdown(content);

  return (
    <div className="prose">
      {blocks.map((block, idx) => {
        if (block.type === 'heading') {
          if (block.level === 1) return <h2 key={idx}>{renderInlineText(block.text)}</h2>;
          if (block.level === 2) return <h3 key={idx}>{renderInlineText(block.text)}</h3>;
          return <h4 key={idx}>{renderInlineText(block.text)}</h4>;
        }
        if (block.type === 'list') {
          return (
            <ul key={idx}>
              {block.items.map((item, j) => (
                <li key={j}>{renderInlineText(item)}</li>
              ))}
            </ul>
          );
        }
        if (block.type === 'code') {
          return (
            <pre key={idx} tabIndex={0} role="region" aria-label={block.lang || 'Code snippet'}>
              <code>{block.code}</code>
            </pre>
          );
        }
        return <p key={idx}>{renderInlineText(block.text)}</p>;
      })}
    </div>
  );
}
