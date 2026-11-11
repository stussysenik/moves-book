## Why

MovesBook already has a token system, explicit machines and a local-first store, but the shipped surface still behaves like a generic card app: low-contrast control borders, sub-44pt touch targets, a blank first paint while a display font loads, unreachable premium/auth surfaces, a feature catalog pointing at routes that do not exist, and a Tabata timer that silently restarts a phase on resume. The brief is a reading surface — near-black ink on paper, light first, with a dark mode designed rather than inverted — at staff-engineer quality and usable on an iPhone SE or a base Pixel.

## What Changes

- Rebuild the design tokens as an editorial paper-and-ink system: warm light canvas, designed night canvas, 4pt spacing, tightened radii, a serif display voice over a system sans body, and contrast-checked text and control borders.
- Make every interactive primitive meet a 44×44pt effective target, expose focus/selected/busy/error state, and honour reduced motion and haptics.
- Make the page shell safe on all four edges, keep footers above the keyboard, cap the reading measure at 68–72 characters, and remove text cropping at narrow widths.
- Remove the dead premium/auth product surface (**BREAKING**: `paywall` and `auth` machines leave the catalog; `PremiumGate` is deleted) and make the feature catalog contain only routes that exist.
- Fix deterministic timer behaviour: Tabata pause/resume no longer resets a phase; all clock screens use one drift-correcting ticker adapter that catches up after backgrounding.
- Wire the drill's terminal `finished` state instead of bypassing it, and add machine tests for the forbidden transitions.
- Make the first paint instant by removing the custom-font loading gate and the Bebas runtime dependency.
- Tighten the core loop: skip setup without losing typed answers, never log a future day, add move lineage and notes surfaces, and make every write path reachable and confirmed.
- Add a written grill review and OpenSpec verification so the polish is judged against explicit requirements.

## Capabilities

### New Capabilities

- `editorial-design-system`: light-first paper/ink tokens, dual modes, typography scale, spacing, shape, contrast, motion, and accessible primitives.
- `interaction-integrity`: reachable machines, deterministic timers, honest CRUD, onboarding skip, timestamped writes and navigation without dead ends.
- `performance-budget`: first paint, interaction latency, list rendering and timer adapter budgets for low-end devices.

### Modified Capabilities

None. This repository had no OpenSpec specs before this change.

## Impact

- `packages/design`: tokens, theme, typography, layout, controls, display, icons.
- `packages/core`: machine catalog, Tabata/Drill semantics, feature catalog, tests.
- `packages/data`: settings defaults and migration notes; no wire-format change.
- `apps/mobile`: every route, tab bar, app bar, sheets and forms.
- `apps/api`: `/agent/machines` now serves 11 reachable machines.
- `docs`: ADR, state-machine map, README verification.
- Removes `PremiumGate`, `auth` and `paywall` machines. Persisted books remain readable; unused settings keys are tolerated.
