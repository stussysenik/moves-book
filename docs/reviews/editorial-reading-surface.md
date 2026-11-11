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

- **Is dark mode a real design or an inversion?** Designed separately: night canvas `#12110F`, raised `#191815`, ink `#F2EEE4`. Control borders rise to `#8C8578`. It is not a filter over light.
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
