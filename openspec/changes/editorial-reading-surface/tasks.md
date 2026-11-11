## 1. Tokens and primitives

- [ ] 1.1 Replace light/dark palettes in `packages/design/src/tokens.ts` with paper/ink ladders and add `borderControl`; verify 3:1 control boundaries and 4.5:1 text with the contrast script
- [ ] 1.2 Tighten radii to `2/4/6/8/12` and remove shadow tokens; migrate remaining shadow usages to hairline surfaces
- [ ] 1.3 Rewrite type roles in `typography.tsx`: platform serif for `display`/`title`/`figure`/`wordmark`, system sans for `body`/`bodySm`/`label`/`micro`, tabular `numeric` for clocks; drop `useFonts`
- [ ] 1.4 Remove `@expo-google-fonts/bebas-neue` and `expo-font` loading gate; confirm first paint is immediate
- [ ] 1.5 Update `Screen` in `layout.tsx` for four-edge insets, 680pt measure, keyboard-safe footer and reserved tab-bar inset
- [ ] 1.6 Enforce 44pt targets in `controls.tsx` for `IconButton`, `Chip`, `Checkbox`, `Switch`, `Stepper`, `Segmented`; add focus ring, busy and error states
- [ ] 1.7 Enforce 44pt wrappers/hit slop for calendar cells, mastery bars and inline remove actions in `display.tsx`, `WeekStrip.tsx` and `moves.tsx`
- [ ] 1.8 Replace app icon/splash background with paper light and update `app.json`

## 2. Core semantics

- [ ] 2.1 Delete `auth` and `paywall` machines, `PremiumGate`, premium settings fields and `usePremium`; update `MACHINE_CATALOG` to 11 reachable machines
- [ ] 2.2 Trim `FEATURES` to implemented routes; drop `premium` flags and unrouted entries; update search, manual and agent catalog consumers
- [ ] 2.3 Fix `tabataMachine` so entering `work`/`rest` sets remaining only on a fresh phase; add tests for pause at 12s, double pause, resume and abort
- [ ] 2.4 Add `finished` transition to the drill flow: `FINISH` → `finished`, terminal and single-save; test zero-rep rejection
- [ ] 2.5 Add machine catalog test asserting every entry has purpose, states, events, invariants and surface
- [ ] 2.6 Guard future dates in `sessionLogMachine` and `BookStore`; test `OPEN`/`SUBMIT` with a future date
- [ ] 2.7 Add unit tests for the trimmed feature catalog and settings defaults; keep existing 69 tests green

## 3. App wiring

- [ ] 3.1 Add `apps/mobile/src/lib/useTicker.ts` (monotonic deadline, one TICK per elapsed second, stops when inactive) and use it in Drill, Tabata, Spar and Freestyle
- [ ] 3.2 Wire drill `finished` in `log/[kind].tsx`: Save transitions through the machine, zero reps disables Save, exactly one write
- [ ] 3.3 Preserve typed answers when setup is skipped from any onboarding step; add `onboarded` once
- [ ] 3.4 Add move lineage picker and notes editing to `move/new.tsx` and `move/[id].tsx`; show lineage on the Links tab
- [ ] 3.5 Fix cold deep-link back/close on `log/[kind]`, `move/[id]`, `move/new`, `settings`, `profile`, `reports`, `stance` and `search`
- [ ] 3.6 Remove premium cards, trial copy and account rows from `settings.tsx` and `profile.tsx`; keep export/import and appearance
- [ ] 3.7 Pass only `?date=` values that are `<= today` from `WeekStrip` and month sheet; disable future cells visually and structurally
- [ ] 3.8 Audit every feature search result and manual entry for a real route; remove or wire stragglers

## 4. Performance

- [ ] 4.1 Memoize filtered/sorted move arrays once per dependency change in `moves.tsx`, `book.tsx`, `reports.tsx` and `search.tsx`
- [ ] 4.2 Memoize `MoveRow`/`ListRow` and replace nested `book.moves.find` in hot lists with maps
- [ ] 4.3 Build day → sessions and month → sessions maps once for `WeekStrip` and the month sheet instead of filtering per cell
- [ ] 4.4 Memoize report inputs (`monthlyReport`, `consistency`, `masteryDistribution`) so re-renders do not recompute them
- [ ] 4.5 Profile web export on a 500-move fixture; confirm no long task over 50ms on initial list render and record the result in the change

## 5. Docs and verification

- [ ] 5.1 Write `docs/reviews/editorial-reading-surface.md` in the grill format with blockers, risks and accepted trade-offs
- [ ] 5.2 Update `docs/state-machines.md`, `README.md` and ADR 0002 for the removed machines, new tokens and type stack
- [ ] 5.3 Run `bun run typecheck`, `bun run test`, `bun run export:web`; record exact results in the change
- [ ] 5.4 Web visual pass at 320pt, 375pt and 1440pt in light and dark; fix clipping, contrast and overflow findings
- [ ] 5.5 Commit in logical commits (`feat:`, `fix:`, `refactor:`) and run `openspec validate editorial-reading-surface`
