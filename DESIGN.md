---
name: TO/PO Web App
description: Industrial warehouse operations terminal for BC-backed Transfer Order receiving and Pull Out requests
colors:
  dock-navy: "#10202E"
  dock-navy-shade: "#0A161F"
  dock-navy-tint: "#1C3040"
  signal-teal: "#1C8C86"
  signal-teal-tint: "#259E97"
  signal-teal-shade: "#156F6A"
  signal-teal-pale: "#D9EEEC"
  surface-light: "#F4F6F8"
  surface-light-raised: "#FCFDFE"
  border-light: "#D8DEE4"
  text-light-primary: "#16222C"
  text-light-muted: "#5B6B78"
  surface-dark: "#0C1620"
  surface-dark-raised: "#152430"
  border-dark: "#24333F"
  text-dark-primary: "#E7EDF2"
  text-dark-muted: "#8CA0AF"
  status-pending: "#3E7CB1"
  status-pending-pale: "#E3EEF7"
  status-shortage: "#C77F1B"
  status-shortage-pale: "#F6E9D4"
  status-overage: "#7B5FC2"
  status-overage-pale: "#EAE3F7"
  status-damage: "#C13B3B"
  status-damage-pale: "#F6DEDE"
  status-success: "#2F9E58"
  status-success-pale: "#DFF0E5"
typography:
  display:
    fontFamily: "IBM Plex Sans, -apple-system, Segoe UI, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "normal"
  headline:
    fontFamily: "IBM Plex Sans, -apple-system, Segoe UI, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "normal"
  title:
    fontFamily: "IBM Plex Sans, -apple-system, Segoe UI, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "normal"
  body:
    fontFamily: "IBM Plex Sans, -apple-system, Segoe UI, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "normal"
  label:
    fontFamily: "IBM Plex Sans, -apple-system, Segoe UI, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 500
    lineHeight: 1.3
    letterSpacing: "0.02em"
  data:
    fontFamily: "IBM Plex Mono, SFMono-Regular, Consolas, monospace"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: "normal"
rounded:
  sm: "4px"
  md: "6px"
  lg: "8px"
  chip: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
  xxl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.signal-teal}"
    textColor: "{colors.dock-navy-shade}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "10px 20px"
  button-primary-hover:
    backgroundColor: "{colors.signal-teal-tint}"
    textColor: "{colors.dock-navy-shade}"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.dock-navy}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "10px 20px"
  input-default:
    backgroundColor: "{colors.surface-light-raised}"
    textColor: "{colors.text-light-primary}"
    typography: "{typography.body}"
    rounded: "{rounded.sm}"
    padding: "10px 12px"
  list-item:
    backgroundColor: "{colors.surface-light-raised}"
    textColor: "{colors.text-light-primary}"
    typography: "{typography.body}"
    rounded: "0px"
    padding: "12px 16px"
  status-chip-pending:
    backgroundColor: "{colors.status-pending-pale}"
    textColor: "{colors.status-pending}"
    typography: "{typography.label}"
    rounded: "{rounded.chip}"
    padding: "4px 10px"
  status-chip-shortage:
    backgroundColor: "{colors.status-shortage-pale}"
    textColor: "{colors.status-shortage}"
    typography: "{typography.label}"
    rounded: "{rounded.chip}"
    padding: "4px 10px"
  status-chip-overage:
    backgroundColor: "{colors.status-overage-pale}"
    textColor: "{colors.status-overage}"
    typography: "{typography.label}"
    rounded: "{rounded.chip}"
    padding: "4px 10px"
  status-chip-damage:
    backgroundColor: "{colors.status-damage-pale}"
    textColor: "{colors.status-damage}"
    typography: "{typography.label}"
    rounded: "{rounded.chip}"
    padding: "4px 10px"
  status-chip-completed:
    backgroundColor: "{colors.status-success-pale}"
    textColor: "{colors.status-success}"
    typography: "{typography.label}"
    rounded: "{rounded.chip}"
    padding: "4px 10px"
---

# Design System: TO/PO Web App

## 1. Overview

**Creative North Star: "The Tactical Slate Terminal"**

This system extends the project's own Stitch reference ("Tactical Slate Inventory") into a working product language: a dock terminal, not a dashboard. The identity lives in the chrome — a deep, tinted navy that reads the same whether it's rendered at 6am under dock floodlights or at 2pm on an office monitor — while the content underneath it stays quiet and dense, because the job being done (counting, confirming, flagging) needs the interface to disappear, not perform. Teal is the single signal color: it marks the one thing worth touching (a primary action, a selected row, a live state), never decoration.

This system explicitly rejects the gradient hero-metric tile, the identical icon+heading card grid, and glassmorphism — the generic SaaS-dashboard vocabulary named in PRODUCT.md's anti-references — and it is not a reskin of `rgmc-consignment-webapp`'s warm, consumer-facing gold. It is also not neutral-everywhere Restrained: the chrome is allowed to be Committed because it's the one place identity belongs; the data underneath stays Restrained because that's where trust and speed live.

**Key Characteristics:**
- Committed navy+teal chrome (header, nav, login) over a Restrained neutral content layer.
- Dual theme, operator-switched, not OS-driven: light for the office desk, dark for the dock floor.
- A standing, mandatory semantic vocabulary for document/discrepancy state — five named colors, each always paired with an icon.
- Flat, bordered list rows for data; cards reserved for genuine groupings (review summaries), never nested.
- One accent family (signal teal) carrying primary actions and selection state only.

## 2. Colors

The palette is a single committed hue pair (navy + teal) for identity, a tinted navy-gray neutral scale for content (never pure black or white), and a five-color semantic set that is non-negotiable for status communication.

### Primary
- **Dock Navy** (`#10202E`): the chrome color — header bars, side nav, the login screen's hero panel, and the entire background of the dark/dock theme. This is where the Committed strategy lives; it can cover 30–60% of the viewport in dark mode.
- **Signal Teal** (`#1C8C86`): the only accent. Primary buttons, the active nav item, the current selection, a live/in-progress state. Never a background fill for content, never decorative.

### Secondary
- **Dock Navy Shade** (`#0A161F`): pressed/active states of navy chrome; also the text color placed on top of Signal Teal (a mid-tone teal reads better with a near-black navy label than with white).
- **Signal Teal Tint** (`#259E97`) / **Signal Teal Shade** (`#156F6A`): hover and pressed states of the one accent.

### Neutral
- **Surface Light** (`#F4F6F8`) / **Surface Light Raised** (`#FCFDFE`): the office-theme page background and raised rows/panels. Two steps apart, not identical, so flat list rows read as a layer without a shadow.
- **Border Light** (`#D8DEE4`), **Text Light Primary** (`#16222C`), **Text Light Muted** (`#5B6B78`).
- **Surface Dark** (`#0C1620`) / **Surface Dark Raised** (`#152430`): the dock-theme equivalents.
- **Border Dark** (`#24333F`), **Text Dark Primary** (`#E7EDF2`), **Text Dark Muted** (`#8CA0AF`).

### Semantic status (mandatory, five colors)
- **Pending Blue** (`#3E7CB1`): Open / Submitted.
- **Shortage Amber** (`#C77F1B`): received less than expected.
- **Overage Violet** (`#7B5FC2`): received more than expected — deliberately a different hue family from Shortage, not just a different shade, so it reads correctly under protanopia/deuteranopia.
- **Damage Red** (`#C13B3B`): damaged or wrong item.
- **Completed Green** (`#2F9E58`): posted / completed.

Each has a `-pale` tint (`status-pending-pale` etc.) for chip backgrounds, with the saturated value as the chip's text/icon color.

### Named Rules
**The No Pure Ink Rule.** Never `#000000` or `#ffffff`. Every neutral in this system is tinted toward the navy hue (chroma 0.01–0.02 even at the extremes) — this is why "Surface Light Raised" is `#FCFDFE`, not white, and "Text Dark Primary" is `#E7EDF2`, not white.

**The Chrome-Carries-Identity Rule.** Navy and teal are Committed in chrome (headers, nav, login hero) and Restrained everywhere else. A list screen's content area should never need more than Surface + one teal accent to do its job.

**The Icon-Paired Status Rule.** None of the five semantic colors may be the only signal for a state. Every status chip and every discrepancy indicator pairs its color with a distinct icon shape and a text label — required by PRODUCT.md, non-negotiable, test it by converting any status chip to grayscale and confirming it's still unambiguous.

## 3. Typography

**Body Font:** IBM Plex Sans (with system-ui fallback)
**Label/Mono Font:** IBM Plex Mono (for document numbers, SKUs, quantities, timestamps)

**Character:** A single technical, utilitarian sans carries headings through labels — no display/body pairing, per product-register convention. Plex Mono is reserved for anything that is actually data (a quantity, a reference number), giving those values tabular alignment and a terminal feel without introducing a second, mismatched brand voice.

### Hierarchy
- **Display** (600, 1.5rem, 1.2 line-height): screen titles only (e.g. "Transfer Orders").
- **Headline** (600, 1.25rem, 1.25): section headers within a screen.
- **Title** (600, 1.0625rem, 1.3): list-group headers (e.g. a customer/date grouping in history).
- **Body** (400, 0.9375rem, 1.5): all prose, labels, and form text; comfortably denser than a brand surface.
- **Label** (500, 0.8125rem, 1.3, +0.02em tracking): field labels, chip text, eyebrows.
- **Data/Mono** (500, 0.875rem, 1.4, tabular-nums): external document numbers, item codes, quantities, timestamps — anywhere a human cross-checks a number against a physical label or a scanner readout.

### Named Rules
**The Tighter Scale Rule.** Step ratio stays in the 1.15–1.18 range, not the wider ≥1.25 used on brand surfaces — this is a dense operational tool with more type elements on screen at once than a marketing page, and exaggerated contrast between steps reads as noise, not hierarchy.

## 4. Elevation

Flat by default, tonal layering instead of shadow for most depth. The distinction between `surface` and `surface-raised` (two tinted steps, not one) is what tells a list row apart from the page behind it — no shadow needed. A single soft shadow is reserved for things that genuinely float above the page: a modal, a toast, the scan overlay's confirm panel.

### Shadow Vocabulary
- **Overlay** (`box-shadow: 0 8px 24px rgba(10, 22, 31, 0.24)`): modals, the scan-confirm panel, toasts. Not used on cards, list items, or buttons.

### Named Rules
**The Flat-By-Default Rule.** If you reached for a shadow and the element isn't a modal, toast, or scan overlay, use a border and a surface-step instead.

## 5. Components

### Buttons
- **Shape:** 6px radius (`rounded.md`) — small and confident, not pill-shaped. Pill shape is reserved exclusively for status chips, so the two affordances are never visually confused.
- **Primary:** Signal Teal background, Dock Navy Shade text (`#0A161F`, not white — verified contrast against the mid-tone teal), `10px 20px` padding, Label typography.
- **Hover:** background shifts to Signal Teal Tint; no transform/scale, no shadow pop — a flat color shift only, 150ms ease-out.
- **Secondary / Ghost:** transparent background, Dock Navy text, 1px Dock Navy Tint border (border isn't a frontmatter prop; see sidecar). Used for every non-primary action — "View Items", "Add Items", cancel.

### Status Chips
- **Style:** pill-radius (999px), pale-tint background, saturated text/icon color, Label typography, `4px 10px` padding.
- **State:** five fixed variants (pending, shortage, overage, damage, completed) — never a sixth ad hoc color. Each chip always renders with its paired icon glyph before the text, per the Icon-Paired Status Rule.

### List Items (not Cards)
- **Shape:** no radius, full-width row, 1px bottom border in `border-light`/`border-dark`.
- **Background:** `surface-light-raised` / `surface-dark-raised`, one tonal step above the page.
- **Padding:** `12px 16px`.
- **Use for:** Transfer Orders list, TO/PO History, Pull Out line tables. This is the default data-display pattern for the whole app.

### Cards (exception, not default)
- **Use only for:** the Pull Out Review & Submit summary, and the Receive Items screen's header block — places that are a genuine standalone grouping, never nested inside another card, never used for an ordinary list row.
- **Shape:** 8px radius (`rounded.lg`), 1px border, no shadow (tonal background step carries the separation).

### Inputs / Fields
- **Style:** `surface-light-raised` background, 1px `border-light`, 4px radius (`rounded.sm`), `10px 12px` padding.
- **Focus:** border shifts to Signal Teal, 2px, no glow/ring.
- **Error:** border shifts to Damage Red; error text below the field in Label typography, Damage Red.

### Navigation
- **Style:** Dock Navy background (both themes — chrome doesn't flip with content theme, it's always the Committed identity color), Label typography, uppercase-free (sentence case). Active item underlined/filled in Signal Teal, inactive items in Text Dark Muted.
- **Current state (as implemented):** a single header-only chrome bar with the four Home actions as a stacked list, identical at every viewport width — there is no separate desktop/tablet top-bar variant yet, and no breakpoint-aware nav component exists in the codebase. No hidden hamburger for a 4-item menu, by design.
- **Open item:** a real desktop treatment (wider-screen use of the chrome, and/or more nav density for the back-office reviewer persona) has not been designed or built. Don't assume one exists elsewhere in the app; treat it as unaddressed until a future pass defines and implements it.

## 6. Do's and Don'ts

### Do:
- **Do** keep the chrome (header/nav/login hero) Committed in navy+teal, and every content/data surface Restrained to neutral + teal-as-accent-only — per the Chrome-Carries-Identity Rule.
- **Do** pair every one of the five semantic status colors with a distinct icon and label — color is never the only signal.
- **Do** use flat bordered list rows for Transfer Orders, History, and Pull Out line tables; reserve cards for the Pull Out Review summary and the Receive Items header block only.
- **Do** use IBM Plex Mono for document numbers, item codes, quantities, and timestamps so operators can cross-check against a physical label or scanner readout.
- **Do** tint every neutral toward the navy hue; the darkest text and lightest surface are never pure black or white.

### Don't:
- **Don't** build gradient hero-metric tiles, identical icon+heading card grids, or glassmorphism — PRODUCT.md's named anti-references, repeated here verbatim.
- **Don't** reskin this as `rgmc-consignment-webapp`'s warm gold theme — this is a distinct, more utilitarian sibling, same Ionic Vue shell, different identity.
- **Don't** use `border-left`/`border-right` accent stripes on list items or chips as a status signal — use the full pill-chip + icon pattern instead.
- **Don't** use a sixth ad hoc status color outside the five defined here.
- **Don't** nest a card inside a card, or wrap a list in a card that's already on a bordered surface.
- **Don't** add decorative motion (bounce, elastic, orchestrated page-load sequences) — motion here conveys state changes only, 150–250ms ease-out, nothing else.
- **Don't** use `#000000` or `#ffffff` anywhere — every neutral in this system is tinted.
