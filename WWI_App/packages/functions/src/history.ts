/**
 * Chat history for follow-up questions.
 *
 * Each earlier turn is replayed with the SQL that produced it, as the tool_use /
 * tool_result pair it really was. Without this, Claude sees numbers that no query
 * in the conversation backs, and the "base every number on query results" rule
 * makes it doubt and re-run its earlier answers.
 */
export type ChatTurn = { question: string; answer: string; queries?: string[] };

export type HistoryMessage = { role: 'user' | 'assistant'; content: unknown };

export const MAX_HISTORY_TURNS = 6;
export const MAX_HISTORY_ANSWER_CHARS = 2000;
export const MAX_HISTORY_QUERIES = 4;
export const MAX_HISTORY_SQL_CHARS = 4000;

const OMITTED_RESULT = 'Rows omitted from the chat history; the answer that follows summarizes them.';

/** Validates untrusted history from the browser. Returns undefined when it is malformed. */
export function parseHistory(history: unknown, maxQuestionChars: number): ChatTurn[] | undefined {
  if (history == null) return [];
  if (!Array.isArray(history)) return undefined;
  const turns: ChatTurn[] = [];
  for (const turn of history.slice(-MAX_HISTORY_TURNS)) {
    const { question, answer, queries } = (turn ?? {}) as Partial<Record<keyof ChatTurn, unknown>>;
    if (typeof question !== 'string' || typeof answer !== 'string') return undefined;
    if (queries !== undefined && (!Array.isArray(queries) || !queries.every((q) => typeof q === 'string'))) {
      return undefined;
    }
    if (!question.trim() || !answer.trim()) continue;
    turns.push({
      question: question.trim().slice(0, maxQuestionChars),
      answer: answer.trim().slice(0, MAX_HISTORY_ANSWER_CHARS),
      queries: ((queries as string[] | undefined) ?? [])
        .map((q) => q.trim())
        .filter(Boolean)
        .slice(0, MAX_HISTORY_QUERIES)
        .map((q) => q.slice(0, MAX_HISTORY_SQL_CHARS)),
    });
  }
  return turns;
}

/** Turns validated history into Anthropic messages, ending ready for the next user question. */
export function historyMessages(turns: ChatTurn[]): HistoryMessage[] {
  const messages: HistoryMessage[] = [];
  turns.forEach((turn, t) => {
    messages.push({ role: 'user', content: turn.question });
    const queries = turn.queries ?? [];
    if (queries.length) {
      const ids = queries.map((_, i) => `toolu_hist_${t}_${i}`);
      messages.push({
        role: 'assistant',
        content: queries.map((query, i) => ({ type: 'tool_use', id: ids[i], name: 'run_sql', input: { query } })),
      });
      messages.push({
        role: 'user',
        content: ids.map((id) => ({ type: 'tool_result', tool_use_id: id, content: OMITTED_RESULT })),
      });
    }
    messages.push({ role: 'assistant', content: turn.answer });
  });
  return messages;
}
