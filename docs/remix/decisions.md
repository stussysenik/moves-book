# Remix decisions

Append-only. Each entry records the decision and the reason; the how lives in `design.md`, the numbers live in `tokens.md`, and the progress lives in the change ledger. Do not rewrite an entry after it lands — add a later entry instead.

## ADR-001 — Klein Graphite palette

**Date:** 2026-11-12

**Decision.** Light is paper and zinc, dark is graphite, IKB is the single brand, depth comes from hairlines and surface steps, and shadows are removed. The two light values are `textFaint #6B6B73` and `borderControl #8A8A8F`.

**Why.** The first contrast pass found the study's zinc-500 `#71717A` at 4.40:1 and control `#8E8E93` at 2.97:1 against the raised surface `#F4F4F5`, both below floor. The replacements are 4.81:1 and 3.13:1 and are visually negligible. The locked values remain valid on white, but controls and metadata can sit on raised panels.

**Consequence.** `colors.html`, `design.md`, and `tokens.md` carry the corrected values. The wordmark exception (`#2F55E8` on graphite, 3.40:1) stands unless owner review rejects it; fallback is `#4B6BFF`.

## ADR-002 — Accountless entry

**Date:** 2026-11-12

**Decision.** The reference account gate (IMG_4346) becomes `welcome`: wordmark, promise, device-local note, one primary action that continues to onboarding. No provider, email or password control renders.

**Why.** MovesBook has no account backend and its product promise is local-first. Buttons that cannot complete are dead ends, and the reference screen is a gate the product cannot honour. The skeleton and the flow are preserved; the fake controls are not.

**Consequence.** The `screen-parity` spec carries an "Accountless entry" requirement. The `profile` account row becomes the local-first statement.

## ADR-003 — Home is strip plus month sheet

**Date:** 2026-11-12

**Decision.** The reference Home is a month title, a seven-day strip, and a month sheet opened from the title (IMG_4348, IMG_4369). It is not an inline month grid.

**Why.** The screenshots are the scope contract and they show the strip-plus-sheet model. The earlier assumption was corrected in `design.md`, the `screen-parity` spec, and task 5.1.

**Consequence.** The current composition is closer than first assumed; the real divergence is the extra modules (28-day stat line, injury card, today's log, weekly report), which are removed.

## ADR-004 — One brand, schema v3

**Date:** 2026-11-12

**Decision.** `Settings.accent`, `AccentId`, `ACCENTS` and the Settings accent picker are removed. `SCHEMA_VERSION` becomes 3. The migration drops `accent`, fills the defaults, preserves every session, move, note and date, and is idempotent.

**Why.** A single brand is a product decision, not a preference. Keeping the key keeps dead branching and a false choice in Settings.

**Consequence.** Old books migrate silently. The old build ignores the removed key, so rollback is safe. The design system loses its accent argument.

## ADR-005 — Reports is not a fifth Book tab

**Date:** 2026-11-12

**Status:** open.

**Decision.** Reports is not one of the 26 captures. It may remain as a detail under Sessions if it fits the reference's Book structure; it must not become a fifth Book tab or a top-level destination.

**Why.** The closed inventory is the anti-drift contract. A visible extra surface would add a module the reference does not show.

**Consequence.** If it cannot fit Sessions, it is removed from the visible surface rather than shipped as an extra.
## ADR-006 — Home copy names what Home does

**Date:** 2026-11-12

**Decision.** The reference's helper line ("Add your daily habits, notes and pin tasks for the day.") and the empty-state body ("Tap + to add a habit, an idea or a goal for today.") are replaced with copy that names this app's actual actions: "Training, a battle or rest for the day" and "Tap + to log training, a battle or rest". The "Your day starts here" heading is kept.

**Why.** The reference's lines promise habits, notes and goals that this screen neither shows nor actions. A kids-and-seniors audience cannot act on a promise the product does not keep. Naming the three real actions (training, battle, rest) teaches the model with one sentence.

**Consequence.** The intent of the reference (a single instructional line under the strip) is preserved; the invented verbs are not.

## ADR-007 — Captures emulate device metrics, never --window-size

**Date:** 2026-11-12

**Decision.** `scripts/shoot.ts` captures via the Chrome DevTools Protocol with `Emulation.setDeviceMetricsOverride` (width, height, deviceScaleFactor, mobile). It does not use `--window-size`, which clamps a desktop window to 500pt minimum and falsely clips every earlier capture.

**Why.** A 393pt capture was repeatedly reported as "the layout is too wide" when it was the capture tool misrepresenting a phone. The wrong tool sent the fix into `Screen`'s scroll container; the CDP harness proved the layout correct at 393pt.

**Consequence.** Screen parity at 320/393/1440 in both modes is now measurable. Every future visual gate uses this harness.

## ADR-008 — Wordmark back to the locked sketch; empty library renders the reference empty block

**Date:** 2026-11-12

**Decision.** `TYPE.wordmark` returns to the Color study 02 recipe: condensed stack, weight 400, 19/24, ~0.2pt tracking. The two-tone MOVES/BOOK split is kept, because the study itself splits the mark. Separately, the zero-move library now renders the reference's full-screen empty block (star, "Start your vocabulary", one line of copy, full-width "Add your first move" pinned above the tab bar via `Screen`'s `footer`). The mastery card, search field, category chips and sort chips render only once moves exist; the filtered-empty state offers "Clear filters".

**Why.** The owner pointed at `docs/remix/colors.html` as the approved sketch after two unapproved drift attempts at the mark (light 22/400 at 2pt tracking, then heavy 24/800). Neither was measured against the sketch. Separately, the empty-library screenshot showed the empty state clipped at the tab-bar boundary: the modules filled the screen before the empty state, which is not how the reference lays it out (IMG_4347). Hiding the modules until there is data restores parity and removes the overlap by structure, not by padding.

**Consequence.** The mark is exactly the study, at the cost of looking thinner than the reference capture; that is the study's own choice. Empty libraries cannot clip behind the tab bar on any device height.

## ADR-009 — Create tab: two live cards, three honest badges

**Date:** 2026-11-12

**Decision.** The fifth Moves sub-tab ships with the reference's five cards in order. Cards open real capability or say so: **Restore / Remix / Rebuild** opens the composer (`/move/new`), whose three move origins (Foundation / My version / My creation) are the honest mapping of the three paths. **Combine** is live and derived — it spins two distinct moves from the actual library on demand; nothing is stored, nothing is invented. **Explore, Flow and Switch** render with a neutral "Not built yet" badge and no press action: there is no constraint deck, no audio engine and no beat engine in this codebase, and a dead control is worse than a labelled one.

**Why.** The reference product ships all five flows; this rebuild may not invent machines the domain does not have, and must not fake them either. The parity contract requires the tab (row 13) and the card order; the honesty constraint requires that every enabled control completes.

**Consequence.** Three badges are a visible, honest statement of scope. If a constraint deck, an audio session layer or a beat/category engine lands later, each badge becomes its route. `CombineSheet` is a view concern only — no machine, no persistence.

## ADR-010 — Before/after treatments are a standing artifact

**Date:** 2026-11-12

**Decision.** `docs/remix/before-after.md` pairs each rebuilt screen with its reference capture, side by side, with the concrete deltas. It is updated in the same commit that lands the screen, capture or no capture, no row. IA deltas beyond the parity matrix are not allowed in it.

**Why.** The 26-file reference is the scope contract and the comparison that proves the rebuild is the same product, executed better. Without a standing artifact, parity is asserted, not shown — and the owner's taste gate (task 5.7 and the Create review) has nothing to look at.

**Consequence.** Every screen slice now includes: capture → parity row update → before/after row → ledger note. The file states plainly that visual language changed; the IA did not.

## ADR-011 — Home passes the owner review gate

**Date:** 2026-11-12

**Decision.** The owner passed the Home review gate against `screenshots/IMG_4348.PNG` (task 5.7): "Yes pass." The approval covers the five flagged decisions: sentence-case microcopy instead of the reference's all-caps display caps; ADR-006 copy ("Training, a battle or rest for the day."); the two-tone wordmark in the Color study 02 recipe; shape-coded kind marks, never hue alone; the month sheet as the shared destination of the month title and the row's ellipsis action.

**Why.** The gate was the fan-out blocker for phases 6–12; the only comparison it could be based on — reference capture vs. rebuilt capture at 393pt, both modes — had been posted for review.

**Consequence.** Parity row 4 flips to `match`. Phases 6–12 fan out in order. The reference's visual language remains the explicitly rejected alternative: this rebuild is the same product executed better, not a reskin of the reference's styling choices.

## ADR-012 — Move detail stays one scroll; no invented tab bar

**Date:** 2026-11-12

**Context.** Ledger line 6.2 originally specified "header, tabs (overview, variations, links, notes)" for the move detail screen. None of the 26 reference captures shows that screen; the tabs were written into the spec ahead of evidence.

**Decision.** Move detail stays the single scroll it already was, brought into the system: LevelDial surface (stored/holding/decay), the stage-correction row, Origin and lineage (now with an "Add variation" action that opens the composer seeded with `origin=version` + `parentId`), Training log, Journal, and the pinned `+N reps` / Drill footer. No tab bar is added.

**Why.** A tab bar would hide the two most-used actions (log reps, edit) one tap deeper for zero information-architecture gain, and would violate the same spec's own "no tab without content" clause — every section renders honestly or hides itself. The reference is silent; inventing a new IA on top of the 26 is worse than keeping the good one.

**Consequence.** 6.2 was satisfied with the scroll + the variation action, not the tabs. The composer now honours `?origin=` and `?parentId=` URL params for the variation path. Both the composer and the detail journal field gained an unsaved-changes guard (`usePreventRemove`; on web this also blocks browser unload). Save success feedback is the vocabulary list with the saved move visible on return — no toast system was invented. `Field` on web no longer doubles its focus ring (zero-width solid `outlineStyle`; RNW passes outline props to the DOM).

## ADR-013 — Log sheets: which reference fields shipped, which didn't

**Date:** 2026-11-12

**Decision.** The four session sheets (IMG_4349–4352) were rebuilt against their reference hierarchies. Fields that shipped, and why:

- **Schema v4** adds `felt`, `location`, `event`, `sessionName`, `restType`, `sleepHours`, `sleepQuality`, `sore` to `PlainDetail` (nullable, filled by the migration; other details untouched). Red-before-green tests cover the migration, idempotency, and the two new machine guards.
- **Machine-enforced saves:** a rest day requires a rest type; a conditioning session requires a session name. The UI shows the error only after a blocked attempt (`attempted`), so the form doesn't shout on open.
- The rest sheet logs **real injuries** via `InjuryLogger` — the same `store.addInjury` the Book's Injuries panel owns; the two surfaces stay in step. The dashed red button is the reference's "LOG NEW INJURY" made functional.
- The battle sheet's **Create prep plan** routes to `/battle?tab=prep`. Losing typed battle notes on that navigation is accepted and documented here; a cross-sheet unsaved guard for this one path was judged heavier than the need.

Fields that did **not** ship, because no honest data source exists: the arrival picker and the session-type select (no taxonomies, no persistence), the HH:MM duration boxes (kept the existing stepper), the Media row (no camera/link pipeline), the Add to Home checkbox (no such feature), Battle's format select and Judges/Rounds/More details accordions (contents unknowable from captures), Conditioning's Stamina/Strength/Mobility accordions (same), Rest's injury history beyond what Book owns (the inline logger writes there). A dead control is worse than an absent one.

**Why.** The IA contract says reference fields ship where they are honest; the honesty constraint says nothing invents content. The reference's accordion rooms contain no data our product can express, so they would be theatre.

**Consequence.** Parity rows 5–8 flip to `match` with per-row notes. Schema v4 is on `feat/fluent-klein-rebuild` and old books migrate silently. `sessionLogMachine` has two new invariants (rest needs a type; conditioning needs a name) with machine tests.

## ADR-014 — The verification record (2026-11-12)

**Decision.** The Fluent 2 rebuild's hand-off truth lives in four artifacts, not in prose:

- **IA / parity**: `docs/remix/parity.md` — 26 rows, every reference capture mapped to a route and a verification state (`match` only with a side-by-side capture).
- **Before/after treatments**: `docs/remix/before-after.md` — screenshots of the reference next to the rebuilt capture, with the concrete deltas per screen (ADR-010).
- **Accessibility**: `docs/remix/a11y/notes-2026-11-12.md` over `scripts/check-contrast.ts` (25 pairs × 2 modes, all pass) and simulated colour-blind captures (`docs/remix/shots/a11y/`).
- **Performance**: `docs/remix/performance.md` — 500-move fixture (`--seed-moves 3`) with p50-scale numbers on the production web export.

The palette, type ramp, single brand and the wordmark are decided in ADR-001/002/004/008; the accountless entry in ADR-002; the token split in ADR-003/005/006/007/009/010/013. This ADR adds no new design decision: it records what was verified, where the evidence is, and what was not exercised.

**Not verified, stated plainly:** native iOS/Android builds and physical devices (nothing was run on a real phone); payments and real auth (none exist in this product); native notifications (the Reminders control is honestly disabled); 200% text scaling (the web export ships RN Web px units — there is nothing to scale); device-level FPS and long-task traces under hardware (headless measurements only).

**Consequence.** A fresh session resumes the rebuild from the artifacts above instead of re-deriving it. Nothing in this record may be cited as "verified" without opening the named file.
