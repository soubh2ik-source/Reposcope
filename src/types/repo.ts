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
  kind: 'root' | 'directory' | 'entry' | 'module' | 'config' | 'component' | 'service' | 'doc';
  directory: string;
  size: number;
  imports: string[];
  importedBy: string[];
  x: number;
  y: number;
  radius: number;
}

export interface GraphEdge {
  source: string;
  target: string;
  edgeType: 'hierarchy' | 'import' | 'cycle';
}

export interface OnboardingStep {
  step: number;
  path: string;
  title: string;
  reason: string;
}

export interface HealthSignal {
  label: string;
  status: 'optimal' | 'attention' | 'warning';
  detail: string;
}

export interface SearchResultItem {
  path: string;
  score: number;
  reason: string;
  matchedTerms: string[];
  extension: string;
}

export interface CodeFlowStep {
  stage: string;
  file: string;
  summary: string;
}

export interface ArchitectureAnalysis {
  summary: string;
  architecturePattern: string;
  highlights: string[];
  frameworks: string[];
  packageManager: string;
  entryPoints: string[];
  configFiles: string[];
  folderRoles: { folder: string; role: string; fileCount: number }[];
  dependencies: { name: string; version: string; kind: 'prod' | 'dev' }[];
  totalFiles: number;
  totalDirs: number;
  testFileCount: number;
  estimatedLoc: number;
  circularDependencies: string[][];
  onboardingPath: OnboardingStep[];
  healthSignals: HealthSignal[];
  generatedDocs: string;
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

export type WorkspaceTab =
  | 'graph'
  | 'overview'
  | 'explorer'
  | 'search'
  | 'onboarding'
  | 'health';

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
