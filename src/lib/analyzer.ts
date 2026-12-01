import type {
  ArchitectureAnalysis,
  GraphEdge,
  GraphNode,
  LoadedRepository,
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
};

const FOLDER_ROLES: Record<string, string> = {
  src: 'Primary application & library source code',
  app: 'Next.js App Router pages, layouts, and API routes',
  pages: 'Page routes and API endpoints',
  components: 'Reusable UI components and design primitives',
  lib: 'Shared utilities, clients, and domain helpers',
  utils: 'Pure helper functions and formatting utilities',
  hooks: 'Custom React hooks for state and side effects',
  services: 'External API integrations and business services',
  api: 'Backend request handlers and route controllers',
  server: 'Server runtime, middleware, and SSR/API pipeline',
  client: 'Browser hydration and client-side runtime',
  styles: 'Design tokens, stylesheets, and theme rules',
  types: 'Shared TypeScript interfaces and type definitions',
  packages: 'Monorepo workspace packages and sub-libraries',
  tests: 'Automated unit, integration, and E2E tests',
  test: 'Automated test suites and fixtures',
  docs: 'Documentation, architecture guides, and specs',
  scripts: 'Build, release, and developer automation scripts',
  public: 'Static assets served directly at root',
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
      const candidate = `src/${specifier.slice(2)}`;
      return matchFileCandidate(candidate, allBlobPaths);
    }
    return null;
  }

  const fromParts = fromPath.split('/');
  fromParts.pop();
  const specParts = specifier.split('/');

  for (const part of specParts) {
    if (part === '.' || part === '') continue;
    if (part === '..') {
      fromParts.pop();
    } else {
      fromParts.push(part);
    }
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
    lower.endsWith('index.ts') ||
    lower.endsWith('index.tsx') ||
    lower.endsWith('main.ts') ||
    lower.endsWith('main.tsx') ||
    lower.endsWith('app.tsx') ||
    lower.endsWith('page.tsx') ||
    lower.endsWith('layout.tsx') ||
    lower.endsWith('server.ts') ||
    lower.endsWith('next.ts')
  ) {
    return 'entry';
  }
  if (lower.includes('component') || lower.endsWith('.tsx') || lower.endsWith('.jsx')) {
    return 'component';
  }
  if (lower.includes('api') || lower.includes('service') || lower.includes('server') || lower.includes('lib')) {
    return 'service';
  }
  if (
    lower.endsWith('.json') ||
    lower.endsWith('.config.ts') ||
    lower.endsWith('.config.js') ||
    lower.endsWith('.toml')
  ) {
    return 'config';
  }
  return 'module';
}

export function analyzeRepository(
  tree: TreeEntry[],
  languages: Record<string, number>,
  prefetchedFiles: Record<string, string>,
  repoDescription: string
): {
  analysis: ArchitectureAnalysis;
  graphNodes: GraphNode[];
  graphEdges: GraphEdge[];
} {
  const blobs = tree.filter((e) => e.type === 'blob');
  const dirs = tree.filter((e) => e.type === 'tree');
  const blobSet = new Set(blobs.map((b) => b.path));

  // Parse package.json if available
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
      if (pkg.packageManager) {
        packageManager = pkg.packageManager.split('@')[0];
      }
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

  // Detect lockfile / ecosystem signals
  if (blobSet.has('pnpm-lock.yaml')) packageManager = 'pnpm';
  else if (blobSet.has('yarn.lock')) packageManager = 'yarn';
  else if (blobSet.has('bun.lockb') || blobSet.has('bun.lock')) packageManager = 'bun';
  else if (blobSet.has('Cargo.toml')) {
    packageManager = 'cargo';
    frameworks.add('Rust / Cargo');
  } else if (blobSet.has('pyproject.toml') || blobSet.has('requirements.txt')) {
    packageManager = 'pip / uv';
    frameworks.add('Python');
  } else if (blobSet.has('go.mod')) {
    packageManager = 'go';
    frameworks.add('Go Modules');
  }

  for (const lang of Object.keys(languages).slice(0, 3)) {
    if (lang === 'TypeScript' || lang === 'Rust' || lang === 'Go' || lang === 'Python') {
      frameworks.add(lang);
    }
  }

  // Folder roles
  const topFolders = new Map<string, number>();
  for (const b of blobs) {
    const first = b.path.includes('/') ? b.path.split('/')[0] : '(root)';
    topFolders.set(first, (topFolders.get(first) ?? 0) + 1);
  }
  const folderRoles = Array.from(topFolders.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([folder, fileCount]) => ({
      folder,
      fileCount,
      role:
        folder === '(root)'
          ? 'Root configuration, manifests, and project documentation'
          : FOLDER_ROLES[folder.toLowerCase()] ?? `Domain module directory (${folder})`,
    }));

  // Entry points
  const entryCandidates = blobs
    .filter((b) =>
      /(^|\/)(index|main|app|server|page|layout|cli|mod|lib)\.(ts|tsx|js|jsx|py|rs|go)$/i.test(
        b.path
      )
    )
    .slice(0, 8)
    .map((b) => b.path);

  // Build dependency graph from prefetched source files (or fallback to structural top files)
  const codeBlobs = blobs.filter((b) =>
    ['ts', 'tsx', 'js', 'jsx', 'mjs', 'py', 'go', 'rs'].includes(b.extension)
  );
  const selectedPaths = Array.from(
    new Set([
      ...Object.keys(prefetchedFiles).filter((p) => !p.endsWith('.md')),
      ...entryCandidates,
      ...codeBlobs.slice(0, 18).map((b) => b.path),
    ])
  ).slice(0, 22);

  const nodeMap = new Map<string, GraphNode>();
  for (const path of selectedPaths) {
    const parts = path.split('/');
    const label = parts[parts.length - 1];
    const directory = parts.length > 1 ? parts.slice(0, -1).join('/') : 'root';
    const blob = blobs.find((b) => b.path === path);
    nodeMap.set(path, {
      id: path,
      label,
      path,
      kind: classifyNodeKind(path),
      directory,
      size: blob?.size ?? prefetchedFiles[path]?.length ?? 400,
      imports: [],
      importedBy: [],
      x: 0,
      y: 0,
    });
  }

  const edges: GraphEdge[] = [];
  const edgeKeys = new Set<string>();

  for (const [filePath, content] of Object.entries(prefetchedFiles)) {
    if (!nodeMap.has(filePath)) continue;
    const specs = parseImports(content);
    for (const spec of specs) {
      const target = resolveImportTarget(filePath, spec, blobSet);
      if (target && nodeMap.has(target) && target !== filePath) {
        const key = `${filePath}->${target}`;
        if (!edgeKeys.has(key)) {
          edgeKeys.add(key);
          edges.push({ source: filePath, target });
          nodeMap.get(filePath)!.imports.push(target);
          nodeMap.get(target)!.importedBy.push(filePath);
        }
      }
    }
  }

  // Deterministic layered grid layout by directory & depth so nodes never overlap
  const nodes = Array.from(nodeMap.values());
  const dirGroups = new Map<string, GraphNode[]>();
  for (const node of nodes) {
    const list = dirGroups.get(node.directory) ?? [];
    list.push(node);
    dirGroups.set(node.directory, list);
  }

  const groups = Array.from(dirGroups.entries());
  const colCount = Math.min(4, Math.max(2, Math.ceil(Math.sqrt(groups.length))));
  const canvasWidth = 920;
  const colWidth = canvasWidth / colCount;

  groups.forEach(([, groupNodes], gIdx) => {
    const col = gIdx % colCount;
    const row = Math.floor(gIdx / colCount);
    const baseX = 110 + col * colWidth;
    const baseY = 85 + row * 210;

    groupNodes.forEach((node, nIdx) => {
      const offsetX = (nIdx % 2) * 105 - 45;
      const offsetY = Math.floor(nIdx / 2) * 64;
      node.x = Math.max(85, Math.min(860, baseX + offsetX));
      node.y = baseY + offsetY;
    });
  });

  const totalBytes = Object.values(languages).reduce((acc, n) => acc + n, 0);
  const estimatedLoc = Math.max(blobs.length * 42, Math.round(totalBytes / 34));
  const primaryLang = Object.keys(languages)[0] ?? 'TypeScript';

  const summary = [
    repoDescription ? `${repoDescription}` : 'Open-source software repository.',
    `Built primarily with ${primaryLang}${frameworks.size > 0 ? ` (${Array.from(frameworks).slice(0, 5).join(', ')})` : ''} using ${packageManager}.`,
    `Contains ${blobs.length} files across ${dirs.length} directories with ${entryCandidates.length} detected entry points.`,
  ].join(' ');

  return {
    analysis: {
      summary,
      frameworks: Array.from(frameworks),
      packageManager,
      entryPoints: entryCandidates,
      folderRoles,
      dependencies: dependencies.slice(0, 30),
      totalFiles: blobs.length,
      totalDirs: dirs.length,
      estimatedLoc,
    },
    graphNodes: nodes,
    graphEdges: edges,
  };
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
      answer: `**${meta.fullName}** uses **${analysis.packageManager}** with primary languages **${langs || 'TypeScript'}**.\n\n**Detected Frameworks & Tools:** ${analysis.frameworks.join(', ') || 'Standard library'}\n\n${topDeps ? `**Key Dependencies:**\n${topDeps}` : 'No `package.json` dependency table was found in the root.'}`,
      referencedFiles: repo.prefetchedFiles['package.json'] ? ['package.json'] : [],
    };
  }

  if (q.includes('entry') || q.includes('start') || q.includes('run') || q.includes('boot')) {
    const entries = analysis.entryPoints.map((e) => `- \`${e}\``).join('\n');
    return {
      answer: `**Entry Points in ${meta.fullName}:**\n${entries || '- No standard entry file matched automatically; inspect the root directory in Code Explorer.'}\n\nCheck \`README.md\` or \`package.json\` scripts for startup commands.`,
      referencedFiles: analysis.entryPoints.slice(0, 4),
    };
  }

  if (q.includes('graph') || q.includes('connect') || q.includes('import') || q.includes('flow')) {
    const topConnected = [...graphNodes]
      .sort((a, b) => b.imports.length + b.importedBy.length - (a.imports.length + a.importedBy.length))
      .slice(0, 5);
    const list = topConnected
      .map((n) => `- \`${n.path}\` (${n.imports.length} outgoing, ${n.importedBy.length} incoming)`)
      .join('\n');
    return {
      answer: `Indexed **${graphNodes.length} core modules** and **${graphEdges.length} internal import edges**.\n\n**Most Connected Hubs:**\n${list}`,
      referencedFiles: topConnected.map((n) => n.path),
    };
  }

  // Default: Architecture & structure overview
  const folders = analysis.folderRoles
    .slice(0, 6)
    .map((f) => `- \`${f.folder}/\` (${f.fileCount} files): ${f.role}`)
    .join('\n');

  return {
    answer: `### Architecture Summary for ${meta.fullName}\n\n${analysis.summary}\n\n**Directory Map:**\n${folders}\n\n**Tip:** Open any file in the **Code Explorer** tab and click **Explain File**, or add an OpenAI / Gemini API key in **Settings** for deep multi-file AI reasoning.`,
    referencedFiles: analysis.entryPoints.slice(0, 3),
  };
}
