# ADR-0006: Chat agent embedded in the Fabric App as a Rayfin function

- **Status:** Accepted
- **Date:** 2026-11-30

## Context
Phase 7 puts the Phase 5 data agent ([ADR-0004](0004-claude-data-agent.md)) inside the Sales Command Center ([ADR-0005](0005-fabric-app-dashboard.md)): a chat panel where you ask a question and Claude Haiku 5.5 answers from `WWI_Warehouse`. The Anthropic key must stay on the server, each stage must query its own warehouse, and everything must still run on the Fabric trial.

## Options
1. **Fabric Data Agent.** It's still blocked on trial capacity (ADR-0004).
2. **Call the Phase 5 User Data Function from the app.** That reuses the agent as it is, but Rayfin documents no way for a Rayfin function to invoke a Fabric UDF, and the app identity's token for that call is unverified.
3. **Port the agent to a Rayfin function in the app.** Rayfin documents both halves: SQL access to a Fabric Warehouse with the app identity (`AudienceType.Sql` plus the `mssql` driver), and server-side secrets (`rayfin secret set`, read as `ctx.Secrets`).

## Decision
Option 3. `npm run pack:add -- functions` added `WWI_App/packages/functions`, and [`function_app.ts`](../../WWI_App/packages/functions/src/function_app.ts) registers one function, `askWwi(question, history)`.

- **Same agent, in TypeScript.** It uses the same system prompt, the strict `run_sql` tool, the medium effort level, up to 6 model calls and 50 rows per query. It calls the Anthropic Messages API with `fetch`, so there's no SDK dependency. Transient 429/5xx errors are retried twice.
- **Same read-only guard.** [`sql-guard.ts`](../../WWI_App/packages/functions/src/sql-guard.ts) ports `validate_sql` and its test cases: one `SELECT`/`WITH` only, no comments, no second statement, and no write or admin keywords.
- **50,000,000 rows can't reach memory.** The query streams, and the request is cancelled after the 51st row, so a missing `TOP` costs nothing.
- **The stage is picked from the function's own backend URL.** `ctx.baseUrl` contains `/workspaces/<id>/appbackends/…`, and a constant map turns that workspace ID into its warehouse's SQL endpoint and item ID. This needs no per-stage settings. An unknown workspace returns `UNKNOWN_STAGE` instead of querying DEV.
- **The endpoints follow Fabric's pattern.** It's `<tenant part>-<base32 of the workspace GUID>.datawarehouse.fabric.microsoft.com`. DEV's value came from the connector metadata, and STG's and PROD's were derived. Correct answers in STG and PROD confirmed both.
- **The key is a Rayfin secret per app item.** `ANTHROPIC_API_KEY` is declared in `rayfin.yml` (name and description only) and typed by the CLI's `secrets.generated.ts`. Its value was piped in with `pbpaste | npx rayfin secret set ANTHROPIC_API_KEY --stdin`, because the masked prompt closes immediately in the IDE's terminal panel.
- **Safe results only.** The browser gets an answer, the SQL that ran, row counts and token use, or a typed failure code (`INVALID_INPUT`, `SECRET_NOT_CONFIGURED`, `UNKNOWN_STAGE`, `WAREHOUSE_UNAVAILABLE`, `AUTHENTICATION_FAILED`, `PROVIDER_REJECTED` or `PROVIDER_TIMEOUT`). It never gets the key, raw provider bodies or stack traces. Nothing logs prompts or answers.
- **Follow-ups are bounded.** The panel sends at most 6 prior question/answer pairs, failed answers are dropped, and the function trims each one again.
- **Follow-ups keep their evidence** (added 2026-12-10). Each earlier turn is sent with the SQL behind it, and [`history.ts`](../../WWI_App/packages/functions/src/history.ts) replays that SQL as `run_sql` tool calls with the rows left out. Before this, Claude saw numbers that no query backed, so on follow-ups it doubted and re-ran its earlier answers. The prompt also says to group by business IDs (`WWIEmployeeID` and the others), because the dimensions keep history: a query grouped by `SalespersonKey` split Jack Potter's revenue and ranked Kayla Woodcock first. Verified in PROD with three chained questions. DEV and STG still run the previous version.
- **The panel** ([`ChatPanel.tsx`](../../WWI_App/packages/frontend/src/dashboard/ChatPanel.tsx)) is a floating "Ask WWI" button that opens a near-opaque glass panel. It shows starter questions, a typing indicator and errors in an alert role. A fold-out under each answer lists the SQL that ran, the rows, the tokens and the cost.

## Consequences
- **Proven in all three stages.** Each app item answered from its own warehouse: the STG and PROD answers came from `wwi-app-stg` and `wwi-app-prod`, whose dashboards show their own snapshot times.

  | Stage | Question | SQL queries | Tokens | Cost (USD) |
  |---|---|---|---|---|
  | DEV | Which sales territory has the best margin? | 1 | 3,989 | $0.000566 |
  | DEV | Which 5 customers generated the most profit? | 1 | 4,259 | $0.000698 |
  | STG | Which 5 customers generated the most profit? | 1 | 3,736 | $0.000542 |
  | PROD | Which 3 stock items sold the most units? | 1 | 3,577 | $0.000476 |

- **There are two agents now.** The Phase 5 UDF stays as the Fabric-native version, and this function serves the app. Their guards must change together, and each has its own test (`tests/test_validate_sql.py` and `WWI_App/packages/functions/test/sql-guard.test.ts`).
- **One key in four places.** The key lives in Key Vault (for the UDF) and in the DEV, STG and PROD app items. To rotate it, run the `secret set` command once per stage and update the Key Vault secret.
- **The app identity is the item owner** (`new_user_fabric`), which already reads each warehouse. Granting a different owner would mean granting warehouse access too.
- **Local type generation needs Azure Functions Core Tools.** `rayfin dev functions apply` regenerates `types.ts` after a function signature changes. Core Tools came from Homebrew's `azure/functions` tap, which had to be trusted first (`brew trust --formula …`).
- **Promotion is unchanged.** It's the same per-stage `rayfin up` as ADR-0005, plus one `secret set` per stage on first deploy.
