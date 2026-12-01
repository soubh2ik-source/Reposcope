'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import { KeyRound, ShieldCheck, X } from 'lucide-react';
import type { UserSettings } from '@/types/repo';

interface SettingsDialogProps {
  open: boolean;
  settings: UserSettings;
  onClose: () => void;
  onSave: (next: UserSettings) => void;
}

export function SettingsDialog({ open, settings, onClose, onSave }: SettingsDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [draft, setDraft] = useState<UserSettings>(settings);

  useEffect(() => {
    setDraft(settings);
  }, [settings, open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      onClose();
    };
    dialog.addEventListener('close', handleClose);

    // Light-dismiss fallback for browsers lacking closedby="any"
    let cleanupFallback: (() => void) | undefined;
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      let pressedOutside = false;
      const outside = (e: PointerEvent) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      const onDown = (e: PointerEvent) => {
        pressedOutside = outside(e);
      };
      const onUp = (e: PointerEvent) => {
        if (pressedOutside && outside(e)) dialog.close();
      };
      dialog.addEventListener('pointerdown', onDown);
      dialog.addEventListener('pointerup', onUp);
      cleanupFallback = () => {
        dialog.removeEventListener('pointerdown', onDown);
        dialog.removeEventListener('pointerup', onUp);
      };
    }

    return () => {
      dialog.removeEventListener('close', handleClose);
      cleanupFallback?.();
    };
  }, [onClose]);

  const handleSaveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(draft);
    onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as Record<string, string>)}
      style={{ width: 'min(560px, calc(100vw - 2rem))' }}
    >
      <div
        style={{
          padding: '1.25rem 1.4rem',
          borderBottom: '1px solid var(--color-border-subtle)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: 'var(--color-canvas-warm)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <KeyRound size={19} aria-hidden="true" color="#FF6E12" />
          <h1 id={titleId} style={{ fontSize: '1.2rem', letterSpacing: '-0.02em' }}>
            Repository &amp; AI Settings
          </h1>
        </div>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => dialogRef.current?.close()}
          aria-label="Close settings dialog"
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      <form onSubmit={handleSaveSubmit} style={{ padding: '1.35rem 1.4rem' }}>
        <div
          style={{
            padding: '0.75rem 0.9rem',
            borderRadius: 'var(--radius-md)',
            background: 'var(--color-lime)',
            color: 'var(--color-ink)',
            fontSize: '0.825rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.55rem',
            marginBottom: '1.2rem',
          }}
        >
          <ShieldCheck size={16} aria-hidden="true" />
          <span>Keys stay in your browser&apos;s localStorage and are never persisted on any server.</span>
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="gh-token-input">
            GitHub Personal Access Token (optional)
          </label>
          <span id="gh-token-hint" className="field-hint">
            Increases GitHub REST API limit from 60 to 5,000 requests/hour and enables private repos.
          </span>
          <input
            id="gh-token-input"
            type="password"
            className="field-input mono"
            aria-describedby="gh-token-hint"
            placeholder="ghp_..."
            value={draft.githubToken}
            onChange={(e) => setDraft({ ...draft, githubToken: e.target.value })}
            autoFocus
          />
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="ai-provider-select">
            AI Reasoning Engine
          </label>
          <select
            id="ai-provider-select"
            className="field-select"
            value={draft.aiProvider}
            onChange={(e) =>
              setDraft({
                ...draft,
                aiProvider: e.target.value as UserSettings['aiProvider'],
                aiModel:
                  e.target.value === 'openai'
                    ? 'gpt-4o-mini'
                    : e.target.value === 'gemini'
                    ? 'gemini-2.5-flash'
                    : '',
              })
            }
          >
            <option value="local">Built-in Static Codebase Engine (Zero API Key)</option>
            <option value="gemini">Google Gemini (via Next.js API Route)</option>
            <option value="openai">OpenAI (via Next.js API Route)</option>
          </select>
        </div>

        {draft.aiProvider !== 'local' && (
          <>
            <div className="field-group">
              <label className="field-label" htmlFor="ai-key-input">
                {draft.aiProvider === 'gemini' ? 'Gemini API Key' : 'OpenAI API Key'}
              </label>
              <input
                id="ai-key-input"
                type="password"
                className="field-input mono"
                placeholder={draft.aiProvider === 'gemini' ? 'AIza...' : 'sk-...'}
                value={draft.aiApiKey}
                onChange={(e) => setDraft({ ...draft, aiApiKey: e.target.value })}
              />
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="ai-model-input">
                Model ID
              </label>
              <input
                id="ai-model-input"
                type="text"
                className="field-input mono"
                value={draft.aiModel}
                onChange={(e) => setDraft({ ...draft, aiModel: e.target.value })}
              />
            </div>
          </>
        )}

        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '0.6rem',
            marginTop: '1.25rem',
            paddingTop: '1rem',
            borderTop: '1px solid var(--color-border-subtle)',
          }}
        >
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => dialogRef.current?.close()}
          >
            Cancel
          </button>
          <button type="submit" className="btn btn-dark">
            Save Configuration
          </button>
        </div>
      </form>
    </dialog>
  );
}
