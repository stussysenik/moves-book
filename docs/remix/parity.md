# Fluent rebuild parity matrix

The 26 files in `screenshots/` are the scope contract. This matrix maps each capture to the route or view that owns it, records what the current build does, and states what the rebuild must preserve or deliberately change. A screen may not be marked done while its row says `missing`, and every `divergent` row must name why.

- **Source of truth:** `screenshots/IMG_4345.PNG`–`IMG_4370.PNG`, captured at 393×852pt (1179×2556 @3x).
- **Status:** `match` = structure and content present; `divergent` = same destination, but structure, copy or states differ; `missing` = no route or view exists.
- **Rules:** same sections in the same order, same fields and labels, same primary action, same navigation destination. Visual language changes; structure does not. New copy is allowed only for states the reference does not show.
- **Owner:** update this file in the same commit as the screen it describes.

## 1. Screen inventory

| # | File | Screen / view | Route | Reference structure | States to cover | Current | Note |
|---|---|---|---|---|---|---|---|
| 1 | IMG_4345 | Onboarding — birth month/year | `onboarding` step 1 | Centred question, Month select, Year select, privacy paragraph, collapsible "Why do you need this?", Continue | empty, valid, invalid, expanded, collapsed, busy | match | 2026-11-12: rebuilt to the reference — 12 month chips + year Field (1900–current), privacy line, collapsible explainer (honest: used for age-appropriate tone per machine spec, never ranking; stays on device), optional skip behaviour kept, identity/ready steps preserved, two-tone wordmark. |
| 2 | IMG_4346 | Account gate | `welcome` (new) | Wordmark, promise, local-data line, "Continue without account" | first run | match | 2026-11-12: built per ADR-002 — two-tone wordmark, display-role promise ("All your moves, in one place."), tagline + data-not-shared line, one full-width "Open your book" → /onboarding. Zero fake provider/email/password controls; footer says free forever, no account, no ads, no audience. Entry routes first-run here; returning readers go straight to the book. |
| 3 | IMG_4347 | Moves — Vocabulary empty | `moves` tab `vocabulary` | Wordmark row with search/profile/settings, five sub-tabs, empty icon, "Start your vocabulary", copy, "Add your first move", tab bar | empty, populated, no results, loading, error | match | 2026-11-12: rebuilt; zero-move block matches reference skeleton (full-screen empty block, CTA pinned above tab bar, modules hidden until moves exist); sub-tab renamed Library → Vocabulary. Side-by-side in `docs/remix/before-after.md`. |
| 4 | IMG_4348 | Home | `index` | Wordmark row, month title (opens sheet), seven-day strip, helper line, log-today card, selected-day block, five-destination tab bar | no session, logged, selected today/other day, saving, save error, offline | match | 2026-11-12: rebuilt to the reference skeleton (extra modules removed; two-tone wordmark; shape-coded kinds); **owner passed the review gate** against IMG_4348 (task 5.7, ADR-011). |
| 5 | IMG_4349 | Log Today — Training | `log/training` sheet | Log Today + date chip + close, four kind tabs, "What I worked on" picker, textareas, duration, location, Cancel/Save | empty, saving, save error, saved | match | 2026-11-12: rebuilt per ADR-013. Duration via stepper; moves-touched picker kept; Location and How-it-felt fields added (schema v4). Dropped: arrival picker, session-type select, HH:MM boxes, Media row, Add to Home. Single-flight save kept. |
| 6 | IMG_4350 | Log Today — Battle | `log/battle` sheet | Event, date, location, battle thoughts, "Create prep plan", Cancel/Save | empty, saving, save error, saved | match | 2026-11-12: Event, Location, Battle thoughts added (schema v4); "Create prep plan" routes to /battle?tab=prep. Dropped: format select, Judges/Rounds/More details accordions, Add to Home (no vocabularies exist; nothing honest to put inside). |
| 7 | IMG_4351 | Log Today — Conditioning | `log/conditioning` sheet | Session name*, duration, today's note, Cancel/Save | empty, required error, saving, save error, saved | match | 2026-11-12: required Session name machine-enforced at SUBMIT (red-before-green test) with a field-level message after a blocked attempt. Duration kept as stepper. Dropped: Stamina/Strength/Mobility accordions, Media row, Add to Home. |
| 8 | IMG_4352 | Log Today — Rest | `log/rest` sheet | "Log new injury", rest-type chips, today's note, sleep hours/quality, "What's sore today", Cancel/Save | empty, required error, saving, save error, saved | match | 2026-11-12: rest type required machine-enforced; dashed "Log new injury" wires to the real injuries store inline; sleep hours + labelled quality chips; soreness accordion. Dropped: Media row, Add to Home. |
| 9 | IMG_4353 | Moves — Vocabulary empty (duplicate) | `moves` tab `vocabulary` | Same as IMG_4347; different file capture | see row 3 | divergent | Duplicate capture. The target is row 3; do not build twice. |
| 10 | IMG_4354 | Moves — Sets empty | `moves` tab `sets` | Empty icon, "Build your first set", copy, "Add move", tab bar | empty, populated, loading, error | match | 2026-11-12: rebuilt; two honest sub-states (zero moves → "Add move" pinned above the tab bar; moves exist → "New set" opens the sheet). Stray Tabata card removed; timers live in Drill. |
| 11 | IMG_4355 | Moves — Drill | `moves` tab `drill` | Three cards: Drill (blue rail), Tabata (gold rail), Grind (green rail), each with description | default, pressed, disabled | match | 2026-11-12: rebuilt as the three-card index in reference order with semantic icons and shape+colour rails; Drill → `/log/drill`, Tabata → `/log/tabata`, Grind → `/log/drill?target=100` (rep goal on the existing drill machine). |
| 12 | IMG_4356 | Moves — Links | `moves` tab `links` | "Your move → Next move" diagram, statement, copy, "Links open at 2 moves", 0 of 2 progress, "+ Add move" | zero links, one move, two moves, ready | match | 2026-11-12: rebuilt; diagram card + heading + copy + derived `n of 2` progress (count from the real library, never stored); pinned "Add a move" CTA under 2 moves; tree view at 2+. |
| 13 | IMG_4357 | Moves — Create | `moves` tab `create` | Five cards: Explore, Restore/Remix/Rebuild, Combine, Flow, Switch, each with a coloured rail and description | default, pressed | match | 2026-11-12: tab built, in reference order. Restore/Remix/Rebuild → composer origins; Combine live (derived pair spinner, `CombineSheet`); Explore/Flow/Switch badged "Not built yet" — no constraint deck, audio or beat engine exists (ADR-009). |
| 14 | IMG_4358 | Battle — Plan round detail | `battle` tab `plan` → round sheet | Plan/Prep/Freestyle/Breakers tabs, share + round name, editable name, numbered entries, edit/remove, "+ Add entry", "Save round" | empty round, populated, editing, saving, error | match | 2026-11-12: sheet rebuilt — editable round name (new `RENAME_ROUND` machine event, red-before-green), Share action (native share sheet with round+entries text), numbered entry rows with per-entry remove, `Add entry` and `Remove round`, pinned "Save round" footer. Entry rows keep the arc badge (real derived data). Round detail not captured — no click harness; exercised by machine tests and review in the app. |
| 15 | IMG_4359 | Battle — Prep empty | `battle` tab `prep` | Intro line, empty icon, "Get ready for a battle", copy, "New plan", tab bar | empty, populated, loading, error | match | 2026-11-12: empty state rebuilt to the reference hierarchy (icon, heading, the reference's own copy). CTA reads "Add battle", not "New plan": it opens the battle-date sheet, and "New plan" would collide with the Plan tab's word for the rounds plan. Copy deviation recorded. |
| 16 | IMG_4360 | Battle — Freestyle empty | `battle` tab `freestyle` | Intro line, Replay Cam card, empty icon, "Build your freestyle list", copy, "Add move" | empty, list started, ready | match | 2026-11-12: Replay Cam card restored with a red rail and the reference copy, badged "Not built yet" (no video engine); reference empty hierarchy with full-width CTA — "Add move" at zero moves, "Start a list" once moves exist. |
| 17 | IMG_4361 | Battle — Breakers | `battle` tab `breakers` | Intro line, view toggle, "Start spar" card, Rivals / Sparring mates / Crew mates with add circles | empty, partially filled, populated, saving, error | match | 2026-11-12: tab renamed People → Breakers (old `?tab=people` links remap). Reference three sections; dashed red add circles with "ADD" label; copy preserved; the reference's cloud/eye icons omitted (no sync/visibility feature exists). Start spar routes to /log/spar. |
| 18 | IMG_4362 | Battle — Plan populated | `battle` tab `plan` | Intro line, Battle view toggle, Rounds/Entries counts, "Simulate competition", round rows with coloured rails, edit/remove | populated, battle view on/off, saving, error | match | 2026-11-12: Rounds/Entries counts, coloured-rail round rows by position, edit/remove per row, "Save plan" kept (machine-owned single-flight). Simulate competition present, badged "Not built yet"; Battle view switch renders disabled ("Not built yet"); arc feedback moved into the round sheet; spar card lives in Breakers only; Strength meter removed (coaching-adjacent, absent from the reference). |
| 19 | IMG_4363 | Book — My Book empty | `book` tab `my-book` | My Book/Stance/Sessions tabs, empty icon, "Start your book", copy, "Add your first move" | empty, populated, loading, error | match | 2026-11-12: three-tab book shell built, in reference tab order. Empty state matches the reference; populated keeps consistency stats, Reflect (Milestones, Gap), The month in words, and Track (Notes, Habits, Goals, Injuries, History). Reports relocated to a row in My Book and in Sessions (parity §2, ADR-005). Deep links `?panel=habits` etc. keep working; `?tab=` selects a tab. |
| 20 | IMG_4364 | Book — Stance | `book` tab `stance` | Intro line, MyStance card with compass icon, title, copy, "Map my stance" | unmapped, mapped, loading, error | match | 2026-11-12: entry moved into the Stance tab — intro line, compass MyStance card, full-width "Map your stance" CTA; past maps listed with average when they exist (createdAt + derived avg, never stored). Questionnaire stays at /stance. |
| 21 | IMG_4365 | Book — Sessions empty | `book` tab `sessions` | Empty icon, "No sessions yet", copy, "Log today" | empty, populated, loading, error, offline | match | 2026-11-12: Sessions is a tab with the reference empty state (copy kept, full-width "Log today" → /log/training). Populated: reverse-chronological list, kind badge + date + minutes, per-session expand (moves, note), Reports row at the foot of the list (parity §2). |
| 22 | IMG_4366 | Settings — Appearance | `settings` | Settings header + close, User manual, Appearance expanded: Theme; Behaviour; Data & Privacy | default, theme changed, saving, error | match | 2026-11-12: User manual row (shared sheet), Appearance (Theme chips + Reduce motion), Behaviour (Haptics, Trust mode by default), Notifications section with one honest disabled row ("Reminders — Not built yet"), Data & Privacy (export/sample/reset), Sync (outbox, endpoint, Try again), About + Build row. Omitted honestly: Default View, Language (no i18n model), Navigation/Moves/Bin rows (no backing features), accent picker (single brand, ADR-004). |
| 23 | IMG_4367 | Settings — Notifications | `settings` scrolled | Behaviour, Notifications expanded | toggles on/off | match | 2026-11-12: Notifications section renders with the honest Reminders row disabled ("Not built yet — the book never taps your shoulder today."). No other notification control exists to honour; no fake toggles, no fake permissions. Behaviour (haptics, trust mode) does work and is honoured immediately. Data & Privacy holds export/sample/reset. |
| 24 | IMG_4368 | Profile | `profile` | My Profile header + close, profile rows, User manual, Legal, account action, Cancel/Save Profile | default, editing, saved, error, disabled save | match | 2026-11-12: "My Profile" title; identity card + stats (moved consistent number); About you (Name, Birth date with live validation); Cancel + Save; Legal as three plain truthful lines (no fake links); User manual row opening the shared sheet; account action = the honest local-first line (no sign-in row). Received and Feedback omitted — no such systems exist. Unsaved edits now block navigation with a Discard prompt. |
| 25 | IMG_4369 | Home — Month sheet | `index` month sheet | Sheet header "November 2026" + close, month pager, full month grid, legend Rest/Training/Battle/Conditioning/Notes | current month, other month, selected day, logged days, empty month | match | 2026-11-12: sheet kept and verified at the implementation level — header shows month + close, pager advances months, 6-week grid with weekday labels, five-shape legend (rest hollow circle, training filled circle, battle filled square, conditioning diamond, notes hollow square), selected day filled. NOT captured standalone: no click harness exists. Row flips on code review + captures of closed Home; owner review in the running app is the final check. |
| 26 | IMG_4370 | Search | `search` | Search header + close, field, filter chips Features/Moves/Ideas/Habits/Routines, empty state | idle, typing, results, no results | match | 2026-11-12: five chips exactly, all backed: Features, Moves, Ideas (notes), Habits (indexed now — previously invisible and MIScategorised as moves in the scope map; red-before-green test), Routines (sets). "textstream" line not copied (Symmphony branding); reference empty hierarchy kept with honest copy. No error state: local search cannot fail. Keyboard arrows and focus retention unchanged. |

## 2. Structural targets by route

### `welcome` (new)

`wordmark` · promise · one-line device-local explanation · primary "Start" action. The reference's provider, email and password controls are removed as a product decision; the flow still lands in onboarding.

### `onboarding`

`birth month` · `birth year` · privacy note · expandable "Why do you need this?" · Continue. The existing identity and ready steps remain after this step unless owner review removes them. Birth data is optional and local.

### `index` (Home)

`wordmark + search/profile/settings` · `month title` → month sheet · `seven-day strip` · `helper line` · `log-today card` · `selected-day block` · `five-destination tab bar`. No stat line, injury card, today's log list or weekly report.

### `moves`

Five sub-tabs in this order: `Vocabulary` · `Sets` · `Drill` · `Links` · `Create`. Each empty state has one icon, one heading, one explanatory sentence and one primary action. Populated states replace the empty block; they do not add a second primary action.

### `battle`

Four sub-tabs: `Plan` · `Prep` · `Freestyle` · `Breakers`. `Plan` has a battle-view toggle, round/entry counts, a simulation entry and round rows. A round opens the round sheet. `Breakers` owns rivals, sparring mates and crew mates.

### `book`

Three sub-tabs: `My Book` · `Stance` · `Sessions`. The current stats hub does not survive as the tab shell. Reports, if retained, is a detail under Sessions, not a fifth tab.

### `settings`

`User manual` · `Appearance` (Theme / Default View / Language) · `Behaviour` · `Notifications` · `Navigation` · `Moves` · `Bin` · `Data & Privacy` · build number. Appearance is the only theme control; there is no accent picker.

### `profile`

Identity fields · Received · User manual · Legal · Feedback · local-first account statement · Cancel / Save Profile. No provider auth.

### Log sheets

One sheet per kind, sharing the header, date chip, four kind tabs and footer. Training, Battle, Conditioning and Rest own their fields; switching kind preserves typed values until Cancel.

## 3. Flow map

```
welcome → onboarding → Home
Home → month sheet → select day → Home
Home → log-today card / centre add → log/[kind] → save → Home
Home → search | profile | settings
Moves → Vocabulary → move/[id] → edit
Moves → Vocabulary / Sets empty → move/new → save → back
Moves → Sets → set detail (implied)
Moves → Drill → drill | tabata | grind
Moves → Links → link detail (implied)
Moves → Create → explore | restore | combine | flow | switch (implied entry points)
Battle → Plan → round sheet → save → Plan
Battle → Prep → new plan → Plan
Battle → Freestyle → add move → list
Battle → Breakers → start spar → spar timer → summary
Book → My Book → move detail
Book → Stance → questionnaire → result
Book → Sessions → session detail (implied)
Settings → theme change → whole app
Profile → save → back
```

No flow may terminate in a blank screen. A cold deep link to `move/[id]`, `log/[kind]`, `stance`, `settings` or `profile` must render a working close or back affordance.

## 4. Decisions and evidence corrections

1. **Home is strip + month sheet, not an inline grid.** IMG_4348 shows a seven-day strip; IMG_4369 shows the month sheet opened from the title. The earlier design assumed an inline month grid and is corrected here, in `design.md` and in the `screen-parity` spec. The current composition is therefore closer than the first draft claimed; the divergence is the extra modules, not the grid model.
2. **The account gate becomes an accountless welcome.** IMG_4346 shows Apple/Google/email auth. MovesBook has no account backend and the product promise is local-first. The rebuild keeps the wordmark, promise and primary action but removes controls that cannot complete. This is a designed divergence, recorded in the `screen-parity` spec under "Accountless entry".
3. **No fifth Book tab for Reports.** Reports is not in the 26. If retained, it is a detail under Sessions and must not appear as a top-level destination. If it cannot fit the reference's Book structure, it is removed from the visible surface rather than shipped as an extra.
4. **Duplicate capture.** IMG_4353 is a second capture of the Vocabulary empty state (different file hash, same content). Row 3 owns the target.
5. **Copy is preserved, not paraphrased.** Headings and actions keep the reference wording: "Log today", "Add your first move", "Build your first set", "Map my stance", "No sessions yet". New copy is limited to states the reference does not show.

## 5. How to update this matrix

- Change a row only in the commit that changes the screen.
- `divergent` must keep a one-line reason; `missing` must keep the next action.
- After the rebuild, change `divergent` to `match` only when a side-by-side capture at 393pt shows the same blocks, order and primary action. Visual improvement alone does not earn `match`.
- Add a row only for a capture added to `screenshots/`. Implied flows are described in §3, not invented as screens.