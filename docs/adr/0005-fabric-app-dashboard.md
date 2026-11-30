# ADR-0005: Sales dashboard as a Fabric App (Rayfin) over warehouse serving tables

- **Status:** Accepted
- **Date:** 2026-11-29

## Context
Phase 6 adds a single-page sales dashboard over `WWI_Warehouse`: KPI tiles, a monthly trend, a margin gauge, a US map, rankings and salespeople cards, with a polished, animated look. It must run on the Fabric **trial** capacity, read live warehouse data, and move through DEV → STG → PROD like the rest of the project.

## Options
1. **Power BI report** on a semantic model. It's native, but it allows little custom layout or motion, and the report would be a second artifact beside the warehouse.
2. **Fabric App (preview)**, an *App* item backed by a [Rayfin](https://learn.microsoft.com/fabric/) project: React + Vite, hosted by Fabric, signed in with Fabric (Entra ID), and reading Fabric sources through typed GraphQL connectors. It works on trial capacity in West US.
3. **External web app** (for example Azure Static Web Apps) calling the warehouse. Full control, but a second platform to host, secure and deploy.

## Decision
Option 2. `WWI_App/` is the Rayfin project and the dashboard lives in `packages/frontend/src/dashboard/`.

- **Serving tables, not views.** [`sql/04_app_serving_tables.sql`](../../sql/04_app_serving_tables.sql) creates seven small `app.*` tables and `app.usp_refresh_serving_tables`. The connector's schema discovery only lists base tables, so views were invisible to it. Pre-aggregating also means no page load scans `dbo.fact_sale` (50,150,843 rows). The whole dashboard reads about 450 rows.
- **Every serving table has a `PRIMARY KEY NONCLUSTERED … NOT ENFORCED`**, so the connector exposes each one as a keyed entity.
- **People, customers and items are grouped by business key** (`WWI…ID`), not surrogate key. The dimensions keep a row per historical version, and grouping by surrogate key showed 30 salespeople instead of 10.
- **Read-only connector, application auth.** `wwiwarehouse` (`fabric-warehouse`) allows `read` only, in both `rayfin.yml` and `connectorConfig`. The app reads as the item owner.
- **Refresh on demand only.** There's no schedule: run `EXEC app.usp_refresh_serving_tables;` after loading data. The dashboard shows the refresh time as a "Snapshot" chip and loads once per visit, with a manual reload button.
- **No chart library.** The charts are hand-written SVG animated with framer-motion, which the template already includes. The map is a tile grid with one square per state.
- **One app item per stage, deployed with the CLI.** See *Promotion* below.

## Promotion: what the pipeline can and can't do
The App item is tracked by Fabric Git (`fabric/wwi-app.AppBackend/`) and can be deployed by `WWI Analytics Pipeline`. The copy it made in STG still read the **DEV** warehouse. Its "Snapshot" chip showed DEV's refresh time while the STG tables were still empty:

![Pipeline-made STG app showing DEV's snapshot](../images/app-stg-reads-dev.png)

- **The frontend is stage-aware.** The template resolves its backend at runtime from `rayfin.config.json`, which Fabric regenerates in each stage.
- **The connector isn't.** The pipeline copies `rayfin.yml` as-is, and the connector names the DEV warehouse by its workspace and item IDs. This is unlike the ontology and the agent function, which bind by logical ID and rebind automatically ([ADR-0004](0004-claude-data-agent.md)).
- **Re-pointing the pipeline copy failed.** `rayfin up` on that item, with STG IDs, was rejected twice with *"Source attachment failed"*.

So the warehouse travels through the pipeline, and the app is deployed **per stage with the Rayfin CLI**, as its own item:

| Stage | App item | Reads |
|---|---|---|
| DEV | `wwi-app` | DEV `WWI_Warehouse` |
| STG | `wwi-app-stg` | STG `WWI_Warehouse` |
| PROD | `wwi-app-prod` | PROD `WWI_Warehouse` |

`rayfin.yml` takes the warehouse from the environment and defaults to DEV:

```yaml
workspaceId: ${WWI_WH_WORKSPACE_ID:-05d02c8a-d79e-48c3-982c-343ca2ce5c62}
itemId: ${WWI_WH_ITEM_ID:-b15ece1f-43bb-4998-b879-0268e7c0b414}
```

Deploying a stage, run from `WWI_App/`:

```bash
WWI_WH_WORKSPACE_ID=<stage workspace id> WWI_WH_ITEM_ID=<stage warehouse id> npx rayfin up --workspace "WWI Analytics [STG]" --item-name wwi-app-stg --json
```

Then check that `generate[]` reports `wwiwarehouse: success`. An overall `"status": "success"` also appears when only the connector failed.

## Consequences
- **Each stage reads its own warehouse, and it's proven.** After the STG refresh, `wwi-app-stg` showed a new snapshot time (22:36 UTC) rather than DEV's (21:10 UTC). After the PROD refresh, `wwi-app-prod` showed PROD's own time (23:01 UTC).
- **Don't select the app in pipeline deployments.** A pipeline copy would read DEV again. Only DEV's `wwi-app` is in Git; the STG and PROD items are rebuilt from the same source by the CLI.
- **The STG and PROD warehouses start empty.** After each pipeline deploy, run `EXEC app.usp_refresh_serving_tables;` in that stage.
- **Run Rayfin network commands from a normal terminal.** In this project's sandboxed shell, Node failed to resolve the warehouse's SQL host (`ENOTFOUND`).
- **The bundle is 582 KB (174 KB gzipped).** That's fine for an internal dashboard, and code-splitting is the next step if it grows.
- **Data caveat.** Invoice numbers repeat in this 50M-row sample, so "Orders" is 910 and the average order is $39.8M. The dashboard shows the warehouse as it is.
- **Not covered:** the Claude agent inside the app (done in Phase 7, see [ADR-0006](0006-embedded-chat-agent.md)), automated browser tests of the hosted app, and Fabric variable libraries, which Rayfin's connector config can't read yet.
