# TO/PO Web App — Execution Plan

Companion app to `rgmc-consignment-webapp`, same tech stack, for **Transfer Order receiving** and **Pull Out** warehouse workflows. Reference design: Stitch project "TO/PO Inventory Manager" (Tactical Slate Inventory theme — dark navy/slate header, teal accents, card-based lists).

## Confirmed tech stack (mirrors rgmc-consignment-webapp exactly)
- Vue 3 (`<script setup lang="ts">`) + **Ionic Vue** (`@ionic/vue`, `@ionic/vue-router`) — not React.
- Vite 5 + `vite-plugin-pwa`, TypeScript strict, `@/*` path alias.
- Pinia (setup-store style), vue-router with lazy route imports.
- Plain scoped CSS per `.vue` file, Ionic color tokens + custom CSS vars (no Tailwind/MUI).
- `axios` single wrapper (`api.service.ts`) calling **relative paths only** (`/bc/...`) — nginx (prod) / Vite dev-proxy forwards to the external `rgmc-bc-api` Cloud Run service. Same retry/backoff + `ApiError` conventions.
- `storage.service.ts` (localStorage + IndexedDB) for offline-first caching.
- Native `BarcodeDetector` Web API for scanning (no 3rd-party scanner lib), with manual-entry fallback — reuse `ItemSelectorModal.vue`'s state machine.
- Deploy: 2-stage Dockerfile → nginx:alpine, `envsubst` at container start, Cloud Run.
- No backend lives in this repo — it is a pure frontend calling the shared `rgmc-bc-api` middleware.

## Backend reality check (already explored)
- **`rgmc-bc-api`** (Python/FastAPI) already has **read-only** endpoints for Transfer Header/Line/Shipment/Receipt (`/bc/custom/v2/transfer-headers`, `/transfer-lines`, etc.) wired to AL pages 50327–50332. Reuse as-is for the Transfer Orders list + Receive Items screen.
- **AL (`RGMC_ERAR_AL`)** already exposes `RGMC Transfer Header API v2` (50327) and `RGMC Transfer Line API v2` (50328) over standard BC tables 5740/5741 — no changes needed there to satisfy "Transfer Header + Transfer Lines must be included."
- **"Pull Out" does not exist anywhere** (no table, page, or codeunit) — 100% new AL objects required.
- **AL ID range is nearly exhausted**: `app.json` declares only `50300–50499`, and only **ID 50312** is free. A new `idRange` block must be obtained (Partner Center / BC admin) before any AL scaffolding can compile. **User confirmed they will obtain this range** — treat as in progress, not blocking the rest of the plan.
- Reusable existing endpoints (no new AL/API work): companies, brands, contacts/login (`/bc/custom/v2/contacts`), items, item prices, warehouse activity lines (bin/zone — closest existing "bin" data), item references (barcode lookup).

## Key decisions
1. **"Submit Receipt" actually posts a real BC Transfer Receipt** (user confirmed — not just a confirmation log). BC posts transfer receipts through its standard posting codeunit, not through an OData field update. **Implemented (Phase 1 is done)** with a design change from the original bound-action idea, made during implementation once two things were verified against the installed BC symbol package (`.alpackages/Microsoft_Base Application_27.5.46862.52153.app`'s `SymbolReference.json` — not guessed):
   - Each Transfer Line already exposes `qtyToReceive` as an **editable** field with **no Released-status guard** on `OnModifyRecord` (page 50328) — partial/discrepant receiving is just a PATCH per line, confirmed, no AL change needed.
   - Transfer Header's `OnModifyRecord` trigger **blocks all field updates once `Status = Released`** (the normal state of a receivable TO) — so discrepancy/comment can't travel as a plain field PATCH on Transfer Header. Rather than inventing unverified bound-action-with-parameters AL syntax, the actual implementation uses a pattern **already proven elsewhere in this exact repo** (`RGMC PO Bulk Header`'s `OnInsertRecord`): a small new request table + API page. The caller POSTs `{transferOrderNo, discrepancyType, comment}` to it; `OnInsertRecord` does the real work (release-if-needed → `Codeunit 5708 "Release Transfer Document".Release` → `Codeunit 5705 "TransferOrder-Post Receipt".RunWithCheck`, both verified by ID/signature against the symbol package) and the response (standard REST: POST returns the inserted record) carries back `receiptNo`. Zero unverified AL syntax, zero new middleware "call a bound action" plumbing — it's a plain `rgmc_v2_create_record` call.
   - The two custom fields (`RGMC Discrepancy Type`, `RGMC Receiving Comment`) live on a **tableextension of "Transfer Receipt Header"** (not Transfer Header) — the natural, already-exposed (page 50331) home for "what actually happened on receipt."
   - **TO History reads from the (now-extended) Transfer Receipt Header API (50331)**, joined with the originating Transfer Header for customer/store.
2. **"Customer/Store" maps to BC Location Code** (the store's warehouse location) for filtering Transfer Header (`transferToCode`) and as the Pull Out header's source. Needs business confirmation — could instead be Ship-to Code.
3. Bin Description/Price on Pull Out lines are sourced from the existing Warehouse Activity Line API (bin/zone) and Item Price API, not a new "bin master" table.
4. Login reuses the consignment app's exact auth pattern (Company/Brand dropdown → Contact lookup → bcrypt/legacy-password check → brand-tag check), inheriting its known pre-existing risk (passwordHash returned in a plain GET, no rate limiting) — not introducing a new risk, just carrying the existing one forward.

---

## Phase 0 — Prerequisites
- [ ] **In progress (user-owned):** new AL `idRange` block for `RGMC_ERAR_AL/app.json`. **Interim placeholder range `50900–50999` is in place now** so Phase 1 could proceed — see `RGMC_ERAR_AL/PLACEHOLDER_IDS.md` for the full renumbering checklist once the real range arrives.
- [ ] Confirm decision #2 above with the business/ops owner.
- [ ] Confirm BC sandbox/UAT environment + credentials to test against (reuse existing `rgmc-bc-api` `.env` — same tenant/company, no new Azure AD app registration needed).
- [x] Standard BC codeunit name/ID for transfer-receipt posting — verified: `Codeunit 5708 "Release Transfer Document"` and `Codeunit 5705 "TransferOrder-Post Receipt"`, both confirmed against the installed Base Application symbol package.

## Phase 1 — AL extension (`RGMC_ERAR_AL`) — ✅ done (placeholder IDs, pending real range)
New objects, all at placeholder IDs 50900–50908 (see `PLACEHOLDER_IDS.md` for the renumbering checklist and file list):
- **Enum** `RGMC Discrepancy Type` (None, Shortage, Overage, Damaged, Wrong Item).
- **TableExtension** on `"Transfer Receipt Header"`: + `RGMC Discrepancy Type` (Enum), `RGMC Receiving Comment` (Text[250]).
- **Codeunit** `RGMC Transfer Post Receipt`: `PostReceipt(var TransferHeader; DiscrepancyType; Comment): Code[20]` — release-if-needed, run standard posting, locate the resulting Transfer Receipt Header, stamp the two new fields, return the receipt No.
- **Table** `RGMC Pull Out Header` / **Table** `RGMC Pull Out Line` — fields as originally planned.
- **API Page** `RGMC Pull Out Header API v2` + **API Page** `RGMC Pull Out Line API v2` — same conventions as `RGMC Transfer Header/Line API v2` (50327/50328): `id`/`companyName`/`lastModifiedDateTime` trailing fields, header embeds line via `part()` + `SubPageLink`. `OnInsertRecord` currently requires the caller to supply `"No."` (no No. Series configured yet — flagged in `PLACEHOLDER_IDS.md`).
- **Table** `RGMC Tfr Receipt Request` + **API Page** `RGMC Tfr Receipt Request API v2` — the posting entry point described in decision #1 above.
- In-place edits (no new IDs): page 50331 gained `discrepancyType`/`receivingComment` fields; permission set 50302 gained tabledata lines for the 3 new tables (the tableextension rides on the existing `"Transfer Receipt Header"` permission line, no separate entry needed).
- **No changes to pages 50327/50328** — both already support everything this flow needs as-is.

Remaining before this compiles/ships for real: swap placeholder IDs for the real range, and smoke-test the actual posting flow against a BC sandbox (dimensions/warehouse-setup validation errors from `RunWithCheck` can only be observed live) — both tracked in `PLACEHOLDER_IDS.md`.

## Phase 2 — BC API middleware (`rgmc-bc-api`)
1. New Pydantic models: `RgmcPullOutHeaderCreate/Update`, `RgmcPullOutLineCreate/Update`, `TransferLineReceiveUpdate` (just `qtyToReceive`), `TransferReceiptRequestCreate` (`transferOrderNo`, `discrepancyType`, `comment`).
2. Extend `bc_custom_extended_routes.py` (or a new file) with:
   - `PATCH /bc/custom/v2/transfer-lines/{record_id}` — reuses existing `rgmc_v2_update_record`, now actually wired (currently GET-only).
   - `POST /bc/custom/v2/transfer-receipt-requests` — reuses existing `rgmc_v2_create_record` against the new `transferReceiptRequests` entity set, no new HTTP mechanics needed; response includes `receiptNo`.
3. New router file `rgmc_pull_out_routes.py` — full CRUD, reusing `call_rgmc_v2_table`/`rgmc_v2_create_record`/`rgmc_v2_update_record`/`rgmc_v2_delete_record`, same try/except → `HTTPException` skeleton as `customer_routes.py`/`rgmc_contact_v2_routes.py`.
4. Register new routers in `main.py`.
5. Local test via `/swagger`, then deploy to a dev Cloud Run revision.

## Phase 3 — Frontend scaffold (`to-po-webapp`)
1. Copy project skeleton from `rgmc-consignment-webapp` 1:1: `vite.config.ts` (proxy + PWA + manual chunking), `tsconfig.json`, `nginx.conf` + `docker-entrypoint.sh`, `Dockerfile`, `.env`/`.env.production` (new `.env.example` added, since the source repo has none), `theme/variables.css` restyled to the Stitch "Tactical Slate Inventory" palette.
2. Core infra: `api.service.ts` (same axios/retry/ApiError pattern, new methods for Pull Out + Transfer Receiving Log + reused TO/item/bin/price endpoints), `storage.service.ts`, Pinia stores (`auth.store.ts` ported as-is, `transferOrders.store.ts`, `pullOut.store.ts`), `router/index.ts`.
3. Package name `to-po-webapp`, app title "TO/PO Web App".

## Phase 4 — Screens (1:1 with the spec)
| # | Screen | Component | Data source |
|---|--------|-----------|-------------|
| 1 | Login | `LoginPage.vue` | companies, brands, contacts (reused as-is) |
| 2 | Home | `HomePage.vue` | 4 nav buttons |
| 3 | Transfer Orders | `TransferOrdersPage.vue` | Transfer Header (filtered by store + receipt date) |
| 4 | Receive Items | `ReceiveItemsPage.vue` | Transfer Line (items) → PATCH `qtyToReceive` per line → POST `transferReceiptRequests` |
| 5 | Pull Out | `PullOutPage.vue` | new Pull Out Header/Line |
| 6 | Scan | `ScanModal.vue` | native `BarcodeDetector`, item-reference lookup |
| 7 | Pull Out Review & Submit | `PullOutReviewPage.vue` | POST Pull Out Header/Line |
| 8 | TO History | `TOHistoryPage.vue` | Transfer Receipt Header (50331, incl. discrepancy/comment), joined with Transfer Header for customer/store — grouped by customer + receive date |
| 9 | PO History | `POHistoryPage.vue` | Pull Out Header, grouped by customer + requested date |

## Phase 5 — Integration & QA — ✅ done, except the one item that needs live BC
- ~~End-to-end pass against BC sandbox~~ — **blocked**: the real AL idRange still isn't assigned/published, so there are no live `rgmccustom/v2.0` objects to call, and this sandboxed dev environment has no outbound network egress to `login.microsoftonline.com` anyway (confirmed: a local middleware boot hung on the first BC-dependent request). What *was* verified instead:
  - Booted `rgmc-bc-api` locally (fresh venv) and fetched its live OpenAPI spec — confirmed every new route (`pull-out-headers`/`-lines` full CRUD, `transfer-lines` PATCH, `transfer-receipt-requests` POST) is registered with the correct HTTP methods, no import/wiring errors.
  - `vue-tsc --noEmit` clean and `npm run dev` boots across the whole combined Phase 4 output.
  - Real E2E (login → browse → receive → pull out → histories) needs: the assigned idRange published to BC, and real BC credentials in `.env` — do this once both land.
- `useNetworkStatus` ported (`src/composables/useNetworkStatus.ts`) and wired into `App.vue` as an offline/online toast.
- Empty/loading/error states were already present per-screen from Phase 4; verified present on all list/detail screens (Transfer Orders, Receive Items, Pull Out, both History screens, Pull Out Review).
- Partial-receipt validation added to Receive Items: rejects a negative/non-numeric received qty, and rejects a quantity mismatch left at Discrepancy "None" (forces the operator to classify it — PRODUCT.md's "operator trust through status clarity").
- Assert-level self-checks: `ScanModal.vue`'s state→hint map is now `satisfies Record<Status, string>` (compile-time exhaustive — a new scan state without a hint fails the build); `pullOut.store.ts`'s `submit()` rejects any draft line whose `amount` no longer equals `quantity × unitPrice` before it reaches BC; the discrepancy→chip mapping in TOHistoryPage/POHistoryPage already used a defensive `switch`/`default`, verified safe as-is.

## Phase 6 — Deployment & docs — ✅ done
- Dockerfile/nginx/docker-entrypoint.sh (2-stage node→nginx, `envsubst` at container start) carried over from Phase 3 scaffold, verified: `npm run build` succeeds cleanly (`vue-tsc` + `vite build`, `dist/` output confirmed) — no Docker engine available in this environment to run an actual `docker build`, but the Dockerfile mirrors the consignment app's proven working pattern exactly.
- Fixed a small drift: the PWA manifest's `theme_color`/`background_color` in `vite.config.ts` still had the scaffold's first-pass hex (`#0f1823`) instead of the finalized `DESIGN.md` Dock Navy token (`#10202e`).
- `.env.example` already present from Phase 3.
- `README.md` generated via the `erar-readme` skill (396 lines) — full tech stack, features, routes, project structure, env vars, API endpoint table with payload shapes, caching strategy, auth flow, two end-to-end data-flow diagrams, and the `DESIGN.md` token summary.
- Deploying this as its own Cloud Run service (alongside, not replacing, `rgmc-consignment-webapp`'s) is an operational step for whoever runs `gcloud run deploy` — nothing in the repo needs a code change for that, it's just a `--service` name choice at deploy time.

---

## Suggested build order
AL (Phase 1) is the long pole because of the ID-range blocker — kick that off first (Phase 0) while scaffolding the frontend shell (Phase 3) and login screen (reuses 100% existing endpoints) in parallel. Receive Items / Pull Out screens come online as soon as the middleware (Phase 2) endpoints exist.
