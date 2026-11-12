# Grill review — editorial reading surface

Reviewed against the brief: light-first editorial reading surface, staff-level interaction polish, 44pt targets, deterministic machines, honest CRUD, no lag on an iPhone SE or base Pixel, and the smallest amount of code that satisfies all of it.

Mode: grill. The point is to find the cracks before a user does.

## 🔥 Critical Issues

These block the change. Each one is a contradiction between what the product claims and what it ships.

1. **The purchase surface contradicts the README.** `README.md` says "No billing SDK or paywall surface ships in this build." `paywall` and `auth` are registered machines, `PremiumGate` renders prices, and `SettingsScreen` exposes an account row. A reviewer cannot tell whether this is a product or a demo. Delete the machines, the gate and the settings fields. Keep 11 machines, each with a surface.

2. **The feature catalog points at routes that do not exist.** `FEATURES` lists "Explore", "Remix" and "FlashCards" with routes the router cannot resolve, and marks several entries `premium: true` while no purchase flow exists. Search is therefore a dead end in a product whose whole premise is "find your vocabulary." Trim the catalog to shipped routes and make `premium` disappear.

3. **Pause resets the Tabata phase.** `tabataMachine` enters `work`/`rest` through an action that rewrites `remaining` from config. `PAUSE` then `RESUME` re-enters the phase and restarts the countdown. A user pausing at 12 seconds resumes at 20. That is a correctness bug in the one screen where the clock is the product.

4. **Control boundaries fail 3:1.** The resting `border` token is a decorative hairline (~1.5:1). Inputs, outline buttons, chips and segmented controls use it as their only boundary. Against paper, the control nearly vanishes. A separate `borderControl` token is required; decorative rules keep the hairline.

5. **Small controls are not tappable.** The mastery bar is 3pt tall with no wrapper, checkboxes render at 26pt, and several icon buttons are 32–36pt. A 44pt effective target is a primitive concern, not a per-screen fix.

6. **The first frame is blank.** `_layout.tsx` holds render behind `useFonts(BebasNeue)`. On a cold start with a cold cache, the user sees the splash and then nothing while a display font downloads. A platform serif paints instantly and costs zero bytes.

7. **The drill never reaches `finished`.** The screen writes the session directly and navigates away. The machine's terminal state — the thing that makes the write single-flight — is bypassed. Wire `FINISH` and assert one write in tests.

8. **Future days can be logged.** `WeekStrip` allows selecting a future date and `log/[kind]` accepts any `?date=`. The book must never record a session that has not happened. Guard the machine and the store, and fall back to today on a bad deep link.

## ❓ Questions

Answered by the design, listed so the answers are auditable.

- **Is dark mode a real design or an inversion?** Designed separately: night canvas `#12110F`, raised `#191815`, ink `#F2EEE4`. Control borders rise to `#7A7468`. It is not a filter over light.
- **Does light-first mean ignoring system dark?** No. `themeMode: "system"` still follows the OS; light is the default for a new book, not a forced mode.
- **Can a user finish without a profile?** Yes. Skip on any onboarding step marks the book onboarded and preserves typed answers. A name and birth date are optional forever.
- **What happens to old books with `premium`/`trialEndsAt`?** `parseBookEnvelope` merges tolerated unknown keys, so they persist harmlessly. No migration step is needed; removing the read path is enough.
- **Are sessions editable?** No. A session is a record of what happened. Mistakes are corrected by a future entry, never by rewriting history.
- **Is the serif a brand risk?** Georgia on iOS and `serif` on Android differ. Accepted: the wordmark is the only brand object, and the alternative is a runtime webfont that delays first paint.

## ⚠️ Risks and Edge Cases

- **Platform serif variance.** Android falls back to Noto Serif, which is wider. Headings must wrap, not clip. Verify at 320pt with large text.
- **44pt targets on dense screens.** Rows grow 4–8pt. The measure and section spacing absorb it, but the month sheet is the tightest surface; check it first.
- **Background catch-up.** A 30-second background gap produces one large `TICK`. Machines clamp at zero and land in review/complete, which is honest but may surprise. The screen should say the round ended while away.
- **Removing premium.** A future paid tier must reintroduce a machine with a real surface. The catalog test is the guard against a dormant machine returning silently.
- **No windowing.** 500 memoized rows are fine; 5,000 are not. The budget is a personal vocabulary, not a social feed. If profiling disagrees, add a `FlatList` variant of `Screen`.
- **Keyboard on the last field.** The save action must stay above the keyboard on the log form and the move composer. A pinned footer without keyboard avoidance is worse than no footer.
- **Cold deep links.** A pushed route with no history needs a close action that returns to the tab shell. `router.back()` alone does nothing.
- **Web focus.** Pressable scaling must not replace the focus ring. Draw `outline` outside the control so layout never shifts.

## 💡 Counter-Arguments

- **"Add a component library instead of hand-rolling primitives."** Rejected. The primitives are ~600 lines and encode this product's tokens. A library would add bundle weight and a second visual language for no interaction the book needs.
- **"Use a custom serif for consistency."** Rejected for this change. It costs a runtime asset and a loading gate; the book reads fine in Georgia and Noto Serif. Revisit only if the wordmark becomes a real brand asset.
- **"Paginate the reading view."** Rejected. The reading column, section pacing and measure are in scope; literal page-turns are a different product.
- **"Keep the paywall behind a flag."** Rejected. A flag is still a surface, still needs tests and still contradicts the README. Delete it; reintroduce it with a real checkout.
- **"Windowing everywhere."** Rejected as premature. Memoized arrays and rows meet the stated device budget. Measure first, then add complexity only where the profile demands it.

## ✅ What Would Convince Me

- `bun run typecheck`, `bun run test` and `bun run export:web` pass, with the new machine tests for pause/resume, zero-rep drills, double submit and future dates.
- A contrast check shows body text ≥ 4.5:1 and every control boundary ≥ 3:1 in both modes.
- Every interactive element measures ≥ 44×44pt, including mastery bars, calendar cells and inline remove actions.
- `GET /agent/machines` returns 11 machines, each with a non-empty surface, and no catalog entry points at a missing route.
- A cold start paints the shell and reading content without waiting for a font.
- A 500-move fixture opens the library and search without a long task over 50ms, and the timer adapter sends one TICK per elapsed second after a background gap.
- The diff removes more surface than it adds: no premium, no auth, no dead feature, no second state library.
- A human has reviewed the diff and run the checks. A generator saying "done" is not evidence.

## Resolution — 2026-11-12

All eight blockers were closed before this review was accepted. The fixes are in commits
`9a97382`, `b3da054`, `0943ef1` and the polish commits that follow them.

1. **Premium/auth removed.** `auth` and `paywall` machines, `PremiumGate`, `usePremium`, trial
   fields and the settings account row are gone. `MACHINE_CATALOG` has 11 entries, each with a
   surface, and a catalog test fails if a dormant machine returns.
2. **Catalog trimmed.** `FEATURES` has 29 entries, all routed, with no `premium` flag. Search
   indexes only shipped routes; the catalog test asserts routes, copy, keywords and the absence
   of `premium`.
3. **Tabata pause fixed.** Entering `work`/`rest` sets `remaining` only on a fresh phase; `PAUSE`
   freezes it and `RESUME` re-enters the phase without rewriting it. Tests cover pause at 12s,
   double pause, resume and abort.
4. **Control boundaries separated.** `borderControl` is a distinct token: light 3.12–3.56:1 and
   dark 3.55–4.07:1 against canvas, surface and raised. Decorative rules keep the quiet hairline.
5. **44pt targets enforced in primitives.** `IconButton`, `Chip`, `Checkbox`, `Switch`,
   `Stepper` and `Segmented` clear 44pt. Calendar cells, mastery bars and inline remove actions
   have 44pt wrappers. The mastery bar is one press target with a label, not ten unlabeled slivers.
6. **Font gate removed.** No `@expo-google-fonts` package, no `useFonts` hold. Display, title,
   figure and wordmark use the platform serif; body and UI use the system sans. First content
   paints in the 360–410ms range in the throttled harness with no font request.
7. **Drill reaches `finished`.** `FINISH` is the only terminal transition, Save goes through the
   machine, zero reps cannot finish, and the machine tests assert a single write. The screen no
   longer writes a session behind the machine's back.
8. **Future dates guarded.** `WeekStrip` will not select a future day, the month sheet disables
   future cells, and `sessionLogMachine` plus `BookStore` clamp or reject a future date. `OPEN`
   clamps a cold deep link to today.

Additional findings from the same pass:

- **Windowing.** The 500-move library now renders through `FlatList` with 3-row initial and
  batch windows inside a non-scrolling `Screen`. At normal speed the mount produces zero long
  tasks; under a 4× CPU throttle it produces one 50–57ms mount task, with scroll frames at
  17–28ms. This is recorded as a caveat, not hidden.
- **Search idle.** An empty query returns no results instead of an arbitrary slice of the book.
  The idle screen says "Search the book"; the result footer (privacy line and arrow targets)
  appears only when there are results.
- **Contrast.** Text is 14.20–17.83:1, muted text 7.80–9.99:1, faint text 4.74–5.72:1, control
  borders 3.12–4.07:1, accents 6.44–17.80:1, status colors 5.93–11.69:1 across the three
  adjacent surfaces in both themes.
- **Visual pass.** 25 route/view combinations at 320, 375 and 1440pt in light and dark render
  with no page errors and no horizontal overflow.

The trade-off at the end of the review still stands: a real device, a native build, payments
and a real auth provider were not exercised. The profile is a production web export in Chrome
with CPU throttling, not an iPhone SE.
