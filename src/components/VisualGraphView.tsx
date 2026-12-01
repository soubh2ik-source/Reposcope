'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ExternalLink,
  Maximize2,
  Moon,
  Network,
  Sun,
  Table2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { GraphNode, LoadedRepository } from '@/types/repo';

interface VisualGraphViewProps {
  repo: LoadedRepository;
  onOpenFile: (path: string) => void;
}

const KIND_META: Record<GraphNode['kind'], { color: string; badge: string }> = {
  root: { color: '#FF6E12', badge: 'Repository Root' },
  directory: { color: '#10B981', badge: 'Directory Hub' },
  entry: { color: '#FF6E12', badge: 'Entry Point' },
  component: { color: '#3950E6', badge: 'UI Component' },
  service: { color: '#0891B2', badge: 'Core / API' },
  config: { color: '#D97706', badge: 'Configuration' },
  doc: { color: '#6B7280', badge: 'Documentation' },
  module: { color: '#3950E6', badge: 'Module' },
};

export function VisualGraphView({ repo, onOpenFile }: VisualGraphViewProps) {
  const [selectedId, setSelectedId] = useState<string | null>(
    repo.graphNodes.find((n) => n.kind === 'entry')?.id ?? repo.graphNodes[0]?.id ?? null
  );
  const [dirFilter, setDirFilter] = useState<string>('ALL');
  const [zoom, setZoom] = useState<number>(1);
  const [viewMode, setViewMode] = useState<'graph' | 'table'>('graph');
  const [darkCanvas, setDarkCanvas] = useState<boolean>(true);

  const directories = useMemo(() => {
    const dirs = Array.from(new Set(repo.graphNodes.map((n) => n.directory)));
    return ['ALL', ...dirs];
  }, [repo.graphNodes]);

  const filteredNodes = useMemo(() => {
    if (dirFilter === 'ALL') return repo.graphNodes;
    return repo.graphNodes.filter((n) => n.directory === dirFilter || n.kind === 'root');
  }, [repo.graphNodes, dirFilter]);

  const filteredNodeIds = useMemo(() => new Set(filteredNodes.map((n) => n.id)), [filteredNodes]);

  const filteredEdges = useMemo(() => {
    return repo.graphEdges.filter(
      (e) => filteredNodeIds.has(e.source) && filteredNodeIds.has(e.target)
    );
  }, [repo.graphEdges, filteredNodeIds]);

  const selectedNode = useMemo(
    () => repo.graphNodes.find((n) => n.id === selectedId) ?? filteredNodes[0] ?? null,
    [repo.graphNodes, filteredNodes, selectedId]
  );

  const nodeById = useMemo(() => {
    const map = new Map<string, GraphNode>();
    for (const n of repo.graphNodes) map.set(n.id, n);
    return map;
  }, [repo.graphNodes]);

  const importEdgeCount = filteredEdges.filter((e) => e.edgeType !== 'hierarchy').length;

  return (
    <div className="graph-layout">
      <section className="panel-card" aria-labelledby="graph-view-heading">
        <div className="panel-header" style={{ flexWrap: 'wrap' }}>
          <h2 id="graph-view-heading" className="panel-title">
            <Network size={16} color="#FF6E12" aria-hidden="true" />
            Repository Architecture ({filteredNodes.length} nodes · {importEdgeCount} import links)
          </h2>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
            <label htmlFor="graph-dir-filter" className="visually-hidden">
              Filter by directory
            </label>
            <select
              id="graph-dir-filter"
              className="field-select"
              style={{ minBlockSize: '34px', padding: '0.25rem 0.6rem', fontSize: '0.82rem' }}
              value={dirFilter}
              onChange={(e) => setDirFilter(e.target.value)}
            >
              {directories.map((d) => (
                <option key={d} value={d}>
                  {d === 'ALL' ? 'All Clusters' : d}
                </option>
              ))}
            </select>

            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => setDarkCanvas((d) => !d)}
              aria-label={darkCanvas ? 'Switch graph to light canvas' : 'Switch graph to dark canvas'}
            >
              {darkCanvas ? <Sun size={14} aria-hidden="true" /> : <Moon size={14} aria-hidden="true" />}
              {darkCanvas ? 'Light' : 'Dark'}
            </button>

            <button
              type="button"
              className={`btn btn-sm ${viewMode === 'table' ? 'btn-dark' : 'btn-outline'}`}
              onClick={() => setViewMode((m) => (m === 'graph' ? 'table' : 'graph'))}
            >
              <Table2 size={14} aria-hidden="true" />
              {viewMode === 'graph' ? 'Table' : 'Graph'}
            </button>

            {viewMode === 'graph' && (
              <>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setZoom((z) => Math.max(0.7, Number((z - 0.15).toFixed(2))))}
                  aria-label="Zoom out graph"
                >
                  <ZoomOut size={14} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setZoom((z) => Math.min(1.6, Number((z + 0.15).toFixed(2))))}
                  aria-label="Zoom in graph"
                >
                  <ZoomIn size={14} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setZoom(1)}
                  aria-label="Reset graph zoom"
                >
                  <Maximize2 size={14} aria-hidden="true" />
                </button>
              </>
            )}
          </div>
        </div>

        {viewMode === 'table' ? (
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <caption className="visually-hidden">
                Repository constellation nodes and import relationships
              </caption>
              <thead>
                <tr>
                  <th scope="col">Path</th>
                  <th scope="col">Kind</th>
                  <th scope="col">Imports</th>
                  <th scope="col">Imported By</th>
                  <th scope="col">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredNodes
                  .filter((n) => n.kind !== 'root' && n.kind !== 'directory')
                  .map((n) => (
                    <tr key={n.id}>
                      <td className="mono">{n.path}</td>
                      <td>{KIND_META[n.kind].badge}</td>
                      <td>{n.imports.length}</td>
                      <td>{n.importedBy.length}</td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => onOpenFile(n.path)}
                        >
                          Open
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div
            className="graph-stage"
            style={{
              overflow: 'auto',
              backgroundColor: darkCanvas ? '#0D1117' : '#FAF9F7',
              backgroundImage: 'none',
            }}
          >
            <svg
              role="img"
              aria-label={`Interactive constellation architecture graph for ${repo.meta.fullName}`}
              viewBox="0 0 1040 680"
              style={{
                width: zoom === 1 ? '100%' : `${Math.round(1040 * zoom)}px`,
                height: zoom === 1 ? 'auto' : `${Math.round(680 * zoom)}px`,
                minWidth: zoom === 1 ? '100%' : undefined,
                display: 'block',
              }}
            >
              <defs>
                <pattern id="constellation-dots" width="24" height="24" patternUnits="userSpaceOnUse">
                  <circle
                    cx="2"
                    cy="2"
                    r="1"
                    fill={darkCanvas ? '#FFFFFF' : '#1E1E24'}
                    fillOpacity={darkCanvas ? 0.08 : 0.09}
                  />
                </pattern>
                <filter id="node-glow" x="-40%" y="-40%" width="180%" height="180%">
                  <feGaussianBlur stdDeviation="3" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              <rect width="1040" height="680" fill="url(#constellation-dots)" />

              {/* Hierarchy & Import Edges */}
              {filteredEdges.map((edge, idx) => {
                const src = nodeById.get(edge.source);
                const tgt = nodeById.get(edge.target);
                if (!src || !tgt) return null;

                const isHighlighted =
                  selectedNode &&
                  (edge.source === selectedNode.id || edge.target === selectedNode.id);

                let stroke = darkCanvas ? '#30363D' : '#D4CFC7';
                let width = 1.1;
                let dash: string | undefined;

                if (edge.edgeType === 'cycle') {
                  stroke = '#EF4444';
                  width = 2.2;
                } else if (edge.edgeType === 'import') {
                  stroke = isHighlighted ? '#FF6E12' : '#3950E6';
                  width = isHighlighted ? 2.2 : 1.35;
                  dash = '4 3';
                } else if (isHighlighted) {
                  stroke = '#10B981';
                  width = 1.9;
                }

                return (
                  <line
                    key={`${edge.source}-${edge.target}-${idx}`}
                    x1={src.x}
                    y1={src.y}
                    x2={tgt.x}
                    y2={tgt.y}
                    stroke={stroke}
                    strokeWidth={width}
                    strokeDasharray={dash}
                    strokeOpacity={selectedNode && !isHighlighted && edge.edgeType === 'hierarchy' ? 0.42 : 0.88}
                  />
                );
              })}

              {/* Constellation Nodes */}
              {filteredNodes.map((node) => {
                const meta = KIND_META[node.kind];
                const isSelected = selectedNode?.id === node.id;
                const isHub = node.kind === 'root' || node.kind === 'directory';
                const labelText = node.label.length > 20 ? `${node.label.slice(0, 18)}..` : node.label;

                return (
                  <g
                    key={node.id}
                    transform={`translate(${node.x}, ${node.y})`}
                    onClick={() => setSelectedId(node.id)}
                    style={{ cursor: 'pointer' }}
                  >
                    {isSelected && (
                      <circle
                        r={node.radius + 6}
                        fill="none"
                        stroke="#FF6E12"
                        strokeWidth="2"
                      />
                    )}
                    <circle
                      r={node.radius}
                      fill={meta.color}
                      stroke={darkCanvas ? '#0D1117' : '#FFFFFF'}
                      strokeWidth={isHub ? 2.2 : 1.5}
                      filter={isHub || isSelected ? 'url(#node-glow)' : undefined}
                    />
                    <text
                      x={node.radius + 7}
                      y={4}
                      fontSize={isHub ? '11.5' : '10.2'}
                      fontWeight={isHub ? '600' : '500'}
                      fontFamily="var(--font-mono)"
                      fill={darkCanvas ? (isHub ? '#F0F6FC' : '#B1BAC4') : '#1E1E24'}
                    >
                      {labelText}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        )}

        <div
          style={{
            padding: '0.6rem 1rem',
            borderTop: '1px solid var(--color-border-subtle)',
            background: 'var(--color-canvas-warm)',
            display: 'flex',
            alignItems: 'center',
            gap: '1rem',
            flexWrap: 'wrap',
            fontSize: '0.78rem',
            color: 'var(--color-ink-muted)',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
            <span className="lang-dot" style={{ background: '#10B981' }} /> Directory Hub
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
            <span className="lang-dot" style={{ background: '#FF6E12' }} /> Entry / Root
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
            <span className="lang-dot" style={{ background: '#3950E6' }} /> Source Module
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
            <span className="lang-dot" style={{ background: '#D97706' }} /> Config
          </span>
        </div>
      </section>

      <aside className="panel-card" aria-label="Selected node inspector">
        <div className="panel-header">
          <h2 className="panel-title">Connection Inspector</h2>
        </div>

        {!selectedNode ? (
          <div style={{ padding: '1.25rem', color: 'var(--color-ink-muted)', fontSize: '0.9rem' }}>
            Click any node on the constellation map to inspect its role and connections.
          </div>
        ) : (
          <div style={{ padding: '1.2rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div>
              <span className="badge badge-orange" style={{ marginBottom: '0.5rem' }}>
                {KIND_META[selectedNode.kind].badge}
              </span>
              <h3 className="mono" style={{ fontSize: '0.95rem', wordBreak: 'break-all' }}>
                {selectedNode.path || repo.meta.fullName}
              </h3>
              <p style={{ fontSize: '0.82rem', color: 'var(--color-ink-muted)', marginTop: '0.25rem' }}>
                Cluster: <span className="mono">{selectedNode.directory}</span>
              </p>
            </div>

            {selectedNode.path && selectedNode.kind !== 'directory' && selectedNode.kind !== 'root' && (
              <button
                type="button"
                className="btn btn-dark btn-sm"
                onClick={() => onOpenFile(selectedNode.path)}
              >
                <ExternalLink size={14} aria-hidden="true" />
                Open in Code Explorer
              </button>
            )}

            {repo.analysis.circularDependencies.length > 0 && (
              <div
                style={{
                  padding: '0.7rem 0.85rem',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--color-danger-tint)',
                  color: 'var(--color-danger)',
                  fontSize: '0.8rem',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '0.45rem',
                }}
              >
                <AlertTriangle size={15} style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
                <span>
                  {repo.analysis.circularDependencies.length} circular import cycle(s) detected in
                  indexed modules.
                </span>
              </div>
            )}

            <div>
              <h4 style={{ fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--color-ink-muted)', marginBottom: '0.45rem' }}>
                Imports ({selectedNode.imports.length})
              </h4>
              {selectedNode.imports.length === 0 ? (
                <p style={{ fontSize: '0.83rem', color: 'var(--color-ink-faint)' }}>
                  No internal imports indexed.
                </p>
              ) : (
                <ul className="tree-list">
                  {selectedNode.imports.map((imp) => (
                    <li key={imp}>
                      <button
                        type="button"
                        className="tree-btn mono"
                        onClick={() => setSelectedId(imp)}
                      >
                        <ArrowRight size={12} color="#FF6E12" aria-hidden="true" />
                        <span className="truncate">{imp}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <h4 style={{ fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--color-ink-muted)', marginBottom: '0.45rem' }}>
                Impact / Imported By ({selectedNode.importedBy.length})
              </h4>
              {selectedNode.importedBy.length === 0 ? (
                <p style={{ fontSize: '0.83rem', color: 'var(--color-ink-faint)' }}>
                  No indexed downstream dependents.
                </p>
              ) : (
                <ul className="tree-list">
                  {selectedNode.importedBy.map((dep) => (
                    <li key={dep}>
                      <button
                        type="button"
                        className="tree-btn mono"
                        onClick={() => setSelectedId(dep)}
                      >
                        <ArrowRight size={12} color="#3950E6" aria-hidden="true" />
                        <span className="truncate">{dep}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
