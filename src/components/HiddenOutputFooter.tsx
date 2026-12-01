'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  FileText,
  Sparkles,
  Terminal,
} from 'lucide-react';
import { ReposcopeMark } from '@/components/ReposcopeVectorMarks';
import type { LoadedRepository, UserSettings } from '@/types/repo';

interface HiddenOutputFooterProps {
  repo: LoadedRepository | null;
  repoInput: string;
  activeFilePath: string | null;
  settings: UserSettings;
  onExploreTarget: (target: string) => void;
}

type OutputMode = 'summary' | 'json' | 'audit';

export function HiddenOutputFooter({
  repo,
  repoInput,
  activeFilePath,
  settings,
  onExploreTarget,
}: HiddenOutputFooterProps) {
  const [expanded, setExpanded] = useState(false);
  const [mode, setMode] = useState<OutputMode>('summary');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!expanded) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpanded(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [expanded]);

  const handleDownloadReport = () => {
    const ext = mode === 'json' ? 'json' : 'md';
    const content = mode === 'json' ? jsonString : markdownReport;
    const slug = repo ? repo.meta.name : 'reposcope-preview';
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slug}-architecture.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const structuredPayload = useMemo(() => {
    if (!repo) {
      return {
        status: 'standby',
        targetInput: repoInput || 'vitejs/vite',
        aiEngine:
          settings.aiProvider === 'local' || !settings.aiApiKey
            ? 'built-in-static-engine'
            : `${settings.aiProvider}:${settings.aiModel}`,
        capabilities: [
          'recursive-git-tree',
          'import-dependency-graph',
          'stack-and-entry-detection',
          'ai-architecture-qa',
        ],
      };
    }

    return {
      repository: repo.meta.fullName,
      branch: repo.meta.defaultBranch,
      license: repo.meta.license ?? 'Unspecified',
      stars: repo.meta.stars,
      packageManager: repo.analysis.packageManager,
      frameworks: repo.analysis.frameworks,
      metrics: {
        files: repo.analysis.totalFiles,
        directories: repo.analysis.totalDirs,
        estimatedLoc: repo.analysis.estimatedLoc,
        graphNodes: repo.graphNodes.length,
        graphEdges: repo.graphEdges.length,
      },
      entryPoints: repo.analysis.entryPoints,
      focusedFile: activeFilePath,
    };
  }, [repo, repoInput, activeFilePath, settings]);

  const jsonString = useMemo(() => JSON.stringify(structuredPayload, null, 2), [structuredPayload]);

  const markdownReport = useMemo(() => {
    if (!repo) {
      return `# Reposcope Output Preview\n\nTarget: \`${repoInput || 'vitejs/vite'}\`\nEngine: \`${settings.aiProvider}\`\n\nRun Explore Repo to generate a full architecture report.`;
    }
    return [
      `# ${repo.meta.fullName} — Reposcope Architecture Output`,
      ``,
      `- **Summary:** ${repo.analysis.summary}`,
      `- **Package Manager:** ${repo.analysis.packageManager}`,
      `- **Stack:** ${repo.analysis.frameworks.join(', ') || 'Standard'}`,
      `- **Files / Dirs:** ${repo.analysis.totalFiles} files across ${repo.analysis.totalDirs} directories`,
      `- **Module Graph:** ${repo.graphNodes.length} nodes, ${repo.graphEdges.length} import edges`,
      `- **Entry Points:** ${repo.analysis.entryPoints.join(', ') || 'None detected'}`,
    ].join('\n');
  }, [repo, repoInput, settings.aiProvider]);

  const auditChecks = useMemo(() => {
    if (!repo) {
      return [
        { label: 'Target Repository Queued', ok: Boolean(repoInput.trim()), detail: repoInput || 'None' },
        { label: 'Static AST & Graph Ready', ok: true, detail: 'Client + Next.js API ready' },
        {
          label: 'AI Reasoning Engine',
          ok: true,
          detail:
            settings.aiProvider === 'local'
              ? 'Built-in zero-key analyzer active'
              : `${settings.aiProvider} configured`,
        },
      ];
    }

    return [
      {
        label: 'Open-Source License',
        ok: Boolean(repo.meta.license),
        detail: repo.meta.license ?? 'No SPDX license metadata detected',
      },
      {
        label: 'Documentation (README)',
        ok: repo.readme.trim().length > 40,
        detail: repo.readme.trim().length > 40 ? 'README parsed & indexed' : 'Minimal or missing README',
      },
      {
        label: 'Entry Points Mapped',
        ok: repo.analysis.entryPoints.length > 0,
        detail: `${repo.analysis.entryPoints.length} entry module(s) identified`,
      },
      {
        label: 'Dependency Graph Coverage',
        ok: repo.graphNodes.length > 0,
        detail: `${repo.graphNodes.length} modules · ${repo.graphEdges.length} internal edges`,
      },
    ];
  }, [repo, repoInput, settings.aiProvider]);

  const handleCopy = async () => {
    const payload = mode === 'json' ? jsonString : markdownReport;
    try {
      await navigator.clipboard.writeText(payload);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <footer className={`hidden-footer ${expanded ? 'is-expanded' : ''}`}>
      <div className="hidden-footer-inner">
        <button
          type="button"
          className="hidden-footer-trigger"
          aria-expanded={expanded}
          aria-controls="reposcope-footer-output"
          onClick={() => setExpanded((prev) => !prev)}
        >
          <span className="hidden-footer-left">
            <ReposcopeMark size={22} />
            <span className="hidden-footer-title">
              {repo ? `Output · ${repo.meta.fullName}` : 'Reposcope Output Drawer'}
            </span>
            <span className="hidden-footer-pill">
              {expanded ? 'Hide Output' : 'Click to Reveal Output'}
            </span>
          </span>
          <span className="hidden-footer-right">
            <span className="mono" style={{ fontSize: '0.78rem', color: 'var(--color-ink-muted)' }}>
              {repo
                ? `${repo.analysis.totalFiles} files · ${repo.graphEdges.length} edges`
                : `Target: ${repoInput || 'vitejs/vite'}`}
            </span>
            {expanded ? (
              <ChevronDown size={17} aria-hidden="true" />
            ) : (
              <ChevronUp size={17} aria-hidden="true" />
            )}
          </span>
        </button>

        {expanded && (
          <div id="reposcope-footer-output" className="hidden-footer-panel">
            <div className="hidden-footer-toolbar">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className={`btn btn-sm ${mode === 'summary' ? 'btn-dark' : 'btn-outline'}`}
                  onClick={() => setMode('summary')}
                >
                  <Sparkles size={13} aria-hidden="true" />
                  Executive Brief
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${mode === 'json' ? 'btn-dark' : 'btn-outline'}`}
                  onClick={() => setMode('json')}
                >
                  <Terminal size={13} aria-hidden="true" />
                  JSON Spec
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${mode === 'audit' ? 'btn-dark' : 'btn-outline'}`}
                  onClick={() => setMode('audit')}
                >
                  <FileText size={13} aria-hidden="true" />
                  Health Signals
                </button>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                {!repo && (
                  <button
                    type="button"
                    className="btn btn-orange btn-sm"
                    onClick={() => onExploreTarget(repoInput || 'vitejs/vite')}
                  >
                    Generate Live Output
                  </button>
                )}
                <button type="button" className="btn btn-outline btn-sm" onClick={handleDownloadReport}>
                  <Download size={13} aria-hidden="true" />
                  Export
                </button>
                <button type="button" className="btn btn-outline btn-sm" onClick={handleCopy}>
                  {copied ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
                  {copied ? 'Copied' : mode === 'json' ? 'Copy JSON' : 'Copy Report'}
                </button>
              </div>
            </div>

            {mode === 'summary' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                <div className="footer-kpi-strip">
                  <div className="footer-kpi">
                    <span className="stat-label">Files</span>
                    <strong className="mono">{repo ? repo.analysis.totalFiles.toLocaleString() : '—'}</strong>
                  </div>
                  <div className="footer-kpi">
                    <span className="stat-label">Directories</span>
                    <strong className="mono">{repo ? repo.analysis.totalDirs.toLocaleString() : '—'}</strong>
                  </div>
                  <div className="footer-kpi">
                    <span className="stat-label">Est. LOC</span>
                    <strong className="mono">{repo ? repo.analysis.estimatedLoc.toLocaleString() : '—'}</strong>
                  </div>
                  <div className="footer-kpi">
                    <span className="stat-label">Graph Edges</span>
                    <strong className="mono">{repo ? repo.graphEdges.length : '—'}</strong>
                  </div>
                </div>

                <div className="footer-output-grid">
                  <div className="footer-output-box">
                    <div className="stat-label">Synthesized Executive Output</div>
                    <p style={{ marginTop: '0.45rem', fontSize: '0.92rem', lineHeight: 1.6, color: 'var(--color-ink)' }}>
                      {repo
                        ? repo.analysis.summary
                        : `Reposcope is primed to index "${repoInput || 'vitejs/vite'}". Click Generate Live Output or submit the hero bar to extract its live architecture, entry points, and module dependencies.`}
                    </p>
                    {repo && repo.analysis.frameworks.length > 0 && (
                      <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap', marginTop: '0.75rem' }}>
                        {repo.analysis.frameworks.slice(0, 6).map((fw) => (
                          <span key={fw} className="badge badge-cobalt">
                            {fw}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="footer-output-box">
                    <div className="stat-label">Telemetry &amp; Context</div>
                    <dl className="footer-dl">
                      <div>
                        <dt>Target</dt>
                        <dd className="mono">{repo ? repo.meta.fullName : repoInput || 'vitejs/vite'}</dd>
                      </div>
                      <div>
                        <dt>Focused File</dt>
                        <dd className="mono">{activeFilePath ?? 'None selected'}</dd>
                      </div>
                      <div>
                        <dt>Pattern</dt>
                        <dd>{repo?.analysis.architecturePattern ?? 'Auto-detected on load'}</dd>
                      </div>
                      <div>
                        <dt>Entry Points</dt>
                        <dd className="mono">
                          {repo?.analysis.entryPoints.slice(0, 2).join(', ') || 'Pending scan'}
                        </dd>
                      </div>
                    </dl>
                  </div>
                </div>
              </div>
            )}

            {mode === 'json' && (
              <pre className="footer-json-pre" tabIndex={0} role="region" aria-label="Structured JSON output">
                <code>{jsonString}</code>
              </pre>
            )}

            {mode === 'audit' && (
              <ul className="footer-audit-list">
                {auditChecks.map((item) => (
                  <li key={item.label} className="footer-audit-item">
                    <span className={`badge ${item.ok ? 'badge-lime' : 'badge-orange'}`}>
                      {item.ok ? 'PASS' : 'INFO'}
                    </span>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>{item.label}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--color-ink-muted)' }}>{item.detail}</div>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <div className="hidden-footer-meta">
              <span>Reposcope · Open Source MIT License</span>
              <span>Next.js App Router · React · Base44 Design System</span>
            </div>
          </div>
        )}
      </div>
    </footer>
  );
}
