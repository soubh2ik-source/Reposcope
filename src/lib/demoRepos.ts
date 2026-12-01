import type { RepoCommit, RepoMetadata, TreeEntry } from '@/types/repo';

export interface DemoSnapshot {
  meta: RepoMetadata;
  languages: Record<string, number>;
  readme: string;
  commits: RepoCommit[];
  files: Record<string, string>;
}

function buildTreeEntries(files: Record<string, string>): TreeEntry[] {
  const dirs = new Set<string>();
  const entries: TreeEntry[] = [];

  for (const fullPath of Object.keys(files)) {
    const parts = fullPath.split('/');
    for (let i = 1; i < parts.length; i++) {
      dirs.add(parts.slice(0, i).join('/'));
    }
  }

  for (const dir of Array.from(dirs).sort()) {
    const parts = dir.split('/');
    entries.push({
      path: dir,
      name: parts[parts.length - 1],
      type: 'tree',
      sha: `demo-dir-${dir}`,
      depth: parts.length - 1,
      parentPath: parts.slice(0, -1).join('/'),
      extension: '',
    });
  }

  for (const [fullPath, content] of Object.entries(files).sort(([a], [b]) => a.localeCompare(b))) {
    const parts = fullPath.split('/');
    const name = parts[parts.length - 1];
    const dot = name.lastIndexOf('.');
    entries.push({
      path: fullPath,
      name,
      type: 'blob',
      size: content.length,
      sha: `demo-blob-${fullPath}`,
      depth: parts.length - 1,
      parentPath: parts.slice(0, -1).join('/'),
      extension: dot >= 0 ? name.slice(dot + 1).toLowerCase() : '',
    });
  }

  return entries;
}

const VITE_DEMO: DemoSnapshot = {
  meta: {
    owner: 'vitejs',
    name: 'vite',
    fullName: 'vitejs/vite',
    description: 'Next generation frontend tooling. Fast, lean, and opinionated dev server + Rollup bundler.',
    stars: 73400,
    forks: 6820,
    openIssues: 412,
    watchers: 73400,
    license: 'MIT',
    defaultBranch: 'main',
    htmlUrl: 'https://github.com/vitejs/vite',
    homepage: 'https://vite.dev',
    topics: ['vite', 'build-tool', 'esm', 'rollup', 'typescript'],
    updatedAt: '2026-11-28T10:00:00Z',
    isDemoFallback: true,
  },
  languages: {
    TypeScript: 1840000,
    JavaScript: 142000,
    CSS: 24000,
    HTML: 12000,
  },
  readme: `# Vite ⚡

> Next Generation Frontend Tooling

Vite consists of two major parts:
- A dev server that provides rich feature enhancements over native ES modules, for example extremely fast Hot Module Replacement (HMR).
- A build command that bundles your code with Rollup, pre-configured to output highly optimized static assets for production.

## Architecture Highlights
- \`packages/vite/src/node/server/index.ts\`: Creates the HTTP + WebSocket HMR dev server and plugin container.
- \`packages/vite/src/node/build.ts\`: Orchestrates production Rollup bundling and CSS/asset splitting.
- \`packages/vite/src/node/optimizer/index.ts\`: Uses esbuild to pre-bundle CommonJS/UMD dependencies into ESM.`,
  commits: [
    {
      sha: '8a1c4f2',
      message: 'feat(optimizer): improve pre-bundle cache invalidation on lockfile change',
      authorName: 'patak-dev',
      date: '2026-11-28T09:15:00Z',
      htmlUrl: 'https://github.com/vitejs/vite',
    },
    {
      sha: '3d9b10e',
      message: 'fix(hmr): preserve CSS module ordering during partial reload',
      authorName: 'sapphi-red',
      date: '2026-11-27T18:40:00Z',
      htmlUrl: 'https://github.com/vitejs/vite',
    },
    {
      sha: 'c42f811',
      message: 'docs: update environment API migration notes',
      authorName: 'bluwy',
      date: '2026-11-26T14:22:00Z',
      htmlUrl: 'https://github.com/vitejs/vite',
    },
  ],
  files: {
    'package.json': JSON.stringify(
      {
        name: 'vite-monorepo',
        private: true,
        packageManager: 'pnpm@9.12.0',
        scripts: {
          dev: 'pnpm --filter vite dev',
          build: 'pnpm --filter vite build',
          test: 'vitest run',
        },
        dependencies: {
          esbuild: '^0.25.0',
          postcss: '^8.5.3',
          rollup: '^4.39.0',
        },
        devDependencies: {
          typescript: '^5.8.2',
          vitest: '^3.0.8',
        },
      },
      null,
      2
    ),
    'packages/vite/src/node/index.ts': `export { createServer } from './server/index';
export { build } from './build';
export { resolveConfig } from './config';
export { optimizeDeps } from './optimizer/index';
export type { UserConfig, Plugin, ViteDevServer } from './types';
`,
    'packages/vite/src/node/config.ts': `import { loadConfigFromFile } from './plugins/load';
import { resolvePlugins } from './plugins/index';
import type { UserConfig, ResolvedConfig } from './types';

export async function resolveConfig(inlineConfig: UserConfig, command: 'build' | 'serve'): Promise<ResolvedConfig> {
  const loaded = await loadConfigFromFile(inlineConfig.root);
  const plugins = await resolvePlugins(loaded, command);
  return {
    root: inlineConfig.root ?? process.cwd(),
    command,
    plugins,
    server: inlineConfig.server ?? { port: 5173 },
  };
}
`,
    'packages/vite/src/node/server/index.ts': `import { resolveConfig } from '../config';
import { createPluginContainer } from './pluginContainer';
import { createWebSocketServer } from './ws';
import { optimizeDeps } from '../optimizer/index';

export async function createServer(inlineConfig = {}) {
  const config = await resolveConfig(inlineConfig, 'serve');
  const container = await createPluginContainer(config);
  const ws = createWebSocketServer(config.server);
  await optimizeDeps(config);

  return {
    config,
    pluginContainer: container,
    ws,
    async listen(port = 5173) {
      return { port };
    },
  };
}
`,
    'packages/vite/src/node/server/pluginContainer.ts': `import type { ResolvedConfig } from '../types';

export async function createPluginContainer(config: ResolvedConfig) {
  return {
    async resolveId(id: string) {
      for (const plugin of config.plugins) {
        if (plugin.resolveId) return plugin.resolveId(id);
      }
      return null;
    },
  };
}
`,
    'packages/vite/src/node/server/ws.ts': `export function createWebSocketServer(serverOptions: { port?: number }) {
  return {
    port: serverOptions.port ?? 5173,
    send(payload: { type: string; path?: string }) {
      return payload;
    },
  };
}
`,
    'packages/vite/src/node/optimizer/index.ts': `import type { ResolvedConfig } from '../types';

export async function optimizeDeps(config: ResolvedConfig) {
  return {
    cached: true,
    root: config.root,
  };
}
`,
    'packages/vite/src/node/build.ts': `import { resolveConfig } from './config';
import { createPluginContainer } from './server/pluginContainer';

export async function build(inlineConfig = {}) {
  const config = await resolveConfig(inlineConfig, 'build');
  const container = await createPluginContainer(config);
  return {
    outDir: 'dist',
    pluginsCount: config.plugins.length,
    container,
  };
}
`,
    'packages/vite/src/node/plugins/index.ts': `import type { Plugin, UserConfig } from '../types';

export async function resolvePlugins(config: UserConfig, command: 'build' | 'serve'): Promise<Plugin[]> {
  return config.plugins ?? [{ name: \`vite:core-\${command}\` }];
}
`,
    'packages/vite/src/node/plugins/load.ts': `import type { UserConfig } from '../types';

export async function loadConfigFromFile(root = '.'): Promise<UserConfig> {
  return { root, plugins: [] };
}
`,
    'packages/vite/src/node/types.ts': `export interface Plugin {
  name: string;
  resolveId?: (id: string) => string | null;
}

export interface UserConfig {
  root?: string;
  plugins?: Plugin[];
  server?: { port?: number };
}

export interface ResolvedConfig extends Required<UserConfig> {
  command: 'build' | 'serve';
}

export interface ViteDevServer {
  config: ResolvedConfig;
  listen: (port?: number) => Promise<{ port: number }>;
}
`,
  },
};

const NEXT_DEMO: DemoSnapshot = {
  meta: {
    owner: 'vercel',
    name: 'next.js',
    fullName: 'vercel/next.js',
    description: 'The React Framework for the Web — App Router, Server Components, Turbopack, and Edge Runtime.',
    stars: 132000,
    forks: 28400,
    openIssues: 2910,
    watchers: 132000,
    license: 'MIT',
    defaultBranch: 'canary',
    htmlUrl: 'https://github.com/vercel/next.js',
    homepage: 'https://nextjs.org',
    topics: ['react', 'nextjs', 'ssr', 'rsc', 'typescript'],
    updatedAt: '2026-11-29T08:30:00Z',
    isDemoFallback: true,
  },
  languages: {
    TypeScript: 4120000,
    Rust: 1680000,
    JavaScript: 640000,
  },
  readme: `# Next.js

Used by some of the world's largest companies, Next.js enables you to create high-quality web applications with the power of React components.

## Core Modules
- \`packages/next/src/server/next.ts\`: Main NextServer lifecycle and request routing entry.
- \`packages/next/src/server/app-render/app-render.tsx\`: React Server Components streaming renderer.
- \`packages/next/src/client/app-index.tsx\`: Client hydration and App Router navigation runtime.`,
  commits: [
    {
      sha: 'f91a22b',
      message: 'perf(turbopack): cache resolved module graphs across incremental builds',
      authorName: 'timneutkens',
      date: '2026-11-29T07:50:00Z',
      htmlUrl: 'https://github.com/vercel/next.js',
    },
    {
      sha: '11c8d04',
      message: 'fix(app-router): handle parallel route interception on soft nav',
      authorName: 'ztanner',
      date: '2026-11-28T20:10:00Z',
      htmlUrl: 'https://github.com/vercel/next.js',
    },
  ],
  files: {
    'package.json': JSON.stringify(
      {
        name: 'next-monorepo',
        private: true,
        packageManager: 'pnpm@9.6.0',
        dependencies: {
          react: '^19.1.0',
          'react-dom': '^19.1.0',
        },
        devDependencies: {
          typescript: '^5.8.2',
          turbo: '^2.4.0',
        },
      },
      null,
      2
    ),
    'packages/next/src/server/next.ts': `import { renderToHTMLOrFlight } from './app-render/app-render';
import { matchRoute } from './router/match';

export function createNextServer() {
  return {
    async handleRequest(pathname: string) {
      const route = matchRoute(pathname);
      return renderToHTMLOrFlight(route);
    },
  };
}
`,
    'packages/next/src/server/router/match.ts': `export interface MatchedRoute {
  page: string;
  params: Record<string, string>;
}

export function matchRoute(pathname: string): MatchedRoute {
  return { page: pathname === '/' ? '/index' : pathname, params: {} };
}
`,
    'packages/next/src/server/app-render/app-render.tsx': `import type { MatchedRoute } from '../router/match';

export async function renderToHTMLOrFlight(route: MatchedRoute) {
  return {
    status: 200,
    route: route.page,
    rscPayload: true,
  };
}
`,
    'packages/next/src/client/app-index.tsx': `import { hydrateRouter } from './router-reducer';

export function hydrateApp() {
  return hydrateRouter(window.location.pathname);
}
`,
    'packages/next/src/client/router-reducer.ts': `export function hydrateRouter(initialPath: string) {
  return { activePath: initialPath, treeCache: new Map<string, unknown>() };
}
`,
  },
};

export const DEMO_REPOS: Record<string, DemoSnapshot> = {
  'vitejs/vite': VITE_DEMO,
  'vercel/next.js': NEXT_DEMO,
};

export function getDemoTree(snapshot: DemoSnapshot): TreeEntry[] {
  return buildTreeEntries(snapshot.files);
}
