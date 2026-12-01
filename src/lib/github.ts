import { analyzeRepository } from '@/lib/analyzer';
import { DEMO_REPOS, getDemoTree } from '@/lib/demoRepos';
import type { LoadedRepository, RepoCommit, RepoMetadata, TreeEntry } from '@/types/repo';

export function parseRepoInput(raw: string): { owner: string; name: string } | null {
  const cleaned = raw.trim().replace(/\.git$/i, '').replace(/\/+$/, '');
  if (!cleaned) return null;

  const urlMatch = cleaned.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/([^/\s]+)\/([^/\s?#]+)/i);
  if (urlMatch) {
    return { owner: urlMatch[1], name: urlMatch[2] };
  }

  const slugMatch = cleaned.match(/^([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)$/);
  if (slugMatch) {
    return { owner: slugMatch[1], name: slugMatch[2] };
  }

  return null;
}

async function fetchJson<T>(url: string, token?: string): Promise<T> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
  };
  if (token?.trim()) {
    headers.Authorization = `Bearer ${token.trim()}`;
  }
  const res = await fetch(url, { headers });
  if (!res.ok) {
    const errText = await res.text().catch(() => res.statusText);
    throw new Error(`GitHub API ${res.status}: ${errText.slice(0, 140)}`);
  }
  return (await res.json()) as T;
}

export async function fetchGitHubFileContent(
  owner: string,
  name: string,
  branch: string,
  path: string,
  token?: string
): Promise<string> {
  const demoKey = `${owner}/${name}`.toLowerCase();
  const demo = Object.entries(DEMO_REPOS).find(([k]) => k.toLowerCase() === demoKey)?.[1];
  if (demo && demo.files[path] !== undefined && !token) {
    // Allow live fetch first if online, fall back to demo file if it fails
  }

  try {
    const encoded = path
      .split('/')
      .map((seg) => encodeURIComponent(seg))
      .join('/');
    const data = await fetchJson<{ content?: string; encoding?: string; download_url?: string }>(
      `https://api.github.com/repos/${owner}/${name}/contents/${encoded}?ref=${encodeURIComponent(branch)}`,
      token
    );
    if (data.content && data.encoding === 'base64') {
      const binary = atob(data.content.replace(/\n/g, ''));
      const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
      return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
    }
    if (data.download_url) {
      const rawRes = await fetch(data.download_url);
      if (rawRes.ok) return await rawRes.text();
    }
  } catch (err) {
    if (demo && demo.files[path] !== undefined) {
      return demo.files[path];
    }
    throw err;
  }

  if (demo && demo.files[path] !== undefined) {
    return demo.files[path];
  }
  throw new Error(`Unable to decode content for ${path}`);
}

interface GitHubRepoApiResponse {
  name: string;
  full_name: string;
  owner: { login: string };
  description: string | null;
  stargazers_count: number;
  forks_count: number;
  open_issues_count: number;
  watchers_count: number;
  license: { spdx_id?: string; name?: string } | null;
  default_branch: string;
  html_url: string;
  homepage: string | null;
  topics?: string[];
  updated_at: string;
}

interface GitHubTreeApiResponse {
  tree: Array<{
    path: string;
    type: 'blob' | 'tree';
    size?: number;
    sha: string;
  }>;
}

interface GitHubCommitApiResponse {
  sha: string;
  html_url: string;
  commit: {
    message: string;
    author: { name?: string; date?: string } | null;
  };
}

export async function loadGitHubRepository(
  owner: string,
  name: string,
  token?: string
): Promise<LoadedRepository> {
  try {
    const repoData = await fetchJson<GitHubRepoApiResponse>(
      `https://api.github.com/repos/${owner}/${name}`,
      token
    );

    const meta: RepoMetadata = {
      owner: repoData.owner.login,
      name: repoData.name,
      fullName: repoData.full_name,
      description: repoData.description ?? 'No repository description provided.',
      stars: repoData.stargazers_count,
      forks: repoData.forks_count,
      openIssues: repoData.open_issues_count,
      watchers: repoData.watchers_count,
      license: repoData.license?.spdx_id ?? repoData.license?.name ?? null,
      defaultBranch: repoData.default_branch || 'main',
      htmlUrl: repoData.html_url,
      homepage: repoData.homepage || null,
      topics: repoData.topics ?? [],
      updatedAt: repoData.updated_at,
    };

    const [treeData, languages, commitsData, readmeText] = await Promise.all([
      fetchJson<GitHubTreeApiResponse>(
        `https://api.github.com/repos/${meta.owner}/${meta.name}/git/trees/${encodeURIComponent(
          meta.defaultBranch
        )}?recursive=1`,
        token
      ),
      fetchJson<Record<string, number>>(
        `https://api.github.com/repos/${meta.owner}/${meta.name}/languages`,
        token
      ).catch(() => ({})),
      fetchJson<GitHubCommitApiResponse[]>(
        `https://api.github.com/repos/${meta.owner}/${meta.name}/commits?per_page=8`,
        token
      ).catch(() => []),
      fetchJson<{ content?: string; encoding?: string }>(
        `https://api.github.com/repos/${meta.owner}/${meta.name}/readme`,
        token
      )
        .then((r) => {
          if (r.content && r.encoding === 'base64') {
            const bin = atob(r.content.replace(/\n/g, ''));
            return new TextDecoder('utf-8', { fatal: false }).decode(
              Uint8Array.from(bin, (c) => c.charCodeAt(0))
            );
          }
          return '';
        })
        .catch(() => ''),
    ]);

    const tree: TreeEntry[] = treeData.tree.slice(0, 2500).map((item) => {
      const parts = item.path.split('/');
      const fileName = parts[parts.length - 1];
      const dot = fileName.lastIndexOf('.');
      return {
        path: item.path,
        name: fileName,
        type: item.type,
        size: item.size,
        sha: item.sha,
        depth: parts.length - 1,
        parentPath: parts.slice(0, -1).join('/'),
        extension: item.type === 'blob' && dot >= 0 ? fileName.slice(dot + 1).toLowerCase() : '',
      };
    });

    const commits: RepoCommit[] = commitsData.map((c) => ({
      sha: c.sha.slice(0, 7),
      message: c.commit.message.split('\n')[0],
      authorName: c.commit.author?.name ?? 'Contributor',
      date: c.commit.author?.date ?? '',
      htmlUrl: c.html_url,
    }));

    // Prefetch manifest & up to 10 key source files so static graph + AI context are populated immediately
    const candidateFiles = tree
      .filter((t) => t.type === 'blob' && (t.size ?? 0) < 95000)
      .filter(
        (t) =>
          t.path === 'package.json' ||
          t.path === 'pyproject.toml' ||
          t.path === 'Cargo.toml' ||
          t.path === 'go.mod' ||
          /(^|\/)(index|main|app|server|page|layout|next|config|router)\.(ts|tsx|js|jsx|py|go|rs)$/i.test(
            t.path
          )
      )
      .slice(0, 12);

    const prefetchedEntries = await Promise.all(
      candidateFiles.map(async (entry) => {
        try {
          const text = await fetchGitHubFileContent(
            meta.owner,
            meta.name,
            meta.defaultBranch,
            entry.path,
            token
          );
          return [entry.path, text] as const;
        } catch {
          return null;
        }
      })
    );

    const prefetchedFiles: Record<string, string> = {};
    for (const item of prefetchedEntries) {
      if (item) prefetchedFiles[item[0]] = item[1];
    }

    const { analysis, graphNodes, graphEdges } = analyzeRepository(
      tree,
      languages,
      prefetchedFiles,
      meta.description
    );

    return {
      meta,
      tree,
      languages,
      readme: readmeText || `# ${meta.fullName}\n\n${meta.description}`,
      commits,
      analysis,
      graphNodes,
      graphEdges,
      prefetchedFiles,
    };
  } catch (err) {
    const demoKey = `${owner}/${name}`.toLowerCase();
    const demo = Object.entries(DEMO_REPOS).find(([k]) => k.toLowerCase() === demoKey)?.[1];
    if (demo) {
      const tree = getDemoTree(demo);
      const { analysis, graphNodes, graphEdges } = analyzeRepository(
        tree,
        demo.languages,
        demo.files,
        demo.meta.description
      );
      return {
        meta: demo.meta,
        tree,
        languages: demo.languages,
        readme: demo.readme,
        commits: demo.commits,
        analysis,
        graphNodes,
        graphEdges,
        prefetchedFiles: demo.files,
      };
    }
    throw err;
  }
}
