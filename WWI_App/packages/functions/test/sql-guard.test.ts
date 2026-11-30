// Run: npm run -w @rayfin-app/functions test  (Node 24 strips the TypeScript types)
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { validateSql } from '../src/sql-guard.ts';

test('allows SELECT and CTE queries', () => {
  assert.equal(
    validateSql('SELECT TOP 5 Customer FROM dbo.dimension_customer;'),
    'SELECT TOP 5 Customer FROM dbo.dimension_customer',
  );
  validateSql('WITH s AS (SELECT CityKey, SUM(Profit) p FROM dbo.fact_sale GROUP BY CityKey) SELECT * FROM s');
  validateSql("select Description from dbo.fact_sale where Description like '%updated%'");
});

test('rejects writes and tricks', () => {
  for (const q of [
    'DELETE FROM dbo.fact_sale',
    'SELECT 1; DROP TABLE dbo.fact_sale',
    'SELECT * INTO dbo.x FROM dbo.fact_sale',
    'WITH a AS (SELECT 1 x) UPDATE dbo.fact_sale SET Quantity = 0',
    'SELECT 1 -- comment',
    'SELECT 1 /* comment */',
    'EXEC sp_who',
    "SELECT * FROM OPENROWSET(BULK 'x')",
    '',
  ]) {
    assert.throws(() => validateSql(q), undefined, q);
  }
});
