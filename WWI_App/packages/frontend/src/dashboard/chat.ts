export type ChatQuery = { sql: string; rowCount?: number; error?: string };

export type ChatMessage =
  | { id: number; role: 'user'; text: string }
  | {
      id: number;
      role: 'assistant';
      text: string;
      failed?: boolean;
      queries?: ChatQuery[];
      usage?: { inputTokens: number; outputTokens: number; modelCalls: number; estimatedCostUsd: number };
    };

export type HistoryTurn = { question: string; answer: string; queries: string[] };

/**
 * Prior question/answer pairs for follow-ups, each with the SQL that produced it,
 * so the agent knows its earlier numbers came from queries. Failed answers and
 * failed queries are left out.
 */
export function toHistory(messages: ChatMessage[], maxTurns = 6): HistoryTurn[] {
  const turns: HistoryTurn[] = [];
  for (let i = 0; i < messages.length - 1; i++) {
    const q = messages[i];
    const a = messages[i + 1];
    if (q.role === 'user' && a.role === 'assistant' && !a.failed) {
      const queries = (a.queries ?? []).filter((x) => !x.error && x.sql.trim()).map((x) => x.sql);
      turns.push({ question: q.text, answer: a.text, queries });
    }
  }
  return turns.slice(-maxTurns);
}
