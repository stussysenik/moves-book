# Fluent rebuild — context map

This directory is the durable brief for rebuilding MovesBook's 26 reference screens as one Fluent 2 system on the Klein Graphite palette. It exists so a fresh session can resume without re-deriving the plan.

## What and why

MovesBook's information architecture is right, but the shipped surface reads as a generic paper card app. The rebuild keeps the reference IA and replaces the visual language: neutral zinc neutrals, IKB as the single brand, hairline depth, a grotesque type ramp, and structural accessibility. The outcome is a portfolio artifact, not a new product.

## Where everything lives

| Need | File |
|---|---|
| Ledger and progress | `openspec/changes/fluent-klein-rebuild/tasks.md` |
| Why and what | `openspec/changes/fluent-klein-rebuild/proposal.md` |
| How | `openspec/changes/fluent-klein-rebuild/design.md` |
| Requirements | `openspec/changes/fluent-klein-rebuild/specs/*/spec.md` |
| Screen contract | `docs/remix/parity.md` |
| Token contract | `docs/remix/tokens.md` |
| Decisions and reasons | `docs/remix/decisions.md` |
| Color study | `docs/remix/colors.html` |
| Verification harness | `scripts/shoot.ts` (needs `bun run export:web` first) |
| Before/after treatments | `docs/remix/before-after.md` |
| Lessons from corrections | `tasks/lessons.md` |

## Current state (2026-11-12)

- Discovery, foundation (tokens/theme/typography), and the v2→v3 brand migration are committed and green: typecheck clean, `bun run test` 94/94, all contrast pairs pass in both modes.
- Primitives are rebuilt: `Button`/`IconButton` (states + single-flight gate), `Field` (required marker, live-region errors), `Checkbox`, `Switch`, `Segmented` (web arrow keys), `Sheet` (scrim, focus trap, Escape, focus restore), `Screen` (definite width in the scroll container), `Icon` (decorative, hidden from assistive tech), `AppBar` (two-tone wordmark, study recipe).
- Home is rebuilt to the reference skeleton and captured at 320/393pt in both modes. **Owner review gate passed 2026-11-12** (task 5.7, ADR-011); parity row 4 is `match`.
- Moves tab parity landed (parity rows 3/10/11/12/13 `match`): vocabulary empty block, Sets empty states with pinned CTA, Drill three-card index, Links zero/one/two-move states, fifth sub-tab Create (ADR-009). Move detail/composer rebuilt (ADR-012): `Add variation` seeds the composer with `origin=version` + `parentId`, unsaved-changes guards on both screens, Field web focus ring no longer doubles.
- **Owner review gate passed 2026-11-12** (task 5.7, ADR-011); parity rows 3–4 and 10–13 are `match`.
- Remaining: 10–12 (a11y sweep, perf, hand-off). Phases 7 (training/log sheets), 8 (book/reports/search) and 9 (account/onboarding/welcome) are done with parity rows flipped to `match`.
- Baseline: `bun run typecheck` clean, `bun run test` 94/94.

## How to resume

1. Read the proposal and design, then the parity matrix.
2. Run `bun run typecheck` and `bun run test`; fix the baseline before adding work.
3. Work one checkbox at a time; commit per slice with the verification that ran.
4. Keep the parity matrix row in sync with the screen in the same commit.
5. UI changes gate on the owner's visual review before production code hardens.
6. Run `openspec validate fluent-klein-rebuild` before hand-off.

## Constraints that do not move

- 26 screens, their routes, sections, fields, states and flows. No extra surfaces.
- One brand. No accent picker. No shadows.
- Accessibility is a build constraint, not a pass: 4.5:1 text, 3:1 controls, 44pt targets, 200% text scaling, colour-blind-safe status, focus and reduced motion.
- Machines are pure contracts; side effects arrive as events.
- `packages/core` never imports React, storage or Expo.
- A human reviews the diff and owns the result.