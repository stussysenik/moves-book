# ADR 0002 — Mathematical tokens and a monochrome palette

**Status:** accepted · superseded in part by ADR 0005 (radii, type roles, control boundary, rail width)

## Context

The brief asks for B&W, Radix-like styling that anyone can restyle: a design primitive rather than a fixed skin. The source product is a dark, red-accented interface with condensed display type and hairline cards.

## Decision

1. **Scale everything.**
   - Space: 4pt base, discrete steps (`0,1,2,3,4,5,6,8,10,12,16,20,24`) → `4…96pt`.
   - Type: seven roles (`display`, `title`, `heading`, `body`, `bodySm`, `label`, `micro`, `numeric`) with size/line-height/tracking fixed together.
   - Radii: `sm 4 · md 8 · lg 12 · xl 16 · 2xl 22 · pill`.
   - Motion: `instant 90 · fast 150 · base 220 · slow 320`, one standard easing.
2. **12-step greyscale with Radix semantics.** Step 1 = background, 12 = strongest text, 6 = border, 8 = strong border. Semantics (`bg`, `surface`, `border`, `textMuted`…) are the only names screens may use.
3. **One accent slot.** `mono` (default), `ember` (the source product's red), `cobalt`, `moss`. Each defines `accent`, `accentText`, `accentSoft` for light and dark.
4. **Primitives accept tokens, not styles.** `Box p="4"`, `Text variant="label"`, `Surface rail="warning"`. Raw hex/px in a screen is a bug.
5. **Shape language.** One recurring cue: a 3pt left rail on cards that matter. It replaces icons and shadows as the "look here" signal.

## Consequences

- A new accent is a 3-line addition, not a stylesheet hunt.
- Contrast is designed once per mode; screens cannot drift.
- The product can be re-skinned for another dance culture without touching components.
- Some one-off layouts need a `style` escape hatch; those are visible in review and should be rare.

## Alternatives considered

- **Tailwind/NativeWind.** Useful, but class strings in React Native obscure type-checking and make token drift easy.
- **Radix Themes directly.** Web-only; the target is native-first.
- **Per-screen StyleSheet.** Fast to write, impossible to govern.
