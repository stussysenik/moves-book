## Context

The current tree already replaced the source product's dark red/condensed skin with a paper-like monochrome system, but the audit found structural gaps: control borders around 1.5:1, 24–38pt targets, a blank first paint while Bebas loads, a feature catalog with unrouted premium entries, an auth/paywall surface that the README explicitly says is not shipped, a Tabata resume that resets the phase, and several derived arrays recreated every render. The product is a training book: it should read like a well-set page, not a dashboard feed.

The target devices are an iPhone SE (320–375pt, 2–3GB RAM) and a base Pixel (360–412dp). Native performance and touch are primary; web is a first-class reading surface but not the deployment target.

## Goals / Non-Goals

**Goals:**

- A light-first, paper-and-ink reading surface with a genuinely designed dark mode.
- Every interactive element at 44×44pt or better, with visible focus and announced state.
- No dead machines, dead routes, dead feature entries or dead purchase language.
- Deterministic, drift-correcting clocks and single-flight writes.
- Instant first paint and no runtime webfont dependency.
- One set of tokens and primitives that a screen cannot bypass without review.

**Non-Goals:**

- Shipping payments, OAuth, server auth or a premium tier.
- Adding a component library, a second state library or a runtime font.
- Replacing XState with another state model.
- Native builds or store submission in this change.
- Paginated, page-turn reading (the reading column and section pacing are in scope; literal pagination is not).

## Decisions

### 1. Platform serif display, system sans body — no downloaded font

Display, page titles, figures and the wordmark use a platform serif stack (`Georgia` on iOS, `serif` on Android, `Georgia, "Iowan Old Style", "Times New Roman", serif` on web). Body, labels and controls use the platform sans.

**Why:** the book metaphor needs an editorial voice, and a system serif costs zero bytes and paints immediately. It also removes the blank first frame caused by `useFonts` and the Bebas dependency.

**Alternative rejected:** Newsreader/Source Serif via `@expo-google-fonts` — better cross-platform consistency, but a runtime asset, a loading gate and a larger bundle for a one-product app. **Alternative rejected:** pure Bebas wordmark — reads sportswear, not a book.

### 2. Paper/ink palettes with a separate control-border token

Light: canvas `#F6F4EF`, raised `#FCFAF6`, ink `#14130F`, muted `#4A473F`, faint `#6B675D`, decorative rule `#DAD4C7`, control border `#6B675D`. Dark: canvas `#12110F`, raised `#191815`, ink `#F2EEE4`, muted `#C3BCAD`, faint `#948D7E`, rule `#2E2B26`, control border `#8C8578`.

**Why:** the existing `border` step is a decorative hairline and cannot carry a 3:1 control boundary. A separate semantic token keeps both jobs honest.

### 3. Tightened shape language

Radii collapse to `sm 2 · md 4 · lg 6 · xl 8 · 2xl 12`; pills remain only for status badges. Surfaces keep one hairline and no shadow. The 3pt rail survives as the one recurring status cue, reduced to 2pt.

**Why:** the previous 14–24pt radii read as a generic mobile card kit. A near-square, rule-led surface reads as Carbon/editorial and costs nothing in performance.

### 4. One type scale with distinct figure and numeric roles

`display` and `title` are serif; `heading`, `subheading`, `body`, `bodySm`, `label`, `micro` are sans; `figure` is serif for stats; `numeric` is sans with tabular numerals for clocks. `wordmark` is serif.

**Why:** clocks cannot jitter as digits change; editorial stats gain gravitas from the serif. Separating the roles avoids forcing one face to do two jobs.

### 5. Touch targets are a primitive concern

`Chip`, `Checkbox`, `Switch`, `Stepper`, `IconButton`, `Segmented`, calendar cells and list rows carry explicit 44pt minimums. Tiny visual affordances (mastery bars, inline links, remove icons) get a wrapper or hit slop. Focus rings are drawn with `outline` on web so layout never shifts.

**Why:** the audit found 3pt-tall mastery bars and 26pt checkboxes with no hit slop. Enlarging only the visual would change the composition; enlarging the target does not.

### 6. Screen shell owns all four safe edges and the measure

`Screen` applies top, bottom, left and right insets, a 680pt max width and a footer that sits above the keyboard. The tab bar owns the bottom inset inside tabs; the shell still reserves it for stack routes.

**Why:** the current shell applies only the top inset and relies on the tab bar for the bottom. Cold stack routes and landscape notches were unpadded.

### 7. Remove absent product surfaces

Delete `auth` and `paywall` machines, `PremiumGate`, the `premium`/`trialEndsAt` settings fields and every unrouted feature. Keep 11 machines, each with a surface.

**Why:** the README says payments and real auth are non-goals; shipping a paywall sheet with prices contradicts that. A feature catalog that lists "Explore", "Remix" and "FlashCards" with no route is an unreachable interaction. Deleting is the smallest honest implementation.

**Migration:** persisted books may contain the removed settings keys; `parseBookEnvelope` already merges tolerated unknown keys. No wire-format change.

### 8. One drift-correcting ticker adapter

`apps/mobile/src/lib/useTicker.ts` runs one interval while active, reads `Date.now()` deltas and sends one `TICK` with whole elapsed seconds. All four clock screens use it. Tabata loses its entry-reset actions; transitions that enter a phase set the remaining time explicitly, so pause/resume preserves it.

**Why:** `setInterval(…, 1000)` drifts, pauses in the background and the Tabata entry action reset the phase on resume. The machine remains pure and testable; only the adapter knows wall time.

### 9. Derived data is computed once per dependency change

Filtered and sorted move arrays, session maps for the week strip and month sheet, and report inputs are memoized. `MoveRow` is memoized. Nested per-row `book.moves.find` calls in hot screens are replaced with maps where the list is long.

**Why:** `BookScreen` and `ReportsScreen` recreated `moves` every render, which invalidated their own memos; `WeekStrip` filtered all sessions seven times per render. These are cheap individually and visible on a 500-move book.

### 10. Writes stay synchronous in memory, asynchronous on disk

The `BookStore` contract is unchanged: commit the snapshot, enqueue the outbox, debounce JSON persistence. CRUD gaps are added as store methods with tests; no screen writes storage.

## Risks / Trade-offs

- **Platform serif variation** → Accept it; the stack is deliberate and the wordmark is the only brand object. Visual review on iOS and web; Android falls back to Noto Serif.
- **Removing premium/auth** → A future paid tier must reintroduce a machine with a real surface. The catalog test prevents a dormant machine from returning silently.
- **44pt targets on dense screens** → Some rows grow by 4–8pt. The reading measure and section spacing absorb it; no horizontal overflow at 320pt.
- **Timer catch-up after background** → A long background gap sends a large TICK. The machines clamp at zero, so the review/complete state is correct; the screen may jump to review on return, which is honest.
- **No windowing for 500 moves** → Memoized rows and simple surfaces are enough for a personal vocabulary; if profiling shows otherwise, a `FlatList` variant of `Screen` is the next step.
- **Schema keys removed** → Old books keep the keys in the JSON; they are ignored. No data loss.

## Migration Plan

1. Ship tokens/primitives behind the existing semantic names; screens keep compiling.
2. Remove dead machines/features and update the API catalog in the same commit.
3. Add the ticker adapter and Tabata fix with machine tests before touching screens.
4. Update routes, then run `typecheck`, `test`, `export:web` and a web visual pass.
5. Rollback is a revert of the change branch; persisted books are forward-compatible.

## Open Questions

- Should custom categories get a composer UI, or should the "Custom categories" claim be removed? Default: remove the unused `addCategory` path if no UI lands in this change.
- Should sessions ever be editable? Default: no — a log is a record. Mistakes are corrected by a future "void" entry, not by rewriting history.
