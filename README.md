# Wide World Importers on Microsoft Fabric

A production-style Microsoft Fabric project built on the **Wide World Importers** sample (50,150,843 sales lines). It includes a Fabric Warehouse, CI/CD from Dev through Staging to Prod, a **Fabric IQ Ontology**, a **Claude text-to-SQL agent** and a **Fabric App** dashboard with that agent built in.

▶️ **[Watch the 3-minute demo](docs/video/wwi-demo.mp4)**: the PROD dashboard, three questions to Ask WWI, the ontology graph and the DEV → STG → PROD pipeline (recorded 2026-12-10, narrated with an ElevenLabs voice).

## Highlights

| | Feature | What it shows |
|---|---|---|
| 🧠 | **[Ontology](#ontology)** | `WWI_Ontology` (Fabric IQ, preview) gives the warehouse business meaning: 5 entity types, 4 bound relationships, descriptions and synonyms. It reads live from the warehouse, is versioned in Git as TMDL, and rebinds to each stage's warehouse automatically. |
| 💬 | **[Embedded agent](#ask-wwi-the-agent-inside-the-app)** | "Ask WWI" chat in the dashboard. Claude Haiku 5.5 writes read-only T-SQL, a server-side Rayfin function runs it on the stage's warehouse, and the answer shows its SQL, tokens and cost. It costs about $0.0006 per question. |
| 📊 | **[Fabric App](#fabric-app-dashboard)** | **Sales Command Center**: a React + Vite app hosted by Fabric with Fabric sign-in. It has animated KPI tiles, a trend chart, a margin gauge, a state map and rankings, reads from `app.*` serving tables, and comes in light and dark themes. |
| 🚀 | **[CI/CD](#deployment-pipeline)** | Git-connected DEV, plus a deployment pipeline to STG and PROD. The app is deployed per stage by the Rayfin CLI, and every feature is proven in all three stages. |

![Ask WWI answering inside the Sales Command Center (PROD)](docs/images/chat-prod-answer.png)

![The WWI ontology: Sale linked to Customer, City, StockItem and Employee](docs/images/ontology-full-graph.png)

### By the numbers

| Metric | Value |
|---|---|
| Sales lines in the warehouse | **50,150,843** (revenue $36.19B, profit $17.98B) |
| Stages, each proven live | **3**: DEV → STG → PROD |
| Ontology | **5** entity types, **4** bound relationships |
| Dashboard serving tables | **7** `app.*` tables, refreshed on demand |
| Agent answers tested across stages | **11**: 4 from the Data agent function, 7 from the embedded chat |
| Average cost per chat answer | **$0.00057** (about 3,900 tokens, 1 SQL query) |
| Frontend tests | **62** Vitest tests, plus SQL-guard tests in TypeScript and Python |
| Architecture decision records | **6** |
| Schedules or auto-refresh left on | **0** in all 3 stages ([Monitor hub, 2026-11-30](docs/images/monitor-no-wwi-scheduled-jobs.png)) |

Design decisions live in [`docs/adr/`](docs/adr/): workspaces, deployment, ontology, the Claude agent, the Fabric App, and the embedded chat agent.

## Layout

| Path | Content |
|---|---|
| `fabric/` | Fabric items synced from the `WWI Analytics [DEV]` workspace (Git integration) |
| `sql/` | T-SQL to create, load (COPY INTO from Microsoft's public WWI parquet) and verify `WWI_Warehouse`, plus the dashboard's `app.*` serving tables (`04_app_serving_tables.sql`) |
| `WWI_App/` | Fabric App (Rayfin, React + Vite): the dashboard and chat panel in `packages/frontend`, and the `askWwi` agent function in `packages/functions` |
| `tests/` | Unit tests for the Phase 5 agent's read-only SQL guard (the app's TypeScript port is tested in `WWI_App/packages/functions/test/`) |
| `docs/adr/` | Architecture Decision Records |
| `docs/images/` | Screenshots used in this README |
| `docs/video/` | The 3-minute demo video (`wwi-demo.mp4`) |

## Environments

| Stage | Workspace | Source |
|---|---|---|
| Dev | `WWI Analytics [DEV]` | Git-connected to `main` / `fabric/` |
| Staging | `WWI Analytics [STG]` | Deployment pipeline |
| Prod | `WWI Analytics [PROD]` | Deployment pipeline |

## Deployment pipeline

`WWI Analytics Pipeline` promotes items Development → Test → Production. Pipelines copy the warehouse schema but not its data, so each stage loads data with `sql/02_load_data.sql` and checks it with `sql/03_verify.sql` ([ADR-0002](docs/adr/0002-deployment-strategy.md)).

![Deployment pipeline with all three stages deployed](docs/images/deployment-pipeline-stages.png)

![Deployment history: Test and Production deployments succeeded](docs/images/deployment-pipeline-history.png)

By the end of the project the pipeline had run **8 successful deployments**, four to Test and four to Production:

![Deployment history: 8 successful deployments, 11/25 to 11/29](docs/images/pipeline-deployment-history-final.png)

In Production, the warehouse, ontology and agent function are **Same as source**. The app shows *Not in source* / *Only in source* by design, because each stage has its own app item deployed by the CLI ([One app per stage](#one-app-per-stage)):

![Production stage items compared with Test](docs/images/pipeline-prod-stage-items.png)

## Ontology

`WWI_Ontology` (Fabric IQ Ontology, preview) puts a business layer over `WWI_Warehouse`. It's ready to be a Fabric Data Agent source once the workspace is on paid capacity. It has 5 entity types (Customer, City, StockItem, Employee, Sale), each bound directly to a warehouse table. Sale has 4 bound relationships: `soldTo`, `deliveredTo`, `contains` and `soldBy`. Every entity type has a description and synonyms. The ontology copies no data and reads live from the warehouse ([ADR-0003](docs/adr/0003-ontology-design.md)).

![Full ontology: Sale linked to Customer, City, StockItem and Employee](docs/images/ontology-full-graph.png)

![Sale entity type: properties, key and description](docs/images/ontology-sale-entity.png)

![soldBy relationship bound SalespersonKey → EmployeeKey](docs/images/ontology-relationship-binding.png)

![Customer instances read live from the warehouse](docs/images/ontology-customer-instances.png)

The definition is synced to Git as TMDL (`fabric/WWI_Ontology.Ontology/`) and promoted with the same pipeline. Each stage binds to its own warehouse automatically.

The pipeline shows the ontology as "Different from source" between DEV and Test even though the content matches. ADR-0003 explains this as a preview quirk.

![Ontology deployed to Production](docs/images/ontology-pipeline-prod.png)

## Data agent

A Fabric Data agent can't run on trial capacity, so the agent is **Claude Haiku 5.5 running inside a Fabric User Data Function** (`WWI_Agent_Functions`). Ask a question, and Claude writes read-only T-SQL. The function checks and runs it on `WWI_Warehouse`, and Claude answers from the rows. The Anthropic API key lives in Azure Key Vault and is read at runtime through a Fabric Key Vault connection ([ADR-0004](docs/adr/0004-claude-data-agent.md), source in [`function_app.py`](fabric/WWI_Agent_Functions.UserDataFunction/function_app.py)).

![ask_wwi: top 5 customers by profit](docs/images/agent-test-top-customers.png)

![ask_wwi: revenue and profit by year](docs/images/agent-test-revenue-by-year.png)

Token usage, as returned by `ask_wwi` on each call:

| Stage | Question | Model calls | Input tokens | Output tokens | Cost (USD) |
|---|---|---|---|---|---|
| DEV | What was total revenue and profit by year? | 2 | 3,335 | 483 | $0.000575 |
| STG | How many sales rows are there in total? | 2 | 3,064 | 103 | $0.000358 |
| PROD | Which 3 stock items sold the most units? | 2 | 3,355 | 391 | $0.000531 |

Average: about **$0.0005 per question**, so the $6.56 of API credit covers roughly 13,000 questions.

Claude's SQL for that question:

```sql
SELECT YEAR(InvoiceDateKey) AS SaleYear, SUM(TotalExcludingTax) AS Revenue, SUM(Profit) AS Profit
FROM dbo.fact_sale GROUP BY YEAR(InvoiceDateKey) ORDER BY SaleYear
```

The agent showed that all 50,150,843 sales in this sample are dated in **2000**: $36,186,702,997.75 revenue and $17,980,267,019.75 profit.

### Promoted DEV → Test → Production

`WWI_Agent_Functions` was committed from Fabric to [`fabric/WWI_Agent_Functions.UserDataFunction/`](fabric/WWI_Agent_Functions.UserDataFunction/) and deployed through `WWI Analytics Pipeline`. Its `definition.json` binds the `WWIWarehouse` alias to the warehouse's **logical ID** in the same workspace, so each stage queries its own warehouse with no deployment rules.

![Deployed to Test](docs/images/agent-pipeline-deployed-test.png)

![Deployed to Production](docs/images/agent-pipeline-deployed-prod.png)

In STG the connection resolves to item `c3f4530d…`, which is the STG `WWI_Warehouse`:

![STG WWI_Warehouse item ID](docs/images/agent-stg-warehouse-id.png)

In PROD the connection points at `WWI Analytics [PROD]`:

![PROD connection bound to the PROD warehouse](docs/images/agent-prod-connection.png)

Both stages answered from their own warehouse:

![ask_wwi in STG](docs/images/agent-test-stg.png)

![ask_wwi in PROD](docs/images/agent-test-prod.png)

Setup in Fabric and Azure:

![User data functions item created in DEV](docs/images/agent-udf-created.png)

![Warehouse connection alias WWIWarehouse](docs/images/agent-udf-connection.png)

![Libraries: anthropic and azure-keyvault-secrets](docs/images/agent-udf-library.png)

![Key Vault kv-wwi-fabric-fc01 (RBAC, West US)](docs/images/agent-keyvault-created.png)

![Secret anthropic-api-key stored in Key Vault](docs/images/agent-keyvault-secret.png)

![new_user_fabric gets read-only Key Vault Secrets User](docs/images/agent-keyvault-role-fabric.png)

## Fabric App dashboard

**Sales Command Center** is a Fabric App (preview): a React + Vite app built with Rayfin, hosted by Fabric, with Fabric sign-in. It reads seven small `app.*` serving tables in `WWI_Warehouse` through a read-only GraphQL connector, so a page load reads about 450 pre-aggregated rows instead of scanning 50M sales lines. The charts are hand-written SVG with framer-motion, with light and dark themes ([ADR-0005](docs/adr/0005-fabric-app-dashboard.md), source in [`WWI_App/`](WWI_App/)).

![Sales Command Center on live DEV data](docs/images/app-dashboard-live.png)

![Scrolling the dashboard: map, territories, customers, stock items, salespeople](docs/images/app-dashboard-demo.gif)

The serving tables are filled on demand, never on a schedule:

```sql
EXEC app.usp_refresh_serving_tables;   -- sql/04_app_serving_tables.sql
```

![Serving tables refreshed in DEV](docs/images/app-serving-tables.png)

### One app per stage

The warehouse's `app` schema goes through the pipeline. The app itself doesn't: a pipeline copy keeps the DEV warehouse link (its connector names DEV's warehouse IDs), and Fabric refused to re-point it. Here the pipeline-made STG app shows DEV's 21:10 UTC snapshot while STG's tables were still empty:

![Pipeline copy in STG still reading DEV](docs/images/app-stg-reads-dev.png)

So each stage gets its own app item, deployed by the Rayfin CLI with that stage's warehouse IDs (`WWI_WH_WORKSPACE_ID`, `WWI_WH_ITEM_ID`):

| Stage | App item | Reads |
|---|---|---|
| DEV | `wwi-app` | DEV `WWI_Warehouse` |
| STG | `wwi-app-stg` | STG `WWI_Warehouse` |
| PROD | `wwi-app-prod` | PROD `WWI_Warehouse` |

`wwi-app-stg` shows STG's own refresh time (22:36 UTC), which proves the link:

![wwi-app-stg reading the STG warehouse (dark theme)](docs/images/app-stg-reads-stg-dark.png)

![STG workspace with wwi-app-stg](docs/images/app-stg-workspace-items.png)

![Warehouse app schema deployed to Test](docs/images/app-pipeline-deployed-test.png)

![PROD serving tables refreshed](docs/images/app-prod-serving-tables.png)

`wwi-app-prod` shows PROD's 23:01 UTC refresh, so PROD reads PROD too:

![wwi-app-prod reading the PROD warehouse](docs/images/app-prod-reads-prod.png)

![PROD workspace: only wwi-app-prod, no pipeline copy](docs/images/app-prod-workspace-items.png)

## Ask WWI: the agent inside the app

The dashboard has a floating **Ask WWI** button. It opens a chat where you ask questions in plain English, including follow-ups. The Phase 5 agent was ported to a **Rayfin function** (`askWwi`) that runs server-side in the app item ([ADR-0006](docs/adr/0006-embedded-chat-agent.md), source in [`function_app.ts`](WWI_App/packages/functions/src/function_app.ts)):

```text
browser ──invoke──▶ askWwi (Rayfin function, app identity)
                     ├─▶ Claude Haiku 5.5  (key = Rayfin secret, never in the browser)
                     └─▶ WWI_Warehouse     (read-only SQL guard, max 50 rows)
```

- **Stage-aware with no settings.** The function reads its own workspace ID from its backend URL and queries that stage's warehouse.
- **Safe by design.** One read-only `SELECT` per query, no comments or second statements, and streaming that cancels after 50 rows. The browser only ever sees a bounded result: the answer, the SQL, row counts and token cost.
- **Transparent.** Each answer has a fold-out with the SQL Claude ran and what it cost.
- **Follow-ups keep their evidence.** Each earlier turn is sent back with the SQL behind it, so Claude builds on its own query-backed answers instead of second-guessing them. The prompt also tells Claude to group by business IDs such as `WWIEmployeeID`, because the dimensions keep history ([ADR-0006](docs/adr/0006-embedded-chat-agent.md)). Verified in PROD with three chained questions: the top salesperson is Jack Potter with $4.78B over 94 orders, matching the dashboard.

![Ask WWI in PROD with the generated SQL unfolded](docs/images/chat-prod-sql-expanded.png)

![Ask WWI in DEV: top 5 customers by profit](docs/images/chat-dev-answer.png)

![Ask WWI in STG, answering from the STG warehouse (22:36 snapshot)](docs/images/chat-stg-answer.png)

![Ask WWI in PROD, answering from the PROD warehouse (23:01 snapshot)](docs/images/chat-prod-answer.png)

Token use, as shown under each answer:

| Stage | Question | SQL queries | Tokens | Cost (USD) |
|---|---|---|---|---|
| DEV | Which sales territory has the best margin? | 1 | 3,989 | $0.000566 |
| DEV | Which 5 customers generated the most profit? | 1 | 4,259 | $0.000698 |
| STG | Which 5 customers generated the most profit? | 1 | 3,736 | $0.000542 |
| PROD | Which 3 stock items sold the most units? | 1 | 3,577 | $0.000476 |
| PROD | Which sales territory has the best profit margin? | 1 | 4,155 | $0.000630 |
| PROD | Which 5 customers generated the most profit? | 1 | 3,846 | $0.000562 |
| PROD | Which state brings in the most revenue? | 1 | 3,870 | $0.000545 |

The answers match the dashboard and the Phase 5 agent. The Mideast margin (53.04%) matches the territory ranking, and Wingtip Toys (Sarversville, PA) is top by profit at $336,557,655 in every stage.

Each stage's app item holds its own copy of the key, set once after the first deploy:

```bash
pbpaste | npx rayfin secret set ANTHROPIC_API_KEY --stdin   # run from WWI_App/ after rayfin up
```

## Known issues

- **DEV and STG run the earlier `askWwi`.** The follow-up fix (2026-12-10) was deployed to PROD only, a day before the trial ended. In DEV and STG, a follow-up question can doubt and re-run earlier answers.
- **Cold start.** The first question after a long idle can fail with "Something went wrong reaching the agent". Asking again a few seconds later works.
- **Sign-in popup.** The app's Sign in button can sit on "Opening sign in…". Reloading the app after signing in to Fabric works.

## Lifecycle

The project ran on a Fabric trial capacity (F64, West US) that ends on 2026-12-11. All screenshots and metrics above were captured before then. Nothing runs on a schedule. Every refresh and deploy was started by hand. After the trial:

- The Anthropic API key `wwi-fabric-agent` is revoked, so the agents can't spend credit.
- The Azure resource group `rg-wwi-fabric` (Key Vault `kv-wwi-fabric-fc01`) is deleted.
- The UDF's public endpoint stays as deployed. It requires an Entra sign-in with workspace access and goes offline with the capacity.

## 🏅 Author & Certifications

**Felipe Castro**
Senior Data Engineer @ EPAM Systems

- 🏅 **[DP-700: Microsoft Certified: Fabric Data Engineer Associate](https://learn.microsoft.com/api/credentials/share/en-us/FelipeCastro-8026/96572499DF943EBC?sharingId=13D660F56C1DFFA3)**
- 🏅 **[DP-600: Microsoft Certified: Fabric Analytics Engineer Associate](https://learn.microsoft.com/api/credentials/share/en-us/FelipeCastro-8026/6C5A2F5A8A5864FC?sharingId=13D660F56C1DFFA3)**
- 🏅 **[PL-300: Microsoft Certified: Power BI Data Analyst Associate](https://learn.microsoft.com/api/credentials/share/en-us/FelipeCastro-8026/F853AABE365874B3?sharingId=13D660F56C1DFFA3)**

---

## 🚀 Tools & Tech

![Microsoft Fabric](https://img.shields.io/badge/Microsoft%20Fabric-000000?style=flat&logo=Microsoft&logoColor=white)
![T-SQL](https://img.shields.io/badge/T--SQL-CC2927?style=flat&logo=microsoftsqlserver&logoColor=white)
![Claude](https://img.shields.io/badge/Claude%20Haiku%205.5-191919?style=flat&logo=anthropic&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat&logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=flat&logo=react&logoColor=61DAFB)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat&logo=vite&logoColor=white)
![Python](https://img.shields.io/badge/Python-3776AB?style=flat&logo=python&logoColor=white)
![Azure Key Vault](https://img.shields.io/badge/Azure%20Key%20Vault-0078D4?style=flat&logo=microsoftazure&logoColor=white)
![GitHub](https://img.shields.io/badge/GitHub-181717?style=flat&logo=github&logoColor=white)
