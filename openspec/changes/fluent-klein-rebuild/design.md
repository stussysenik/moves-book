## Context

The repository is structurally close to the reference: calendar-first Home, a move vocabulary, battle planning, a training log, a five-destination tab bar with a centre add action. The surface is not. `editorial-reading-surface` moved it to warm paper, a platform serif and four interchangeable accents; the reference is dark, condensed, high-contrast and unmistakably a breaking app. The palette is now locked and committed (`78c5b6e`, `docs/remix/colors.html`) as **Klein Graphite**: pure zinc neutrals, IKB as the single brand, hairlines instead of shadows.

The rebuild is judged as a portfolio artifact: the 26 screenshots must be recognisable at a glance, then visibly better on inspection. Better means system, not novelty: Fluent 2 tokens, honest states, measured accessibility, and copy a 12-year-old or a 60-year-old can read. No Breakdex surface appears anywhere.

Current constraints:

- Expo + React Native + Expo Router; web export is the review surface.
- `packages/core` is pure; `packages/data` owns persistence; `packages/design` owns every visual decision.
- `SCHEMA_VERSION = 2`; `Settings` carries `accent: AccentId` and `themeMode`.
- The reference screenshots are the scope contract; the live guide supplies missing states and copy.
- No native build is part of this change; web screenshots and machines are.

## Goals / Non-Goals

**Goals:**

- One Fluent 2 system: two token layers, one type ramp, 4pt geometry, hairline depth, stateful primitives.
- Klein Graphite in light and dark, derived from IKB, with every text and control token contrast-checked.
- All 26 reference screens and their implied flows at structural parity, with a written matrix as the gate.
- Accessibility as a build constraint: 4.5:1 text, 3:1 boundaries, 44pt targets, 200% text scaling, colour-blind-safe status, focus and reduced motion.
- One brand; the accent setting and all its branching removed with a tested schema migration.
- TDD for every machine, store and migration change; typed contracts; measured performance.

**Non-Goals:**

- New product surfaces: schools, classes, stage planner, premium, creator packs, social.
- Native store builds, payments, real auth or a backend sync service.
- A component library dependency (`@fluentui/react-components` is web-only and not used).
- A second brand theme, accent picker or per-screen palette.
- Literal pixel copying. Silhouette and structure are the contract; the visual language is the improvement.

## Decisions

### 1. Klein Graphite is the only palette

Light is paper: `bg #FFFFFF`, `surface #FFFFFF`, `raised #F4F4F5`, `border #E4E4E7`, `borderControl #8A8A8F`, `text #09090B`, `muted #52525B`, `faint #6B6B73`, `accent #002FA7`. Dark is graphite: `bg #09090B`, `surface #121212`, `raised #18181B`, `border #27272A`, `borderControl #71717A`, `text #FAFAFA`, `muted #A1A1AA`, `faint #8A8A93`, `accent #335CFF`, `accentForeground #8FA8FF`. Wordmark: `#002FA7` on paper, `#2F55E8` on graphite. Status: danger `#B42318`/`#FF8A80`, success `#15803D`/`#7EE2A8`, warning `#854D0E`/`#F5C56B`.

The first contrast pass corrected two light-mode values: `textFaint` moved from zinc-500 `#71717A` (4.40:1 on `#F4F4F5`) to `#6B6B73` (4.81:1), and `borderControl` moved from `#8E8E93` (2.97:1 on `#F4F4F5`) to `#8A8A8F` (3.13:1). Both changes are visually negligible and make the tokens valid on `surfaceRaised`, not only on white.

**Why:** the neutral ramp is what makes one blue read as an event. Blue-tinted neutrals made the first study feel like a theme; zinc makes it feel like a product. IKB cannot be dark-mode text (1.86:1 on `#09090B`), so the ramp supplies a fill and a foreground role.

**Alternative rejected:** cool blue-grey neutrals — pleasant, but every surface competes with the accent. **Alternative rejected:** red as brand — the reference's choice, and the reason its small labels fail AA at 3.98:1.

### 2. Two token layers, aliases at the boundary

`tokens.ts` exposes `BRAND` and mode-specific neutral ramps as global values, then a `Theme` object of semantic aliases. Components import aliases (`colors.textMuted`, `space("4")`, `type.body`), never a ramp step. The theme builder takes only `mode`; there is no accent argument.

**Why:** Fluent 2's value is the separation between raw values and roles. It is also what makes the accent removal a one-file change rather than a screen sweep.

### 3. A grotesque ramp, one condensed exception

UI roles use the platform grotesque with tightened tracking at display sizes. `wordmark` alone uses the condensed face. The serif display voice and the runtime font gate are removed.

Ramp: `display 34/38 600 -0.03em` · `title 28/32 600 -0.02em` · `heading 20/26 600 -0.02em` · `subheading 17/24 600 -0.01em` · `body 16/24 400 -0.01em` · `bodySm 14/20 400 0` · `label 14/20 500 0.01em` · `micro 12/16 500 0.06em` (non-essential metadata only) · `numeric 16/20 600 tabular` · `wordmark 19/1 condensed 400`.

**Why:** Fluent 2's ramp is a neutral grotesque; the reference's recognition lives in layout and the wordmark, not in every heading being condensed. A 16pt body floor and a 14pt label floor are the kid/senior concession; nothing essential drops below 12pt.

**Alternative rejected:** condensed headings everywhere — closer to the screenshot, but it turns the whole app into a poster and damages reading at 200% text size.

### 4. Hairlines and neutral steps carry depth

Cards use a 1px `border` plus `surface`; nested panels use `raised`. Shadows are removed. Sheet scrims are the only overlay. Radii: `0/2/4/6/8/12/16/pill`, with cards at 10–12 and controls at 6–8.

**Why:** shadows smear on near-black, cost GPU on scroll and read as a generic mobile kit. A border survives every display and is inspectable in code review.

**Trade-off:** a sheet on graphite needs a visible `borderStrong` edge and a scrim; without either it merges into the page.

### 5. One brand, schema v3

`Settings` keeps `themeMode` (`light | dark | system`), `reduceMotion`, `haptics`; `accent` is removed. `SCHEMA_VERSION` becomes 3. The migration drops `accent`, preserves every other field, is idempotent, and is covered by fixtures written before the implementation.

**Why:** a single brand is a product decision, not a preference. Keeping the key would keep dead branching and a false choice in Settings.

**Rollback:** the old build ignores the unknown key; no downgrade migration is needed.

### 6. Fluent 2 primitives, typed at the edges

The primitive set: `Button`, `IconButton`, `Field`, `TextArea`, `Select`, `Checkbox`, `Switch`, `Stepper`, `Segmented`, `Tabs`, `Card`, `ListRow`, `Badge`, `Sheet`, `Skeleton`, `EmptyState`, `InlineError`, `Screen`, `AppBar`.

Rules:

- Variants are string unions, not boolean piles: `variant: "primary" | "secondary" | "subtle" | "danger"`, `size: "sm" | "md"`.
- Generic collections are generic over their value (`Segmented<T extends string>`), so callers get narrowed callbacks.
- Error is `string | undefined`, not a boolean plus a message.
- `loading` is allowed as a boolean because it is orthogonal to `disabled`; the button renders busy and disabled together.
- Every control owns its 44pt hit area and focus ring; screens do not add hit slop ad hoc.
- Icons are semantic names; no raw glyphs.

**Why:** the previous primitives leaked layout decisions into screens and made states inconsistent. Typed variants make illegal combinations unrepresentable (Matt Pocock's rule) and keep the screen code declarative.

### 7. Screen parity is a document, then a build

`docs/remix/parity.md` maps all 26 image files to a route plus view (tab, sheet, step) and records `match | divergent | missing` with a note. Home is rebuilt first at 393pt as the visual proof; every later screen is checked against the matrix.

Route inventory: `welcome`, `onboarding`, `index` (Home plus month sheet), `moves` (Vocabulary, Sets, Drill, Links, Create tabs), `move/[id]`, `move/new`, `battle` (Plan plus round detail, Prep, Freestyle, Breakers), `book` (My Book, Stance, Sessions), `search`, `profile`, `settings`, `stance`, `log/[kind]`, plus tab and sheet views.

Two evidence corrections from the matrix pass:

- The reference Home is a seven-day strip with a month title that opens a full-month sheet (IMG_4348, IMG_4369). It is not an inline month grid; the earlier assumption is corrected here and in the spec.
- The reference account screen (IMG_4346) is an account gate the local-first product cannot honour. It maps to `welcome`, which keeps the wordmark, promise and primary action, states that the book lives on this device, and continues to onboarding. No provider or password control renders.

`reports` is not in the reference inventory. It is retained only as a detail reachable from Sessions if it can be expressed as part of the reference's Book structure; it must not become a fifth Book tab or a top-level destination.

**Why:** 26 images against 13 route files means several screenshots are states of the same route. A matrix prevents both omission and scope creep.

### 8. Accessibility is a gate, not a checklist

- Text 4.5:1 against its actual surface; large text 3:1; controls and focus 3:1.
- Status always paired with icon, label or shape; verified in grayscale and three colour-blind simulations.
- 44×44pt targets with 8pt separation; calendar cells use an invisible 44pt wrapper around the 26pt circle.
- 200% text scaling: no fixed text heights, no ellipsised values, primary action always reachable.
- Focus visible at 2px with 2px offset; sheets trap focus and restore it.
- Reduced motion collapses transitions to zero.
- Copy: sentence case, concrete verbs, no breaking jargon in primary labels, errors say what to do.

**Why:** the reference's 8–10pt labels and 3.98:1 red are exactly the failures a portfolio piece cannot repeat. The audience includes kids learning vocabulary and older breakers reading in a dim studio.

### 9. Machines stay pure; TDD covers the seams

Existing machines keep their contracts. New behaviour (session log, move create, spar) is added as `MachineSpec` + catalog entry + tests for guards, single-flight saves and forbidden transitions. Storage and network effects stay in adapters and return as `SAVED` / `FAILED`.

**Why:** the repo already treats machines as contracts; the rebuild must not regress that while changing every surface. Tests are written red first, and a bug fix ships with its reproduction.

### 10. Motion is short and optional

`MOTION`: `fast 120ms`, `normal 200ms`, `slow 320ms`; easings `standard`, `decelerate`, `accelerate`. Sheets slide 12pt and fade; screens cross-fade; presses use a 0.98 scale only when motion is enabled. Reduced motion zeroes all of it.

### 11. Performance is measured on the library screen

500-move fixture, production web export, 375×812. Budget: no long task over 50ms at 1× CPU on mount, scroll frames under 27ms, first paint with no font gate. Derived arrays and maps are memoised; `MoveRow` is memoised; per-row collection scans are replaced with maps.

### 12. Verification harness

- A contrast script computes every semantic pair from the token object and fails below floor.
- Screenshots at 320, 393 and 1440 in both modes, stored under `docs/remix/shots/`.
- Grayscale and colour-blind simulations for the status and calendar screens.
- `bun run typecheck`, `bun run test`, `bun run export:web`, `openspec validate fluent-klein-rebuild`.
- Unverified: native builds, physical devices, payments, auth.

## Risks / Trade-offs

- **Accent removal touches persisted data** → schema fixture tests first; idempotent migration; tolerant parse; rollback leaves books readable.
- **Neutral surfaces can read flat** → hierarchy comes from the type ramp, 1px rules and one accent event per screen; review Home at 393 before fanning out.
- **26 screens is a large surface** → the parity matrix is the gate; each screen lands in its own commit; no screen is marked done without its states.
- **44pt calendar cells at 393pt** → 7 × 44 = 308pt plus gutters fits; the visible circle stays 26pt so the grid keeps its air.
- **200% text on dense rows** → rows grow and lists scroll; no fixed heights; test at the largest accessibility step.
- **Dark wordmark at 3.40:1** → logotype exemption is documented; it is the darkest IKB-like step that clears 3:1. If review rejects it, the fallback is `#4B6BFF` at 4.59:1.
- **No shadows on sheets** → use `borderStrong` plus a 40% scrim; verify on graphite.
- **Web export is not native** → motion, haptics and safe areas are verified by code review, not a device; the record says so.

## Migration Plan

1. **Foundation** — tokens, theme (no accent), type ramp, schema v3 and migration tests. Screens compile but look unfinished.
2. **Primitives** — rebuild controls and display components; keep existing semantic export names so screens keep compiling.
3. **Home** — rebuild at 393pt, capture, review. Gate before fan-out.
4. **Screens** — Moves → move detail/new → Battle/Spar → Book/Reports → Search/Profile/Settings → Log/Onboarding/Stance. Commit per screen group.
5. **Accessibility and states** — sweep every screen for empty/loading/error/offline, focus, scaling, colour-blind status.
6. **Performance and proof** — 500-move fixture, screenshots, recordings, verification record.

Rollback is a branch revert. Persisted books are forward-compatible; the removed key is ignored by older builds.

## Open Questions

- Week start: follow the device locale, or pin Monday to match the reference grid? Default: device locale, with Monday as the fallback.
- The centre add action: a raised circle (reference silhouette) or an inline tab action? Default: 44pt flat accent circle, inline, no shadow.
- Onboarding length: the screenshots imply a short setup; the guide implies three steps. Default: the three steps already in `onboarding.tsx`, restyled, no new questions.