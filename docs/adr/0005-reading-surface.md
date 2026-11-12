# ADR 0005 — Reading surface: paper, ink and a control boundary

**Status:** accepted · 2026-11-12

## Context

The rebuild shipped a dark, condensed, high-contrast interface that read like an
app about training rather than a book of training. Three concrete failures
followed from the token layer:

- The resting `border` hairline was decorative (~1.5:1). Inputs, outline
  buttons, chips and segmented controls used it as their only boundary.
- Display type depended on a downloaded font, so a cold start held the first
  frame behind `useFonts`.
- Small visual controls (26pt checkbox, 38pt chip, 3pt mastery bar) had no
  effective 44pt target.

The brief asks for a light-first editorial surface that is legible to a
12-year-old and a 72-year-old, and fast on an iPhone SE.

## Decision

1. **Paper and ink, designed twice.** Light is the primary palette: warm paper
   `#F6F4EF`, surface `#FCFAF6`, ink `#14130F`. Dark is a separate night
   palette (`#12110F`, `#191815`, `#F2EEE4`), not an inversion. Both keep the
   12-step semantic ladder.
2. **Two border tokens.** `border` stays a decorative hairline for rules and
   separators. `borderControl` (`#8A8478` light, `#7A7468` dark) is the only
   boundary for an operable control and clears 3:1 against canvas, surface and
   raised surface in both modes.
3. **Tighter geometry.** Radii are `2 / 4 / 6 / 8 / 12 / pill`; the status rail
   drops from 3pt to 2pt. Shadows are not part of the language.
4. **Two type voices.** The platform serif (Georgia on iOS and web, Noto Serif
   on Android) owns `display`, `title`, `figure` and `wordmark`. The platform
   sans owns every operable role: `heading`, `subheading`, `body`, `bodySm`,
   `label`, `micro`, `numeric`. The reading measure is 680pt. No runtime
   webfont is loaded.
5. **Targets are primitives.** `IconButton`, `Chip`, `Checkbox`, `Switch`,
   `Stepper` and `Segmented` guarantee 44×44pt, with focus, busy and error
   states. Calendar cells, mastery bars and inline remove actions wrap to the
   same minimum.
6. **One clock adapter.** Every timed surface consumes `TICK` from
   `useTicker`, which measures wall-clock deltas from a monotonic deadline.
   Machines stay pure; pause and resume never rewrite a phase.

## Consequences

- A screen cannot drift into a second visual language without a new token.
- Contrast is a property of the token pair, checked once per mode.
- Native and web share one font stack; the wordmark is the only brand object.
- Rows grow by 4–8pt to meet the target minimum. Section spacing absorbs it,
  but the month sheet is the tightest surface and is checked first.
- A future custom serif would cost a runtime asset and a loading gate. Revisit
  only if the wordmark becomes a real brand asset.

## Supersedes

ADR 0002 in part: the radii scale (item 1), the type scale (item 1), the border
step (item 2) and the 3pt rail (item 5). The token architecture, accent slot and
"primitives accept tokens" rule remain.

## Alternatives considered

- **Downloaded display serif for consistency.** Rejected: it reintroduces the
  blank first paint this change removes.
- **A second component library.** Rejected: the primitives are ~600 lines and
  encode this product's tokens; a library adds a second language.
- **One border token for decoration and controls.** Rejected: a hairline that
  reads well between paragraphs fails as the edge of a text field.
