import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Database, SendHorizontal, Sparkles, X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';

import { getRayfinClient } from '@/lib/rayfin-client';
import { cn } from '@/lib/utils';

import { toHistory, type ChatMessage } from './chat';
import { formatNumber } from './transform';

const MAX_CHARS = 1000;
const SUGGESTIONS = [
  'Which 5 customers generated the most profit?',
  'Which sales territory has the best margin?',
  'What are the 3 best-selling chiller items?',
];

export function ChatPanel() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const nextId = useRef(1);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    listRef.current?.lastElementChild?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'end' });
  }, [messages, busy, reduce]);

  async function ask(text: string) {
    const question = text.trim();
    if (!question || busy) return;
    const history = toHistory(messages);
    setMessages((m) => [...m, { id: nextId.current++, role: 'user', text: question }]);
    setDraft('');
    setBusy(true);
    try {
      const client = await getRayfinClient();
      const result = await client.functions.askWwi.invoke({ question, history }, { timeoutMs: 180_000 });
      setMessages((m) => [
        ...m,
        result.ok
          ? { id: nextId.current++, role: 'assistant', text: result.answer, queries: result.queries, usage: result.usage }
          : { id: nextId.current++, role: 'assistant', text: result.message, failed: true },
      ]);
    } catch {
      setMessages((m) => [
        ...m,
        { id: nextId.current++, role: 'assistant', text: 'Something went wrong reaching the agent. Try again.', failed: true },
      ]);
    } finally {
      setBusy(false);
      inputRef.current?.focus();
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    void ask(draft);
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void ask(draft);
    }
  }

  return (
    <>
      <AnimatePresence>
        {!open && (
          <motion.button
            type="button"
            onClick={() => setOpen(true)}
            initial={{ opacity: 0, scale: 0.8, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 20 }}
            whileHover={{ scale: 1.05 }}
            className="fixed bottom-600 right-600 z-50 inline-flex items-center gap-200 rounded-full bg-primary px-500 py-300 text-300 font-semibold text-primary-foreground shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <Sparkles className="icon-size-300" aria-hidden /> Ask WWI
          </motion.button>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {open && (
          <motion.aside
            aria-label="Ask WWI data agent"
            onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 280, damping: 28 }}
            // Near-opaque so dashboard text never shows through the answers.
            style={{ backgroundColor: 'color-mix(in oklab, var(--color-popover) 95%, transparent)' }}
            className="glass fixed inset-x-400 bottom-400 z-50 flex max-h-[min(640px,calc(100dvh-32px))] flex-col overflow-hidden rounded-4xl shadow-2xl sm:inset-x-auto sm:right-600 sm:bottom-600 sm:w-[420px]"
          >
            <header className="flex items-center justify-between gap-300 border-b border-border p-500">
              <div className="min-w-0">
                <p className="flex items-center gap-200 text-200 leading-200 font-semibold uppercase tracking-widest text-brand-foreground">
                  <Sparkles className="icon-size-200" aria-hidden /> Data agent
                </p>
                <h2 className="font-heading text-500 leading-500 font-semibold">Ask WWI</h2>
              </div>
              <button
                type="button"
                aria-label="Close chat"
                onClick={() => setOpen(false)}
                className="inline-flex size-[36px] items-center justify-center rounded-full hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <X className="icon-size-300" aria-hidden />
              </button>
            </header>

            <div className="min-h-[200px] flex-1 overflow-y-auto p-500">
              {messages.length === 0 ? (
                <div className="flex flex-col gap-300">
                  <p className="text-300 leading-300 text-muted-foreground">
                    Ask a question about sales, customers, stock items or salespeople. Claude Haiku writes read-only SQL and runs it on
                    this stage’s warehouse.
                  </p>
                  {SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => void ask(s)}
                      className="rounded-3xl bg-secondary px-400 py-300 text-left text-300 leading-300 transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              ) : (
                <ol ref={listRef} aria-live="polite" className="flex flex-col gap-400">
                  {messages.map((m) => (
                    <motion.li
                      key={m.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={cn('flex flex-col gap-100', m.role === 'user' ? 'items-end' : 'items-start')}
                    >
                      <p
                        role={m.role === 'assistant' && m.failed ? 'alert' : undefined}
                        className={cn(
                          'max-w-[90%] whitespace-pre-wrap rounded-3xl px-400 py-300 text-300 leading-300',
                          m.role === 'user' && 'bg-primary text-primary-foreground',
                          m.role === 'assistant' && !m.failed && 'bg-secondary',
                          m.role === 'assistant' && m.failed && 'bg-destructive/10 text-destructive',
                        )}
                      >
                        <span className="sr-only">{m.role === 'user' ? 'You: ' : 'Agent: '}</span>
                        {m.text}
                      </p>
                      {m.role === 'assistant' && m.usage && (
                        <details className="max-w-[90%] text-200 leading-200 text-muted-foreground">
                          <summary className="cursor-pointer select-none">
                            <Database className="mr-100 inline icon-size-200" aria-hidden />
                            {m.queries?.length ?? 0} {m.queries?.length === 1 ? 'query' : 'queries'} ·{' '}
                            {formatNumber(m.usage.inputTokens + m.usage.outputTokens)} tokens · ${m.usage.estimatedCostUsd.toFixed(6)}
                          </summary>
                          <ul className="mt-200 flex flex-col gap-200">
                            {m.queries?.map((q, i) => (
                              <li key={i} className="rounded-2xl bg-muted p-300">
                                <code className="block whitespace-pre-wrap break-words font-mono text-100 leading-100">{q.sql}</code>
                                <span className="mt-100 block">
                                  {q.error ? `Error: ${q.error}` : `${formatNumber(q.rowCount ?? 0)} rows`}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </details>
                      )}
                    </motion.li>
                  ))}
                  {busy && (
                    <li role="status" className="flex items-center gap-100 self-start rounded-3xl bg-secondary px-400 py-300">
                      <span className="sr-only">The agent is querying the warehouse…</span>
                      {[0, 1, 2].map((i) => (
                        <motion.span
                          key={i}
                          aria-hidden
                          className="size-[6px] rounded-full bg-muted-foreground"
                          animate={reduce ? undefined : { opacity: [0.3, 1, 0.3] }}
                          transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }}
                        />
                      ))}
                    </li>
                  )}
                </ol>
              )}
            </div>

            <form onSubmit={onSubmit} className="flex items-end gap-200 border-t border-border p-400">
              <label htmlFor="wwi-chat-input" className="sr-only">
                Your question
              </label>
              <textarea
                id="wwi-chat-input"
                ref={inputRef}
                rows={2}
                maxLength={MAX_CHARS}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={onKeyDown}
                placeholder="Ask about sales, profit, customers…"
                className="min-w-0 flex-1 resize-none rounded-3xl bg-secondary px-400 py-300 text-300 leading-300 placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring"
              />
              <button
                type="submit"
                aria-label="Send question"
                disabled={busy || !draft.trim()}
                className="inline-flex size-[44px] shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-transform hover:scale-105 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <SendHorizontal className="icon-size-300" aria-hidden />
              </button>
            </form>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
}
