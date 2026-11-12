# Before / after — MovesBook × Fluent 2 (Klein Graphite)

The **before** is the shipped reference build, captured at 393×852pt (`screenshots/`). The **after** is this rebuild, captured at 393pt light mode by `scripts/shoot.ts` (`docs/remix/shots/after/`). Same screen, same job, same IA. What changed is execution.

Ground rules:

- IA is frozen by the parity matrix (`docs/remix/parity.md`): same sections, same order, same primary action, same destination.
- Visual language is deliberately different: Klein Graphite palette, hairline depth (no shadows), one brand (blue, never red for brand — red is danger), grotesque type with sentence-case microcopy, shape-coded status (never hue alone).
- Each row links the parity contract. A row moves to `match` in parity.md only when the two captures show the same blocks, order and primary action — never for taste reasons. Taste gates are recorded in `docs/remix/decisions.md`.
- Captures ship at 393pt as each screen lands, light and dark where the game is near the fold; 320pt is spot-checked for Home. Dark-mode links capture is pending.

Unverified everywhere: native iOS/Android builds, physical devices, 200% text scaling. Evidence is the web export at 320/393/1440.

## Screens rebuilt so far

### Home — `index` (IMG_4348)

<table><tr><th>Before</th><th>After</th></tr><tr><td><img src="../screenshots/IMG_4348.PNG" width="280" alt="Reference Home"></td><td><img src="shots/after/home-light.png" width="280" alt="Rebuilt Home"></td></tr></table>

- Extra modules removed (28-day stat line, injury card, today's-log list, weekly report) — the reference is strip + sheet, not a dashboard.
- Two-tone wordmark restored to the locked Color study 02 recipe; the reference's heavy display mark is the one intentional divergence (study wins over capture).
- Helper line and empty-state copy name what Home does (ADR-006): "Training, a battle or rest for the day."
- Logged kinds are shape-coded, never hue alone: training filled circle, conditioning diamond, battle filled square, rest hollow circle, notes hollow square.
- Owner passed the review gate on 2026-11-12 (task 5.7, ADR-011).

### Moves — Vocabulary empty (IMG_4347, duplicate capture IMG_4353)

<table><tr><th>Before</th><th>After</th></tr><tr><td><img src="../screenshots/IMG_4347.PNG" width="280" alt="Reference Moves empty"></td><td><img src="shots/after/moves-empty-light.png" width="280" alt="Rebuilt Moves empty"></td></tr></table>

- The mastery card, search field and filter chips no longer fill the screen ahead of the empty state; at zero moves the screen is the reference block — centered star, one line of copy, "Add your first move" pinned above the tab bar.
- Populated view keeps the search/chips/sort layout; filtered-empty offers "Clear filters" instead of a dead end.
- Full-width primary CTA rides the `Screen` footer, pinned above the tab bar at any device height.

### Moves — Sets empty (IMG_4354)

<table><tr><th>Before</th><th>After</th></tr><tr><td><img src="../screenshots/IMG_4354.PNG" width="280" alt="Reference Sets empty"></td><td><img src="shots/after/moves-sets-empty-light.png" width="280" alt="Rebuilt Sets empty"></td></tr></table>

- Two honest sub-states: no moves at all → "Add a move first, then build your set" (CTA routes to `move/new`); moves exist but no sets → "New set" opens the sheet directly.
- The stray Tabata card is gone from Sets; timers live in the Drill tab.
- CTA pinned above the tab bar, same skeleton as Vocabulary.

### Moves — Drill (IMG_4355)

<table><tr><th>Before</th><th>After</th></tr><tr><td><img src="../screenshots/IMG_4355.PNG" width="280" alt="Reference Drill"></td><td><img src="shots/after/moves-drill-light.png" width="280" alt="Rebuilt Drill"></td></tr></table>

- The mixed "Train from anywhere" + picker list is replaced by the reference three-card index, in order: Drill (accent rail), Tabata (warning rail), Grind (success rail).
- Each card opens its flow: Drill → `log/drill`, Tabata → `log/tabata`, Grind → `log/drill?target=100` (starts with a rep goal against the existing drill machine; the stepper owns it from there).
- Rails carry status as shape + colour + text, never hue alone; icons are the semantic vocabulary of the system.

### Moves — Links (IMG_4356)

<table><tr><th>Before</th><th>After</th></tr><tr><td><img src="../screenshots/IMG_4356.PNG" width="280" alt="Reference Links"></td><td><img src="shots/after/moves-links-light.png" width="280" alt="Rebuilt Links"></td></tr></table>

- The "Your move → Next move" diagram, the heavy heading, the explainer copy and the "Links open at 2 moves · n of 2" progress track are all present; the count is derived from real moves, never stored.
- At 2+ moves the panel becomes the lineage tree; with no linked children yet it offers "Add a move" (creation links happen in the composer).
- "1 of 2" state captured too (`shots/after/moves-links-1of2-light.png`).

### Moves — Create (IMG_4357)

<table><tr><th>Before</th><th>After</th></tr><tr><td><img src="../screenshots/IMG_4357.PNG" width="280" alt="Reference Create"></td><td><img src="shots/after/moves-create-light.png" width="280" alt="Rebuilt Create"></td></tr></table>

- The missing fifth sub-tab exists, in the reference order: Explore, Restore/Remix/Rebuild, Combine, Flow, Switch.
- Cards open real capability or say so: **Combine** is live (spins two distinct moves from the actual library, re-rolls on demand — a lens, not content); **Restore/Remix/Rebuild** opens the composer with the three real move origins; **Explore, Flow, Switch** carry "Not built yet" badges instead of dead or fake flows (ADR-009).
- Reference order, rails and copy preserved; sentence case, semantic icons, hairline depth.

### Moves — Move detail (no reference capture — implied flow)

<table><tr><th>Before (this build, same skeleton)</th><th>After</th></tr><tr><td>LevelDial surface; no way to create a variation from the screen; back button silently discarded a typed journal note; archive used a trash glyph.</td><td><img src="shots/after/move-detail-light.png" width="280" alt="Rebuilt Move detail"></td></tr></table>

- "Add variation" action in the Origin and lineage section opens the composer seeded with `origin=version` + `parentId` — the lineage path is finally reachable from the move itself.
- The journal field now blocks an accidental back-navigation with a "Discard journal entry?" prompt; the archive control uses an honest glyph instead of a trash can.
- Stage chips, dial, decay line and lineage rows unchanged — they were already the system. No reference capture exists for this screen; the IA is this build's own (ADR-012).

### Moves — Move new/edit (no reference capture — implied flow)

<table><tr><th>Before (this build, same screen)</th><th>After</th></tr><tr><td>Composer worked but the Name field doubled its focus ring on web; back button discarded a typed draft with no warning; save error was plain danger text; no variation seeding.</td><td><img src="shots/after/move-new-light.png" width="280" alt="Rebuilt Move composer"></td></tr></table>

- Unsaved-changes guard via `usePreventRemove` on both composer and the detail journal: back button, Close, and browser reload all ask first. Save wins, per the screenshots-era single-flight composer machine.
- The Field web focus ring no longer doubles (zero-width solid outline; the Field's own border is the indicator).
- Success feedback is the vocabulary list with the saved row visible — no invented toast.

### Battle — Plan (IMG_4362)

<table><tr><th>Before (this build)</th><th>After</th></tr><tr><td>Numbered plan title with a Strength meter ("weak arcs" copy), a spar card duplicating Breakers, no battle-view affordance, no counts row, plain round rows.</td><td><img src="shots/after/battle-plan-light.png" width="280" alt="Rebuilt Battle Plan"></td></tr></table>

- Reference skeleton: counts row, Battle view toggle (rendered disabled with "Not built yet" — no engine exists), Simulate competition card badged, coloured-rail round rows with explicit edit/remove.
- The Strength meter and "weak arcs" copy are gone: judgement copy aimed at kids, and not in the reference.
- The spar card lives only in Breakers. Round sheet rebuilt (editable name via new `RENAME_ROUND`, share, numbered entries) — exercised by machine tests; not captured (no click harness).

### Battle — Prep (IMG_4359)

<table><tr><th>Before (this build)</th><th>After</th></tr><tr><td>In-content empty state with a plain button; populated countdown list untouched.</td><td><img src="shots/after/battle-prep-light.png" width="280" alt="Rebuilt Battle Prep"></td></tr></table>

- Full empty hierarchy matching the reference: centered icon, the reference's own copy, full-width CTA ("Add battle", not "New plan" — it opens the battle-date sheet, and "New plan" is the Plan tab's word for the rounds plan).
- Upcoming list kept; dates honest ("days left" derived, never stored).

### Battle — Freestyle (IMG_4360)

<table><tr><th>Before (this build)</th><th>After</th></tr><tr><td>Intro line + empty block; no Replay Cam; primary action read "Start a list" even at zero moves.</td><td><img src="shots/after/battle-freestyle-light.png" width="280" alt="Rebuilt Battle Freestyle"></td></tr></table>

- Replay Cam restored (red rail, reference copy) and badged "Not built yet" — no video engine exists.
- Zero moves → "Add move"; moves exist → "Start a list". Reference hierarchy restored.
- Trust mode, running clock and review flow untouched — they were already honest.

### Battle — Breakers (IMG_4361)

<table><tr><th>Before (this build, as "People")</th><th>After</th></tr><tr><td>Segmented tab named People; rivals/sparring/crew as flat rows with plain add buttons; accent spar card.</td><td><img src="shots/after/battle-breakers-light.png" width="280" alt="Rebuilt Breakers"></td></tr></table>

- Tab renamed People → Breakers (reference label); old `?tab=people` links remap.
- Reference sections; dashed red add circles with "Add" + the reference's copy; populated groups show member cards (Mika) with delete.
- Start spar routes to `/log/spar`.
- The reference's cloud/eye header icons omitted — no sync or visibility feature exists to back them.

### Log — Training / Battle / Conditioning / Rest (IMG_4349–4352)

<table><tr><th>Before (this build)</th><th>After</th></tr><tr><td>One generic sheet for all four kinds: duration stepper + moves-touched list + one note field. Battle/conditioning/rest inherited that, so the kinds were indistinguishable.</td><td><img src="shots/after/log-training-light.png" width="280" alt="Rebuilt Training log"></td></tr></table>

- Kind-specific bodies now: Training → Location, moves touched, Anything else, How it felt. Battle → Event, Location, Battle thoughts, Create prep plan (→ `/battle?tab=prep`), no duration. Conditioning → required Session name (machine-enforced), Duration, Today's note. Rest → dashed “Log new injury” (wired to the real injuries store), required rest-type chips, Today's note, sleep hours + labelled quality chips, “What's sore today” accordion.
- Subtitles name the kind of day; schema v4 migrates every stored session with the new fields (nullable) and a red-before-green test.
- Conditioning's name and Rest's type block the machine at SUBMIT; the message shows only after a blocked attempt.
- Dropped by ADR-013: arrival/type pickers, HH:MM boxes, Media row, Add to Home, battle format/accordions, conditioning accordions — no vocabularies or pipelines exist to back them.
- Full set captured: `log-training-light`, `log-battle-light`, `log-conditioning-light`, `log-rest-light`, `log-rest-dark`.

### Book — My Book / Stance / Sessions (IMG_4363–4365)

<table><tr><th>Before (this build)</th><th>After</th></tr><tr><td>One stats hub with Reflect/Track hub rows and a sheet per panel; no tab shell; stance was a hub row inside it.</td><td><img src="shots/after/book-my-book-empty-light.png" width="280" alt="Rebuilt Book empty"></td></tr></table>

- Three tabs in reference order: **My Book** (empty → "Start your book" + full-width "Add your first move"; populated keeps the consistency stats, Reflect, The month in words, and the Track hub rows), **Stance** (intro line, compass MyStance card, full-width "Map your stance"; past maps listed with derived average), **Sessions** (empty → "No sessions yet" + full-width "Log today"; populated reverse-chronological list, kind badge, expandable rows, Reports row).
- Reports relocated from Reports-route-or-nowhere into My Book and Sessions (parity §2, ADR-005); the Reference's five Book-screen tabs are not invented.
- Search deep links (`?panel=habits`) keep working.

### Reports — kept, not in the 26 (relocated)

<table><tr><th>Before (this build)</th><th>After</th></tr><tr><td>Reachable via a "Reports" link in the stats card.</td><td><img src="shots/after/reports-light.png" width="280" alt="Reports"></td></tr></table>

- Kept as a detail reachable from Book (row in My Book and under Sessions), never a top-level tab. Content unchanged (zero invented insight); empty categories no longer list.

### Search (IMG_4370)

<table><tr><th>Before (this build)</th><th>After</th></tr><tr><td>Chips All/Features/Moves/Notes; habits invisible — the scope map even pointed Habits at moves.</td><td><img src="shots/after/search-light.png" width="280" alt="Rebuilt Search"></td></tr></table>

- Five chips exactly — Features, Moves, Ideas, Habits, Routines — every one backed by real collections (habits now indexed; routines → sets; ideas → notes). Red-before-green test for the habits index.
- The reference's "textstream" line not copied (Symmphony branding); honest empty-state copy keeps the same hierarchy.
- No error state: local search cannot fail, so none is claimed.

### Welcome — accountless entry (IMG_4346)

<table><tr><th>Before (this build)</th><th>After</th></tr><tr><td>Boot straight into the tabs; any visitor skipped the pitch entirely.</td><td><img src="shots/after/welcome-dark.png" width="280" alt="Rebuilt Welcome"></td></tr></table>

- The accountless welcome per ADR-002: wordmark, display-role promise, tagline, "Your data stays yours — never shared, never sold.", one full-width "Open your book" → onboarding.
- The reference's provider buttons, email and password are gone — no account backend exists and none is faked.

### Onboarding — birth month/year (IMG_4345)

<table><tr><th>Before (this build)</th><th>After</th></tr><tr><td>One ISO date field, two extra steps, no explainer.</td><td><img src="shots/after/onboarding-light.png" width="280" alt="Rebuilt Onboarding"></td></tr></table>

- The reference's two selects (12 month chips + year Field, range-checked, partial-typing safe) replace the ISO field; privacy paragraph; collapsible "Why do you need this?" with the honest answer (age-appropriate tone per the machine's spec; never ranking; never leaves the device).
- Skip behaviour kept — nothing is mandatory.

### Settings (IMG_4366, IMG_4367)

<table><tr><th>Before (this build)</th><th>After</th></tr><tr><td>Appearance-only sections: Theme, Reduce motion, Haptics, Trust mode, plus Sync/Export/About.</td><td><img src="shots/after/settings-light.png" width="280" alt="Rebuilt Settings"></td></tr></table>

- Order and truth: User manual (shared five-plain-lines sheet) → Appearance (Theme, Reduce motion) → Behaviour (Haptics, Trust mode by default) → Notifications (one disabled, honest "Not built yet" Reminders row) → Sync → Data & Privacy (export/sample/reset) → About with build row.
- Default View, Language, Navigation/Moves/Bin, lock-screen timer cues: no honest backing — omitted, documented in parity row 22/23.

### Profile (IMG_4368)

<table><tr><th>Before (this build)</th><th>After</th></tr><tr><td>Identity card + stats + About you; no Cancel, no manual, no legal lines; back button silently discarded edits.</td><td><img src="shots/after/profile-light.png" width="280" alt="Rebuilt Profile"></td></tr></table>

- My Profile + Cancel/Save; unsaved edits block navigation (Discard prompt); user manual (shared sheet); Legal as three truthful plain lines (no fake links); account action stays the honest local-first line.
- Received / Feedback omitted — no such systems exist to back rows.

## Not yet rebuilt

Battle (Plan/Prep/Freestyle/Breakers), Book (My Book/Stance/Sessions), Reports, Search, Settings, Profile, Onboarding, Stance, log sheets. Rows 1–2, 5–8, 14–26 of the parity matrix hold the contract for each. This file gains their rows as they land; nothing is marked before a capture exists.
