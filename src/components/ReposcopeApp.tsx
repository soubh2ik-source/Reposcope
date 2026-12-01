'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Bot,
  ChevronDown,
  ChevronRight,
  Code2,
  Compass,
  ExternalLink,
  FileCode2,
  Folder,
  FolderGit2,
  FolderOpen,
  GitBranch,
  GitFork,
  Layers,
  Loader2,
  Menu,
  Network,
  PanelRightClose,
  PanelRightOpen,
  RotateCcw,
  Search,
  Settings2,
  ShieldCheck,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { AiAssistantView } from '@/components/AiAssistantView';
import { CodeExplorerView } from '@/components/CodeExplorerView';
import { HealthDocsView } from '@/components/HealthDocsView';
import { HiddenOutputFooter } from '@/components/HiddenOutputFooter';
import { OnboardingFlowView } from '@/components/OnboardingFlowView';
import { OverviewView } from '@/components/OverviewView';
import { HeroArchitectureSvg, ReposcopeMark } from '@/components/ReposcopeVectorMarks';
import { SettingsDialog } from '@/components/SettingsDialog';
import { SmartSearchView } from '@/components/SmartSearchView';
import { VisualGraphView } from '@/components/VisualGraphView';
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

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('graph');
  const [activeFilePath, setActiveFilePath] = useState<string | null>(null);
  const [fileCache, setFileCache] = useState<Record<string, string>>({});
  const [loadingFile, setLoadingFile] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);

  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showAiDock, setShowAiDock] = useState(true);
  const [railFilter, setRailFilter] = useState('');
  const [collapsedDirs, setCollapsedDirs] = useState<Record<string, boolean>>({});

  const heroInputRef = useRef<HTMLInputElement>(null);
  const switchInputRef = useRef<HTMLInputElement>(null);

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

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        (repo ? switchInputRef.current : heroInputRef.current)?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [repo]);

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
        setActiveTab('graph');
        setFileError(null);
        setCollapsedDirs({});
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

  const railEntries = useMemo(() => {
    if (!repo) return [];
    const q = railFilter.trim().toLowerCase();
    const sorted = [...repo.tree].sort((a, b) => {
      if (a.parentPath !== b.parentPath) return a.path.localeCompare(b.path);
      if (a.type !== b.type) return a.type === 'tree' ? -1 : 1;
      return a.name.localeCompare(b.name);
    });

    if (q) {
      return sorted.filter((e) => e.type === 'blob' && e.path.toLowerCase().includes(q)).slice(0, 120);
    }

    return sorted
      .filter((entry) => {
        if (entry.depth === 0) return true;
        const parts = entry.path.split('/');
        for (let i = 1; i < parts.length; i++) {
          if (collapsedDirs[parts.slice(0, i).join('/')]) return false;
        }
        return true;
      })
      .slice(0, 220);
  }, [repo, railFilter, collapsedDirs]);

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
        <span>RepoScope</span>
        <span className="announcement-pill">Open Source · MIT</span>
        <span className="top-announcement-extra">Understand Any Codebase. Explore Every Connection.</span>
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
            <span>RepoScope</span>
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
                      setActiveTab('graph');
                    }
                  }}
                >
                  Architecture Map
                </a>
              </li>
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
                  Overview
                </a>
              </li>
              <li>
                <a
                  href="#features"
                  className="nav-link"
                  onClick={(e) => {
                    if (repo) {
                      e.preventDefault();
                      setActiveTab('search');
                    }
                  }}
                >
                  Smart Search
                </a>
              </li>
              <li>
                <a
                  href="#features"
                  className="nav-link"
                  onClick={(e) => {
                    if (repo) {
                      e.preventDefault();
                      setActiveTab('onboarding');
                    }
                  }}
                >
                  Onboarding
                </a>
              </li>
              <li>
                <a
                  href="#features"
                  className="nav-link nav-link--accent"
                  onClick={(e) => {
                    if (repo) {
                      e.preventDefault();
                      setActiveTab('health');
                    }
                  }}
                >
                  Health &amp; Docs
                </a>
              </li>
            </ul>
          </nav>

          <div className="header-actions">
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => setSettingsOpen(true)}
              aria-label="Open repository and AI settings"
            >
              <Settings2 size={15} aria-hidden="true" />
              <span className="btn-text-hide">Settings</span>
            </button>
            {repo ? (
              <button
                type="button"
                className="btn btn-dark btn-sm header-primary-cta"
                onClick={() => {
                  setRepo(null);
                  setRepoError(null);
                  setMobileMenuOpen(false);
                }}
              >
                <RotateCcw size={14} aria-hidden="true" />
                <span>New Repo</span>
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-dark btn-sm header-primary-cta"
                onClick={() => handleExplore(repoInput || 'vitejs/vite')}
              >
                Start exploring
              </button>
            )}
            <button
              type="button"
              className="btn btn-outline btn-sm mobile-menu-btn"
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-drawer"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              onClick={() => setMobileMenuOpen((v) => !v)}
            >
              {mobileMenuOpen ? <X size={16} aria-hidden="true" /> : <Menu size={16} aria-hidden="true" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav id="mobile-nav-drawer" className="mobile-nav-drawer" aria-label="Mobile">
            {(['graph', 'overview', 'explorer', 'search', 'onboarding', 'health'] as WorkspaceTab[]).map(
              (tabKey) => (
                <a
                  key={tabKey}
                  href="#features"
                  className="nav-link"
                  onClick={(e) => {
                    setMobileMenuOpen(false);
                    if (repo) {
                      e.preventDefault();
                      setActiveTab(tabKey);
                    }
                  }}
                >
                  {tabKey === 'graph'
                    ? 'Architecture Map'
                    : tabKey === 'overview'
                    ? 'Overview'
                    : tabKey === 'explorer'
                    ? 'Code Explorer'
                    : tabKey === 'search'
                    ? 'Smart Search'
                    : tabKey === 'onboarding'
                    ? 'Onboarding & Flows'
                    : 'Health & Docs'}
                </a>
              )
            )}
            <div style={{ paddingTop: '0.45rem', marginTop: '0.25rem', borderTop: '1px solid var(--color-border-subtle)' }}>
              {repo ? (
                <button
                  type="button"
                  className="btn btn-dark btn-sm"
                  style={{ width: '100%' }}
                  onClick={() => {
                    setRepo(null);
                    setRepoError(null);
                    setMobileMenuOpen(false);
                  }}
                >
                  <RotateCcw size={14} aria-hidden="true" />
                  New Repo
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-dark btn-sm"
                  style={{ width: '100%' }}
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handleExplore(repoInput || 'vitejs/vite');
                  }}
                >
                  Start exploring
                </button>
              )}
            </div>
          </nav>
        )}
      </header>

      <main id="main-content" style={{ flex: 1 }}>
        {!repo ? (
          <>
            <section className="hero-section">
              <div className="hero-badge">
                <span className="hero-badge-dot" aria-hidden="true" />
                <span>Understand Any Codebase. Explore Every Connection.</span>
              </div>

              <h1 className="hero-title">Understand Any Codebase.</h1>

              <p className="hero-subtitle">
                Transform any GitHub repository into an interactive constellation map, searchable
                code explorer, onboarding path, and AI-guided architecture workspace.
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
                      ref={heroInputRef}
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
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.78rem', color: 'var(--color-ink-faint)' }}>
                    Press <kbd className="kbd-hint">/</kbd> to focus · <kbd className="kbd-hint">↵</kbd> to explore
                  </span>
                </div>
              </div>

              <HeroArchitectureSvg />
            </section>

            <section id="features" className="bento-section" aria-label="Platform capabilities">
              <div className="bento-grid">
                <article className="bento-card">
                  <div className="bento-icon" style={{ background: 'var(--color-cobalt-tint)' }}>
                    <Network size={20} color="#3950E6" aria-hidden="true" />
                  </div>
                  <h2>Constellation Architecture Map</h2>
                  <p>
                    Visualizes every directory cluster, entry point, module import edge, and
                    circular dependency on an interactive canvas.
                  </p>
                </article>

                <article className="bento-card">
                  <div className="bento-icon" style={{ background: 'var(--color-orange-tint)' }}>
                    <Search size={20} color="#FF6E12" aria-hidden="true" />
                  </div>
                  <h2>Smart Search &amp; Code Flows</h2>
                  <p>
                    Locate functionality by natural-language intent, trace request lifecycles, and
                    follow guided developer onboarding paths.
                  </p>
                </article>

                <article className="bento-card">
                  <div className="bento-icon" style={{ background: 'var(--color-lime)' }}>
                    <Bot size={20} color="#1E1E24" aria-hidden="true" />
                  </div>
                  <h2>AI Assistant &amp; Auto-Docs</h2>
                  <p>
                    Chat side-by-side with full repository context, audit health signals, and export
                    auto-generated architecture documentation.
                  </p>
                </article>
              </div>
            </section>

            <section className="sendoff-band">
              <h2>From raw repository to clear mental model.</h2>
              <p>
                Built for open-source contributors, engineering teams onboarding onto unfamiliar
                codebases, and software architects reviewing dependencies.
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
                    <span className="badge badge-cobalt">{repo.analysis.architecturePattern}</span>
                    {repo.meta.license && <span className="badge">{repo.meta.license}</span>}
                    {repo.meta.isDemoFallback && (
                      <span className="badge badge-orange">Cached Snapshot</span>
                    )}
                  </div>
                  <p style={{ color: 'var(--color-ink-muted)', fontSize: '0.92rem', maxWidth: '72ch' }}>
                    {repo.meta.description}
                  </p>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap', marginTop: '0.15rem' }}>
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
                      GitHub
                    </a>
                  </div>
                </div>

                <search className="repo-switch-search">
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
                      ref={switchInputRef}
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
                <div className="tab-list" role="tablist" aria-label="Repository intelligence views">
                  <button
                    type="button"
                    role="tab"
                    id="tab-graph"
                    aria-selected={activeTab === 'graph'}
                    className="tab-btn"
                    onClick={() => setActiveTab('graph')}
                  >
                    <Network size={15} aria-hidden="true" />
                    Architecture Map
                  </button>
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
                    id="tab-search"
                    aria-selected={activeTab === 'search'}
                    className="tab-btn"
                    onClick={() => setActiveTab('search')}
                  >
                    <Search size={15} aria-hidden="true" />
                    Smart Search
                  </button>
                  <button
                    type="button"
                    role="tab"
                    id="tab-onboarding"
                    aria-selected={activeTab === 'onboarding'}
                    className="tab-btn"
                    onClick={() => setActiveTab('onboarding')}
                  >
                    <Compass size={15} aria-hidden="true" />
                    Onboarding &amp; Flows
                  </button>
                  <button
                    type="button"
                    role="tab"
                    id="tab-health"
                    aria-selected={activeTab === 'health'}
                    className="tab-btn"
                    onClick={() => setActiveTab('health')}
                  >
                    <ShieldCheck size={15} aria-hidden="true" />
                    Health &amp; Docs
                  </button>
                </div>

                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setShowAiDock((s) => !s)}
                >
                  {showAiDock ? <PanelRightClose size={14} aria-hidden="true" /> : <PanelRightOpen size={14} aria-hidden="true" />}
                  {showAiDock ? 'Hide AI Dock' : 'Show AI Dock'}
                </button>
              </div>
            </section>

            <div className={`unified-grid ${showAiDock ? '' : 'no-ai'}`}>
              {/* Left Persistent File Tree Rail */}
              <aside className="panel-card" aria-label="Quick repository file tree">
                <div className="panel-header">
                  <h2 className="panel-title">Tree ({repo.analysis.totalFiles})</h2>
                </div>
                <div style={{ padding: '0.55rem 0.65rem', borderBottom: '1px solid var(--color-border-subtle)' }}>
                  <label htmlFor="rail-filter-input" className="visually-hidden">
                    Quick filter repository tree
                  </label>
                  <input
                    id="rail-filter-input"
                    type="search"
                    className="field-input"
                    style={{ width: '100%', minBlockSize: '32px', fontSize: '0.82rem' }}
                    placeholder="Filter tree..."
                    value={railFilter}
                    onChange={(e) => setRailFilter(e.target.value)}
                  />
                </div>
                <div className="tree-scroll rail-tree-scroll">
                  <ul className="tree-list">
                    {railEntries.map((entry) => {
                      const isDir = entry.type === 'tree';
                      const isCollapsed = !!collapsedDirs[entry.path];
                      return (
                        <li key={entry.path}>
                          <button
                            type="button"
                            className="tree-btn"
                            style={{ paddingLeft: `${0.4 + entry.depth * 0.75}rem`, fontSize: '0.8rem' }}
                            aria-expanded={isDir ? !isCollapsed : undefined}
                            aria-current={activeFilePath === entry.path ? 'true' : undefined}
                            onClick={() =>
                              isDir
                                ? setCollapsedDirs((p) => ({ ...p, [entry.path]: !p[entry.path] }))
                                : handleOpenFile(entry.path)
                            }
                          >
                            {isDir ? (
                              <>
                                {isCollapsed ? <ChevronRight size={12} aria-hidden="true" /> : <ChevronDown size={12} aria-hidden="true" />}
                                {isCollapsed ? (
                                  <Folder size={13} color="#FF6E12" aria-hidden="true" />
                                ) : (
                                  <FolderOpen size={13} color="#FF6E12" aria-hidden="true" />
                                )}
                              </>
                            ) : (
                              <FileCode2 size={13} color="#5C5955" aria-hidden="true" style={{ marginLeft: '14px' }} />
                            )}
                            <span className="truncate">{entry.name}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </aside>

              {/* Center Intelligence Canvas */}
              <div role="tabpanel" aria-labelledby={`tab-${activeTab}`} style={{ minWidth: 0 }}>
                {activeTab === 'graph' && (
                  <VisualGraphView repo={repo} onOpenFile={handleOpenFile} />
                )}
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
                {activeTab === 'search' && (
                  <SmartSearchView repo={repo} onOpenFile={handleOpenFile} />
                )}
                {activeTab === 'onboarding' && (
                  <OnboardingFlowView repo={repo} onOpenFile={handleOpenFile} />
                )}
                {activeTab === 'health' && <HealthDocsView repo={repo} />}
              </div>

              {/* Right Persistent AI Assistant Dock */}
              {showAiDock && (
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
