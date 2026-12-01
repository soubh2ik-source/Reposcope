'use client';

import React from 'react';
import {
  BookOpen,
  Boxes,
  Clock,
  FileCode2,
  FolderTree,
  GitCommitHorizontal,
  Layers,
  Sparkles,
} from 'lucide-react';
import { MarkdownRenderer } from '@/components/MarkdownRenderer';
import type { LoadedRepository } from '@/types/repo';

interface OverviewViewProps {
  repo: LoadedRepository;
  onOpenFile: (path: string) => void;
  onOpenTab: (tab: 'explorer' | 'graph' | 'assistant') => void;
}

export function OverviewView({ repo, onOpenFile, onOpenTab }: OverviewViewProps) {
  const { analysis, commits, readme, meta } = repo;

  return (
    <div>
      <div className="stat-cards">
        <div className="stat-card">
          <div className="stat-label">Total Files</div>
          <div className="stat-value">{analysis.totalFiles.toLocaleString()}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Directories</div>
          <div className="stat-value">{analysis.totalDirs.toLocaleString()}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Est. Lines of Code</div>
          <div className="stat-value">{analysis.estimatedLoc.toLocaleString()}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Package Manager</div>
          <div className="stat-value" style={{ textTransform: 'capitalize' }}>
            {analysis.packageManager}
          </div>
        </div>
      </div>

      <div className="overview-grid">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <section className="panel-card" aria-labelledby="arch-brief-heading">
            <div className="panel-header">
              <h2 id="arch-brief-heading" className="panel-title">
                <Sparkles size={16} color="#FF6E12" aria-hidden="true" />
                Architecture Brief
              </h2>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => onOpenTab('graph')}
              >
                Inspect Graph
              </button>
            </div>
            <div style={{ padding: '1.25rem 1.35rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <p style={{ color: 'var(--color-ink)', lineHeight: 1.65 }}>{analysis.summary}</p>
              {analysis.frameworks.length > 0 && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '0.8125rem', color: 'var(--color-ink-muted)', fontWeight: 600 }}>
                    Stack:
                  </span>
                  {analysis.frameworks.map((fw) => (
                    <span key={fw} className="badge badge-cobalt">
                      {fw}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </section>

          <section className="panel-card" aria-labelledby="folder-map-heading">
            <div className="panel-header">
              <h2 id="folder-map-heading" className="panel-title">
                <FolderTree size={16} color="#3950E6" aria-hidden="true" />
                Directory Responsibilities
              </h2>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table className="data-table">
                <caption className="visually-hidden">
                  Top-level repository directories and inferred architectural responsibilities
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Directory</th>
                    <th scope="col">Files</th>
                    <th scope="col">Architectural Role</th>
                  </tr>
                </thead>
                <tbody>
                  {analysis.folderRoles.map((row) => (
                    <tr key={row.folder}>
                      <td className="mono" style={{ fontWeight: 600 }}>
                        {row.folder === '(root)' ? '/' : `${row.folder}/`}
                      </td>
                      <td>{row.fileCount}</td>
                      <td style={{ color: 'var(--color-ink-muted)' }}>{row.role}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="panel-card" aria-labelledby="readme-heading">
            <div className="panel-header">
              <h2 id="readme-heading" className="panel-title">
                <BookOpen size={16} aria-hidden="true" />
                README Documentation
              </h2>
              <a
                href={meta.htmlUrl}
                target="_blank"
                rel="noreferrer"
                className="btn btn-ghost btn-sm"
              >
                View on GitHub
              </a>
            </div>
            <MarkdownRenderer content={readme} />
          </section>
        </div>

        <aside style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <section className="panel-card" aria-labelledby="entry-points-heading">
            <div className="panel-header">
              <h2 id="entry-points-heading" className="panel-title">
                <FileCode2 size={16} color="#FF6E12" aria-hidden="true" />
                Detected Entry Points
              </h2>
            </div>
            <div style={{ padding: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
              {analysis.entryPoints.length === 0 ? (
                <p style={{ padding: '0.5rem', fontSize: '0.875rem', color: 'var(--color-ink-muted)' }}>
                  No standard entry points matched automatically. Use Code Explorer to browse all files.
                </p>
              ) : (
                analysis.entryPoints.map((entry) => (
                  <button
                    key={entry}
                    type="button"
                    className="tree-btn mono"
                    onClick={() => onOpenFile(entry)}
                  >
                    <Layers size={14} color="#FF6E12" aria-hidden="true" />
                    <span className="truncate">{entry}</span>
                  </button>
                ))
              )}
            </div>
          </section>

          <section className="panel-card" aria-labelledby="deps-heading">
            <div className="panel-header">
              <h2 id="deps-heading" className="panel-title">
                <Boxes size={16} aria-hidden="true" />
                Dependencies ({analysis.dependencies.length})
              </h2>
            </div>
            <div style={{ padding: '0.9rem 1rem', display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
              {analysis.dependencies.length === 0 ? (
                <p style={{ fontSize: '0.875rem', color: 'var(--color-ink-muted)' }}>
                  No root package.json dependencies detected.
                </p>
              ) : (
                analysis.dependencies.slice(0, 18).map((dep) => (
                  <span
                    key={`${dep.kind}-${dep.name}`}
                    className={`badge ${dep.kind === 'prod' ? 'badge-orange' : ''}`}
                  >
                    <span className="mono">{dep.name}</span>
                  </span>
                ))
              )}
            </div>
          </section>

          <section className="panel-card" aria-labelledby="commits-heading">
            <div className="panel-header">
              <h2 id="commits-heading" className="panel-title">
                <GitCommitHorizontal size={16} color="#3950E6" aria-hidden="true" />
                Recent Activity
              </h2>
            </div>
            <ul
              style={{
                listStyle: 'none',
                margin: 0,
                padding: '0.85rem 1rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.85rem',
              }}
            >
              {commits.length === 0 ? (
                <li style={{ fontSize: '0.875rem', color: 'var(--color-ink-muted)' }}>
                  Commit history unavailable.
                </li>
              ) : (
                commits.slice(0, 5).map((c) => (
                  <li
                    key={c.sha}
                    style={{
                      borderBottom: '1px solid var(--color-border-subtle)',
                      paddingBottom: '0.65rem',
                    }}
                  >
                    <div style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--color-ink)' }}>
                      {c.message}
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        marginTop: '0.25rem',
                        fontSize: '0.78rem',
                        color: 'var(--color-ink-muted)',
                      }}
                    >
                      <span className="mono">{c.sha}</span>
                      <span>·</span>
                      <span>{c.authorName}</span>
                      {c.date && (
                        <>
                          <span>·</span>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
                            <Clock size={11} aria-hidden="true" />
                            {new Date(c.date).toLocaleDateString()}
                          </span>
                        </>
                      )}
                    </div>
                  </li>
                ))
              )}
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}
