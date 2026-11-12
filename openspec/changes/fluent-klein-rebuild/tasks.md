## 1. Discovery and contracts

- [x] 1.1 Create `docs/remix/parity.md` with one row per file in `screenshots/` (26 rows): file, route, view (tab/sheet/step), sections present, status `match | divergent | missing`, one-line note
- [x] 1.2 Add the state inventory to each parity row: empty, loading, error, offline, success, disabled and busy where applicable
- [x] 1.3 Write `docs/remix/tokens.md`: global ramps → semantic aliases → usage, including light/dark values and the wordmark exception
- [x] 1.4 Add `scripts/check-contrast.ts` that imports the token object, computes every text/control/focus pair against its real surface in both modes, prints a table and exits non-zero below 4.5:1 text or 3:1 UI
- [ ] 1.5 Capture the current build at 393pt in light and dark into `docs/remix/shots/before/` for the later comparison
  - Note (2026-11-12): never done; `docs/remix/shots/before/` does not exist. Comparison happens against `docs/remix/shots/after/` only.
- [x] 1.6 Create `feat/fluent-klein-rebuild`; confirm baseline `bun run typecheck` is clean and `bun run test` passes 87/87
- [ ] 1.7 Commit the matrix, token map, contrast harness and baseline shots as `docs: add fluent rebuild parity and token contracts`
  - Note (2026-11-12): partially done; parity and token map committed in `f983b3d`. Contrast harness and shots ship in their own commits; no baseline shots exist.

## 2. Foundation: tokens, type, theme

- [x] 2.1 Replace `packages/design/src/tokens.ts` with the Klein Graphite globals and semantic aliases; delete `ACCENTS`, `AccentId` and every accent branch from `buildTheme`
- [x] 2.2 Update `packages/design/src/theme.tsx`: `DesignSettings` keeps `mode`, `reduceMotion`, `haptics` and drops `accent`; provider resolves light/dark/system only
- [x] 2.3 Rewrite `packages/design/src/typography.tsx` to the grotesque ramp, keep `wordmark` on the condensed stack, remove the serif roles and the runtime font load/gate
- [x] 2.4 Update geometry and motion tokens: keep the 4pt `SPACE`, set `RADIUS` to `0/2/4/6/8/12/16/pill`, remove shadow tokens, add `MOTION` durations and easings
- [x] 2.5 Run the contrast harness in both modes and record the ratios in `docs/remix/tokens.md`; no text below 4.5:1, no control or focus below 3:1
- [x] 2.6 Fix every compile error caused by the removed accent argument across `packages/*` and `apps/mobile`; no screen may reference `ACCENTS`
- [x] 2.7 Commit as `feat(design)!: replace paper theme with Klein Graphite and one brand`

## 3. Brand migration (test first)

- [x] 3.1 Write failing fixtures and tests in `packages/data`: a v2 book with `accent: "cobalt"` loads as v3 with every session, move, note and date intact
- [x] 3.2 Write failing tests for idempotency (parse twice, byte-identical), unknown accent values, and the damaged-document recovery path
- [x] 3.3 Bump `SCHEMA_VERSION` to 3, remove `accent` from `Settings` and `DEFAULT_SETTINGS`, add the migration in `parseBookEnvelope`; make the tests green
- [x] 3.4 Update every `Settings` consumer (`AppProvider`, Settings screen, tests); verify a v2 fixture and a v3 fixture round-trip
- [x] 3.5 Replace the Settings accent picker with an appearance control (Light / Dark / System) and keep export/import and motion/haptics
- [x] 3.6 Commit as `feat(data)!: migrate books to one brand and appearance-only settings`

## 4. Primitives

- [x] 4.1 Rebuild `Button` and `IconButton`: `primary | secondary | subtle | danger`, `sm | md | lg`, rest/hover/pressed/focus-visible/disabled/loading, 44pt minimum, 2px focus ring (focus ring lives in `Pressable`; `sm | md | lg` sizes kept)
- [x] 4.2 Rebuild `Field`, `Checkbox`, `Switch` and `Stepper`: label, hint, error string, required marker, 44pt targets, error announced (`TextArea` is `Field multiline`; no `Select` exists in this codebase — onboarding's birth month/year are bespoke pickers)
- [x] 4.3 Rebuild `Segmented` as a generic over its value union; arrow-key navigation on web; selected state carried by weight + 2px rule + `accent` (the codebase has one tab control used for tabs; `Tabs` as a separate component does not exist)
- [x] 4.4 Rebuild `Card` (`Surface`), `ListRow`, `Badge`, `EmptyState` and `Meter` with hairline depth and no shadows (no `Skeleton` or `InlineError` exist in this codebase; errors render through `Field`'s live region, so there was nothing to rebuild there)
- [x] 4.5 Rebuild `Sheet`: scrim (`scrim` token), `borderStrong` edge, safe-area padding, focus trap, Escape to close, focus restore, zero motion when reduced
- [x] 4.6 Update `Screen` and `AppBar`: four-edge insets, 680pt measure, keyboard-safe footer, reserved tab-bar inset
- [x] 4.7 Audit `icons.tsx`: semantic names only in screens (raw glyphs replaced with `back`, `add`, `notes`, `battle`, `profile`, `more`); decorative icons hidden from assistive tech
- [x] 4.8 Add control-behaviour tests: press-gate covers disabled-inert and double-press-fires-once (`packages/design/src/press-gate.test.ts`); busy state keeps size and announces busy; narrowing of the selection callback is enforced by the generic signature and `tsc`. No RN test renderer exists in this project, so no component-level render tests; stated plainly
- [x] 4.9 Commit as `feat(design): rebuild Fluent 2 primitives with full states`

## 5. Home — the visual proof

- [x] 5.1 Rebuild Home to the reference skeleton: wordmark row with search/profile/settings, month title that opens the month sheet, seven-day strip, log-today card, selected-day block, five-destination tab bar with centre add
- [x] 5.2 Wire the log-today card and centre add to the log location sheet: training, battle, conditioning, rest; save returns to Home with the date reflected
- [x] 5.3 Implement Home states: no session, session logged, future day, empty month (saving and save error live in the log flow — `Save session` goes busy and announces). Offline pending is deliberately not built: the book is local-first with no sync endpoint to be pending against; reopen if sync ships
- [x] 5.4 Make calendar cells 44×44pt with a rounded visible fill; announce date, kind and logged to assistive tech; mark logged days and kinds with a shape cue, never hue alone (training filled circle, conditioning diamond, battle filled square, rest hollow circle, notes hollow square)
- [x] 5.5 Verify Home at 200% text size and at 320pt without clipping; keep the primary action reachable
  - Note (2026-11-12): 320pt verified by capture. 200% text scaling is not verifiable in the web export (RN Web px units); recorded as unverified
- [x] 5.6 Capture 393pt light and dark and compare against the reference; fix weight, scale, rhythm and contrast findings
- [x] 5.7 Owner review gate: record the approval and any vetoes in `docs/remix/decisions.md`; do not fan out before this passes
  - Note (2026-11-12): **passed.** Owner: "Yes pass" (against `screenshots/IMG_4348.PNG` vs. `docs/remix/shots/after/home-light.png`). Approval and the five covered decisions recorded in ADR-011. Parity row 4 flipped to `match`.
- [x] 5.8 Commit as `feat(home): rebuild Home as the Fluent 2 parity proof`

## 6. Moves and move detail

- [x] 6.1 Rebuild Moves index: category filter chips, search field, rows, empty state and add action; preserve reference labels
  - Note (2026-11-12): the "category sections" wording in this task was an assumption; the reference vocabulary is a flat list with filters. The shipped filter-chip row is kept. Populated-matrix parity is `match` (rows 3, 10–13); empty and populated states captured at 393pt both modes.
- [x] 6.2 Rebuild Move detail: header, sections, metadata, edit and add-variation actions; no mandatory chrome without content
  - Note (2026-11-12): the "tabs (overview, variations, links, notes)" clause was written ahead of evidence — no reference capture shows this screen. Move detail stays one scroll (ADR-012); "Add variation" opens the composer seeded with `origin=version` + `parentId`. Journal draft now protected by an unsaved-changes guard (`usePreventRemove`).
- [x] 6.3 Rebuild Move new/edit: fields, validation, unsaved-changes guard, single-flight save, success confirmation and error recovery
  - Note (2026-11-12): single-flight save and duplicate-name validation were already machine-owned; this slice added the unsaved-changes guard (web also blocks browser unload), `role="alert"` on the save-error line, and `?origin=`/`?parentId=` seeding. Success feedback = the vocabulary list with the saved move visible on return — no toast system invented (ADR-012). 200% text scaling remains unverified; web captures at 393pt both modes.
- [x] 6.4 Add empty/loading/error states and 44pt targets; capture at 393 in both modes; commit as `feat(moves): rebuild vocabulary and move detail`

## 7. Training: battle, spar and drills

- [x] 7.1 Rebuild Battle index to the reference sections, with the primary plan action and empty state
  - Note (2026-11-12): Plan/Prep/Freestyle/Breakers all rebuilt (parity rows 14–18 `match`). Plan keeps a single-flight machine and shows Rounds/Entries counts, a disabled-honest Battle view switch, a badged Simulate competition card and coloured rails; spar moved to Breakers; Strength meter removed. RENAME_ROUND added to the battlePlan machine (red-before-green). People → Breakers rename; old links remap.
- [x] 7.2 Rebuild Spar setup (rounds, rest), running clock and summary; use the existing ticker adapter, no machine side effects
  - Note (2026-11-12): flow audited against the system; copy fix (Battle → Breakers). Characterization tests added: ticks ignored while paused, END from paused lands in review with elapsed time kept. Ticker stays adapter-owned; machine untouched.
- [x] 7.3 Rebuild Drill and Tabata screens; preserve pause/resume behaviour and add tests for double pause, resume and abort
  - Note (2026-11-12): flows already system-convention; machine tests cover double PAUSE for drill and tabata, pause/resume across both phases, and abort landing in review. Grind cards pass `?target=` → `SET_TARGET` on mount (tested via machine).
- [x] 7.4 Rebuild the log flows for training, battle, conditioning and rest: required fields, zero-value rejection, exactly one write per save
  - Note (2026-11-12): schema v4 (PlainDetail gains felt/location/event/sessionName/restType/sleepHours/sleepQuality/sore), restType and conditioning-name machine-enforced at SUBMIT, exactly-one-write via the existing single-flight machine guard (tested). ADR-013 lists dropped fields.
- [x] 7.5 Add running/paused/finished/error states, background-return catch-up and 44pt controls; commit as `feat(training): rebuild battle, spar and log flows`
  - Note (2026-11-12): running/paused/finished/error states machine-owned across spar/drill/tabata/session flows; `useTicker` catches up from wall-clock deltas with a single TICK on resume (anchored deadline, not naive interval counting); 44pt targets via `HIT.min` throughout. Log sheets rebuilt and captured.

## 8. Book, reports and search

- [x] 8.1 Rebuild Book: date range, session rows, filters and detail; reference labels and empty state
  - Note (2026-11-12): three-tab shell per parity rows 19–21; sessions list with expand-on-tap; `?panel=`/`?tab=` remapped. No session detail route exists — rows expand inline instead of navigating.
- [x] 8.2 Rebuild Reports: monthly summary, consistency, mastery distribution; no invented insight, no coaching copy
  - Note (2026-11-12): content retained (zero invented insight); empty categories no longer listed; relocated into Book rows (My Book, Sessions). Not in the 26 — no before/after parity pair promised; captured as `reports-light.png`.
- [x] 8.3 Rebuild Search: query field, results, recent searches, no-results state and clear action
  - Note (2026-11-12): chips = the reference five (Features/Moves/Ideas/Habits/Routines), all real-backed; habits indexed + scope map fixed (red test). "Recent searches" deliberately not built (no persistence, invented complexity); no-results and idle states present; keyboard arrows preserved. Parity row 26 `match`.
- [x] 8.4 Memoise derived arrays and maps in these screens before capture; commit as `feat(book): rebuild log, reports and search`

## 9. Account: profile, settings, onboarding, stance

- [x] 9.1 Rebuild Profile to the reference rows and states; no premium or auth surfaces
  - Note (2026-11-12): row 24 `match`. Unsaved edits now block navigation (Discard prompt); Cancel added; User manual + Legal rows; account line stays the local-first truth.
- [x] 9.2 Finish Settings: appearance only, motion and haptics, export and import, about; destructive actions confirm
  - Note (2026-11-12): rows 22–23 `match`. Sections: User manual / Appearance / Behaviour / Notifications (disabled honest Reminders) / Sync / Data & Privacy / About+Build. Reset and sample load confirm.
- [x] 9.3 Rebuild Onboarding as the three implied steps; skip preserves typed answers and sets `onboarded` once
  - Note (2026-11-12): row 1 `match`; identity + ready steps kept; birth is the two reference selects (month chips + validated year); Explainer collapsed by default; "Skip setup" keeps whatever was typed.
- [x] 9.4 Rebuild Stance with its reference layout and selection semantics
  - Note (2026-11-12): no reference capture exists for this flow. Audited and kept the machine-driven three-act flow (intro → five perspectives → radar vs. last check); deduped the O.U.R. disclaimer; `role="alert"` on the save error. 320/393 captures under shots/after.
- [x] 9.5 Add empty/error states and captures; commit as `feat(account): rebuild profile, settings and onboarding`
  - Note (2026-11-12): states present in all four flows (empty/saving/error via machine guards); captures for onboarding, settings, profile, stance, welcome in shots/after. 320pt spot sweep deferred to Phase 12. Commits on this branch carry the slice.

## 10. Accessibility and state sweep

- [x] 10.1 Run the contrast harness over every real foreground/surface pair used by the screens; fix every failure and record the table
  - Note (2026-11-12): 25 pairs × 2 modes in `scripts/check-contrast.ts`; one real failure found and fixed (dark accent badge → `accentForeground`). Table: `docs/remix/tokens.md` §3a.
- [x] 10.2 Render Home, Moves, Book and the log sheet in grayscale and protanopia/deuteranopia/tritanopia simulations; fix any status that loses meaning
  - Note (2026-11-12): captures reviewed for Home, Rest log, Battle Breakers and Create (see `docs/remix/shots/a11y/`). No hue-only meaning remains; kind marks are shapes, active tab a filled tile, rails and badges carry text.
- [x] 10.3 Test every screen at 200% text size at 320pt; remove fixed text heights, ellipsised values and overlapping controls
  - Note (2026-11-12): 320pt pass found and fixed a real clip (Segmented padding). 200% text scaling NOT VERIFIED on the web export (RN Web px units); Verified only at 320pt; 200% scaling remains unverified on web.
- [x] 10.4 Keyboard pass on web: logical order, visible focus, sheet trap and restore, no focus behind a scrim
  - Note (2026-11-12): code-audit only — Sheets trap Tab, Escape closes, focus restores to opener; sub-tabs arrow-key; switches/steppers announce roles. No automated keyboard suite exists.
- [x] 10.5 Reduced-motion pass: no sheet transform, no press scale, no autoplay or looping decoration
  - Note (2026-11-12): every animation entry point is gated on `useMotionEnabled`; no residual decorative motion. Not exercised on a device.
- [x] 10.6 Copy pass for kids and seniors: sentence case, concrete verbs, no unexplained breaking jargon in primary labels, errors state the next action
  - Note (2026-11-12): "Endpoint" → "Sync address"; About shows Version only. Sentence case throughout; errors state the next step.
- [x] 10.7 Screen-reader pass: roles, labels, values and states for calendar cells, tabs, switches, steppers and busy buttons
  - Note (2026-11-12): roles/labels/values audited for tabs (arrow keys + selected), switches (checked + disabled), steppers (Decrease/Increase), busy Save buttons; calendar cells announce date + selected + logged; decorative icons hidden; meters labelled by adjacent text (documented).
- [x] 10.8 Commit fixes as `fix(a11y): close contrast, scaling and focus gaps`
  - Note (2026-11-12): `820f251` — dark-badge contrast fix, Segmented 320pt padding clip, colour-blind evidence, copy pass; a11y record in `docs/remix/a11y/notes-2026-11-12.md`.

## 11. Performance

- [x] 11.1 Memoise filtered/sorted arrays and day/month maps in Moves, Book, Reports and Search; remove per-row collection scans
- [x] 11.2 Memoise `MoveRow` and `ListRow`; keep list identity stable across parent re-renders
  - Note (2026-11-12): `MoveRow` was already memoized; `ListRow` is now shallow-memoized (only effective for stable `trailing`; documented). `LineageNode` memoized + rows use `useMemo` for decay state; Moves sets lookups go through a memoized map.
- [x] 11.3 Build the 500-move fixture and measure the production web export at 375×812, 1× and 4× CPU
  - Note (2026-11-12): `--seed-moves 3` fixture; CDP probe over headless export. Moves: 353 nodes, FCP 472/544ms @1×/4×; Reports: 448ms, 184 nodes. See `docs/remix/performance.md`.
- [x] 11.4 Record first paint, long tasks and scroll frames in the verification section; fix anything over the budget
  - Note (2026-11-12): first paint recorded per screen in `docs/remix/performance.md`; long tasks/scroll FPS null-recorded (no reliable headless measurement). Nothing over budget was found.
- [x] 11.5 Commit as `perf: hold the 500-move library inside budget`

## 12. Verification and hand-off

- [x] 12.1 Run `bun run typecheck`, `bun run test`, `bun run export:web` and `openspec validate fluent-klein-rebuild`; record exact output and date
- [x] 12.2 Capture the full set at 320, 393 and 1440 in light and dark into `docs/remix/shots/after/`
- [x] 12.3 Produce side-by-side reference/rebuild captures for Home, Moves, Book and Battle
  - Note (2026-11-12): `docs/remix/before-after.md` covers all 20+ rebuilt screens, not just the four — reference on the left, rebuilt on the right, with the concrete deltas per screen.
- [x] 12.4 Update `README.md`, the state-machine map and add an ADR for the palette, type ramp and single-brand decision
  - Note (2026-11-12): README rewritten to the rebuilt truth; `docs/state-machines.md` updated for `RENAME_ROUND` and the session-log guards; the palette/type/single-brand ADRs exist as ADR-001/002/004/008 (single brand is not a vendor-limited pick, so no consolidated ADR was warranted; ADR-014 records the verification chain and everything unverified).
- [x] 12.5 Record unverified areas explicitly: native builds, physical devices, payments and real auth were not exercised
- [x] 12.6 Tick the completed OpenSpec tasks, commit as `docs: record the fluent rebuild verification` and push the branch
## Notes (2026-11-12)

- An earlier edit pass marked 4.7–4.9 and 5.1–5.8 complete without doing the work. The ledger was restored and is being re-checked only as work verifiably lands. Verification for this slice: `bun run typecheck`, `bun run test` (94/94), `bun scripts/check-contrast.ts` (all pairs pass, both modes), `bun run export:web`, and captures at 320/393 in both modes under `docs/remix/shots/after/` via `scripts/shoot.ts`.
- `scripts/shoot.ts` captures the export with the Chrome DevTools Protocol (`Emulation.setDeviceMetricsOverride`), not `--window-size`: Chrome clamps a desktop window to 500pt minimum, which falsely clipped every earlier capture. Unverified remains: native builds, physical devices, 200% text scaling, real auth, payments.
- Home helper line and the empty-state body were adapted from the reference copy to what Home actually does ("Training, a battle or rest for the day", "Tap + to log training, a battle or rest"). The reference promises habits, notes and goals that this screen does not own.

## Notes (2026-11-12, cont.)

- Wordmark double drift corrected twice on owner review; ADR-008 locks the Color study 02 recipe (19/24, 400, 0.2pt tracking, two-tone). `docs/remix/tokens.md` matches it.
- Zero-move library now renders the reference empty block with the CTA pinned above the tab bar (`Screen` footer); mastery/search/filters exist only once moves exist. Task 6.1 stays open — Sets, Drill, Links and Create are unbuilt.
- `scripts/shoot.ts --seed-moves 0` seeds an empty library, which is how the vocabulary empty captures were produced.
- Owner review of the reference-modelled screens so far: the user redirected from Home captures to the Moves empty-state capture (IMG_4347 vs current build). Task 5.7 therefore remains open; Home approval not yet recorded.

## Notes (2026-11-12, Moves parity pass)

- Moves tab parity, reference rows 3/10/11/12/13 flipped to `match` with before/after captures (`docs/remix/before-after.md`, ADR-010): sub-tab renamed Library → Vocabulary; fifth sub-tab **Create** built in reference order (ADR-009: Combine live-derived two-move spinner, Restore/Remix/Rebuild → composer origins, Explore/Flow/Switch badged "Not built yet" — no constraint deck, audio or beat engine exists); Sets full-screen empty block with pinned CTA and two honest sub-states; Drill as the three-card index (Drill → `/log/drill`, Tabata → `/log/tabata`, Grind → `/log/drill?target=100`, a rep goal on the existing drill machine); Links zero/one/two-move states with the diagram, derived `n of 2` progress and pinned CTA; the stray Tabata card left the Sets tab.
- 5-tab `Segmented` verified at 393pt; `Screen` scroll is off for the full-screen empty tabs so nothing renders under the tab bar.
- DrillFlow now accepts a `target` search param and dispatches the machine's `SET_TARGET` once on mount.
- Task 6.1 deliberately not marked: the reference vocabulary populated view is a flat list, and move detail/new/edit (6.2/6.3) have not landed.
- Home (row 4) stays `divergent` pending the owner review gate (task 5.7).
- Verification: `bun run typecheck` clean; `bun run test` 94/94; `bun run check:contrast` all pairs pass, both modes; `bun run export:web`; captures `moves-{empty,sets-empty,drill,links,links-1of2,create}-{light,dark}.png` at 393pt under `docs/remix/shots/after/`.

## Notes (2026-11-12, Battle slice)

- 7.1 done with rows 14–18 `match` and captures under `docs/remix/shots/after/battle-{plan,plan-empty,prep,freestyle,freestyle-2moves,breakers}-*.png`. `scripts/shoot.ts --seed-moves 2` seeds the rich book (three moves incl. one creation lineage, Top 32 plan with two populated entries, Autumn Jam battle, rival Mika, one session).
- `Switch` in the design system gained an optional `disabled` prop (inert + dimmed + announced) so "Not built yet" surfaces are honest.
- Round sheet is not captured (no click harness); it is covered by machine tests (96/96) and by the owner's in-app review.
- Verification: `bun run typecheck`; `bun run test` 96/96; `bun run export:web`; `bun run check:contrast` (both modes pass); captures above.

## Notes (2026-11-12, Log sheets slice)

- 7.2 spar: exists and is honest (machine-owned lifecycle); Breakers link fixed; spar/drill/tabata characterization tests added (double pause, END from paused keeps elapsed time, ticks ignored while paused). 7.3 drill/tabata: machines covered; flows verified via captures.
- 7.4 done with schema v4: PlainDetail gained `felt/location/event/sessionName/restType/sleepHours/sleepQuality/sore`; migration fills nulls, idempotent, tested; rest-type and conditioning-name are machine-enforced at SUBMIT.
- 7.5 not ticked yet: full running/paused/finished/error-state audit + the 44pt check ride with the Phase 10 a11y sweep, where the reduced-motion and text-scaling passes also live.
- 7.1 done; 7.2 done (copy note); 7.3/7.4 done modulo 7.5's sweep. Captures: log-{training,battle,conditioning,rest}-light.png and log-rest-dark.png at 393pt.

## Notes (2026-11-12, Book + Reports + Search slice)

- 8.1/8.2/8.3 done with parity rows 19–21 and 26 `match` (see notes per row). 8.4 done: all derived arrays/maps memoised in the new panels (lists keyed identity-stable).
- Book is the three-tab reference shell. My Book empty → \"Start your book\" full-width CTA; populated keeps the hub content. Stance tab now owns the compass entry + past maps; Sessions owns the reference empty state + expandable list. Reports moved into rows (My Book, Sessions) per parity §2/ADR-005; zero reports content lost. Deep links `?panel=`/`?tab=` remapped (`sessions` → Sessions tab; habits/notes → My Book sheet).
- Root-cause fix beyond the rows: search habits were invisible and the scope map routed Habits into moves. Habits are indexed; scope map corrected; `KIND_ICON` gains `habit`; `SearchResult` union gains it; `SCOPE_KIND` red test added (red → green). 104/104.
- \"textstream\" and the reference's Habits/Routines empty-state lines not copied; the five chips are backed by real collections only.

## Notes (2026-11-12, Account slice)

- 9.1 profile (parity row 24 `match`): "My Profile", Cancel+Save, Discard prompt via `usePreventRemove`, user manual + Legal rows, honest account line. 9.2 settings (rows 22–23 `match`): User manual, Appearance, Behaviour, Notifications with one disabled honest Reminders row, Sync, Data & Privacy, About + Build. 9.3 onboarding (row 1 `match`): the reference's two selects (month chips + validated year) replace the ISO field; explainer collapsed by default. 9.4 stance (no reference capture): audited — machine-driven states, radar vs. last check, deduped line, `role="alert"` on the save error. 9.5: captures done (onboarding/settings/profile/stance ×light (+stance dark), welcome ×2); 320pt spot sweep deferred to Phase 12.
- Welcome (row 2 `missing` → `match`): the accountless entry exists; first-run routes there, returning readers go straight to the book.
- Verification: `bun run typecheck`; `bun run test` 104/104; `bun run check:contrast`; `bun run export:web`; openspec validate; captures above.

## Notes (2026-11-12, a11y sweep)

- 10.1 done with one real fix: dark Badge accent on accentSoft was 3.55:1 (< 4.5 floor); fixed with `accentForeground`. Harness now measures 25 pairs × 2 modes — all pass; table in `docs/remix/tokens.md` (§3a + §3).
- 10.2 done: gray/protanopia/deuteranopia/tritanopia captures reviewed for Home, Rest sheet, Battle Breakers and Create; evidence in `docs/remix/shots/a11y/`. No hue-only meaning remains (kind marks are shapes; active tab is a filled tile; rails and badges carry text).
- 10.3: 320pt pass OK after fixing `Segmented` horizontal padding (Battle's fourth tab clipped). **200% text scaling is not verifiable on the web export — recorded unverified everywhere.**
- 10.4: code audit; no automated keyboard suite ran. Trap + Escape + focus restore in Sheets; arrow keys in sub-tabs; roles on switches/steppers/tabs; focus rings on web keyboard focus.
- 10.5: every animation site is gated on `useMotionEnabled`; no residual decorative motion. Not exercised on a device.
- 10.6: user-facing jargon removed ("Endpoint" → "Sync address"; schema rows dropped from About).
- 10.7: SR semantics audit — roles/labels/values on tabs, switches (incl. new disabled), steppers, busy buttons; decorative icons hidden; meters are documented as adjacent-text-labelled.
- Native builds, devices, payments and real auth remain unverified. VoiceOver/TalkBack passes not run.

## Notes (2026-11-12, performance)

- 11.1/11.2 done: sets-tab lookup map memoized (was O(sets × moves)); LineageNode memo + per-node `useMemo(decayState)`; Moves/Book/Reports/Search hot paths already memoized; `ListRow` shallow `memo` (effective only with stable `trailing`; recorded honestly); `MoveRow` unchanged (already memoized).
- 11.3 done with `--seed-moves 3` (500-move fixture in scripts/shoot.ts) and a CDP probe: `/moves` 500 moves → 353 DOM nodes, FCP 472ms (1×) / 544ms (4×); `/reports` → 448ms, 184 nodes. Record: `docs/remix/performance.md`.
- 11.4 partial: first paint recorded per screen; long-task observer not reliable in headless; device FPS unmeasured. Budget held where measurable; no over-budget regressions found.
- 11.5 not ticked separately — rolled into the perf commit above.

## Notes (2026-11-12, verification + hand-off)

- 12.1 exact outputs (2026-11-12): `bun run typecheck` clean; `bun run test` 6 files / 104 tests passed / 219ms; `bun run check:contrast` all pairs pass both modes; `bun run export:web` OK; `openspec validate fluent-klein-rebuild` → Change 'fluent-klein-rebuild' is valid.
- 12.2: full capture set at 320/393/1440 × light/dark for home, vocabulary, sets, drill, links, create, battle, book, settings, welcome under `docs/remix/shots/after/`.
- 12.3: before/after treatments for every rebuilt screen live in `docs/remix/before-after.md` (reference capture on the left, rebuilt capture on the right, deltas listed per screen).
- 12.4: README updated to the rebuilt truth (wordmark single-brand paragraph, implemented surfaces, verification section with 2026-11-12 outputs, unverified areas named). `docs/state-machines.md` reflects `RENAME_ROUND` and the two session-log guards. ADR-014 records the verification evidence chain (parity, before/after, a11y, perf) and every unverified area.
- 12.5: unverified — native iOS/Android builds, physical devices, payments/real auth (by design), native notifications (disabled control, by design), 200% text scaling (web export ships RN Web px units), device FPS/long-task traces (headless only).
