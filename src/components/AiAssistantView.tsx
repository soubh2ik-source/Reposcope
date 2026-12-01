'use client';

import React, { useState } from 'react';
import { Bot, FileCode2, Send, Settings2 } from 'lucide-react';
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
  'What is the main purpose and architecture?',
  'Where are the entry points?',
  'Explain the dependencies and tech stack.',
  'Which modules have the most connections?',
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
      content: `Ready to analyze **${repo.meta.fullName}**. Ask about module architecture, entry points, dependencies, or the focused file${activeFilePath ? ` (\`${activeFilePath}\`)` : ''}.`,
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
    <aside className="panel-card ai-dock-card" aria-labelledby="ai-chat-heading">
      <div className="panel-header">
        <h2 id="ai-chat-heading" className="panel-title">
          <Bot size={16} color="#3950E6" aria-hidden="true" />
          RepoScope AI
        </h2>
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={onOpenSettings}
          aria-label="Configure AI model or API key"
        >
          <Settings2 size={13} aria-hidden="true" />
          {settings.aiProvider === 'local' ? 'Engine' : settings.aiProvider}
        </button>
      </div>

      <div
        style={{
          padding: '0.6rem 0.85rem',
          borderBottom: '1px solid var(--color-border-subtle)',
          background: 'var(--color-canvas-warm)',
          display: 'flex',
          gap: '0.35rem',
          flexWrap: 'wrap',
        }}
      >
        {SUGGESTED_PROMPTS.map((p) => (
          <button
            key={p}
            type="button"
            className="sample-pill"
            style={{ fontSize: '0.74rem', padding: '0.2rem 0.52rem', minBlockSize: '26px' }}
            onClick={() => handleAsk(p)}
          >
            {p}
          </button>
        ))}
      </div>

      <div className="chat-messages ai-dock-messages" aria-live="polite">
        {messages.map((msg) => (
          <article
            key={msg.id}
            className={`msg-bubble ${msg.role === 'user' ? 'msg-user' : 'msg-assistant'}`}
            style={{ maxWidth: '94%' }}
          >
            {msg.role === 'user' ? (
              <div style={{ fontSize: '0.88rem' }}>{msg.content}</div>
            ) : (
              <div>
                <MarkdownRenderer content={msg.content} />
                {msg.referencedFiles && msg.referencedFiles.length > 0 && (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      flexWrap: 'wrap',
                      paddingInline: '1.25rem',
                      paddingBottom: '0.75rem',
                    }}
                  >
                    {msg.referencedFiles.map((filePath) => (
                      <button
                        key={filePath}
                        type="button"
                        className="sample-pill mono"
                        style={{ fontSize: '0.75rem' }}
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
          padding: '0.75rem 0.85rem',
          borderTop: '1px solid var(--color-border-subtle)',
          display: 'flex',
          gap: '0.45rem',
          background: 'var(--color-canvas-warm)',
        }}
      >
        <label htmlFor="ai-question-input" className="visually-hidden">
          Ask RepoScope about this repository
        </label>
        <input
          id="ai-question-input"
          type="text"
          className="field-input"
          style={{ flex: 1, minWidth: 0, fontSize: '0.86rem' }}
          placeholder={`Ask about ${repo.meta.name}...`}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={sending}
        />
        <button type="submit" className="btn btn-dark btn-sm" disabled={sending || !input.trim()}>
          <Send size={14} aria-hidden="true" />
          <span className="visually-hidden">Send question</span>
        </button>
      </form>
    </aside>
  );
}
