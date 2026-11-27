<div align="center">
  <img src="public/static/icon.svg" width="72" height="72" alt="TO/PO Web App" />

  # <span style="color: #10202E">TO/PO Web App</span>

  <p style="color: #666">A warehouse-floor terminal for Business Central Transfer Order receiving and Pull Out requests.</p>

  [![Vue 3](https://img.shields.io/badge/Vue-3.4-42b883?logo=vue.js&logoColor=white)](https://vuejs.org/)
  [![Ionic Vue](https://img.shields.io/badge/Ionic-8.3-3880FF?logo=ionic&logoColor=white)](https://ionicframework.com/vue)
  [![Vite](https://img.shields.io/badge/Vite-5.2-646CFF?logo=vite&logoColor=white)](https://vitejs.org/)
  [![TypeScript](https://img.shields.io/badge/TypeScript-5.4-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
  [![Pinia](https://img.shields.io/badge/Pinia-2.1-FFD859?logo=pinia&logoColor=black)](https://pinia.vuejs.org/)
  [![PWA](https://img.shields.io/badge/PWA-ready-5A0FC8?logo=pwa&logoColor=white)](https://web.dev/progressive-web-apps/)
</div>

---

## <span style="color: #10202E">📑 Table of Contents</span>

- [🔭 Overview](#-overview)
- [🧱 Tech Stack](#-tech-stack)
- [✨ Features](#-features)
- [🗺️ Screens / Routes](#️-screens--routes)
- [📂 Project Structure](#-project-structure)
- [⚙️ Setup & Installation](#️-setup--installation)
- [🔐 Environment Variables](#-environment-variables)
- [▶️ Running the App](#️-running-the-app)
- [📦 Building for Production](#-building-for-production)
- [📱 Mobile Deployment](#-mobile-deployment)
- [🔌 API Endpoints](#-api-endpoints)
- [💾 Data & Caching Strategy](#-data--caching-strategy)
- [🔑 Authentication Flow](#-authentication-flow)
- [🔄 Core Data Flow / Lifecycle](#-core-data-flow--lifecycle)
- [🎨 Brand / Design Tokens](#-brand--design-tokens)
- [📄 License](#-license)

---

## <span style="color: #10202E">🔭 Overview</span>

**TO/PO Web App** is an operational companion to Microsoft Dynamics 365 Business Central's Transfer Order and Pull Out documents, built for RGMC Group's warehouse and dock operators. It lets floor staff **receive incoming Transfer Orders** (with discrepancy tracking) and **create Pull Out requests** (with barcode scanning) without ever touching BC's own client — all data flows through the shared `rgmc-bc-api` middleware, the same backend family that powers `rgmc-consignment-webapp`.

> 💡 This app is a sibling to `rgmc-consignment-webapp` — same Ionic Vue shell and auth/API conventions, but its own visual identity ("Tactical Slate Terminal," see [Brand / Design Tokens](#-brand--design-tokens)) and its own warehouse-ops purpose.

Key design decisions:
- **Mobile-first, PWA-installable** — built for a handheld/tablet at the dock as much as a desk monitor in the office.
- **Dual theme, operator-switched** — light for the office, dark for the dock floor; not tied to OS preference, because the same operator moves between both in one shift.
- **Flat, bordered data rows over cards** — a dense, no-nonsense list pattern for every Transfer Order, history entry, and Pull Out line; cards are reserved for the one genuine summary screen (Pull Out Review).
- **A five-color, icon-paired status vocabulary** — every discrepancy/status state pairs a color with a distinct icon and label, never color alone.
- **Offline-aware, not offline-first** — the app surfaces connectivity loss (see [Data & Caching Strategy](#-data--caching-strategy)) but writes (receiving, pull-out submission) require a live connection.

---

## <span style="color: #10202E">🧱 Tech Stack</span>

| Layer | Technology | Version |
|---|---|---|
| Framework | Vue 3 (Composition API, `<script setup>`) | ^3.4.21 |
| UI Kit | Ionic Vue + Ionic Vue Router | ^8.3.0 |
| Build tool | Vite | ^5.2.8 |
| Language | TypeScript (strict) | ^5.4.5 |
| State management | Pinia (setup-store style) | ^2.1.7 |
| HTTP client | Axios | ^1.7.2 |
| Routing | vue-router (via `@ionic/vue-router`) | ^4.3.3 |
| Password hashing | bcryptjs (lazy-loaded) | ^3.0.3 |
| Icons | ionicons | ^7.4.0 |
| PWA | vite-plugin-pwa (Workbox) | ^1.3.0 |
| Type-checking | vue-tsc | ^2.0.11 |
| Backend (external) | Python / FastAPI (`rgmc-bc-api`) | — |
| ERP | Microsoft Dynamics 365 Business Central | — |
| Deployment | Docker (2-stage) → nginx → Google Cloud Run | — |

---

## <span style="color: #10202E">✨ Features</span>

### <span style="color: #2a9d8f">🔐 Authentication</span>
- Company + Brand selection, scoped to every subsequent API call.
- Credential check against Business Central Contacts (`username`/`passwordHash` custom fields) — not an Azure AD identity.
- Legacy plaintext-password upgrade to bcrypt on first successful login.
- Forced password setup on first login or when the contact still has BC's seeded default password.
- Brand-access gating per contact (fails open if the brand-tags check is unreachable, so offline login still works).

### <span style="color: #2a9d8f">📥 Transfer Orders & Receiving</span>
- Filter incoming deliveries by Customer/Store and Receive Date.
- Per-order quick discrepancy flag + one-tap Submit from the list.
- Full Receive Items screen: per-line editable received quantity (defaults to expected), discrepancy type, free-text comment.
- Partial-receipt validation: blocks an invalid quantity and blocks leaving Discrepancy at "None" when quantities don't actually match.
- Submitting releases the Transfer Order if needed and posts a real BC Transfer Receipt via a dedicated receipt-request entity.

### <span style="color: #2a9d8f">📤 Pull Out & Scanning</span>
- Customer/Store, Requested Date, and destination (Transfer To) selection.
- Add items by number/search, or by camera barcode scan (native `BarcodeDetector` Web API, manual-entry fallback).
- Optional bin assignment per line for bin-mandatory locations.
- Review & Submit screen summarizing the draft before it's persisted to Business Central.

### <span style="color: #2a9d8f">🕘 History</span>
- Transfer Order History: posted receipts (with discrepancy/comment) plus still-open orders, grouped by store and date.
- Pull Out History: every Pull Out request grouped by store and date, with a live line-item count and status chip.

### <span style="color: #2a9d8f">🎛️ Theming & Connectivity</span>
- Operator-switchable light/dark theme, persisted in `localStorage`.
- Offline/online toast banner (`useNetworkStatus`) so operators know when writes will fail.
- Installable PWA with offline app-shell caching (Workbox, excludes `/bc/*` from the navigation fallback).

---

## <span style="color: #10202E">🗺️ Screens / Routes</span>

```text
/                                     → redirects to /splash
/splash                               Splash — checks auth state, routes to /login or /app/home
/login                                Login — Company/Brand/Username/Password + first-login password setup
/app                                  → redirects to /app/home
/app/home                             Home — 4 primary actions, user/brand header, theme toggle, logout
/app/transfer-orders                  Transfer Orders — store + date filtered incoming-delivery list
/app/transfer-orders/:id/receive      Receive Items — per-line qty, discrepancy, comment, Submit Receipt
/app/pull-out                         Pull Out — header fields, Add Items / Add via Scanning, line list
/app/pull-out/review                  Pull Out Review & Submit — draft summary, final BC submit
/app/to-history                       Transfer Order History — grouped by store + receive date
/app/po-history                       Pull Out History — grouped by store + requested date
```

The `ScanModal` (camera barcode scanner) and `SetPasswordModal` (first-login/default-password flow) are modal components, not routes — opened from Pull Out and Login respectively.

---

## <span style="color: #10202E">📂 Project Structure</span>

```text
to-po-webapp/
├── public/
│   └── static/icon.svg               # App icon / PWA manifest icon
├── src/
│   ├── components/
│   │   ├── ScanModal.vue             # Camera barcode scanner (BarcodeDetector + manual fallback)
│   │   └── SetPasswordModal.vue      # First-login / default-password reset flow
│   ├── composables/
│   │   └── useNetworkStatus.ts       # online/offline + connection-quality detection
│   ├── router/
│   │   └── index.ts                  # All routes + auth guard (redirect to /splash or /login)
│   ├── services/
│   │   ├── api.service.ts            # Single axios wrapper — every BC API call lives here
│   │   └── storage.service.ts        # localStorage wrapper (auth, company, contact/brand cache)
│   ├── stores/
│   │   ├── auth.store.ts             # Login, password upgrade/setup, brand-access check, session
│   │   ├── transferOrders.store.ts   # Transfer Header/Line state + qty-to-receive updates
│   │   └── pullOut.store.ts          # In-progress Pull Out draft (header + lines) + submit
│   ├── theme/
│   │   └── variables.css             # "Tactical Slate Terminal" design tokens (light + dark)
│   ├── types/
│   │   └── index.ts                  # Every domain model (Company, Brand, Contact, Transfer*, PullOut*, Item, Bin, ItemReference, Store)
│   ├── utils/
│   │   ├── bcrypt.ts                 # Lazy-loaded bcryptjs wrapper (kept out of the main bundle)
│   │   └── format.ts                 # formatCurrency / formatDate helpers
│   ├── views/
│   │   ├── SplashPage.vue
│   │   ├── LoginPage.vue
│   │   ├── HomePage.vue
│   │   ├── TransferOrdersPage.vue
│   │   ├── ReceiveItemsPage.vue
│   │   ├── PullOutPage.vue
│   │   ├── PullOutReviewPage.vue
│   │   ├── TOHistoryPage.vue
│   │   └── POHistoryPage.vue
│   ├── App.vue                       # Root shell — ion-app + offline/online toast watcher
│   ├── main.ts                       # App bootstrap, Ionic CSS imports, router auth guard
│   └── version.ts                    # APP_VERSION constant (build-stamped by vite.config.ts)
├── DESIGN.md                         # Canonical visual design system (tokens, rules, do's/don'ts)
├── PRODUCT.md                        # Strategic product context (users, purpose, principles)
├── EXECUTION_PLAN.md                 # Phase-by-phase build plan across AL / middleware / frontend
├── Dockerfile                        # 2-stage build: node (vite build) → nginx:alpine (serve)
├── nginx.conf                        # Reverse proxy template for /bc, /internal, /tasks
├── docker-entrypoint.sh              # envsubst's $PORT/$VITE_API_BASE_URL into nginx.conf at container start
└── vite.config.ts                    # Dev proxy, PWA manifest, manual chunking, build-id stamping
```

---

## <span style="color: #10202E">⚙️ Setup & Installation</span>

**Prerequisites:** Node.js 20+, npm, access to a deployed `rgmc-bc-api` instance (dev/UAT or production).

```bash
git clone <repo-url> to-po-webapp
cd to-po-webapp
npm install
cp .env.example .env   # then fill in VITE_API_BASE_URL
```

---

## <span style="color: #10202E">🔐 Environment Variables</span>

| Variable | File | Purpose |
|---|---|---|
| `VITE_API_BASE_URL` | `.env` / `.env.production` | Base URL of the `rgmc-bc-api` Cloud Run service. Drives both the Vite dev-server proxy and the nginx proxy at container start (via `docker-entrypoint.sh`'s `envsubst`). |
| `VITE_GATEWAY_URL` | `.env` / `.env.production` | Reserved for bug-report deep links — optional, unused unless that feature is added later. |
| `VITE_TASK_SECRET` | `.env` / `.env.production` | Sent as `X-Task-Secret` on `/internal/*` calls — leave blank unless those endpoints are used. |

> ⚠️ The frontend never calls the BC API's absolute URL directly — every request is a relative `/bc/...` path, proxied by Vite in dev and by nginx in production. Never hardcode `VITE_API_BASE_URL`'s value anywhere else in the code.

---

## <span style="color: #10202E">▶️ Running the App</span>

```bash
npm run dev
```

Starts the Vite dev server on **port 8101** (configured in `vite.config.ts`), proxying `/bc`, `/internal`, and `/tasks` to `VITE_API_BASE_URL`.

```bash
npm run preview
```

Serves the last production build locally for a final check before deploying.

---

## <span style="color: #10202E">📦 Building for Production</span>

```bash
npm run build
```

Runs `vue-tsc` (type-check) then `vite build`. Output goes to **`dist/`**. The build is build-stamped with the current git short SHA + UTC timestamp (`__APP_VERSION__` / `__APP_BUILD__`, see `vite.config.ts`).

**Docker / Cloud Run:**

```bash
docker build -t to-po-webapp .
docker run -p 8080:8080 -e VITE_API_BASE_URL=https://your-bc-api.run.app to-po-webapp
```

The image is a 2-stage build (`node:20-alpine` → `nginx:stable-alpine`). `docker-entrypoint.sh` runs `envsubst` on `nginx.conf.template` at **container start** (not build time), so the same image can be redeployed across environments by changing `VITE_API_BASE_URL` alone — deploy it to Cloud Run as its own service, alongside (not replacing) `rgmc-consignment-webapp`'s existing service.

---

## <span style="color: #10202E">📱 Mobile Deployment</span>

This app does not currently ship a Capacitor/native wrapper — dependencies in `package.json` deliberately exclude `@capacitor/core`/`@capacitor/cli`. It is installable as a **PWA** on both Android and iOS home screens via the manifest configured in `vite.config.ts` (`VitePWA`), with Workbox app-shell caching. If a native wrapper becomes necessary later, `rgmc-consignment-webapp`'s `android-migration-plan.md` documents the proven Capacitor setup to follow.

---

## <span style="color: #10202E">🔌 API Endpoints</span>

All paths are relative (proxied to `rgmc-bc-api`); every call in this app lives in `src/services/api.service.ts`.

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/bc/custom/v2/company-settings` | List companies (filtered to `consignmentAppVisible`) |
| `GET` | `/bc/brands` | List brands for the selected company |
| `GET` | `/bc/custom/v2/contacts` | List Contacts (login credential source) |
| `PATCH` | `/bc/custom/v2/contacts/{id}` | Update a Contact (e.g. bcrypt-upgraded password hash) |
| `GET` | `/bc/custom/contacts/{id}/brand-tags` | Contact's authorized brand tags |
| `GET` | `/bc/custom/v2/stores` | List Stores (the Customer/Store dropdown source) |
| `GET` | `/bc/custom/v2/transfer-headers` | List Transfer Orders (`?filter=transferToCode eq '...' and receiptDate eq ...`) |
| `GET` | `/bc/custom/v2/transfer-headers/{id}/transfer-lines` | List lines for a Transfer Order |
| `PATCH` | `/bc/custom/v2/transfer-lines/{id}` | Set `qtyToReceive` on a line (writable even when Released) |
| `POST` | `/bc/custom/v2/transfer-receipt-requests` | Release + post the Transfer Receipt, stamp discrepancy/comment |
| `GET` | `/bc/custom/v2/transfer-receipt-headers` | List posted Transfer Receipts (TO History source) |
| `GET` | `/bc/custom/v2/pull-out-headers` | List Pull Out requests (`?filter=customerStore eq '...' and requestedDate eq ...`) |
| `POST` | `/bc/custom/v2/pull-out-headers` | Create a Pull Out Header |
| `PATCH` | `/bc/custom/v2/pull-out-headers/{id}` | Update a Pull Out Header |
| `GET` | `/bc/custom/v2/pull-out-lines` | List Pull Out lines (`?filter=documentNo eq '...'`) |
| `POST` | `/bc/custom/v2/pull-out-lines` | Create a Pull Out line |
| `DELETE` | `/bc/custom/v2/pull-out-lines/{id}` | Delete a Pull Out line |
| `GET` | `/bc/custom/v3/item-prices` | Item + active-price search (`?product_no=...&on_date=...`) |
| `GET` | `/bc/custom-connector/bins` | Bin master for bin-mandatory locations (`?filter=locationCode eq '...'`) |
| `GET` | `/bc/custom/v2/item-references` | Barcode → item resolution (`?filter=referenceNo eq '...'`) |

**`POST /bc/custom/v2/transfer-receipt-requests`** body:

```json
{
  "transferOrderNo": "TO-00012",
  "discrepancyType": "Shortage",
  "comment": "2 units short on line 3, dock checked twice."
}
```

**`POST /bc/custom/v2/pull-out-headers`** body:

```json
{
  "no": "PO-1732684800000",
  "customerStore": "Downtown Flagship Store #104",
  "requestedDate": "2026-11-28",
  "transferToCode": "WHC001PCWH",
  "status": "Open",
  "externalReference": "Dock request 44"
}
```

> 📌 `PullOutHeader.no` is generated client-side (`PO-${Date.now()}`) because the underlying BC table has no No. Series configured yet — see `pullOut.store.ts`.

---

## <span style="color: #10202E">💾 Data & Caching Strategy</span>

| Storage | Key | Contents | Refreshed |
|---|---|---|---|
| `localStorage` | `topo_auth` | `{ brand, user, company }` — the active session | On login; cleared on logout |
| `localStorage` | `topo_company` | Selected `Company` | On login; survives logout (pre-fills next login) |
| `localStorage` | `topo_cache_brands` | Cached `Brand[]` | On successful `getBrands()` fetch |
| `localStorage` | `topo_cache_contacts` | Cached `Contact[]` (merge-preserves locally-known `username`/`passwordHash`) | On successful `getContacts()` fetch; used for offline login lookup |
| Workbox precache | — | App shell (JS/CSS/HTML/icons) | On every deploy (`cleanupOutdatedCaches: true`); `/bc/*` is explicitly excluded from the navigation fallback so API calls are never served stale |

There is **no token/JWT session** — authentication state is plain Pinia state rehydrated from `localStorage` on boot (`loadFromStorage()` in `main.ts`), identical to `rgmc-consignment-webapp`'s pattern.

---

## <span style="color: #10202E">🔑 Authentication Flow</span>

1. Operator selects **Company**, then **Brand** (brand list loads once a company is chosen).
2. Operator enters **Username** and **Password**, taps **Login**.
3. The app looks up a matching Contact by `username` (falling back to `displayName`), from cache or a fresh `getContacts()` call.
4. If the matched Contact has **no password hash**, the app forces a **Set Password** flow before login can complete.
5. If the hash is **plain-text legacy** (not bcrypt), it's compared directly; on success the app **silently upgrades it to bcrypt** and PATCHes the new hash back to BC.
6. If the hash **is bcrypt**, it's compared with `bcrypt.compare`; the app also checks whether it matches BC's known seeded default password — if so, **Set Password is forced** even though the password matched.
7. On a valid, non-default password, the app checks the Contact's **brand-tags** against the selected Brand's `itemFamilyCode` (fails open if that check can't be reached, so a flaky connection doesn't block a legitimate login).
8. Session (`brand`, `user`, `company`) is written to `localStorage`; the API client is scoped to the selected company for every subsequent `/bc/` call.
9. The router's `beforeEach` guard redirects unauthenticated requests to `/splash`, and redirects an already-authenticated visit to `/login` straight to `/app/home`.

---

## <span style="color: #10202E">🔄 Core Data Flow / Lifecycle</span>

**Receiving a Transfer Order:**

```text
Transfer Orders screen
  → pick Customer/Store + Receive Date
  → GET /bc/custom/v2/transfer-headers?filter=transferToCode eq '...' and receiptDate eq ...
  → tap "View Items"
Receive Items screen
  → GET .../transfer-headers/{id}/transfer-lines
  → operator edits "Received" per line (defaults to expected quantity)
  → operator sets Discrepancy type + Comment
  → tap "Submit Receipt"
      → PATCH /bc/custom/v2/transfer-lines/{id}   (for every changed line — sets qtyToReceive)
      → POST  /bc/custom/v2/transfer-receipt-requests
            → AL: release the Transfer Order if needed
            → AL: run the standard BC transfer-receipt posting codeunit
            → AL: stamp discrepancyType + comment onto the resulting Transfer Receipt Header
            → returns { receiptNo }
  → toast confirmation, navigate back to Transfer Orders
```

**Creating a Pull Out:**

```text
Pull Out screen
  → set Customer/Store, Requested Date, Transfer To
  → "Add Items" (search by number) or "Add via Scanning" (camera barcode)
      → resolved item + quantity (+ optional bin) → appended to the in-memory draft (pullOut.store.ts)
  → tap "Submit" → navigates to Review
Pull Out Review & Submit screen
  → read-only summary card of every draft line
  → tap final "Submit"
      → self-check: every line's amount still equals quantity × unitPrice
      → POST /bc/custom/v2/pull-out-headers   (client-generated document no.)
      → POST /bc/custom/v2/pull-out-lines      (once per draft line)
  → draft cleared, confirmation shown
```

---

## <span style="color: #10202E">🎨 Brand / Design Tokens</span>

Full rationale lives in [`DESIGN.md`](./DESIGN.md) ("The Tactical Slate Terminal"). Summary:

| Token | Hex | Role |
|---|---|---|
| Dock Navy | `#10202E` | Chrome — header, nav, login hero, dark-theme base |
| Signal Teal | `#1C8C86` | The one accent — primary actions, selection, live state |
| Surface (light) | `#F4F6F8` / `#FCFDFE` | Office-theme page background / raised rows |
| Surface (dark) | `#0C1620` / `#152430` | Dock-theme page background / raised rows |
| Pending Blue | `#3E7CB1` | Status: Open / Submitted |
| Shortage Amber | `#C77F1B` | Status: received less than expected |
| Overage Violet | `#7B5FC2` | Status: received more than expected |
| Damage Red | `#C13B3B` | Status: damaged or wrong item |
| Completed Green | `#2F9E58` | Status: posted / completed |

**Typography:** IBM Plex Sans (UI text), IBM Plex Mono (document numbers, SKUs, quantities, timestamps — anything cross-checked against a physical label).

**Radii:** 4px (inputs), 6px (buttons), 8px (the one card use), 999px (status chips only — never buttons).

> ⚠️ **Never** `#000000` or `#ffffff` anywhere in this codebase — every neutral is intentionally tinted toward the navy hue ("The No Pure Ink Rule," `DESIGN.md`).

---

## <span style="color: #10202E">📄 License</span>

Private and proprietary to RGMC Group. Not licensed for external use or redistribution.
