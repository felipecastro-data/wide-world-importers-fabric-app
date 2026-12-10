import { describe, expect, it } from 'vitest';

import { toHistory, type ChatMessage } from './chat';

describe('toHistory', () => {
  it('pairs questions with successful answers and skips failures', () => {
    const messages: ChatMessage[] = [
      { id: 1, role: 'user', text: 'Top customer?' },
      {
        id: 2,
        role: 'assistant',
        text: 'Tailspin Toys.',
        queries: [{ sql: 'SELECT bad', error: 'Invalid column' }, { sql: 'SELECT TOP 1 Customer', rowCount: 1 }],
      },
      { id: 3, role: 'user', text: 'Broken?' },
      { id: 4, role: 'assistant', text: 'Timed out.', failed: true },
      { id: 5, role: 'user', text: 'Pending question' },
    ];
    expect(toHistory(messages)).toEqual([
      { question: 'Top customer?', answer: 'Tailspin Toys.', queries: ['SELECT TOP 1 Customer'] },
    ]);
  });

  it('keeps only the most recent turns', () => {
    const messages: ChatMessage[] = [];
    for (let i = 0; i < 8; i++) {
      messages.push({ id: i * 2, role: 'user', text: `q${i}` }, { id: i * 2 + 1, role: 'assistant', text: `a${i}` });
    }
    const history = toHistory(messages, 3);
    expect(history.map((t) => t.question)).toEqual(['q5', 'q6', 'q7']);
  });
});
