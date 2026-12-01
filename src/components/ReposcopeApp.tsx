'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  Bot,
  Code2,
  ExternalLink,
  FolderGit2,
  GitBranch,
  GitFork,
  Layers,
  Loader2,
  Network,
  RotateCcw,
  Settings2,
  Sparkles,
  Star,
} from 'lucide-react';
import { AiAssistantView } from '@/components/AiAssistantView';
import { CodeExplorerView } from '@/components/CodeExplorerView';
import { HiddenOutputFooter } from '@/components/HiddenOutputFooter';
import { OverviewView } from '@/components/OverviewView';
import { SettingsDialog } from '@/components/SettingsDialog';
import { VisualGraphView } from '@/components/VisualGraphView';
import { HeroArchitectureSvg, ReposcopeMark } from '@/components/ReposcopeVectorMarks';
import { fetchGitHubFileContent, loadGitHubRepository, parseRepoInput } from '@/lib/github';
import type { LoadedRepository, UserSettings, WorkspaceTab } from '@/types/repo';

const STORAGE_KEY = 'reposcope_settings_v1';

const DEFAULT_SETTINGS: UserSettings = {
  githubToken: '',
  aiProvider: 'local',
  aiApiKey: '',
  aiModel: '',
};

const SAMPLE_REPOS = [
  { label: 'vitejs/vite', desc: 'Frontend tooling' },
  { label: 'vercel/next.js', desc: 'React framework' },
  { label: 'facebook/react', desc: 'UI library' },
  { label: 'honojs/hono', desc: 'Web framework' },
];

const LANG_COLORS: Record<string, string> = {
  TypeScript: '#3950E6',
  JavaScript: '#F59E0B',
  Rust: '#FF6E12',
  Python: '#15803D',
  Go: '#0891B2',
  CSS: '#7C3AED',
  HTML: '#E11D48',
};

export function ReposcopeApp() {
  const [repoInput, setRepoInput] = useState('vitejs/vite');
  const [repo, setRepo] = useState<LoadedRepository | null>(null);
  const [loadingRepo, setLoadingRepo] = useState(false);
  const [repoError, setRepoError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('overview');
  const [activeFilePath, setActiveFilePath] = useState<string | null>(null);
  const [fileCache, setFileCache] = useState<Record<string, string>>({});
  const [loadingFile, setLoadingFile] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);

  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        setSettings({ ...DEFAULT_SETTINGS, ...(JSON.parse(saved) as Partial<UserSettings>) });
      }
    } catch {
      // Ignore storage error
    }
  }, []);

  const handleSaveSettings = (next: UserSettings) => {
    setSettings(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage error
    }
  };

  const handleExplore = useCallback(
    async (rawInput: string) => {
      const parsed = parseRepoInput(rawInput);
      if (!parsed) {
        setRepoError('Enter a valid GitHub URL or owner/repo slug (for example: vitejs/vite).');
        return;
      }

      setLoadingRepo(true);
      setRepoError(null);
      setRepoInput(`${parsed.owner}/${parsed.name}`);

      try {
        const loaded = await loadGitHubRepository(
          parsed.owner,
          parsed.name,
          settings.githubToken
        );
        setRepo(loaded);
        setFileCache(loaded.prefetchedFiles);
        const firstEntry =
          loaded.analysis.entryPoints[0] ??
          loaded.tree.find((t) => t.type === 'blob')?.path ??
          null;
        setActiveFilePath(firstEntry);
        setActiveTab('overview');
        setFileError(null);
      } catch (err) {
        setRepoError(
          err instanceof Error
            ? err.message
            : 'Unable to load repository from GitHub. Try adding a GitHub token in Settings.'
        );
      } finally {
        setLoadingRepo(false);
      }
    },
    [settings.githubToken]
  );

  const handleOpenFile = useCallback(
    async (path: string) => {
      if (!repo) return;
      setActiveFilePath(path);
      setActiveTab('explorer');
      setFileError(null);

      if (fileCache[path] !== undefined) {
        return;
      }

      setLoadingFile(true);
      try {
        const content = await fetchGitHubFileContent(
          repo.meta.owner,
          repo.meta.name,
          repo.meta.defaultBranch,
          path,
          settings.githubToken
        );
        setFileCache((prev) => ({ ...prev, [path]: content }));
      } catch (err) {
        setFileError(err instanceof Error ? err.message : 'Failed to load file contents.');
      } finally {
        setLoadingFile(false);
      }
    },
    [repo, fileCache, settings.githubToken]
  );

  const totalLangBytes = repo
    ? Object.values(repo.languages).reduce((sum, v) => sum + v, 0)
    : 0;

  const topLangs = repo
    ? Object.entries(repo.languages)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
    : [];

  return (
    <div style={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column' }}>
      <a href="#main-content" className="skip-link visually-hidden">
        Skip to content
      </a>

      <div className="top-announcement">
        <span>Open-Source AI Repository Explorer</span>
        <span className="announcement-pill">MIT Licensed</span>
        <span>Built for instant architecture &amp; dependency clarity</span>
      </div>

      <header className="site-header">
        <div className="header-inner">
          <a
            href="#top"
            className="brand-link"
            onClick={(e) => {
              e.preventDefault();
              setRepo(null);
              setRepoError(null);
            }}
          >
            <ReposcopeMark />
            <span>Reposcope</span>
          </a>

          <nav className="header-nav" aria-label="Primary">
            <ul className="header-nav-list">
              <li>
                <a
                  href="#features"
                  className="nav-link"
                  onClick={(e) => {
                    if (repo) {
                      e.preventDefault();
                      setActiveTab('overview');
                    }
                  }}
                >
                  Architecture
                </a>
              </li>
              <li>
                <a
                  href="#features"
                  className="nav-link"
                  onClick={(e) => {
                    if (repo) {
                      e.preventDefault();
                      setActiveTab('explorer');
                    }
                  }}
                >
                  Explorer
                </a>
              </li>
              <li>
                <a
                  href="#features"
                  className="nav-link"
                  onClick={(e) => {
                    if (repo) {
                      e.preventDefault();
                      setActiveTab('graph');
                    }
                  }}
                >
                  Visualizer
                </a>
              </li>
              <li>
                <a
                  href="#features"
                  className="nav-link nav-link--accent"
                  onClick={(e) => {
                    if (repo) {
                      e.preventDefault();
                      setActiveTab('assistant');
                    }
                  }}
                >
                  AI Assistant
                </a>
              </li>
            </ul>
          </nav>

          <div className="header-actions">
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => setSettingsOpen(true)}
            >
              <Settings2 size={15} aria-hidden="true" />
              Settings
            </button>
            {repo ? (
              <button
                type="button"
                className="btn btn-dark btn-sm"
                onClick={() => {
                  setRepo(null);
                  setRepoError(null);
                }}
              >
                <RotateCcw size={14} aria-hidden="true" />
                New Repo
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-dark btn-sm"
                onClick={() => handleExplore(repoInput || 'vitejs/vite')}
              >
                Start exploring
              </button>
            )}
          </div>
        </div>
      </header>

      <main id="main-content" style={{ flex: 1 }}>
        {!repo ? (
          <>
            <section className="hero-section">
              <div className="hero-badge">
                <span className="hero-badge-dot" aria-hidden="true" />
                <span>Explore · Visualize · Understand Any GitHub Repository</span>
              </div>

              <h1 className="hero-title">Understand Any Codebase.</h1>

              <p className="hero-subtitle">
                Paste any public GitHub repository to map its module dependency graph, inspect key
                entry points, and ask architecture questions in seconds.
              </p>

              <div className="prompt-card">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleExplore(repoInput);
                  }}
                >
                  <label htmlFor="hero-repo-input" className="visually-hidden">
                    GitHub repository URL or owner/repo
                  </label>
                  <div className="prompt-input-row">
                    <FolderGit2 size={20} color="#FF6E12" aria-hidden="true" />
                    <input
                      id="hero-repo-input"
                      type="text"
                      className="prompt-input"
                      placeholder="https://github.com/vitejs/vite or owner/repo"
                      value={repoInput}
                      onChange={(e) => setRepoInput(e.target.value)}
                      disabled={loadingRepo}
                    />
                    <button
                      type="submit"
                      className="btn btn-dark"
                      disabled={loadingRepo || !repoInput.trim()}
                    >
                      {loadingRepo ? (
                        <>
                          <Loader2 size={16} aria-hidden="true" />
                          Indexing...
                        </>
                      ) : (
                        <>
                          Explore Repo
                          <ArrowRight size={16} aria-hidden="true" />
                        </>
                      )}
                    </button>
                  </div>
                </form>

                {repoError && (
                  <p
                    role="alert"
                    style={{
                      marginTop: '0.75rem',
                      color: 'var(--color-danger)',
                      fontSize: '0.875rem',
                      fontWeight: 500,
                    }}
                  >
                    {repoError}
                  </p>
                )}

                <div className="prompt-footer">
                  <div className="sample-pills">
                    <span style={{ fontSize: '0.8rem', color: 'var(--color-ink-faint)', fontWeight: 500 }}>
                      Try:
                    </span>
                    {SAMPLE_REPOS.map((s) => (
                      <button
                        key={s.label}
                        type="button"
                        className="sample-pill"
                        onClick={() => handleExplore(s.label)}
                        disabled={loadingRepo}
                      >
                        <span className="mono">{s.label}</span>
                      </button>
                    ))}
                  </div>
                  <span style={{ fontSize: '0.78rem', color: 'var(--color-ink-faint)' }}>
                    Zero setup · Bring your own API key optional
                  </span>
                </div>
              </div>

              <HeroArchitectureSvg />
            </section>

            <section id="features" className="bento-section" aria-label="Platform capabilities">
              <div className="bento-grid">
                <article className="bento-card">
                  <div className="bento-icon" style={{ background: 'var(--color-orange-tint)' }}>
                    <Code2 size={20} color="#FF6E12" aria-hidden="true" />
                  </div>
                  <h2>Intelligent Code Explorer</h2>
                  <p>
                    Search the full recursive repository tree, read syntax-highlighted files, and
                    generate instant export &amp; dependency breakdowns for any module.
                  </p>
                </article>

                <article className="bento-card">
                  <div className="bento-icon" style={{ background: 'var(--color-cobalt-tint)' }}>
                    <Network size={20} color="#3950E6" aria-hidden="true" />
                  </div>
                  <h2>Visual Architecture Graph</h2>
                  <p>
                    Automatically extracts relative imports across core files to render an
                    interactive dependency map with directory filters and node inspection.
                  </p>
                </article>

                <article className="bento-card">
                  <div className="bento-icon" style={{ background: 'var(--color-lime)' }}>
                    <Bot size={20} color="#1E1E24" aria-hidden="true" />
                  </div>
                  <h2>AI Codebase Reasoning</h2>
                  <p>
                    Ask architectural questions right away using the built-in static engine, or
                    connect Gemini / OpenAI in Settings for deep multi-file synthesis.
                  </p>
                </article>
              </div>
            </section>

            <section className="sendoff-band">
              <h2>From raw repository to clear mental model.</h2>
              <p>
                Built for engineers onboarding onto unfamiliar codebases, reviewing open-source
                dependencies, and auditing system architecture.
              </p>
              <button
                type="button"
                className="btn btn-orange"
                onClick={() => handleExplore('vitejs/vite')}
              >
                <Sparkles size={16} aria-hidden="true" />
                Launch Interactive Demo (vitejs/vite)
              </button>
            </section>
          </>
        ) : (
          <div className="workspace-shell">
            <section className="repo-topbar" aria-label="Active repository summary">
              <div className="repo-topbar-main">
                <div className="repo-identity">
                  <div className="repo-title-row">
                    <h1 className="repo-title">{repo.meta.fullName}</h1>
                    <span className="badge badge-lime">
                      <GitBranch size={12} aria-hidden="true" />
                      {repo.meta.defaultBranch}
                    </span>
                    {repo.meta.license && <span className="badge">{repo.meta.license}</span>}
                    {repo.meta.isDemoFallback && (
                      <span className="badge badge-orange">Cached Snapshot Mode</span>
                    )}
                  </div>
                  <p style={{ color: 'var(--color-ink-muted)', fontSize: '0.9375rem', maxWidth: '72ch' }}>
                    {repo.meta.description}
                  </p>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', marginTop: '0.2rem' }}>
                    <span className="badge">
                      <Star size={12} color="#FF6E12" aria-hidden="true" />
                      {repo.meta.stars.toLocaleString()} stars
                    </span>
                    <span className="badge">
                      <GitFork size={12} aria-hidden="true" />
                      {repo.meta.forks.toLocaleString()} forks
                    </span>
                    <a
                      href={repo.meta.htmlUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-ghost btn-sm"
                    >
                      <ExternalLink size={13} aria-hidden="true" />
                      Open GitHub
                    </a>
                  </div>
                </div>

                <search style={{ minWidth: 'min(340px, 100%)' }}>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleExplore(repoInput);
                    }}
                    style={{ display: 'flex', gap: '0.45rem' }}
                  >
                    <label htmlFor="switch-repo-input" className="visually-hidden">
                      Switch GitHub repository
                    </label>
                    <input
                      id="switch-repo-input"
                      type="text"
                      className="field-input"
                      style={{ flex: 1 }}
                      placeholder="owner/repo or GitHub URL"
                      value={repoInput}
                      onChange={(e) => setRepoInput(e.target.value)}
                      disabled={loadingRepo}
                    />
                    <button type="submit" className="btn btn-dark" disabled={loadingRepo}>
                      {loadingRepo ? 'Loading...' : 'Switch'}
                    </button>
                  </form>
                  {repoError && (
                    <p role="alert" style={{ color: 'var(--color-danger)', fontSize: '0.8rem', marginTop: '0.35rem' }}>
                      {repoError}
                    </p>
                  )}
                </search>
              </div>

              {totalLangBytes > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                  <div className="lang-bar" aria-label="Language breakdown">
                    {topLangs.map(([lang, bytes]) => (
                      <div
                        key={lang}
                        style={{
                          width: `${Math.max(2, (bytes / totalLangBytes) * 100)}%`,
                          background: LANG_COLORS[lang] ?? '#847F79',
                        }}
                      />
                    ))}
                  </div>
                  <div className="lang-legend">
                    {topLangs.map(([lang, bytes]) => (
                      <span key={lang} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                        <span
                          className="lang-dot"
                          style={{ background: LANG_COLORS[lang] ?? '#847F79' }}
                          aria-hidden="true"
                        />
                        <span>{lang}</span>
                        <span style={{ color: 'var(--color-ink-faint)' }}>
                          {((bytes / totalLangBytes) * 100).toFixed(1)}%
                        </span>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="repo-tabs-row">
                <div className="tab-list" role="tablist" aria-label="Repository analysis views">
                  <button
                    type="button"
                    role="tab"
                    id="tab-overview"
                    aria-selected={activeTab === 'overview'}
                    className="tab-btn"
                    onClick={() => setActiveTab('overview')}
                  >
                    <Layers size={15} aria-hidden="true" />
                    Overview
                  </button>
                  <button
                    type="button"
                    role="tab"
                    id="tab-explorer"
                    aria-selected={activeTab === 'explorer'}
                    className="tab-btn"
                    onClick={() => setActiveTab('explorer')}
                  >
                    <Code2 size={15} aria-hidden="true" />
                    Code Explorer
                  </button>
                  <button
                    type="button"
                    role="tab"
                    id="tab-graph"
                    aria-selected={activeTab === 'graph'}
                    className="tab-btn"
                    onClick={() => setActiveTab('graph')}
                  >
                    <Network size={15} aria-hidden="true" />
                    Visual Graph
                  </button>
                  <button
                    type="button"
                    role="tab"
                    id="tab-assistant"
                    aria-selected={activeTab === 'assistant'}
                    className="tab-btn"
                    onClick={() => setActiveTab('assistant')}
                  >
                    <Bot size={15} aria-hidden="true" />
                    AI Assistant
                  </button>
                </div>
              </div>
            </section>

            <div role="tabpanel" aria-labelledby={`tab-${activeTab}`}>
              {activeTab === 'overview' && (
                <OverviewView
                  repo={repo}
                  onOpenFile={handleOpenFile}
                  onOpenTab={(t) => setActiveTab(t)}
                />
              )}
              {activeTab === 'explorer' && (
                <CodeExplorerView
                  repo={repo}
                  activePath={activeFilePath}
                  activeContent={activeFilePath ? fileCache[activeFilePath] ?? null : null}
                  loadingFile={loadingFile}
                  fileError={fileError}
                  onSelectFile={handleOpenFile}
                />
              )}
              {activeTab === 'graph' && (
                <VisualGraphView repo={repo} onOpenFile={handleOpenFile} />
              )}
              {activeTab === 'assistant' && (
                <AiAssistantView
                  repo={repo}
                  activeFilePath={activeFilePath}
                  activeFileContent={activeFilePath ? fileCache[activeFilePath] ?? null : null}
                  settings={settings}
                  onOpenSettings={() => setSettingsOpen(true)}
                  onOpenFile={handleOpenFile}
                />
              )}
            </div>
          </div>
        )}
      </main>

      <HiddenOutputFooter
        repo={repo}
        repoInput={repoInput}
        activeFilePath={activeFilePath}
        settings={settings}
        onExploreTarget={handleExplore}
      />

      <SettingsDialog
        open={settingsOpen}
        settings={settings}
        onClose={() => setSettingsOpen(false)}
        onSave={handleSaveSettings}
      />
    </div>
  );
}
