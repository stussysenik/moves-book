# Klein Graphite token map

Two layers, one direction: global values are raw material, semantic aliases are the only things a component may consume. A screen that reads `#002FA7` or `padding: 14` is a defect, not a shortcut.

- **Source study:** `docs/remix/colors.html` (Color study 02).
- **Contract:** `openspec/changes/fluent-klein-rebuild/specs/fluent-design-system/spec.md`.
- **Implementation:** `packages/design/src/tokens.ts` and `theme.tsx`.
- **Verification:** `scripts/check-contrast.ts`.

## 1. Global values

### Brand and blue ramp

| Name | Value | Use |
|---|---|---|
| `brand.ikb` | `#002FA7` | Light fills, light accent foreground, wordmark on paper |
| `brand.ikbHover` | `#00237E` | Light filled-control hover |
| `brand.ikbPressed` | `#001A5C` | Light filled-control pressed |
| `brand.lift` | `#335CFF` | Dark fills |
| `brand.foregroundDark` | `#8FA8FF` | Dark accent text and icons |
| `brand.wordmarkDark` | `#2F55E8` | Wordmark on graphite only; 3.40:1 logotype exception |
| `blue.20` | `#F2F5FF` | Light accent tint (`accentSoft`) |
| `blue.40` | `#C9D5FF` | Light accent boundary / meter track |
| `blue.60` | `#8FA8FF` | Dark foreground step |
| `blue.80` | `#335CFF` | Dark fill |
| `blue.100` | `#002FA7` | Anchor |

No nine-step ramp. Five steps are enough to tint, bound, fill and anchor; extra steps are colour names looking for a job.

### Neutrals and status

| Family | Light | Dark |
|---|---|---|
| canvas | `#FFFFFF` | `#09090B` |
| surface | `#FFFFFF` | `#121212` |
| raised | `#F4F4F5` | `#18181B` |
| hairline | `#E4E4E7` | `#27272A` |
| strong hairline | `#D4D4D8` | `#3F3F46` |
| control boundary | `#8A8A8F` | `#71717A` |
| ink | `#09090B` | `#FAFAFA` |
| muted ink | `#52525B` | `#A1A1AA` |
| faint ink | `#6B6B73` | `#8A8A93` |
| danger | `#B42318` | `#FF8A80` |
| danger tint | `#FEF2F2` | `#2A1215` |
| success | `#15803D` | `#7EE2A8` |
| success tint | `#F0FDF4` | `#0E2419` |
| warning | `#854D0E` | `#F5C56B` |
| warning tint | `#FFFBEB` | `#2A2210` |

The light `faint` and `control` values are corrected from the first study: `#71717A` was 4.40:1 on `#F4F4F5` and `#8E8E93` was 2.97:1. The replacements clear their floors on the raised surface as well as on white.

## 2. Semantic aliases

| Alias | Light | Dark | Rule |
|---|---|---|---|
| `bg` | `#FFFFFF` | `#09090B` | Page canvas |
| `surface` | `#FFFFFF` | `#121212` | Card, sheet, field |
| `surfaceRaised` | `#F4F4F5` | `#18181B` | Nested panel, pressed row, quiet chip |
| `border` | `#E4E4E7` | `#27272A` | Decorative hairline only |
| `borderStrong` | `#D4D4D8` | `#3F3F46` | Sheet edge, selected boundary; never a control boundary substitute |
| `borderControl` | `#8A8A8F` | `#71717A` | Field and control boundaries; must clear 3:1 |
| `text` | `#09090B` | `#FAFAFA` | Primary ink |
| `textMuted` | `#52525B` | `#A1A1AA` | Secondary copy |
| `textFaint` | `#6B6B73` | `#8A8A93` | Metadata; still clears 4.5:1 |
| `accent` | `#002FA7` | `#335CFF` | Filled selection, primary fill, rails |
| `accentText` | `#FFFFFF` | `#FFFFFF` | Text/icon on an accent fill |
| `accentSoft` | `#F2F5FF` | `#101528` | Tinted panel behind accent content |
| `accentForeground` | `#002FA7` | `#8FA8FF` | Accent-coloured text and icons on canvas |
| `accentHover` | `#00237E` | `#4B6BFF` | Pointer hover on a filled control |
| `accentPressed` | `#001A5C` | `#2447D8` | Pressed filled control |
| `wordmark` | `#002FA7` | `#2F55E8` | Wordmark only; never body text |
| `danger` | `#B42318` | `#FF8A80` | Destruction, validation, injury |
| `dangerSoft` | `#FEF2F2` | `#2A1215` | Error panel tint |
| `success` | `#15803D` | `#7EE2A8` | Completed, owned, saved |
| `successSoft` | `#F0FDF4` | `#0E2419` | Success panel tint |
| `warning` | `#854D0E` | `#F5C56B` | Warning, stale, attention |
| `warningSoft` | `#FFFBEB` | `#2A2210` | Warning panel tint |
| `overlay` | `rgba(9,9,11,.04)` | `rgba(255,255,255,.06)` | Hover wash and quiet overlay |
| `scrim` | `rgba(9,9,11,.48)` | `rgba(0,0,0,.64)` | Modal scrim behind a sheet; stronger than `overlay` |
| `rail` | `#E4E4E7` | `#27272A` | Default card rail; status may override with `accent`, `danger`, `success`, `warning` |

**Accent roles:** `accent` is a fill. `accentForeground` is text or an icon on the canvas. `accentText` is text on `accent`. Using `#002FA7` as dark-mode text is forbidden (1.86:1); use `accentForeground`.

**Wordmark exception:** the logotype may use `wordmark` at 3.40:1 on graphite because it is a display mark, not body copy. If owner review rejects it, the fallback is `#4B6BFF` at 4.59:1. No other text may use the token.

## 3. Contrast record

Measured against the actual surface, not the canvas. Floors: 4.5:1 for text, 3:1 for controls, focus and meaningful icons.

| Pair | Light | Dark |
|---|---:|---:|
| text / bg | 19.90 | 19.06 |
| text / surface | 19.90 | 17.95 |
| text / raised | 18.10 | 16.97 |
| text / accentSoft | 18.27 | 17.35 |
| muted / bg | 7.73 | 7.76 |
| muted / raised | 7.03 | 6.91 |
| faint / bg | 5.28 | 5.81 |
| faint / raised | 4.81 | 5.18 |
| faint / surface | 5.28 | 5.48 |
| white / accent fill | 10.69 | 5.10 |
| accentForeground / bg | 10.69 | 8.73 |
| accentForeground / raised | 9.72 | 7.77 |
| accentForeground / accentSoft | 9.81 | 7.94 |
| accent / bg (3:1) | 10.69 | 3.90 |
| wordmark / bg | 10.69 | 3.40 |
| borderControl / bg | 3.44 | 4.12 |
| borderControl / raised | 3.13 | 3.67 |
| danger / bg | 6.57 | 8.72 |
| danger / dangerSoft | 6.01 | 7.69 |
| success / bg | 5.02 | 12.63 |
| success / successSoft | 4.79 | 10.37 |
| warning / bg | 6.85 | 12.39 |
| warning / warningSoft | 6.61 | 9.80 |
| accentForeground / accentSoft (badge) | 9.81 | 7.94 |
| muted / surfaceRaised (badge) | 7.03 | 6.91 |

`border` and `borderStrong` are decorative and exempt from 3:1, but they must remain visible: `border` is 1.27:1 light / 1.34:1 dark by design, and that is why it never carries control state alone.

## 3a. Contrast record (2026-11-12)

`scripts/check-contrast.ts` measures 25 pairs per mode against their real surfaces. On 2026-11-12 it caught a real failure — the dark Badge accent tone (`accent` on `accentSoft`, 3.55:1 vs 4.5 floor) — fixed by rendering Badge accent with `accentForeground`, same fix class as text on soft fills. All pairs pass both modes. Decorative borders (`border`, `borderStrong`) are exempt by design and never carry control state alone.

## 4. Type ramp

| Role | Size / line | Weight | Tracking | Use |
|---|---|---|---|---|
| `display` | 34 / 38 | 600 | -0.03em | Onboarding question, empty-state hero |
| `title` | 28 / 32 | 600 | -0.02em | Screen title, month title |
| `heading` | 20 / 26 | 600 | -0.02em | Section heading |
| `subheading` | 17 / 24 | 600 | -0.01em | Card title, row title |
| `body` | 16 / 24 | 400 | -0.01em | Primary reading |
| `bodySm` | 14 / 20 | 400 | 0 | Secondary reading |
| `label` | 14 / 20 | 500 | +0.01em | Field label, tab label |
| `micro` | 12 / 16 | 500 | +0.06em | Metadata only, never essential |
| `numeric` | 16 / 20 | 600 | 0, tabular | Counts, timers, reps |
| `wordmark` | 19 / 24 | 400 | +0.2pt | Condensed logotype only; matches `docs/remix/colors.html` (ADR-008); two-tone MOVES/BOOK |

- **UI face:** platform grotesque (`-apple-system`, `Segoe UI`, `Roboto`, `system-ui`). No download, no loading gate.
- **Condensed face:** platform condensed only (`Avenir Next Condensed`, `sans-serif-condensed`, `Arial Narrow`). No webfont.
- **Numeric:** `fontVariant: ["tabular-nums"]`; containers grow, values never ellipsise.
- **Floor:** body 16pt, labels 14pt, no essential text below 12pt. `micro` is metadata and must still clear 4.5:1.
- **Scaling:** line heights in the ramp are defaults, not fixed heights. At 200% text size the line box grows with the font.

## 5. Geometry, motion, targets

**Space (4pt):** `0, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96`. New steps require an ADR.

**Radius:** `none 0 · sm 2 · md 4 · lg 6 · xl 8 · 2xl 12 · 3xl 16 · pill 999`. Cards use 12; controls 6–8; chips and day circles stay pill or 8. Nothing above 16 except a pill.

**Border:** `hairline 1 · thick 2 · rail 3`. The 3px rail is the one thick rule; it carries status and is never used as decoration.

**Motion:** `fast 120ms · normal 200ms · slow 320ms`. Easings: `standard cubic-bezier(.2,0,0,1)`, `decelerate cubic-bezier(0,0,0,1)`, `accelerate cubic-bezier(.3,0,1,1)`. Reduced motion sets every duration to 0 and removes the press scale.

**Targets:** `min 44`, `sm 40` (visual only, never the hit area), `lg 52`. Adjacent targets keep 8pt between effective bounds.

**Depth:** one hairline plus a surface step. No shadow tokens, no elevation scale, no glow. Sheets use `borderStrong`, a `scrim` and a safe-area footer; on web they trap focus, close on Escape and restore focus on close.

## 6. Rules of use

1. Components consume aliases, never global values. `colors.textMuted`, not `#52525B`.
2. A theme swap changes `mode` only. There is no accent argument, no per-screen palette and no colour conditionals in screens.
3. Status always pairs colour with an icon, label or shape. Grayscale must still read.
4. Text is checked against the surface it actually sits on. A ratio against `bg` does not certify text on `surfaceRaised` or `accentSoft`.
5. `accentForeground` is the only accent text role. `accent` is a fill.
6. `wordmark` is a one-role exception; nothing else may use it.
7. `borderControl` is for interactive boundaries. A decorative divider uses `border`; an error boundary uses `danger`, not a red hairline alone.
8. No raw hex, raw padding, raw font size, raw radius or inline shadow in `apps/mobile`.
9. Motion is optional information. If the transition is removed, the state must still be readable.
10. When a new value is needed, add a named token with a one-line rationale; for a new spacing step, add an ADR.

## 7. Migration notes

- `ACCENTS`, `AccentId` and the Settings accent picker are removed. `Settings` keeps `themeMode` (`light | dark | system`), `reduceMotion` and `haptics`.
- `SCHEMA_VERSION` moves 2 → 3. The migration drops `settings.accent`, fills the new defaults, preserves every session, move, note and date, and is idempotent.
- The current warm-paper tokens, serif roles, shadow tokens and four-accent branches are deleted, not aliased. Keeping both systems would let a screen drift back.
- The old build ignores the removed key; a v3 book remains readable after rollback.