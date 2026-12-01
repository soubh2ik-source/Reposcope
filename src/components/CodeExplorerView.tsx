'use client';

import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  ExternalLink,
  FileCode2,
  Folder,
  FolderOpen,
  Search,
  Sparkles,
} from 'lucide-react';
import { explainFileLocally } from '@/lib/analyzer';
import { tokenizeCodeLine } from '@/lib/markdown';
import { MarkdownRenderer } from '@/components/MarkdownRenderer';
import type { LoadedRepository, TreeEntry } from '@/types/repo';

interface CodeExplorerViewProps {
  repo: LoadedRepository;
  activePath: string | null;
  activeContent: string | null;
  loadingFile: boolean;
  fileError: string | null;
  onSelectFile: (path: string) => void;
}

const TOKEN_COLORS: Record<string, string> = {
  plain: 'var(--color-ink)',
  keyword: 'var(--code-keyword)',
  string: 'var(--code-string)',
  comment: 'var(--code-comment)',
  number: 'var(--code-number)',
  type: 'var(--code-type)',
};

export function CodeExplorerView({
  repo,
  activePath,
  activeContent,
  loadingFile,
  fileError,
  onSelectFile,
}: CodeExplorerViewProps) {
  const [query, setQuery] = useState('');
  const [copied, setCopied] = useState(false);
  const [showExplain, setShowExplain] = useState(false);
  const [collapsedDirs, setCollapsedDirs] = useState<Record<string, boolean>>({});

  const filteredTree = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return repo.tree;

    const matchingPaths = new Set<string>();
    for (const entry of repo.tree) {
      if (entry.type === 'blob' && entry.path.toLowerCase().includes(q)) {
        matchingPaths.add(entry.path);
        const parts = entry.path.split('/');
        for (let i = 1; i < parts.length; i++) {
          matchingPaths.add(parts.slice(0, i).join('/'));
        }
      }
    }
    return repo.tree.filter((e) => matchingPaths.has(e.path));
  }, [repo.tree, query]);

  const visibleEntries = useMemo(() => {
    const sorted = [...filteredTree].sort((a, b) => {
      if (a.parentPath !== b.parentPath) return a.path.localeCompare(b.path);
      if (a.type !== b.type) return a.type === 'tree' ? -1 : 1;
      return a.name.localeCompare(b.name);
    });

    if (query.trim()) return sorted;

    return sorted.filter((entry) => {
      if (entry.depth === 0) return true;
      const parts = entry.path.split('/');
      for (let i = 1; i < parts.length; i++) {
        const ancestor = parts.slice(0, i).join('/');
        if (collapsedDirs[ancestor]) return false;
      }
      return true;
    });
  }, [filteredTree, collapsedDirs, query]);

  const toggleDir = (path: string) => {
    setCollapsedDirs((prev) => ({ ...prev, [path]: !prev[path] }));
  };

  const handleCopy = async () => {
    if (!activeContent) return;
    try {
      await navigator.clipboard.writeText(activeContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  const lines = useMemo(() => {
    if (!activeContent) return [];
    return activeContent.replace(/\r\n/g, '\n').split('\n').slice(0, 1200);
  }, [activeContent]);

  const localExplanation = useMemo(() => {
    if (!showExplain || !activePath || !activeContent) return null;
    return explainFileLocally(activePath, activeContent);
  }, [showExplain, activePath, activeContent]);

  return (
    <div className="explorer-grid">
      <aside className="panel-card" aria-label="Repository file tree">
        <div className="panel-header">
          <h2 className="panel-title">Files ({repo.analysis.totalFiles})</h2>
        </div>

        <search style={{ padding: '0.65rem 0.75rem', borderBottom: '1px solid var(--color-border-subtle)' }}>
          <form onSubmit={(e) => e.preventDefault()} style={{ position: 'relative' }}>
            <label htmlFor="tree-filter-input" className="visually-hidden">
              Filter files by path
            </label>
            <Search
              size={14}
              aria-hidden="true"
              style={{
                position: 'absolute',
                left: '0.65rem',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--color-ink-faint)',
              }}
            />
            <input
              id="tree-filter-input"
              type="search"
              className="field-input"
              style={{
                width: '100%',
                minBlockSize: '34px',
                paddingLeft: '2rem',
                fontSize: '0.84rem',
              }}
              placeholder="Filter files..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </form>
        </search>

        <div className="tree-scroll">
          {visibleEntries.length === 0 ? (
            <p style={{ padding: '1rem', fontSize: '0.85rem', color: 'var(--color-ink-muted)' }}>
              No matching files found.
            </p>
          ) : (
            <ul className="tree-list">
              {visibleEntries.slice(0, 450).map((entry: TreeEntry) => {
                const isDir = entry.type === 'tree';
                const isCollapsed = !!collapsedDirs[entry.path];
                const isSelected = activePath === entry.path;

                return (
                  <li key={entry.path}>
                    <button
                      type="button"
                      className="tree-btn"
                      style={{ paddingLeft: `${0.5 + entry.depth * 0.85}rem` }}
                      aria-expanded={isDir ? !isCollapsed : undefined}
                      aria-current={isSelected ? 'true' : undefined}
                      onClick={() => (isDir ? toggleDir(entry.path) : onSelectFile(entry.path))}
                    >
                      {isDir ? (
                        <>
                          {isCollapsed ? (
                            <ChevronRight size={13} aria-hidden="true" />
                          ) : (
                            <ChevronDown size={13} aria-hidden="true" />
                          )}
                          {isCollapsed ? (
                            <Folder size={14} color="#FF6E12" aria-hidden="true" />
                          ) : (
                            <FolderOpen size={14} color="#FF6E12" aria-hidden="true" />
                          )}
                        </>
                      ) : (
                        <FileCode2 size={14} color="#5C5955" aria-hidden="true" style={{ marginLeft: '17px' }} />
                      )}
                      <span className="truncate">{entry.name}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </aside>

      <section className="panel-card" aria-label="Source code viewer">
        <div className="panel-header" style={{ flexWrap: 'wrap' }}>
          <div className="panel-title mono" style={{ fontSize: '0.875rem' }}>
            <FileCode2 size={16} color="#FF6E12" aria-hidden="true" />
            <span id="code-file-caption">{activePath ?? 'Select a file from the tree'}</span>
          </div>
          {activePath && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                className={`btn btn-sm ${showExplain ? 'btn-orange' : 'btn-outline'}`}
                onClick={() => setShowExplain((v) => !v)}
              >
                <Sparkles size={14} aria-hidden="true" />
                {showExplain ? 'Hide Breakdown' : 'Explain File'}
              </button>
              <button type="button" className="btn btn-outline btn-sm" onClick={handleCopy}>
                {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
              <a
                href={`${repo.meta.htmlUrl}/blob/${repo.meta.defaultBranch}/${activePath}`}
                target="_blank"
                rel="noreferrer"
                className="btn btn-ghost btn-sm"
              >
                <ExternalLink size={14} aria-hidden="true" />
                GitHub
              </a>
            </div>
          )}
        </div>

        {localExplanation && (
          <div
            style={{
              background: 'var(--color-orange-tint)',
              borderBottom: '1px solid rgb(255 110 18 / 0.25)',
            }}
          >
            <MarkdownRenderer content={localExplanation} />
          </div>
        )}

        {loadingFile ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--color-ink-muted)' }}>
            Loading source file from GitHub...
          </div>
        ) : fileError ? (
          <div style={{ padding: '2rem', color: 'var(--color-danger)' }}>{fileError}</div>
        ) : !activePath || activeContent === null ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--color-ink-muted)' }}>
            Choose any file in the repository tree to inspect its highlighted source and exports.
          </div>
        ) : (
          <figure style={{ margin: 0 }}>
            <pre
              className="code-pre"
              role="region"
              aria-labelledby="code-file-caption"
              tabIndex={0}
            >
              <code>
                {lines.map((line, i) => (
                  <span className="code-line" key={i}>
                    <span className="code-ln">{i + 1}</span>
                    <span>
                      {tokenizeCodeLine(line).map((tok, j) => (
                        <span key={j} style={{ color: TOKEN_COLORS[tok.kind] }}>
                          {tok.text}
                        </span>
                      ))}
                    </span>
                  </span>
                ))}
              </code>
            </pre>
          </figure>
        )}
      </section>
    </div>
  );
}
