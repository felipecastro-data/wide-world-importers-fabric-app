/**
 * Read-only guard for model-written T-SQL. Port of validate_sql in
 * fabric/WWI_Agent_Functions.UserDataFunction/function_app.py.
 */

const FORBIDDEN =
  /\b(INSERT|UPDATE|DELETE|MERGE|DROP|ALTER|CREATE|TRUNCATE|EXEC|EXECUTE|GRANT|REVOKE|DENY|INTO|OPENROWSET|OPENQUERY|OPENDATASOURCE|BULK|COPY|KILL|SHUTDOWN|BACKUP|RESTORE|DBCC|WAITFOR|USE|DECLARE|SET|SP_\w*|XP_\w*)\b/i;

/** Returns the query without a trailing semicolon if it is one read-only SELECT; throws otherwise. */
export function validateSql(query: string): string {
  const q = query.trim().replace(/;+\s*$/, '').trim();
  if (!q) throw new Error('Empty query.');
  if (q.includes('--') || q.includes('/*')) throw new Error('Comments are not allowed.');
  if (q.includes(';')) throw new Error('Only one statement is allowed.');
  if (!/^(SELECT|WITH)\b/i.test(q)) throw new Error('Only SELECT queries are allowed.');
  const bad = FORBIDDEN.exec(q);
  if (bad) throw new Error(`Keyword not allowed: ${bad[0].toUpperCase()}`);
  return q;
}
