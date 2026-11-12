## 1. Tokens and primitives

- [x] 1.1 Replace light/dark palettes in `packages/design/src/tokens.ts` with paper/ink ladders and add `borderControl`; verify 3:1 control boundaries and 4.5:1 text with the contrast script
- [x] 1.2 Tighten radii to `2/4/6/8/12` and remove shadow tokens; migrate remaining shadow usages to hairline surfaces
- [x] 1.3 Rewrite type roles in `typography.tsx`: platform serif for `display`/`title`/`figure`/`wordmark`, system sans for `body`/`bodySm`/`label`/`micro`, tabular `numeric` for clocks; drop `useFonts`
- [x] 1.4 Remove `@expo-google-fonts/bebas-neue` and `expo-font` loading gate; confirm first paint is immediate
- [x] 1.5 Update `Screen` in `layout.tsx` for four-edge insets, 680pt measure, keyboard-safe footer and reserved tab-bar inset
- [x] 1.6 Enforce 44pt targets in `controls.tsx` for `IconButton`, `Chip`, `Checkbox`, `Switch`, `Stepper`, `Segmented`; add focus ring, busy and error states
- [x] 1.7 Enforce 44pt wrappers/hit slop for calendar cells, mastery bars and inline remove actions in `display.tsx`, `WeekStrip.tsx` and `moves.tsx`
- [x] 1.8 Replace app icon/splash background with paper light and update `app.json`

## 2. Core semantics

- [x] 2.1 Delete `auth` and `paywall` machines, `PremiumGate`, premium settings fields and `usePremium`; update `MACHINE_CATALOG` to 11 reachable machines
- [x] 2.2 Trim `FEATURES` to implemented routes; drop `premium` flags and unrouted entries; update search, manual and agent catalog consumers
- [x] 2.3 Fix `tabataMachine` so entering `work`/`rest` sets remaining only on a fresh phase; add tests for pause at 12s, double pause, resume and abort
- [x] 2.4 Add `finished` transition to the drill flow: `FINISH` → `finished`, terminal and single-save; test zero-rep rejection
- [x] 2.5 Add machine catalog test asserting every entry has purpose, states, events, invariants and surface
- [x] 2.6 Guard future dates in `sessionLogMachine` and `BookStore`; test `OPEN`/`SUBMIT` with a future date
- [x] 2.7 Add unit tests for the trimmed feature catalog and settings defaults; keep existing 69 tests green

## 3. App wiring

- [x] 3.1 Add `apps/mobile/src/lib/useTicker.ts` (monotonic deadline, one TICK per elapsed second, stops when inactive) and use it in Drill, Tabata, Spar and Freestyle
- [x] 3.2 Wire drill `finished` in `log/[kind].tsx`: Save transitions through the machine, zero reps disables Save, exactly one write
- [x] 3.3 Preserve typed answers when setup is skipped from any onboarding step; add `onboarded` once
- [x] 3.4 Add move lineage picker and notes editing to `move/new.tsx` and `move/[id].tsx`; show lineage on the Links tab
- [x] 3.5 Fix cold deep-link back/close on `log/[kind]`, `move/[id]`, `move/new`, `settings`, `profile`, `reports`, `stance` and `search`
- [x] 3.6 Remove premium cards, trial copy and account rows from `settings.tsx` and `profile.tsx`; keep export/import and appearance
- [x] 3.7 Pass only `?date=` values that are `<= today` from `WeekStrip` and month sheet; disable future cells visually and structurally
- [x] 3.8 Audit every feature search result and manual entry for a real route; remove or wire stragglers

## 4. Performance

- [x] 4.1 Memoize filtered/sorted move arrays once per dependency change in `moves.tsx`, `book.tsx`, `reports.tsx` and `search.tsx`
- [x] 4.2 Memoize `MoveRow`/`ListRow` and replace nested `book.moves.find` in hot lists with maps
- [x] 4.3 Build day → sessions and month → sessions maps once for `WeekStrip` and the month sheet instead of filtering per cell
- [x] 4.4 Memoize report inputs (`monthlyReport`, `consistency`, `masteryDistribution`) so re-renders do not recompute them
- [x] 4.5 Profile web export on a 500-move fixture; confirm no long task over 50ms on initial list render and record the result in the change

## 5. Docs and verification

- [x] 5.1 Write `docs/reviews/editorial-reading-surface.md` in the grill format with blockers, risks and accepted trade-offs
- [x] 5.2 Update `docs/state-machines.md`, `README.md` and ADR 0002 for the removed machines, new tokens and type stack
- [x] 5.3 Run `bun run typecheck`, `bun run test`, `bun run export:web`; record exact results in the change
- [x] 5.4 Web visual pass at 320pt, 375pt and 1440pt in light and dark; fix clipping, contrast and overflow findings
- [x] 5.5 Commit in logical commits (`feat:`, `fix:`, `refactor:`) and run `openspec validate editorial-reading-surface`

## Verification — 2026-11-12

### Commands

```text
bun run typecheck   → clean (tsc --noEmit -p tsconfig.json)
bun run test        → 4 files, 75 tests passing (Vitest 5.1.0)
bun run export:web  → 19 web JS bundles exported
openspec validate editorial-reading-surface → change is valid
```

### Contrast (WCAG ratios against canvas, surface and raised)

| Token | Light | Dark |
| --- | --- | --- |
| text | 15.62–17.83:1 | 14.20–16.29:1 |
| textMuted | 7.80–8.90:1 | 8.71–9.99:1 |
| textFaint | 4.74–5.41:1 | 4.99–5.72:1 |
| borderControl | 3.12–3.56:1 | 3.55–4.07:1 |
| accents | 6.44–17.80:1 | 6.44–17.80:1 |
| status colors | 5.93–7.23:1 | 8.68–11.69:1 |

Body text clears 4.5:1 and every control boundary clears 3:1 in both modes.

### Visual pass

25 route/view combinations at 320, 375 and 1440pt in light and dark (Home, Moves,
Book, Battle, Reports, Settings, Search, Stance, Profile, Log, Onboarding) rendered in
the production web export with no page errors and no horizontal overflow. The 320pt
pass caught and fixed the Home month header, Book stats row, Reports mastery badge and
Search placeholder.

### Performance

Fixture: 500 moves, production web export, Chrome headless, 375×812, cache disabled.

- `/moves` at 1× CPU: 0 long tasks on mount; scroll frames under 27ms.
- `/moves` at 4× CPU throttle: one 50–57ms mount task; scroll frames 17–28ms.
- `/search` idle at 4× CPU: 0 long tasks.
- `/`, `/book`, `/battle`, `/reports` at 4× CPU: 0 long tasks.

**Caveat for 4.5:** the 500-move library meets the no-long-task budget at normal speed
but still produces one 50–57ms mount task under a 4× CPU throttle. The library renders
through `FlatList` with 3-row initial and batch windows, so the remainder is framework
mount cost, not 500 rendered rows.

### Not verified

Native iOS/Android builds, a real device (iPhone SE or Pixel 6a), payments and a real
auth provider were not exercised. Performance numbers come from a deterministic web
harness with CPU throttling, not from a physical phone.
