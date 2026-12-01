import type {
  ArchitectureAnalysis,
  CodeFlowStep,
  GraphEdge,
  GraphNode,
  HealthSignal,
  LoadedRepository,
  OnboardingStep,
  SearchResultItem,
  TreeEntry,
} from '@/types/repo';

const FRAMEWORK_SIGNATURES: Record<string, string> = {
  next: 'Next.js',
  react: 'React',
  'react-dom': 'React DOM',
  vue: 'Vue',
  nuxt: 'Nuxt',
  svelte: 'Svelte',
  vite: 'Vite',
  tailwindcss: 'Tailwind CSS',
  express: 'Express',
  fastify: 'Fastify',
  hono: 'Hono',
  nestjs: 'NestJS',
  '@nestjs/core': 'NestJS',
  astro: 'Astro',
  prisma: 'Prisma',
  drizzle: 'Drizzle ORM',
  'drizzle-orm': 'Drizzle ORM',
  vitest: 'Vitest',
  jest: 'Jest',
  playwright: 'Playwright',
  typescript: 'TypeScript',
  rollup: 'Rollup',
  esbuild: 'esbuild',
  zod: 'Zod',
  trpc: 'tRPC',
  '@trpc/server': 'tRPC',
  fastapi: 'FastAPI',
  django: 'Django',
  flask: 'Flask',
  pydantic: 'Pydantic',
  torch: 'PyTorch',
  tokio: 'Tokio',
  axum: 'Axum',
  serde: 'Serde',
};

const FOLDER_ROLES: Record<string, string> = {
  src: 'Primary application and library source code',
  app: 'App Router pages, layouts, and API route handlers',
  pages: 'Page routes and HTTP API endpoints',
  components: 'Reusable UI components and design system primitives',
  lib: 'Shared domain utilities, clients, and static analyzers',
  utils: 'Pure helper functions and formatting utilities',
  services: 'External integrations and core business services',
  api: 'Backend request handlers and route controllers',
  server: 'Server runtime, middleware, and SSR/API pipeline',
  client: 'Browser hydration and client-side runtime',
  styles: 'Design tokens, stylesheets, and layout rules',
  types: 'Shared TypeScript interfaces and contract types',
  packages: 'Monorepo workspace packages and sub-libraries',
  scripts: 'Build, migration, and developer automation scripts',
  docs: 'Technical documentation, guides, and specs',
  tests: 'Automated unit, integration, and E2E test suites',
  test: 'Automated test suites and fixtures',
  public: 'Static public assets served at root',
  '.github': 'GitHub Actions CI/CD workflows and repository templates',
};

const INTENT_SYNONYMS: Record<string, string[]> = {
  auth: ['auth', 'login', 'session', 'token', 'jwt', 'oauth', 'password', 'credential', 'verify', 'guard'],
  login: ['login', 'auth', 'signin', 'session', 'password', 'credential', 'user'],
  database: ['db', 'database', 'prisma', 'drizzle', 'sql', 'postgres', 'mongo', 'schema', 'model', 'migration'],
  api: ['api', 'route', 'endpoint', 'controller', 'handler', 'fetch', 'server', 'rest', 'graphql'],
  ui: ['component', 'page', 'layout', 'view', 'modal', 'dialog', 'button', 'form', 'style', 'css'],
  config: ['config', 'env', 'settings', 'tsconfig', 'package.json', 'next.config', 'vite.config', 'docker'],
  test: ['test', 'spec', 'vitest', 'jest', 'playwright', 'mock', 'fixture'],
  graph: ['graph', 'node', 'edge', 'tree', 'ast', 'import', 'dependency', 'analyzer', 'parse'],
  search: ['search', 'filter', 'query', 'find', 'index'],
};

export function parseImports(content: string): string[] {
  const results = new Set<string>();
  const esmRegex = /(?:import|export)\s+(?:[^'"]*?\s+from\s+)?['"]([^'"]+)['"]/g;
  const dynamicRegex = /(?:import|require)\s*\(\s*['"]([^'"]+)['"]\s*\)/g;
  const pyRegex = /^(?:from\s+([\w.]+)\s+import|import\s+([\w.]+))/gm;

  let m: RegExpExecArray | null;
  while ((m = esmRegex.exec(content)) !== null) {
    if (m[1]) results.add(m[1]);
  }
  while ((m = dynamicRegex.exec(content)) !== null) {
    if (m[1]) results.add(m[1]);
  }
  while ((m = pyRegex.exec(content)) !== null) {
    const mod = m[1] || m[2];
    if (mod) results.add(mod);
  }
  return Array.from(results);
}

export function resolveImportTarget(
  fromPath: string,
  specifier: string,
  allBlobPaths: Set<string>
): string | null {
  if (!specifier.startsWith('.')) {
    if (specifier.startsWith('@/')) {
      return matchFileCandidate(`src/${specifier.slice(2)}`, allBlobPaths);
    }
    return null;
  }

  const fromParts = fromPath.split('/');
  fromParts.pop();
  for (const part of specifier.split('/')) {
    if (part === '.' || part === '') continue;
    if (part === '..') fromParts.pop();
    else fromParts.push(part);
  }
  return matchFileCandidate(fromParts.join('/'), allBlobPaths);
}

function matchFileCandidate(base: string, allBlobPaths: Set<string>): string | null {
  if (allBlobPaths.has(base)) return base;
  const exts = ['.ts', '.tsx', '.js', '.jsx', '.mjs', '.mts', '.py', '.css'];
  for (const ext of exts) {
    if (allBlobPaths.has(`${base}${ext}`)) return `${base}${ext}`;
  }
  for (const ext of exts) {
    if (allBlobPaths.has(`${base}/index${ext}`)) return `${base}/index${ext}`;
  }
  return null;
}

function classifyNodeKind(path: string): GraphNode['kind'] {
  const lower = path.toLowerCase();
  if (
    /(^|\/)(index|main|app|server|page|layout|next|cli|mod|manage)\.(ts|tsx|js|jsx|py|go|rs)$/i.test(
      lower
    )
  ) {
    return 'entry';
  }
  if (lower.endsWith('.md') || lower.endsWith('.txt')) return 'doc';
  if (lower.includes('component') || lower.endsWith('.tsx') || lower.endsWith('.jsx')) {
    return 'component';
  }
  if (lower.includes('api') || lower.includes('service') || lower.includes('server') || lower.includes('lib')) {
    return 'service';
  }
  if (
    lower.endsWith('.json') ||
    lower.includes('.config.') ||
    lower.endsWith('.toml') ||
    lower.endsWith('.yml') ||
    lower.endsWith('.yaml') ||
    lower.endsWith('dockerfile')
  ) {
    return 'config';
  }
  return 'module';
}

function detectCircularDependencies(adj: Map<string, string[]>): string[][] {
  const visited = new Set<string>();
  const stack = new Set<string>();
  const path: string[] = [];
  const cycles: string[][] = [];

  function dfs(node: string) {
    if (cycles.length >= 5) return;
    visited.add(node);
    stack.add(node);
    path.push(node);

    for (const next of adj.get(node) ?? []) {
      if (!visited.has(next)) {
        dfs(next);
      } else if (stack.has(next)) {
        const startIdx = path.indexOf(next);
        if (startIdx >= 0) {
          cycles.push([...path.slice(startIdx), next]);
        }
      }
    }

    stack.delete(node);
    path.pop();
  }

  for (const key of adj.keys()) {
    if (!visited.has(key)) dfs(key);
  }
  return cycles;
}

export function analyzeRepository(
  tree: TreeEntry[],
  languages: Record<string, number>,
  prefetchedFiles: Record<string, string>,
  repoDescription: string,
  repoName = 'repository'
): {
  analysis: ArchitectureAnalysis;
  graphNodes: GraphNode[];
  graphEdges: GraphEdge[];
} {
  const blobs = tree.filter((e) => e.type === 'blob');
  const dirs = tree.filter((e) => e.type === 'tree');
  const blobSet = new Set(blobs.map((b) => b.path));

  const pkgRaw = prefetchedFiles['package.json'];
  const dependencies: ArchitectureAnalysis['dependencies'] = [];
  const frameworks = new Set<string>();
  let packageManager = 'npm';

  if (pkgRaw) {
    try {
      const pkg = JSON.parse(pkgRaw) as {
        packageManager?: string;
        dependencies?: Record<string, string>;
        devDependencies?: Record<string, string>;
      };
      if (pkg.packageManager) packageManager = pkg.packageManager.split('@')[0];
      for (const [name, version] of Object.entries(pkg.dependencies ?? {})) {
        dependencies.push({ name, version, kind: 'prod' });
        if (FRAMEWORK_SIGNATURES[name]) frameworks.add(FRAMEWORK_SIGNATURES[name]);
      }
      for (const [name, version] of Object.entries(pkg.devDependencies ?? {})) {
        dependencies.push({ name, version, kind: 'dev' });
        if (FRAMEWORK_SIGNATURES[name]) frameworks.add(FRAMEWORK_SIGNATURES[name]);
      }
    } catch {
      // Ignore malformed package.json
    }
  }

  if (dependencies.length === 0 && prefetchedFiles['requirements.txt']) {
    for (const line of prefetchedFiles['requirements.txt'].split('\n')) {
      const clean = line.trim().split('#')[0].trim();
      if (!clean) continue;
      const m = clean.match(/^([A-Za-z0-9_.-]+)\s*([=<>!~].*)?$/);
      if (m) {
        const pkgName = m[1].toLowerCase();
        dependencies.push({ name: m[1], version: m[2] || 'latest', kind: 'prod' });
        if (FRAMEWORK_SIGNATURES[pkgName]) frameworks.add(FRAMEWORK_SIGNATURES[pkgName]);
      }
    }
  }

  if (dependencies.length === 0 && prefetchedFiles['go.mod']) {
    for (const line of prefetchedFiles['go.mod'].split('\n')) {
      const m = line.trim().match(/^([^\s/]+\/[^\s]+)\s+(v[\d.]+.*)$/);
      if (m) dependencies.push({ name: m[1], version: m[2], kind: 'prod' });
    }
  }

  if (blobSet.has('pnpm-lock.yaml')) packageManager = 'pnpm';
  else if (blobSet.has('yarn.lock')) packageManager = 'yarn';
  else if (blobSet.has('bun.lockb') || blobSet.has('bun.lock')) packageManager = 'bun';
  else if (blobSet.has('Cargo.toml')) {
    packageManager = 'cargo';
    frameworks.add('Rust / Cargo');
  } else if (blobSet.has('pyproject.toml') || blobSet.has('requirements.txt')) {
    packageManager = blobSet.has('uv.lock') ? 'uv' : 'pip';
    frameworks.add('Python');
  } else if (blobSet.has('go.mod')) {
    packageManager = 'go';
    frameworks.add('Go Modules');
  }

  if (blobSet.has('Dockerfile') || blobSet.has('docker-compose.yml') || blobSet.has('docker-compose.yaml')) {
    frameworks.add('Docker');
  }

  for (const lang of Object.keys(languages).slice(0, 3)) {
    if (lang === 'TypeScript' || lang === 'Rust' || lang === 'Go' || lang === 'Python') {
      frameworks.add(lang);
    }
  }

  const topFolders = new Map<string, number>();
  for (const b of blobs) {
    const first = b.path.includes('/') ? b.path.split('/')[0] : '(root)';
    topFolders.set(first, (topFolders.get(first) ?? 0) + 1);
  }
  const folderRoles = Array.from(topFolders.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([folder, fileCount]) => ({
      folder,
      fileCount,
      role:
        folder === '(root)'
          ? 'Root configuration, manifests, and project documentation'
          : FOLDER_ROLES[folder.toLowerCase()] ?? `Domain module directory (${folder})`,
    }));

  const entryCandidates = blobs
    .filter((b) =>
      /(^|\/)(index|main|app|server|page|layout|cli|mod|lib|next|manage)\.(ts|tsx|js|jsx|py|rs|go)$/i.test(
        b.path
      )
    )
    .slice(0, 8)
    .map((b) => b.path);

  // Build radial Constellation Graph (Root -> Directories -> Files + Import Edges)
  const nodeMap = new Map<string, GraphNode>();
  const edges: GraphEdge[] = [];
  const edgeKeys = new Set<string>();

  const centerX = 520;
  const centerY = 340;
  const rootId = '__root__';
  nodeMap.set(rootId, {
    id: rootId,
    label: repoName,
    path: '',
    kind: 'root',
    directory: '(root)',
    size: blobs.length,
    imports: [],
    importedBy: [],
    x: centerX,
    y: centerY,
    radius: 17,
  });

  // Pick top directories to anchor radial clusters
  const topDirNames = folderRoles.map((f) => f.folder).slice(0, 9);
  const dirRadius = 175;
  const dirCoords = new Map<string, { x: number; y: number; angle: number }>();

  topDirNames.forEach((dirName, idx) => {
    const angle = (idx / Math.max(1, topDirNames.length)) * Math.PI * 2 - Math.PI / 2;
    const dx = Math.round(centerX + Math.cos(angle) * dirRadius);
    const dy = Math.round(centerY + Math.sin(angle) * dirRadius * 0.85);
    const dirId = dirName === '(root)' ? '__dir_root__' : dirName;

    dirCoords.set(dirName, { x: dx, y: dy, angle });
    nodeMap.set(dirId, {
      id: dirId,
      label: dirName === '(root)' ? 'root' : dirName,
      path: dirName === '(root)' ? '' : dirName,
      kind: 'directory',
      directory: dirName,
      size: topFolders.get(dirName) ?? 1,
      imports: [],
      importedBy: [],
      x: dx,
      y: dy,
      radius: 12,
    });
    edges.push({ source: rootId, target: dirId, edgeType: 'hierarchy' });
  });

  // Select representative files per directory (prioritizing prefetched/entry/config files)
  const prefetchedSet = new Set(Object.keys(prefetchedFiles));
  const entrySet = new Set(entryCandidates);

  const selectedFilesPerDir = new Map<string, TreeEntry[]>();
  for (const dirName of topDirNames) {
    const inDir = blobs.filter((b) => {
      const top = b.path.includes('/') ? b.path.split('/')[0] : '(root)';
      return top === dirName;
    });
    const ranked = [...inDir].sort((a, b) => {
      const scoreA = (prefetchedSet.has(a.path) ? 4 : 0) + (entrySet.has(a.path) ? 3 : 0);
      const scoreB = (prefetchedSet.has(b.path) ? 4 : 0) + (entrySet.has(b.path) ? 3 : 0);
      return scoreB - scoreA || a.depth - b.depth;
    });
    selectedFilesPerDir.set(dirName, ranked.slice(0, 7));
  }

  for (const [dirName, files] of selectedFilesPerDir.entries()) {
    const anchor = dirCoords.get(dirName);
    if (!anchor) continue;
    const dirId = dirName === '(root)' ? '__dir_root__' : dirName;
    const spread = Math.min(1.5, 0.32 * files.length);

    files.forEach((file, fIdx) => {
      const offsetAngle =
        files.length === 1
          ? anchor.angle
          : anchor.angle - spread / 2 + (fIdx / Math.max(1, files.length - 1)) * spread;
      const leafDist = 92 + (fIdx % 2) * 34;
      const fx = Math.max(68, Math.min(972, Math.round(anchor.x + Math.cos(offsetAngle) * leafDist)));
      const fy = Math.max(48, Math.min(632, Math.round(anchor.y + Math.sin(offsetAngle) * leafDist * 0.88)));

      const kind = classifyNodeKind(file.path);
      nodeMap.set(file.path, {
        id: file.path,
        label: file.name,
        path: file.path,
        kind,
        directory: dirName,
        size: file.size ?? 300,
        imports: [],
        importedBy: [],
        x: fx,
        y: fy,
        radius: kind === 'entry' ? 9 : 7,
      });

      const hKey = `${dirId}->${file.path}`;
      if (!edgeKeys.has(hKey)) {
        edgeKeys.add(hKey);
        edges.push({ source: dirId, target: file.path, edgeType: 'hierarchy' });
      }
    });
  }

  // Add real import edges + cycle detection
  const importAdj = new Map<string, string[]>();
  for (const [filePath, content] of Object.entries(prefetchedFiles)) {
    if (!nodeMap.has(filePath)) continue;
    const specs = parseImports(content);
    for (const spec of specs) {
      const target = resolveImportTarget(filePath, spec, blobSet);
      if (target && nodeMap.has(target) && target !== filePath) {
        const list = importAdj.get(filePath) ?? [];
        if (!list.includes(target)) list.push(target);
        importAdj.set(filePath, list);

        nodeMap.get(filePath)!.imports.push(target);
        nodeMap.get(target)!.importedBy.push(filePath);
      }
    }
  }

  const circularDependencies = detectCircularDependencies(importAdj);
  const cycleEdgeSet = new Set<string>();
  for (const cyc of circularDependencies) {
    for (let i = 0; i < cyc.length - 1; i++) {
      cycleEdgeSet.add(`${cyc[i]}->${cyc[i + 1]}`);
    }
  }

  for (const [source, targets] of importAdj.entries()) {
    for (const target of targets) {
      const key = `${source}->${target}`;
      edges.push({
        source,
        target,
        edgeType: cycleEdgeSet.has(key) ? 'cycle' : 'import',
      });
    }
  }

  const totalBytes = Object.values(languages).reduce((acc, n) => acc + n, 0);
  const estimatedLoc = Math.max(blobs.length * 42, Math.round(totalBytes / 34));
  const primaryLang = Object.keys(languages)[0] ?? 'TypeScript';

  const testFileCount = blobs.filter((b) =>
    /(\.test\.|\.spec\.|__tests__|^tests?\/|\/tests?\/)/i.test(b.path)
  ).length;

  const configFiles = blobs
    .filter(
      (b) =>
        /^(package\.json|tsconfig\.json|next\.config\.\w+|vite\.config\.\w+|tailwind\.config\.\w+|pyproject\.toml|requirements\.txt|Cargo\.toml|go\.mod|Dockerfile|docker-compose\.ya?ml|turbo\.json|pnpm-workspace\.yaml)$/i.test(
          b.path
        ) || b.path.startsWith('.github/workflows/')
    )
    .slice(0, 10)
    .map((b) => b.path);

  let architecturePattern = `Modular ${primaryLang} Codebase`;
  if (blobSet.has('pnpm-workspace.yaml') || blobSet.has('turbo.json') || topFolders.has('packages')) {
    architecturePattern = 'Monorepo Workspace Architecture';
  } else if (frameworks.has('Next.js') && blobs.some((b) => /(^|\/)app\/.*page\.(tsx|jsx|ts|js)$/.test(b.path))) {
    architecturePattern = 'Next.js App Router Full-Stack';
  } else if (frameworks.has('React') && (frameworks.has('Vite') || blobSet.has('vite.config.ts'))) {
    architecturePattern = 'React + Vite SPA Architecture';
  } else if (frameworks.has('Python')) {
    architecturePattern = 'Python Service & Module Package';
  } else if (frameworks.has('Rust / Cargo')) {
    architecturePattern = 'Rust Cargo Crate Architecture';
  } else if (frameworks.has('Go Modules')) {
    architecturePattern = 'Go Modular Service';
  }

  const nodes = Array.from(nodeMap.values());
  const topHub = [...nodes]
    .filter((n) => n.kind !== 'root' && n.kind !== 'directory')
    .sort((a, b) => b.imports.length + b.importedBy.length - (a.imports.length + a.importedBy.length))[0];

  const highlights: string[] = [
    `Pattern: ${architecturePattern} managed with ${packageManager}.`,
    `Structure: ${blobs.length.toLocaleString()} files distributed across ${dirs.length.toLocaleString()} directories.`,
    testFileCount > 0
      ? `Verification: ${testFileCount} automated test file(s) detected.`
      : 'Verification: No standard test directory pattern matched at top level.',
    blobs.some((b) => b.path.startsWith('.github/workflows/'))
      ? 'Automation: GitHub Actions CI/CD workflows configured.'
      : 'Automation: No .github/workflows pipeline files found.',
  ];
  if (topHub && topHub.imports.length + topHub.importedBy.length > 0) {
    highlights.push(
      `Core Hub: ${topHub.path} (${topHub.imports.length} outgoing / ${topHub.importedBy.length} incoming imports).`
    );
  }

  // Onboarding learning path
  const onboardingPath: OnboardingStep[] = [];
  const addStep = (path: string | undefined, title: string, reason: string) => {
    if (!path || onboardingPath.some((s) => s.path === path)) return;
    onboardingPath.push({ step: onboardingPath.length + 1, path, title, reason });
  };
  const readmePath = blobs.find((b) => /^readme\.md$/i.test(b.path))?.path;
  addStep(readmePath, 'Project Overview & Setup', 'Start here for project goals, setup instructions, and conventions.');
  addStep(configFiles[0], 'Manifest & Dependency Contract', 'Inspect runtime dependencies, build scripts, and toolchain constraints.');
  addStep(entryCandidates[0], 'Primary Application Entry', 'Follow how the runtime boots, mounts routes, or exports its public API.');
  addStep(entryCandidates[1], 'Secondary Core Module', 'Understand how configuration, state, or routing splits from the main entry.');
  addStep(topHub?.path, 'Highest-Connectivity Hub', 'Review the module with the highest import/export coupling across the project.');

  // Repository health signals
  const healthSignals: HealthSignal[] = [
    {
      label: 'Documentation Coverage',
      status: readmePath ? 'optimal' : 'warning',
      detail: readmePath ? `Root documentation found at ${readmePath}` : 'No root README.md found',
    },
    {
      label: 'Automated Test Suite',
      status: testFileCount >= 3 ? 'optimal' : testFileCount > 0 ? 'attention' : 'warning',
      detail:
        testFileCount > 0
          ? `${testFileCount} test/spec file(s) detected across repository`
          : 'No automated test files matched standard patterns',
    },
    {
      label: 'Circular Dependencies',
      status: circularDependencies.length === 0 ? 'optimal' : 'warning',
      detail:
        circularDependencies.length === 0
          ? 'Zero import cycles detected across indexed source modules'
          : `${circularDependencies.length} potential circular import cycle(s) detected`,
    },
    {
      label: 'CI/CD Automation',
      status: blobs.some((b) => b.path.startsWith('.github/workflows/')) ? 'optimal' : 'attention',
      detail: blobs.some((b) => b.path.startsWith('.github/workflows/'))
        ? 'GitHub Actions workflow pipeline present'
        : 'No .github/workflows automation detected',
    },
    {
      label: 'Configuration Hygiene',
      status: configFiles.length > 0 ? 'optimal' : 'attention',
      detail:
        configFiles.length > 0
          ? `${configFiles.length} structured manifest/config file(s) detected`
          : 'Minimal top-level configuration manifests',
    },
  ];

  const summary = [
    repoDescription ? `${repoDescription}` : 'Open-source software repository.',
    `Structured as a ${architecturePattern} primarily in ${primaryLang}${frameworks.size > 0 ? ` (${Array.from(frameworks).slice(0, 5).join(', ')})` : ''} using ${packageManager}.`,
    `Contains ${blobs.length} files across ${dirs.length} directories with ${entryCandidates.length} detected entry points.`,
  ].join(' ');

  const generatedDocs = [
    `# ${repoName} — Auto-Generated Architecture Reference`,
    ``,
    `## Executive Summary`,
    summary,
    ``,
    `## Stack & Tooling`,
    `- **Architecture Pattern:** ${architecturePattern}`,
    `- **Package Manager:** ${packageManager}`,
    `- **Detected Technologies:** ${Array.from(frameworks).join(', ') || primaryLang}`,
    ``,
    `## Directory Structure`,
    ...folderRoles.map((f) => `- \`${f.folder === '(root)' ? '/' : `${f.folder}/`}\` (${f.fileCount} files): ${f.role}`),
    ``,
    `## Key Entry Points`,
    ...(entryCandidates.length > 0 ? entryCandidates.map((e) => `- \`${e}\``) : ['- None matched automatically']),
    ``,
    `## Recommended Onboarding Order`,
    ...onboardingPath.map((s) => `${s.step}. \`${s.path}\` — **${s.title}**: ${s.reason}`),
  ].join('\n');

  return {
    analysis: {
      summary,
      architecturePattern,
      highlights,
      frameworks: Array.from(frameworks),
      packageManager,
      entryPoints: entryCandidates,
      configFiles,
      folderRoles,
      dependencies: dependencies.slice(0, 30),
      totalFiles: blobs.length,
      totalDirs: dirs.length,
      testFileCount,
      estimatedLoc,
      circularDependencies,
      onboardingPath,
      healthSignals,
      generatedDocs,
    },
    graphNodes: nodes,
    graphEdges: edges,
  };
}

export function searchCodebaseByIntent(
  query: string,
  repo: LoadedRepository
): SearchResultItem[] {
  const rawTerms = query
    .toLowerCase()
    .replace(/[^a-z0-9_.\s-]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2);

  if (rawTerms.length === 0) return [];

  const expanded = new Set<string>(rawTerms);
  for (const term of rawTerms) {
    for (const [key, syns] of Object.entries(INTENT_SYNONYMS)) {
      if (term.includes(key) || syns.includes(term)) {
        syns.forEach((s) => expanded.add(s));
      }
    }
  }

  const results: SearchResultItem[] = [];
  for (const entry of repo.tree) {
    if (entry.type !== 'blob') continue;
    const lowerPath = entry.path.toLowerCase();
    const content = (repo.prefetchedFiles[entry.path] ?? '').toLowerCase();
    const matchedTerms: string[] = [];
    let score = 0;

    for (const term of expanded) {
      const isDirect = rawTerms.includes(term);
      if (lowerPath.includes(term)) {
        score += isDirect ? 12 : 6;
        matchedTerms.push(term);
      }
      if (content && content.includes(term)) {
        score += isDirect ? 8 : 4;
        if (!matchedTerms.includes(term)) matchedTerms.push(term);
      }
    }

    if (score > 0) {
      const inContent = content && matchedTerms.some((t) => content.includes(t));
      results.push({
        path: entry.path,
        score,
        matchedTerms: matchedTerms.slice(0, 5),
        extension: entry.extension || 'file',
        reason: inContent
          ? `Matched inside source implementation and path (${matchedTerms.slice(0, 3).join(', ')})`
          : `Matched module path semantics (${matchedTerms.slice(0, 3).join(', ')})`,
      });
    }
  }

  return results.sort((a, b) => b.score - a.score).slice(0, 18);
}

export function traceCodeFlow(query: string, repo: LoadedRepository): CodeFlowStep[] {
  const matches = searchCodebaseByIntent(query, repo);
  const { entryPoints, configFiles } = repo.analysis;

  const uiOrEntry =
    matches.find((m) => /\.(tsx|jsx)$|page|app|index|main/i.test(m.path))?.path ??
    entryPoints[0] ??
    repo.tree.find((t) => t.type === 'blob')?.path ??
    'index';

  const handlerOrService =
    matches.find((m) => /api|route|server|service|controller|handler|lib/i.test(m.path))?.path ??
    entryPoints[1] ??
    matches[0]?.path ??
    uiOrEntry;

  const dataOrConfig =
    matches.find((m) => /schema|db|model|config|types|store|state/i.test(m.path))?.path ??
    configFiles[0] ??
    matches[1]?.path ??
    handlerOrService;

  const node = repo.graphNodes.find((n) => n.path === handlerOrService);
  const downstream = node?.imports[0] ?? matches[2]?.path ?? handlerOrService;

  return [
    {
      stage: '01 · Trigger / Entry Point',
      file: uiOrEntry,
      summary: 'Initiates user interaction, CLI command, or incoming request lifecycle.',
    },
    {
      stage: '02 · Orchestration / Handler',
      file: handlerOrService,
      summary: 'Validates inputs, coordinates domain logic, and dispatches downstream calls.',
    },
    {
      stage: '03 · Data / State / Contract',
      file: dataOrConfig,
      summary: 'Applies configuration schemas, type contracts, or persistence queries.',
    },
    {
      stage: '04 · Downstream Response',
      file: downstream,
      summary: 'Produces structured output, rendered UI state, or serialized response.',
    },
  ];
}

export function explainFileLocally(path: string, content: string): string {
  const lines = content.split('\n');
  const imports = parseImports(content);
  const exportMatches = Array.from(
    content.matchAll(/export\s+(?:async\s+)?(?:function|const|class|interface|type)\s+([A-Za-z0-9_]+)/g)
  ).map((m) => m[1]);

  const parts: string[] = [];
  parts.push(`**File Role:** \`${path}\` (${lines.length} lines)`);

  if (exportMatches.length > 0) {
    parts.push(`**Exported Symbols (${exportMatches.length}):** ${exportMatches.slice(0, 10).map((s) => `\`${s}\``).join(', ')}`);
  } else if (content.includes('export default')) {
    parts.push(`**Export:** Provides a \`default\` module export.`);
  }

  if (imports.length > 0) {
    parts.push(`**Dependencies (${imports.length}):** Imports from ${imports.slice(0, 8).map((i) => `\`${i}\``).join(', ')}.`);
  } else {
    parts.push(`**Dependencies:** Leaf module with no detected relative or external imports.`);
  }

  if (path.endsWith('package.json')) {
    parts.push(`**Manifest:** Defines package scripts, runtime dependencies, and toolchain configuration.`);
  } else if (/route\.(ts|js)|api\//i.test(path)) {
    parts.push(`**API Layer:** Handles HTTP endpoints or server-side request processing.`);
  } else if (/\.(tsx|jsx)$/.test(path)) {
    parts.push(`**UI Component:** Renders interactive React UI elements and manages view state.`);
  }

  return parts.join('\n\n');
}

export function answerQuestionLocally(
  question: string,
  repo: LoadedRepository,
  activeFilePath: string | null,
  activeFileContent: string | null
): { answer: string; referencedFiles: string[] } {
  const q = question.toLowerCase();
  const { meta, analysis, languages, graphNodes, graphEdges } = repo;

  if ((q.includes('current') || q.includes('this file') || q.includes('explain')) && activeFilePath && activeFileContent) {
    return {
      answer: explainFileLocally(activeFilePath, activeFileContent),
      referencedFiles: [activeFilePath],
    };
  }

  if (q.includes('depend') || q.includes('package') || q.includes('stack') || q.includes('tech')) {
    const topDeps = analysis.dependencies
      .slice(0, 10)
      .map((d) => `- \`${d.name}\` (${d.version}, ${d.kind})`)
      .join('\n');
    const langs = Object.keys(languages).slice(0, 5).join(', ');
    return {
      answer: `**${meta.fullName}** uses **${analysis.packageManager}** with primary languages **${langs || 'TypeScript'}**.\n\n**Detected Frameworks & Tools:** ${analysis.frameworks.join(', ') || 'Standard library'}\n\n${topDeps ? `**Key Dependencies:**\n${topDeps}` : 'No root dependency manifest parsed.'}`,
      referencedFiles: analysis.configFiles.slice(0, 3),
    };
  }

  if (q.includes('entry') || q.includes('start') || q.includes('run') || q.includes('boot') || q.includes('onboard')) {
    const steps = analysis.onboardingPath
      .map((s) => `${s.step}. \`${s.path}\` — **${s.title}**: ${s.reason}`)
      .join('\n');
    return {
      answer: `**Recommended Reading & Entry Path for ${meta.fullName}:**\n\n${steps || 'Inspect root files in Explorer.'}`,
      referencedFiles: analysis.onboardingPath.map((s) => s.path),
    };
  }

  if (q.includes('where') || q.includes('find') || q.includes('flow') || q.includes('happen')) {
    const searchHits = searchCodebaseByIntent(question, repo).slice(0, 5);
    if (searchHits.length > 0) {
      const hitLines = searchHits.map((h) => `- \`${h.path}\` — ${h.reason}`).join('\n');
      return {
        answer: `**Relevant Modules for Your Query:**\n\n${hitLines}`,
        referencedFiles: searchHits.map((h) => h.path),
      };
    }
  }

  if (q.includes('graph') || q.includes('connect') || q.includes('import')) {
    const importEdges = graphEdges.filter((e) => e.edgeType !== 'hierarchy');
    const topConnected = [...graphNodes]
      .filter((n) => n.kind !== 'root' && n.kind !== 'directory')
      .sort((a, b) => b.imports.length + b.importedBy.length - (a.imports.length + a.importedBy.length))
      .slice(0, 5);
    const list = topConnected
      .map((n) => `- \`${n.path}\` (${n.imports.length} outgoing, ${n.importedBy.length} incoming)`)
      .join('\n');
    return {
      answer: `Mapped **${graphNodes.length} constellation nodes** and **${importEdges.length} import connections** (${analysis.circularDependencies.length} cycle(s)).\n\n**Most Connected Hubs:**\n${list}`,
      referencedFiles: topConnected.map((n) => n.path),
    };
  }

  const folders = analysis.folderRoles
    .slice(0, 6)
    .map((f) => `- \`${f.folder === '(root)' ? '/' : `${f.folder}/`}\` (${f.fileCount} files): ${f.role}`)
    .join('\n');

  return {
    answer: `### Architecture Summary for ${meta.fullName}\n\n${analysis.summary}\n\n**Directory Map:**\n${folders}`,
    referencedFiles: analysis.entryPoints.slice(0, 3),
  };
}
