'use client';

import React, { useState } from 'react';
import { Check, Copy, Download, FileText, ShieldCheck } from 'lucide-react';
import { MarkdownRenderer } from '@/components/MarkdownRenderer';
import type { LoadedRepository } from '@/types/repo';

interface HealthDocsViewProps {
  repo: LoadedRepository;
}

const STATUS_BADGE: Record<'optimal' | 'attention' | 'warning', { cls: string; label: string }> = {
  optimal: { cls: 'badge-lime', label: 'OPTIMAL' },
  attention: { cls: 'badge-cobalt', label: 'INFO' },
  warning: { cls: 'badge-orange', label: 'ATTENTION' },
};

export function HealthDocsView({ repo }: HealthDocsViewProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyDocs = async () => {
    try {
      await navigator.clipboard.writeText(repo.analysis.generatedDocs);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleDownloadDocs = () => {
    const blob = new Blob([repo.analysis.generatedDocs], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${repo.meta.name}-ARCHITECTURE.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="overview-grid">
      <section className="panel-card" aria-labelledby="auto-docs-heading">
        <div className="panel-header" style={{ flexWrap: 'wrap' }}>
          <h2 id="auto-docs-heading" className="panel-title">
            <FileText size={16} color="#FF6E12" aria-hidden="true" />
            Auto-Generated Technical Documentation
          </h2>
          <div style={{ display: 'flex', gap: '0.45rem' }}>
            <button type="button" className="btn btn-outline btn-sm" onClick={handleCopyDocs}>
              {copied ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
              {copied ? 'Copied' : 'Copy Markdown'}
            </button>
            <button type="button" className="btn btn-dark btn-sm" onClick={handleDownloadDocs}>
              <Download size={13} aria-hidden="true" />
              Download .md
            </button>
          </div>
        </div>
        <MarkdownRenderer content={repo.analysis.generatedDocs} />
      </section>

      <aside className="panel-card" aria-labelledby="repo-health-heading">
        <div className="panel-header">
          <h2 id="repo-health-heading" className="panel-title">
            <ShieldCheck size={16} color="#3950E6" aria-hidden="true" />
            Repository Health &amp; Insights
          </h2>
        </div>

        <ul
          style={{
            listStyle: 'none',
            margin: 0,
            padding: '1rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.75rem',
          }}
        >
          {repo.analysis.healthSignals.map((sig) => {
            const st = STATUS_BADGE[sig.status];
            return (
              <li
                key={sig.label}
                style={{
                  padding: '0.85rem 0.95rem',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--color-border-subtle)',
                  background: 'var(--color-canvas-warm)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.3rem' }}>
                  <strong style={{ fontSize: '0.88rem' }}>{sig.label}</strong>
                  <span className={`badge ${st.cls}`}>{st.label}</span>
                </div>
                <p style={{ fontSize: '0.82rem', color: 'var(--color-ink-muted)' }}>{sig.detail}</p>
              </li>
            );
          })}
        </ul>
      </aside>
    </div>
  );
}
