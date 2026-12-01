'use client';

import React, { useMemo, useState } from 'react';
import { ArrowDown, Compass, ExternalLink, GitBranch } from 'lucide-react';
import { traceCodeFlow } from '@/lib/analyzer';
import type { LoadedRepository } from '@/types/repo';

interface OnboardingFlowViewProps {
  repo: LoadedRepository;
  onOpenFile: (path: string) => void;
}

export function OnboardingFlowView({ repo, onOpenFile }: OnboardingFlowViewProps) {
  const [flowQuery, setFlowQuery] = useState('What happens when a user runs or requests the app?');

  const flowSteps = useMemo(() => {
    return traceCodeFlow(flowQuery, repo);
  }, [flowQuery, repo]);

  return (
    <div className="overview-grid">
      <section className="panel-card" aria-labelledby="onboarding-path-heading">
        <div className="panel-header">
          <h2 id="onboarding-path-heading" className="panel-title">
            <Compass size={16} color="#FF6E12" aria-hidden="true" />
            Developer Onboarding Learning Path
          </h2>
          <span className="badge badge-lime">{repo.analysis.onboardingPath.length} steps</span>
        </div>

        <div style={{ padding: '1.25rem 1.35rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          <p style={{ color: 'var(--color-ink-muted)', fontSize: '0.92rem', lineHeight: 1.6 }}>
            Recommended reading order for engineers joining <strong>{repo.meta.fullName}</strong>{' '}
            ({repo.analysis.architecturePattern}).
          </p>

          <ol
            style={{
              listStyle: 'none',
              margin: 0,
              padding: 0,
              display: 'flex',
              flexDirection: 'column',
              gap: '0.75rem',
            }}
          >
            {repo.analysis.onboardingPath.map((item) => (
              <li
                key={item.path}
                style={{
                  padding: '0.95rem 1.05rem',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--color-border-subtle)',
                  background: 'var(--color-canvas-warm)',
                  display: 'flex',
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                  gap: '1rem',
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ flex: '1 1 240px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.3rem' }}>
                    <span className="badge badge-orange">Step 0{item.step}</span>
                    <strong style={{ fontSize: '0.95rem' }}>{item.title}</strong>
                  </div>
                  <div className="mono" style={{ fontSize: '0.84rem', color: '#3950E6', marginBottom: '0.3rem' }}>
                    {item.path}
                  </div>
                  <p style={{ fontSize: '0.84rem', color: 'var(--color-ink-muted)' }}>{item.reason}</p>
                </div>

                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => onOpenFile(item.path)}
                >
                  <ExternalLink size={13} aria-hidden="true" />
                  Read File
                </button>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="panel-card" aria-labelledby="code-flow-heading">
        <div className="panel-header">
          <h2 id="code-flow-heading" className="panel-title">
            <GitBranch size={16} color="#3950E6" aria-hidden="true" />
            Code Flow Explorer
          </h2>
        </div>

        <div style={{ padding: '1.2rem 1.3rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <form onSubmit={(e) => e.preventDefault()}>
            <label htmlFor="flow-trace-input" className="field-label" style={{ display: 'block', marginBottom: '0.35rem' }}>
              Trace Execution Flow
            </label>
            <input
              id="flow-trace-input"
              type="text"
              className="field-input"
              style={{ width: '100%' }}
              value={flowQuery}
              onChange={(e) => setFlowQuery(e.target.value)}
              placeholder="e.g. login request, config loading, render pipeline..."
            />
          </form>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            {flowSteps.map((step, idx) => (
              <React.Fragment key={step.stage}>
                <div
                  style={{
                    padding: '0.85rem 1rem',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--color-border)',
                    background: 'var(--color-surface)',
                  }}
                >
                  <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#FF6E12', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    {step.stage}
                  </div>
                  <button
                    type="button"
                    className="tree-btn mono"
                    style={{ paddingInline: 0, fontWeight: 600, color: '#3950E6' }}
                    onClick={() => onOpenFile(step.file)}
                  >
                    {step.file}
                  </button>
                  <p style={{ fontSize: '0.83rem', color: 'var(--color-ink-muted)' }}>{step.summary}</p>
                </div>
                {idx < flowSteps.length - 1 && (
                  <div style={{ display: 'flex', justifyContent: 'center', color: 'var(--color-ink-faint)' }}>
                    <ArrowDown size={15} aria-hidden="true" />
                  </div>
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
