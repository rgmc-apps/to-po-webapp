# Product

## Register

product

## Users

Warehouse/dock operators and inventory staff across RGMC Group companies, receiving Transfer Orders and creating Pull Out requests against Microsoft Dynamics 365 Business Central. Used in two contexts by the same people: on a handheld/tablet at the loading dock (sometimes gloved, variable/dim lighting) and at a desk in a bright back-office reviewing history and discrepancies. The job: scan/confirm received quantities, flag discrepancies, and pull stock for transfer — fast, repeatable, low-error-tolerance tasks done under time pressure.

## Product Purpose

An operational companion to BC's Transfer Order / Pull Out documents — lets floor staff receive transfers and request pull-outs without touching BC's own client, syncing through the shared `rgmc-bc-api` middleware (same backend family as `rgmc-consignment-webapp`). Success looks like: fewer receiving errors, faster dock turnaround, and accurate, trustworthy discrepancy records that ops can act on.

## Brand Personality

Industrial, utilitarian, precise, no-nonsense. Reference: the project's own "Tactical Slate Inventory" Stitch design direction, with its navy/teal chrome recolored to a dark forest-green/signal-green pair sourced from the RGMC logo — terminal-like density, nothing decorative. Not SaaS-cheerful, not consumer-warm.

## Anti-references

- Generic SaaS dashboard tropes: gradient hero-metric tiles, identical icon+heading card grids, glassmorphism, side-stripe accent cards.
- Not a reskin of `rgmc-consignment-webapp`'s warm gold, consumer-facing theme — this is a distinct, more utilitarian sibling tool, same component family (Ionic Vue) but its own visual identity.

## Design Principles

1. Speed over polish — every screen supports fast, interruption-tolerant data entry (scan, confirm, submit) under time pressure.
2. Legible under duress — must read correctly in dim dock lighting and bright office light alike, at high information density, at a glance.
3. No decorative ambiguity — industrial reliability feel; nothing ornamental that doesn't carry information.
4. Operator trust through status clarity — discrepancy/status states are unmistakable (icon + text always paired with color, never color alone).
5. Shares the Ionic Vue shell conventions of sibling RGMC tools, but establishes its own "Tactical Slate" identity rather than inheriting the consignment app's palette.

## Accessibility & Inclusion

Dual theme (light for office, dark for dock) that the operator switches explicitly — not purely OS-preference-driven, since the same person moves between both contexts in one shift. Large tap targets for gloved/handheld use. Status and discrepancy states never rely on color alone. Respect `prefers-reduced-motion`.
