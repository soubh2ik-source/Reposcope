'use client';

import React, { useState } from 'react';
import { Bot, FileCode2, Send, Settings2, Sparkles } from 'lucide-react';
import { answerQuestionLocally } from '@/lib/analyzer';
import { MarkdownRenderer } from '@/components/MarkdownRenderer';
import type { ChatMessage, LoadedRepository, UserSettings } from '@/types/repo';

interface AiAssistantViewProps {
  repo: LoadedRepository;
  activeFilePath: string | null;
  activeFileContent: string | null;
  settings: UserSettings;
  onOpenSettings: () => void;
  onOpenFile: (path: string) => void;
}

const SUGGESTED_PROMPTS = [
  'How is this repository architected?',
  'What are the main entry points and startup flow?',
  'Explain the tech stack and key dependencies.',
  'Which modules are most connected in the dependency graph?',
];

export function AiAssistantView({
  repo,
  activeFilePath,
  activeFileContent,
  settings,
  onOpenSettings,
  onOpenFile,
}: AiAssistantViewProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      timestamp: 'Now',
      content: `Ready to explore **${repo.meta.fullName}**. Ask about module architecture, entry points, dependencies, or the currently selected file${activeFilePath ? ` (\`${activeFilePath}\`)` : ''}.`,
      referencedFiles: repo.analysis.entryPoints.slice(0, 3),
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  const buildRepoContext = () => {
    const fileSnippet =
      activeFilePath && activeFileContent
        ? `\n\nActive File (${activeFilePath}):\n\`\`\`\n${activeFileContent.slice(0, 5000)}\n\`\`\``
        : '';

    return [
      `Repository: ${repo.meta.fullName}`,
      `Description: ${repo.meta.description}`,
      `Summary: ${repo.analysis.summary}`,
      `Entry points: ${repo.analysis.entryPoints.join(', ')}`,
      `Top folders: ${repo.analysis.folderRoles.map((f) => `${f.folder} (${f.fileCount}): ${f.role}`).join('; ')}`,
      `Sample file paths: ${repo.tree.slice(0, 120).map((t) => t.path).join(', ')}`,
      fileSnippet,
    ].join('\n');
  };

  const handleAsk = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || sending) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);

    try {
      if (settings.aiProvider !== 'local' && settings.aiApiKey.trim()) {
        const res = await fetch('/api/ai', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            provider: settings.aiProvider,
            apiKey: settings.aiApiKey,
            model: settings.aiModel,
            question: trimmed,
            context: buildRepoContext(),
          }),
        });
        const data = (await res.json()) as { answer?: string; error?: string };
        if (!res.ok || data.error) {
          throw new Error(data.error || 'AI provider failed.');
        }

        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            content: data.answer ?? 'No response returned.',
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
      } else {
        const local = answerQuestionLocally(trimmed, repo, activeFilePath, activeFileContent);
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            content: local.answer,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            referencedFiles: local.referencedFiles,
          },
        ]);
      }
    } catch (err) {
      const local = answerQuestionLocally(trimmed, repo, activeFilePath, activeFileContent);
      const errMsg = err instanceof Error ? err.message : 'Remote AI unavailable';
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: `> Remote AI fallback (${errMsg})\n\n${local.answer}`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          referencedFiles: local.referencedFiles,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="chat-shell">
      <aside className="panel-card" aria-label="AI context and quick prompts">
        <div className="panel-header">
          <h2 className="panel-title">
            <Sparkles size={16} color="#FF6E12" aria-hidden="true" />
            Context &amp; Prompts
          </h2>
        </div>
        <div style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div
            style={{
              padding: '0.75rem',
              borderRadius: 'var(--radius-md)',
              background: 'var(--color-canvas-warm)',
              border: '1px solid var(--color-border-subtle)',
              fontSize: '0.84rem',
            }}
          >
            <div style={{ fontWeight: 600, marginBottom: '0.25rem' }}>
              Engine:{' '}
              {settings.aiProvider === 'local' || !settings.aiApiKey
                ? 'Built-in Codebase Engine'
                : `${settings.aiProvider.toUpperCase()} (${settings.aiModel})`}
            </div>
            <p style={{ color: 'var(--color-ink-muted)', fontSize: '0.8rem', marginBottom: '0.6rem' }}>
              Works offline out of the box. Connect Gemini or OpenAI for deep multi-file synthesis.
            </p>
            <button type="button" className="btn btn-outline btn-sm" onClick={onOpenSettings}>
              <Settings2 size={13} aria-hidden="true" />
              Configure AI Key
            </button>
          </div>

          {activeFilePath && (
            <div style={{ fontSize: '0.82rem' }}>
              <div style={{ fontWeight: 600, color: 'var(--color-ink-muted)', marginBottom: '0.35rem' }}>
                Focused File
              </div>
              <button
                type="button"
                className="sample-pill mono"
                style={{ width: '100%', justifyContent: 'flex-start' }}
                onClick={() => handleAsk(`Explain the current file ${activeFilePath}`)}
              >
                <FileCode2 size={13} color="#FF6E12" aria-hidden="true" />
                <span className="truncate">{activeFilePath}</span>
              </button>
            </div>
          )}

          <div>
            <div style={{ fontWeight: 600, fontSize: '0.82rem', color: 'var(--color-ink-muted)', marginBottom: '0.5rem' }}>
              Suggested Questions
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
              {SUGGESTED_PROMPTS.map((p) => (
                <button
                  key={p}
                  type="button"
                  className="sample-pill"
                  style={{ textAlign: 'left', justifyContent: 'flex-start', height: 'auto', paddingBlock: '0.45rem' }}
                  onClick={() => handleAsk(p)}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        </div>
      </aside>

      <section className="panel-card" aria-labelledby="ai-chat-heading">
        <div className="panel-header">
          <h2 id="ai-chat-heading" className="panel-title">
            <Bot size={16} color="#3950E6" aria-hidden="true" />
            Ask Reposcope AI
          </h2>
          <span className="badge badge-lime">{repo.meta.fullName}</span>
        </div>

        <div className="chat-messages" aria-live="polite">
          {messages.map((msg) => (
            <article
              key={msg.id}
              className={`msg-bubble ${msg.role === 'user' ? 'msg-user' : 'msg-assistant'}`}
            >
              {msg.role === 'user' ? (
                <div>{msg.content}</div>
              ) : (
                <div>
                  <MarkdownRenderer content={msg.content} />
                  {msg.referencedFiles && msg.referencedFiles.length > 0 && (
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.4rem',
                        flexWrap: 'wrap',
                        paddingInline: '1.5rem',
                        paddingBottom: '0.9rem',
                      }}
                    >
                      {msg.referencedFiles.map((filePath) => (
                        <button
                          key={filePath}
                          type="button"
                          className="sample-pill mono"
                          onClick={() => onOpenFile(filePath)}
                        >
                          <FileCode2 size={12} color="#FF6E12" aria-hidden="true" />
                          {filePath}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </article>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleAsk(input);
          }}
          style={{
            padding: '0.9rem 1.1rem',
            borderTop: '1px solid var(--color-border-subtle)',
            display: 'flex',
            gap: '0.65rem',
            background: 'var(--color-canvas-warm)',
          }}
        >
          <label htmlFor="ai-question-input" className="visually-hidden">
            Ask a question about this repository
          </label>
          <input
            id="ai-question-input"
            type="text"
            className="field-input"
            style={{ flex: 1 }}
            placeholder={`Ask anything about ${repo.meta.name}...`}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={sending}
          />
          <button type="submit" className="btn btn-dark" disabled={sending || !input.trim()}>
            <Send size={15} aria-hidden="true" />
            {sending ? 'Analyzing...' : 'Ask'}
          </button>
        </form>
      </section>
    </div>
  );
}
