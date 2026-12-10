---
version: alpha
name: Luminal Factory ERP
description: A compact, Vietnamese-first interface for internal operations.
colors:
  canvas: "#020617"
  surface: "#0F172A"
  text: "#E2E8F0"
  textMuted: "#94A3B8"
  primary: "#2563EB"
  actionHover: "#1D4ED8"
  actionText: "#FFFFFF"
  outline: "#64748B"
  outline-variant: "#1E293B"
  primary-bright: "#60A5FA"
typography:
  body:
    fontFamily: "ui-sans-serif, system-ui, sans-serif"
rounded:
  detail: "0.25rem"
  control: "0.5rem"
  surface: "0.75rem"
  pill: "999px"
spacing:
  pageInset: "1rem"
components:
  adminShell:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.text}"
    typography: "{typography.body}"
  sidebarLabel:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.textMuted}"
  field:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.text}"
    rounded: "{rounded.control}"
  primaryAction:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.actionText}"
    rounded: "{rounded.control}"
  primaryActionHover:
    backgroundColor: "{colors.actionHover}"
    textColor: "{colors.actionText}"
    rounded: "{rounded.control}"
  tableShell:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.surface}"
  statusBadge:
    rounded: "{rounded.pill}"
---

## Overview

Help staff complete a task and help operators scan comparable records quickly.
Use a compact dark shell with stable page, toolbar, table, and editor patterns.
Every screen should make the current context, status, and next action clear in
Vietnamese.

`app/globals.css` and the existing ERP components supply the live styles. This
document records the approved visual subset. The
[ERP UI rules](.agents/skills/luminal-erp/references/ui-rules.md) govern workflows,
language, responsive behavior, and editor interactions. Sync the token record
when the corresponding live value changes.

## Colors

Use navy for the canvas and slate for working surfaces. Reserve
`--admin-action` for the main action. Use `--admin-focus` (`primary-bright`)
for keyboard focus, `--admin-control-border` (`outline`) for field and
secondary-control boundaries and `--admin-surface-border`
(`outline-variant`) for quiet surface edges. Use the Luminal rim
tokens for shell accents. Across Luminal, blue denotes information, green
success, amber warning, and red errors. Pair these states with Vietnamese
labels and keep resin cyan for brand or active cues.

## Typography

Use the system sans stack with readable Vietnamese diacritics. Keep page titles,
section labels, field labels, and body text visually distinct. Align comparable
numbers consistently and keep currency, units, and date labels stable within a view.

## Layout

Start an admin page with title, context, and the primary action. Place
filters and selection actions with the data they govern. Use the existing
`.admin-page` container with at least a 1rem side inset. Keep horizontal scrolling inside tables or Kanban
rails. On mobile, prioritize the active staff task and keep editor actions
reachable while the form scrolls.

## Elevation & Depth

Group related data through proximity, borders, and surface differences. Use one
overlay level for the active form and keep notifications and confirmations
readable above it through the established portal.

## Shapes

| Role | CSS token | Use |
| --- | --- | --- |
| Detail | `--radius-detail` | Small artwork or a rounded track |
| Control | `--radius-control` | Button, input, select, and row action |
| Surface | `--radius-surface` | Card, table shell, dialog, and nested form section |
| Pill | `--radius-pill` | Status badge and compact count |

Full-height right-side editors sit flush against the viewport. Use the surface
radius for their inset groups. Commerce's feature radius is reserved for its
editorial frames.

## Components

Reuse the existing page header, table, button, and field primitives. Compose
data-entry drawers with `AdminSidePanel` and follow the form contract in the ERP
UI rules. Use the shared status labels and existing Lucide icons.

Review changes against the existing [Design QA workflow](docs/qa/design-qa.md).

## Do's and Don'ts

- Use one visually dominant action per toolbar or form.
- Give data, inputs, and status text more emphasis than the surrounding decoration.
- Show meaningful loading, empty, filtered-empty, error, and permission states.
- Reuse component variants for spacing, contrast, and visual consistency.
