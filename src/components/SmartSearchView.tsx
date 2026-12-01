'use client';

import React, { useMemo, useState } from 'react';
import { FileCode2, Search, Sparkles } from 'lucide-react';
import { searchCodebaseByIntent } from '@/lib/analyzer';
import type { LoadedRepository } from '@/types/repo';

interface SmartSearchViewProps {
  repo: LoadedRepository;
  onOpenFile: (path: string) => void;
}

const SAMPLE_QUERIES = [
  'Where is configuration or environment handled?',
  'Show server routing and API endpoints',
  'Where are UI components and layouts defined?',
  'Find build scripts and dependency manifests',
];

export function SmartSearchView({ repo, onOpenFile }: SmartSearchViewProps) {
  const [query, setQuery] = useState('Where is configuration or routing handled?');

  const results = useMemo(() => {
    return searchCodebaseByIntent(query, repo);
  }, [query, repo]);

  return (
    <section className="panel-card" aria-labelledby="smart-search-heading">
      <div className="panel-header">
        <h2 id="smart-search-heading" className="panel-title">
          <Sparkles size={16} color="#FF6E12" aria-hidden="true" />
          Smart Natural-Language Code Search
        </h2>
        <span className="badge badge-lime">{results.length} matches ranked</span>
      </div>

      <div style={{ padding: '1.25rem 1.35rem', borderBottom: '1px solid var(--color-border-subtle)' }}>
        <search>
          <form
            onSubmit={(e) => e.preventDefault()}
            style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}
          >
            <label htmlFor="smart-search-input" className="visually-hidden">
              Describe what functionality you want to locate in the codebase
            </label>
            <div style={{ position: 'relative', flex: '1 1 260px' }}>
              <Search
                size={16}
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  left: '0.8rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--color-ink-faint)',
                }}
              />
              <input
                id="smart-search-input"
                type="search"
                className="field-input"
                style={{ width: '100%', paddingLeft: '2.35rem' }}
                placeholder="Describe what you want to find (e.g. authentication, router, config)..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
          </form>
        </search>

        <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', marginTop: '0.85rem' }}>
          {SAMPLE_QUERIES.map((q) => (
            <button
              key={q}
              type="button"
              className="sample-pill"
              onClick={() => setQuery(q)}
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      <div style={{ padding: '1rem 1.35rem' }}>
        {results.length === 0 ? (
          <p style={{ color: 'var(--color-ink-muted)', paddingBlock: '1.5rem' }}>
            Enter a natural-language description (for example: &quot;server&quot;, &quot;login&quot;,
            &quot;database&quot;, or &quot;config&quot;) to locate relevant modules.
          </p>
        ) : (
          <ul
            style={{
              listStyle: 'none',
              margin: 0,
              padding: 0,
              display: 'flex',
              flexDirection: 'column',
              gap: '0.65rem',
            }}
          >
            {results.map((item) => (
              <li
                key={item.path}
                style={{
                  padding: '0.85rem 1rem',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--color-border-subtle)',
                  background: 'var(--color-canvas-warm)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '1rem',
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ minWidth: 0, flex: '1 1 260px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <FileCode2 size={15} color="#FF6E12" aria-hidden="true" />
                    <span className="mono" style={{ fontWeight: 600, fontSize: '0.9rem' }}>
                      {item.path}
                    </span>
                    <span className="badge badge-cobalt">Score {item.score}</span>
                  </div>
                  <p style={{ fontSize: '0.83rem', color: 'var(--color-ink-muted)', marginTop: '0.3rem' }}>
                    {item.reason}
                  </p>
                </div>

                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => onOpenFile(item.path)}
                >
                  Inspect File
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
