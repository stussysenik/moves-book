## Why

MovesBook's information architecture is already right — calendar-first Home, a move vocabulary, battle planning, a training log — but the shipped surface reads as a generic paper card app: warm serif display, four interchangeable accent themes, and primitives that treat accessibility as a post-pass. The reference product wins on category recognition (dark, condensed, high-contrast) and loses on system quality. This change rebuilds the surface as one Fluent 2 system on a locked Klein blue palette: same skeleton, sharper execution, honest states, and accessibility that holds for colour-blind users, children learning the vocabulary, and older breakers reading small labels.

The visual direction of `editorial-reading-surface` is superseded here; its interaction, timer and single-flight invariants stay.

## What Changes

- Replace the warm paper/ink palette with **Klein Graphite**: pure zinc neutrals in both modes, IKB `#002FA7` as the single brand anchor, blue fills on paper and a readable lifted blue on graphite. Depth comes from 1px hairlines, not shadows. **BREAKING**: the four-accent system (`mono | ember | cobalt | moss`) is removed.
- Rebuild the type system as a neutral grotesque ramp for UI with a condensed wordmark as the only brand exception; remove the serif display voice and any runtime font gate.
- Rebuild the primitives against Fluent 2 grammar: buttons, icon buttons, fields, cards, list rows, tabs, segmented controls, sheets, badges, skeletons, empty and error states — each with rest, hover, pressed, focus-visible, disabled, loading and error states.
- Rebuild all 26 reference screens and their implied flows at parity, using a screenshot-to-route matrix as the contract. No new features from outside the reference; where the reference is silent, the live guide supplies copy and states.
- Make accessibility structural: 4.5:1 body text, 3:1 control boundaries, 44×44pt targets, 200% text scaling without clipping, focus order, reduced motion, and status never encoded by hue alone.
- Encode the engineering bar: discriminated unions over boolean soup, exhaustive switches, no `any` at boundaries, TDD for every machine and store change, and measured render budgets.
- **BREAKING**: `Settings.accent` and `AccentId` leave the persisted shape; existing books migrate silently to the single brand. The Settings accent picker becomes an appearance (light/dark/system) control only.

## Capabilities

### New Capabilities

- `fluent-design-system`: two-layer tokens (global values, semantic aliases), type ramp, 4pt geometry, hairline elevation, motion, and the primitive inventory with its states.
- `screen-parity`: the 26 reference screens, their routes, sections, fields, states and flows, judged against a written parity matrix.
- `inclusive-accessibility`: contrast, colour-blind safety, target size, text scaling, focus, reduced motion, and plain-language rules for the copy.
- `brand-migration`: one brand across light and dark, removal of the accent setting, schema version bump, migration and rollback.
- `engineering-quality`: TypeScript discipline, TDD obligations, machine invariants, performance budgets and the verification record.

### Modified Capabilities

None. No main specs exist yet; this change creates the first set.

## Impact

- `packages/design`: `tokens.ts`, `theme.tsx`, `typography.tsx`, `controls.tsx`, `display.tsx`, `layout.tsx`, `icons.tsx`.
- `packages/core`: `Settings`, `AccentId`, feature catalog copy, machine surfaces and their tests.
- `packages/data`: `SCHEMA_VERSION`, defaults, `parseBookEnvelope` migration and recovery tests.
- `apps/mobile`: every route under `app/`, `AppBar`, `TabBar`, sheets, forms and empty states.
- `docs/remix`: parity matrix, token map, screen notes and decision record.
- Removes `ACCENTS`, the Settings accent switcher and all raw per-accent branching. Persisted books stay readable; the unused key is dropped on next write.