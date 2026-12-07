---
target: all 9 screens + 2 modals (to-po-webapp)
total_score: 28
p0_count: 1
p1_count: 3
p2_count: 1
timestamp: 2026-12-07T10-22-57Z
slug: src-views-all-screens
---
#### Design Health Score

| # | Heuristic | Score | Key Issue |
|---|-----------|-------|-----------|
| 1 | Visibility of System Status | 3 | ScanModal's "Starting camera…" and item-lookup have no timeout/retry if they hang indefinitely |
| 2 | Match System / Real World | 4 | Mono font for doc/SKU/qty, correct BC terminology throughout |
| 3 | User Control and Freedom | 3 | Back/cancel everywhere, but TransferOrdersPage's row "Submit" posts a real BC receipt with zero confirmation |
| 4 | Consistency and Standards | 2 | Two parallel list patterns (custom divs vs IonList/IonItem); documented desktop nav behavior doesn't exist in code |
| 5 | Error Prevention | 3 | ReceiveItemsPage's validateReceipt() correctly blocks a qty/discrepancy mismatch |
| 6 | Recognition Rather Than Recall | 3 | Row-level info is scannable, but "quick discrepancy" vs "View Items" creates path ambiguity |
| 7 | Flexibility and Efficiency | 3 | Quick-submit shortcut + scan/manual dual entry are genuine power-user paths |
| 8 | Aesthetic and Minimalist Design | 3 | Restrained, flat, on-brand; undercut by broken group-header fallback text |
| 9 | Error Recovery | 3 | Toasts/inline errors are specific and plain-language |
| 10 | Help and Documentation | 1 | Zero onboarding, tooltips, legend, or help affordance anywhere |
| **Total** | | **28/40** | **Solid, functional, on-brand — held back by one real navigation bug and an unbuilt desktop layer** |

#### Anti-Patterns Verdict

**LLM assessment**: Largely clean. No gradient hero tiles, no glassmorphism, no identical icon+heading card grids, no side-stripe accents anywhere in the 9 screens + 2 modals. Status chips correctly pair icon+text+color everywhere they appear. The one real DESIGN.md violation found is that the documented desktop nav behavior ("top bar on desktop/tablet, collapses to header-only + list on phone") does not exist in code at all — there is no nav component in `src/components`, and exactly one `@media` rule exists in the entire app (`variables.css:241`, a 599px content-width cap). This is a documented-but-never-built feature, not sloppy visual execution.

**Deterministic scan**: Unavailable. `detect.mjs` failed with "bundled detector not found" (exit code 1) against both `src/views` and `src/components` — the actual detector module (`detect-antipatterns.mjs`) is missing from this `impeccable` skill install at both of its candidate paths. The same root cause 404'd the in-page browser detector when injection was attempted on `/app/transfer-orders`. This is a tooling/install gap, not a finding about the app — worth getting the skill reinstalled before the next critique if rule-based findings are wanted.

**Visual overlays**: Not available — injection preflight succeeded (mutable script injection confirmed working) but the detector bundle itself 404'd, so no overlay could render. No user-visible overlay exists in any browser tab from this run.

#### Overall Impression

The app is honest and on-brand: flat list rows, disciplined five-color status vocabulary, no SaaS-dashboard clichés, submit-moment toasts that name the real posted BC document number. But it fails the user's explicit desktop bar outright — every one of the 9 screens is a single mobile-width layout, width-capped and centered, with no breakpoint-aware treatment anywhere in the codebase, despite DESIGN.md asserting one exists. Layered on top is one real, convergent bug (confirmed independently by both a code read and live behavioral testing): a router/auth-hydration race that silently bounces an authenticated operator back to Home on any hard reload or direct deep link, discarding their place mid-task.

#### What's Working

- **Status-chip discipline**: the five-color semantic vocabulary (pending/shortage/overage/damage/completed) is followed correctly everywhere it appears (TOHistoryPage, POHistoryPage, TransferOrdersPage) — icon, text, and color always paired, never color alone.
- **Submit-moment trust signaling**: ReceiveItemsPage's and PullOutReviewPage's toasts name the actual posted BC document number (receipt no. / PO no.) and redirect to history — concrete, checkable proof of a real transaction at the two highest-stakes interactions in the app.
- **Inline error prevention**: ReceiveItemsPage's `validateReceipt()` rejects a quantity mismatch left at discrepancy "None" — a genuinely good guard matching PRODUCT.md's "trustworthy discrepancy records" goal.

#### Priority Issues

**[P0] Hard reload / deep link silently discards the operator's place**
Why it matters: `main.ts`'s router guard resolves before `authStore.loadFromStorage()` finishes, so any hard reload or direct URL nav to `/app/*` bounces through `/splash` and lands on Home — confirmed two ways: by reading the code (guard races the store hydration) and live in the browser (direct nav to `/app/transfer-orders`, the receive route, and `/app/pull-out` all redirected to `/app/home` with zero console error). An operator who loses signal mid-Receive-Items and reloads loses their place with no warning.
Fix: await `loadFromStorage()` before the router's first guard resolution, or gate navigation on an explicit "store hydrated" flag.
Suggested command: impeccable harden

**[P1] No real desktop layout exists anywhere**
Why it matters: confirmed live at 1920x863 on all 9 screens — content sits in a single centered column (~420-560px) with large empty gutters on both sides; confirmed in source by an exhaustive grep (one @media rule in the whole app, zero IonGrid/IonRow/IonCol usage, no nav component). This directly contradicts DESIGN.md's own documented desktop nav-collapse behavior and gives the named back-office-reviewer persona (explicitly on a wide monitor in PRODUCT.md) zero benefit from screen space on History/Transfer Orders — no extra density, columns, or filters versus the dock tablet.
Fix: either build the nav chrome breakpoint DESIGN.md already specifies, or correct the doc to stop asserting it; separately, give List/History screens genuine desktop-width use (columns, side filters, density) rather than a mobile layout capped and centered.
Suggested command: impeccable adapt

**[P1] TOHistoryPage group headers break on missing/invalid data**
Why it matters: when a date value is invalid/falsy it renders the literal text "— Jan 1, 1" (an unguarded new Date() fed bad input); separately, when a store code can't be matched it renders a bare leading em-dash with no name ("— Sep 8, 2026"). Both directly undermine PRODUCT.md's stated goal of "accurate, trustworthy discrepancy records" — a reviewer can't tell which store or date a group belongs to.
Fix: guard the date formatter against invalid input, and fall back to the raw location code instead of an empty string when the store lookup misses. Check POHistoryPage for the same grouping helper.
Suggested command: impeccable harden

**[P1] Highest-frequency dock screen has the smallest targets and the least confirmation**
Why it matters: TransferOrdersPage's row controls (discrepancy select, View Items, Submit) use size="small", directly contradicting PRODUCT.md's "large tap targets for gloved/handheld use" — and this is the single fastest, most-repeated screen in the whole app. Worse, its row-level "Submit" posts a real, irreversible BC transfer receipt in one tap with no confirmation step at all, unlike Pull Out's deliberate Review & Submit screen for the same class of action.
Fix: bump control sizing to default/large on this screen specifically, and add a lightweight confirm (sheet/alert) before quickSubmit().
Suggested command: impeccable adapt

**[P2] Indefinite hangs with no fallback, plus a stray unstyled artifact**
Why it matters: ScanModal's camera start and the manual item-lookup both hang indefinitely with no timeout, retry, or error affordance if the backend/camera never responds — the operator has no way to know whether to keep waiting or back out. Separately, PullOutPage's "Add Item" search modal renders a blank, hard-edged ~464x8px empty bar directly below the search input with no text or "no results" message — looks like an unresolved skeleton/placeholder row.
Fix: add a timeout + retry/cancel affordance to both async states; remove or properly empty-state the stray placeholder element in the item-search modal.
Suggested command: impeccable harden

#### Persona Red Flags

**Rushed dock worker, gloved, dim light**: the app defaults to the *light* theme on first login, not dark — they must find and tap the header's moon icon before dock conditions are legible. Combined with the P1 small-touch-target finding, the single fastest, most-repeated screen (TransferOrdersPage) is also the least glove-friendly one in the app.

**Back-office reviewer cross-checking discrepancies on a wide monitor**: gets a mobile-width column centered in a sea of gray (P1 desktop finding) instead of any extra density their screen could support, and the P1 blank-store-header bug means some entries in exactly the history view they rely on are literally unattributable to a store at a glance — defeating the review workflow's purpose.

**First-day operator**: there is no help affordance, legend, or tooltip anywhere in the app. The five status-color meanings, the "quick discrepancy" vs. "View Items" distinction on Transfer Orders, and what "Add via Scanning" vs. "Add Items" means on Pull Out must all be learned by trial with zero in-app guidance (Help & Documentation scored 1/4 above).

#### Minor Observations

- Two structurally different list implementations coexist (custom bordered divs vs. native IonList/IonItem) for what DESIGN.md calls the one default data-display pattern — a maintainability inconsistency, low visible impact since both use matching tokens.
- ScanModal.vue:204 reuses the --app-status-pending-pale status token as plain muted-label text color — semantically confused token use, not a visible bug.
- LoginPage's password field rendered as a solid gray block partially covering the floating label during browser testing — could not be confirmed as an app bug vs. a Chrome autofill/strong-password-suggestion artifact specific to the automated browser session; worth a manual recheck on a real device.
- PullOut's item-search empty state ("No items found.") and Transfer Orders' empty/error states are plain but clear and on-brand.
- ScanModal's manual-entry fallback correctly stays visible even during "Starting camera…" — a good inescapable-state design choice.

#### Questions to Consider

- If "speed over polish" is principle #1, why does the fastest, highest-frequency screen (TransferOrdersPage) use the smallest touch targets in the entire app?
- DESIGN.md asserts a desktop nav behavior that was never built — was the spec written ahead of implementation, and what else in the doc might be aspirational rather than real?
- Is a one-tap, no-confirmation "Submit" on TransferOrdersPage intentional (speed) or an oversight (risk), given Pull Out treats the same class of action as review-worthy?
