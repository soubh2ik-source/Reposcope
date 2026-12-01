export interface RepoMetadata {
  owner: string;
  name: string;
  fullName: string;
  description: string;
  stars: number;
  forks: number;
  openIssues: number;
  watchers: number;
  license: string | null;
  defaultBranch: string;
  htmlUrl: string;
  homepage: string | null;
  topics: string[];
  updatedAt: string;
  isDemoFallback?: boolean;
}

export interface TreeEntry {
  path: string;
  name: string;
  type: 'blob' | 'tree';
  size?: number;
  sha: string;
  depth: number;
  parentPath: string;
  extension: string;
}

export interface RepoCommit {
  sha: string;
  message: string;
  authorName: string;
  date: string;
  htmlUrl: string;
}

export interface GraphNode {
  id: string;
  label: string;
  path: string;
  kind: 'entry' | 'module' | 'config' | 'component' | 'service' | 'directory';
  directory: string;
  size: number;
  imports: string[];
  importedBy: string[];
  x: number;
  y: number;
}

export interface GraphEdge {
  source: string;
  target: string;
}

export interface ArchitectureAnalysis {
  summary: string;
  frameworks: string[];
  packageManager: string;
  entryPoints: string[];
  folderRoles: { folder: string; role: string; fileCount: number }[];
  dependencies: { name: string; version: string; kind: 'prod' | 'dev' }[];
  totalFiles: number;
  totalDirs: number;
  estimatedLoc: number;
}

export interface LoadedRepository {
  meta: RepoMetadata;
  tree: TreeEntry[];
  languages: Record<string, number>;
  readme: string;
  commits: RepoCommit[];
  analysis: ArchitectureAnalysis;
  graphNodes: GraphNode[];
  graphEdges: GraphEdge[];
  prefetchedFiles: Record<string, string>;
}

export type WorkspaceTab = 'overview' | 'explorer' | 'graph' | 'assistant';

export interface UserSettings {
  githubToken: string;
  aiProvider: 'local' | 'openai' | 'gemini';
  aiApiKey: string;
  aiModel: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  referencedFiles?: string[];
}
