'use client';

import React from 'react';

export function ReposcopeMark({ size = 30 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="reposcope-orange" x1="4" y1="4" x2="32" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF773C" />
          <stop offset="100%" stopColor="#FF6E12" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="32" height="32" rx="9" fill="#1E1E24" />
      <path
        d="M9 17.5C9 12.5294 13.0294 8.5 18 8.5C22.9706 8.5 27 12.5294 27 17.5H9Z"
        fill="url(#reposcope-orange)"
      />
      <rect x="9" y="19.5" width="18" height="3.2" rx="1.6" fill="#FAF9F7" />
      <rect x="12.5" y="24.5" width="11" height="2.8" rx="1.4" fill="#EBFFB1" />
      <circle cx="18" cy="14" r="2.2" fill="#1E1E24" />
    </svg>
  );
}

export function HeroArchitectureSvg() {
  return (
    <div
      style={{
        maxWidth: '920px',
        margin: '2.5rem auto 0',
        background: 'var(--color-surface)',
        border: '1px solid var(--color-border)',
        borderRadius: 'var(--radius-lg)',
        boxShadow: 'var(--shadow-prompt)',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          padding: '0.65rem 1rem',
          borderBottom: '1px solid var(--color-border-subtle)',
          background: 'var(--color-canvas-warm)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '0.5rem',
          fontSize: '0.78rem',
          color: 'var(--color-ink-muted)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', minWidth: 0 }}>
          <span style={{ width: 9, height: 9, borderRadius: '50%', background: '#FF6E12', display: 'inline-block', flexShrink: 0 }} />
          <span style={{ width: 9, height: 9, borderRadius: '50%', background: '#D9D5CE', display: 'inline-block', flexShrink: 0 }} />
          <span style={{ width: 9, height: 9, borderRadius: '50%', background: '#D9D5CE', display: 'inline-block', flexShrink: 0 }} />
          <span className="mono truncate" style={{ marginLeft: '0.35rem', fontWeight: 600, color: 'var(--color-ink)' }}>
            reposcope://architecture-pipeline
          </span>
        </div>
        <span className="badge badge-lime">Live AST + Dependency Map</span>
      </div>

      <svg
        viewBox="0 0 920 260"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="Diagram showing how Reposcope transforms a GitHub repository into a module tree, dependency graph, and AI architectural brief"
        style={{ width: '100%', height: 'auto', display: 'block', background: '#FAF9F7' }}
      >
        <defs>
          <pattern id="hero-dot-grid" width="20" height="20" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1" fill="#1E1E24" fillOpacity="0.09" />
          </pattern>
          <filter id="hero-card-shadow" x="-10%" y="-10%" width="120%" height="130%">
            <feDropShadow dx="0" dy="4" stdDeviation="6" floodColor="#1E1E24" floodOpacity="0.06" />
          </filter>
          <marker id="hero-arrow-orange" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#FF6E12" />
          </marker>
          <marker id="hero-arrow-cobalt" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#3950E6" />
          </marker>
        </defs>

        <rect width="920" height="260" fill="url(#hero-dot-grid)" />

        {/* Connectors */}
        <path
          d="M 225 130 C 265 130, 275 80, 325 80"
          stroke="#FF6E12"
          strokeWidth="2"
          strokeDasharray="4 4"
          markerEnd="url(#hero-arrow-orange)"
        />
        <path
          d="M 225 130 C 265 130, 275 182, 325 182"
          stroke="#3950E6"
          strokeWidth="2"
          markerEnd="url(#hero-arrow-cobalt)"
        />
        <path
          d="M 555 80 C 605 80, 615 130, 665 130"
          stroke="#FF6E12"
          strokeWidth="2"
          markerEnd="url(#hero-arrow-orange)"
        />
        <path
          d="M 555 182 C 605 182, 615 130, 665 130"
          stroke="#3950E6"
          strokeWidth="2"
          markerEnd="url(#hero-arrow-cobalt)"
        />

        {/* Node 1: GitHub Input */}
        <g filter="url(#hero-card-shadow)">
          <rect x="36" y="76" width="188" height="108" rx="12" fill="#FFFFFF" stroke="#D9D5CE" strokeWidth="1.5" />
          <rect x="36" y="76" width="188" height="32" rx="12" fill="#FFF1E8" />
          <rect x="36" y="96" width="188" height="12" fill="#FFF1E8" />
          <circle cx="56" cy="92" r="5" fill="#FF6E12" />
          <text x="68" y="96" fill="#1E1E24" fontSize="11.5" fontWeight="600" fontFamily="var(--font-sans)">
            GitHub Repository
          </text>
          <text x="52" y="130" fill="#1E1E24" fontSize="12" fontWeight="600" fontFamily="var(--font-mono)">
            vitejs / vite
          </text>
          <text x="52" y="150" fill="#5C5955" fontSize="10.5" fontFamily="var(--font-sans)">
            Git tree · Languages · Commits
          </text>
          <rect x="52" y="160" width="64" height="14" rx="4" fill="#EBFFB1" />
          <text x="59" y="170" fill="#1E1E24" fontSize="9.5" fontWeight="600" fontFamily="var(--font-mono)">
            REST API
          </text>
        </g>

        {/* Node 2A: Import & Entry Scanner */}
        <g filter="url(#hero-card-shadow)">
          <rect x="330" y="34" width="224" height="90" rx="12" fill="#FFFFFF" stroke="#FF6E12" strokeWidth="1.5" />
          <rect x="344" y="48" width="26" height="26" rx="7" fill="#FFF1E8" />
          <path d="M352 61H362M357 56V66" stroke="#FF6E12" strokeWidth="1.8" strokeLinecap="round" />
          <text x="380" y="60" fill="#1E1E24" fontSize="12" fontWeight="600" fontFamily="var(--font-sans)">
            Import &amp; Entry Analyzer
          </text>
          <text x="380" y="76" fill="#5C5955" fontSize="10.5" fontFamily="var(--font-mono)">
            src/node/server/index.ts
          </text>
          <rect x="344" y="92" width="84" height="18" rx="5" fill="#F1EDE7" />
          <text x="352" y="104" fill="#1E1E24" fontSize="9.5" fontWeight="500" fontFamily="var(--font-mono)">
            12 edges mapped
          </text>
          <rect x="436" y="92" width="98" height="18" rx="5" fill="#EBFFB1" />
          <text x="444" y="104" fill="#1E1E24" fontSize="9.5" fontWeight="600" fontFamily="var(--font-mono)">
            ESM + TS AST
          </text>
        </g>

        {/* Node 2B: Tech Stack & Directory Profiler */}
        <g filter="url(#hero-card-shadow)">
          <rect x="330" y="138" width="224" height="90" rx="12" fill="#FFFFFF" stroke="#3950E6" strokeWidth="1.5" />
          <rect x="344" y="152" width="26" height="26" rx="7" fill="#EEF1FD" />
          <circle cx="357" cy="165" r="5.5" stroke="#3950E6" strokeWidth="1.8" />
          <text x="380" y="164" fill="#1E1E24" fontSize="12" fontWeight="600" fontFamily="var(--font-sans)">
            Module &amp; Stack Profiler
          </text>
          <text x="380" y="180" fill="#5C5955" fontSize="10.5" fontFamily="var(--font-mono)">
            package.json · tsconfig
          </text>
          <rect x="344" y="196" width="94" height="18" rx="5" fill="#EEF1FD" />
          <text x="352" y="208" fill="#3950E6" fontSize="9.5" fontWeight="600" fontFamily="var(--font-mono)">
            Rollup + esbuild
          </text>
        </g>

        {/* Node 3: Reposcope Output */}
        <g filter="url(#hero-card-shadow)">
          <rect x="670" y="64" width="214" height="132" rx="12" fill="#1E1E24" />
          <circle cx="690" cy="86" r="5" fill="#EBFFB1" />
          <text x="703" y="90" fill="#FFFFFF" fontSize="12" fontWeight="600" fontFamily="var(--font-sans)">
            Interactive Insights
          </text>
          <rect x="686" y="106" width="182" height="22" rx="6" fill="#312F2F" />
          <text x="696" y="121" fill="#FAF9F7" fontSize="10.5" fontFamily="var(--font-mono)">
            01 · Architecture Overview
          </text>
          <rect x="686" y="134" width="182" height="22" rx="6" fill="#312F2F" />
          <text x="696" y="149" fill="#FAF9F7" fontSize="10.5" fontFamily="var(--font-mono)">
            02 · Visual Dependency Map
          </text>
          <rect x="686" y="162" width="182" height="22" rx="6" fill="#FF6E12" />
          <text x="696" y="177" fill="#1E1E24" fontSize="10.5" fontWeight="600" fontFamily="var(--font-mono)">
            03 · AI Codebase Assistant
          </text>
        </g>
      </svg>
    </div>
  );
}
