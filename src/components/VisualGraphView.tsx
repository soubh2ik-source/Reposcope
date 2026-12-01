'use client';

import React, { useMemo, useState } from 'react';
import { ArrowRight, ExternalLink, Maximize2, Network, Table2, ZoomIn, ZoomOut } from 'lucide-react';
import type { GraphNode, LoadedRepository } from '@/types/repo';

interface VisualGraphViewProps {
  repo: LoadedRepository;
  onOpenFile: (path: string) => void;
}

const KIND_STYLES: Record<GraphNode['kind'], { bg: string; border: string; badge: string }> = {
  entry: { bg: '#FFF1E8', border: '#FF6E12', badge: 'Entry' },
  component: { bg: '#EEF1FD', border: '#3950E6', badge: 'UI' },
  service: { bg: '#EBFFB1', border: '#4D7C0F', badge: 'Core / API' },
  config: { bg: '#F1EDE7', border: '#847F79', badge: 'Config' },
  module: { bg: '#FFFFFF', border: '#312F2F', badge: 'Module' },
  directory: { bg: '#FAF9F7', border: '#D9D5CE', badge: 'Dir' },
};

export function VisualGraphView({ repo, onOpenFile }: VisualGraphViewProps) {
  const [selectedId, setSelectedId] = useState<string | null>(
    repo.graphNodes[0]?.id ?? null
  );
  const [dirFilter, setDirFilter] = useState<string>('ALL');
  const [zoom, setZoom] = useState<number>(1);
  const [viewMode, setViewMode] = useState<'graph' | 'table'>('graph');

  const directories = useMemo(() => {
    const dirs = Array.from(new Set(repo.graphNodes.map((n) => n.directory)));
    return ['ALL', ...dirs];
  }, [repo.graphNodes]);

  const filteredNodes = useMemo(() => {
    if (dirFilter === 'ALL') return repo.graphNodes;
    return repo.graphNodes.filter((n) => n.directory === dirFilter);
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

  return (
    <div className="graph-layout">
      <section className="panel-card" aria-labelledby="graph-view-heading">
        <div className="panel-header" style={{ flexWrap: 'wrap' }}>
          <h2 id="graph-view-heading" className="panel-title">
            <Network size={16} color="#FF6E12" aria-hidden="true" />
            Module Dependency Map ({filteredNodes.length} nodes · {filteredEdges.length} edges)
          </h2>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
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
                  {d === 'ALL' ? 'All Directories' : d}
                </option>
              ))}
            </select>

            <button
              type="button"
              className={`btn btn-sm ${viewMode === 'table' ? 'btn-dark' : 'btn-outline'}`}
              onClick={() => setViewMode((m) => (m === 'graph' ? 'table' : 'graph'))}
            >
              <Table2 size={14} aria-hidden="true" />
              {viewMode === 'graph' ? 'Table View' : 'Graph View'}
            </button>

            {viewMode === 'graph' && (
              <>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setZoom((z) => Math.max(0.65, Number((z - 0.15).toFixed(2))))}
                  aria-label="Zoom out graph"
                >
                  <ZoomOut size={14} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setZoom((z) => Math.min(1.5, Number((z + 0.15).toFixed(2))))}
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
                Repository modules and their incoming/outgoing import relationships
              </caption>
              <thead>
                <tr>
                  <th scope="col">Module Path</th>
                  <th scope="col">Kind</th>
                  <th scope="col">Imports</th>
                  <th scope="col">Imported By</th>
                  <th scope="col">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredNodes.map((n) => (
                  <tr key={n.id}>
                    <td className="mono">{n.path}</td>
                    <td>{KIND_STYLES[n.kind].badge}</td>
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
          <div className="graph-stage" style={{ overflow: 'auto' }}>
            <svg
              role="img"
              aria-label={`Interactive module dependency graph for ${repo.meta.fullName}`}
              viewBox="0 0 980 620"
              style={{
                width: `${Math.round(980 * zoom)}px`,
                height: `${Math.round(620 * zoom)}px`,
                minWidth: '100%',
              }}
            >
              <defs>
                <pattern id="graph-dot-pattern" width="24" height="24" patternUnits="userSpaceOnUse">
                  <circle cx="2" cy="2" r="1.1" fill="#1E1E24" fillOpacity="0.1" />
                </pattern>
                <filter id="graph-node-shadow" x="-10%" y="-15%" width="120%" height="140%">
                  <feDropShadow dx="0" dy="3" stdDeviation="4" floodColor="#1E1E24" floodOpacity="0.08" />
                </filter>
                <marker
                  id="arrow-default"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#847F79" />
                </marker>
                <marker
                  id="arrow-active"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#FF6E12" />
                </marker>
              </defs>

              <rect width="980" height="620" fill="url(#graph-dot-pattern)" />

              {filteredEdges.map((edge) => {
                const src = nodeById.get(edge.source);
                const tgt = nodeById.get(edge.target);
                if (!src || !tgt) return null;
                const isConnected =
                  selectedNode &&
                  (edge.source === selectedNode.id || edge.target === selectedNode.id);
                const dx = Math.abs(tgt.x - src.x) * 0.45;
                const c1x = src.x + (tgt.x >= src.x ? dx : -dx);
                const c2x = tgt.x - (tgt.x >= src.x ? dx : -dx);

                return (
                  <path
                    key={`${edge.source}-${edge.target}`}
                    d={`M ${src.x} ${src.y} C ${c1x} ${src.y - 24}, ${c2x} ${tgt.y - 24}, ${tgt.x} ${tgt.y}`}
                    fill="none"
                    stroke={isConnected ? '#FF6E12' : '#B9B3AA'}
                    strokeWidth={isConnected ? 2.4 : 1.4}
                    strokeOpacity={selectedNode && !isConnected ? 0.35 : 0.92}
                    markerEnd={isConnected ? 'url(#arrow-active)' : 'url(#arrow-default)'}
                  />
                );
              })}

              {filteredNodes.map((node) => {
                const style = KIND_STYLES[node.kind];
                const isSelected = selectedNode?.id === node.id;
                const cardW = 172;
                const cardH = 48;

                return (
                  <g
                    key={node.id}
                    transform={`translate(${node.x - cardW / 2}, ${node.y - cardH / 2})`}
                    onClick={() => setSelectedId(node.id)}
                    filter="url(#graph-node-shadow)"
                    style={{ cursor: 'pointer' }}
                  >
                    <rect
                      width={cardW}
                      height={cardH}
                      rx={10}
                      fill="#FFFFFF"
                      stroke={isSelected ? '#1E1E24' : style.border}
                      strokeWidth={isSelected ? 2.4 : 1.4}
                    />
                    <rect x={0} y={0} width={6} height={cardH} rx={3} fill={style.border} />
                    <circle cx={19} cy={17} r={3.5} fill={style.border} />
                    <text
                      x={28}
                      y={20}
                      fontSize="11.5"
                      fontWeight="600"
                      fontFamily="var(--font-mono)"
                      fill="#1E1E24"
                    >
                      {node.label.length > 18 ? `${node.label.slice(0, 16)}…` : node.label}
                    </text>
                    <text
                      x={16}
                      y={37}
                      fontSize="9.8"
                      fontFamily="var(--font-sans)"
                      fill="#5C5955"
                    >
                      {style.badge} · {node.imports.length} out · {node.importedBy.length} in
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        )}
      </section>

      <aside className="panel-card" aria-label="Selected module details">
        <div className="panel-header">
          <h2 className="panel-title">Node Inspector</h2>
        </div>

        {!selectedNode ? (
          <div style={{ padding: '1.25rem', color: 'var(--color-ink-muted)', fontSize: '0.9rem' }}>
            Click any module node on the canvas to inspect its imports and dependents.
          </div>
        ) : (
          <div style={{ padding: '1.2rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div>
              <span className="badge badge-orange" style={{ marginBottom: '0.5rem' }}>
                {KIND_STYLES[selectedNode.kind].badge}
              </span>
              <h3 className="mono" style={{ fontSize: '0.95rem', wordBreak: 'break-all' }}>
                {selectedNode.path}
              </h3>
              <p style={{ fontSize: '0.82rem', color: 'var(--color-ink-muted)', marginTop: '0.25rem' }}>
                Directory: <span className="mono">{selectedNode.directory}</span>
              </p>
            </div>

            <button
              type="button"
              className="btn btn-dark btn-sm"
              onClick={() => onOpenFile(selectedNode.path)}
            >
              <ExternalLink size={14} aria-hidden="true" />
              Open in Code Explorer
            </button>

            <div>
              <h4 style={{ fontSize: '0.82rem', textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--color-ink-muted)', marginBottom: '0.45rem' }}>
                Imports ({selectedNode.imports.length})
              </h4>
              {selectedNode.imports.length === 0 ? (
                <p style={{ fontSize: '0.84rem', color: 'var(--color-ink-faint)' }}>No internal imports indexed.</p>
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
              <h4 style={{ fontSize: '0.82rem', textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--color-ink-muted)', marginBottom: '0.45rem' }}>
                Imported By ({selectedNode.importedBy.length})
              </h4>
              {selectedNode.importedBy.length === 0 ? (
                <p style={{ fontSize: '0.84rem', color: 'var(--color-ink-faint)' }}>Root or leaf entry node.</p>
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
