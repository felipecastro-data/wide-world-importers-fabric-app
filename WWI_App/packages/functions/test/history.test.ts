// Run: npm run -w @rayfin-app/functions test  (Node 24 strips the TypeScript types)
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { historyMessages, parseHistory } from '../src/history.ts';

test('replays earlier SQL as tool turns before the answer', () => {
  const messages = historyMessages([
    { question: 'Best margin?', answer: 'Mideast, 53.04%.', queries: ['SELECT 1', 'SELECT 2'] },
    { question: 'Hi', answer: 'Hello.', queries: [] },
  ]);
  assert.deepEqual(
    messages.map((m) => m.role),
    ['user', 'assistant', 'user', 'assistant', 'user', 'assistant'],
  );
  const calls = messages[1].content as { type: string; id: string; input: { query: string } }[];
  const results = messages[2].content as { type: string; tool_use_id: string }[];
  assert.deepEqual(calls.map((c) => c.input.query), ['SELECT 1', 'SELECT 2']);
  assert.deepEqual(results.map((r) => r.tool_use_id), calls.map((c) => c.id));
  assert.equal(messages[3].content, 'Mideast, 53.04%.');
  assert.equal(messages[5].content, 'Hello.');
});

test('accepts old clients that send no queries', () => {
  assert.deepEqual(parseHistory([{ question: 'q', answer: 'a' }], 1000), [{ question: 'q', answer: 'a', queries: [] }]);
  assert.deepEqual(parseHistory(undefined, 1000), []);
});

test('rejects malformed history and caps sizes', () => {
  assert.equal(parseHistory('nope', 1000), undefined);
  assert.equal(parseHistory([{ question: 'q', answer: 1 }], 1000), undefined);
  assert.equal(parseHistory([{ question: 'q', answer: 'a', queries: 'SELECT 1' }], 1000), undefined);
  assert.equal(parseHistory([{ question: 'q', answer: 'a', queries: [1] }], 1000), undefined);
  const [turn] = parseHistory([{ question: 'q', answer: 'a', queries: Array(9).fill('x'.repeat(9000)) }], 1000)!;
  assert.equal(turn.queries!.length, 4);
  assert.equal(turn.queries![0].length, 4000);
});
