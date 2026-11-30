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

/** Prior question/answer pairs for follow-ups; failed answers are left out. */
export function toHistory(messages: ChatMessage[], maxTurns = 6): { question: string; answer: string }[] {
  const turns: { question: string; answer: string }[] = [];
  for (let i = 0; i < messages.length - 1; i++) {
    const q = messages[i];
    const a = messages[i + 1];
    if (q.role === 'user' && a.role === 'assistant' && !a.failed) {
      turns.push({ question: q.text, answer: a.text });
    }
  }
  return turns.slice(-maxTurns);
}
