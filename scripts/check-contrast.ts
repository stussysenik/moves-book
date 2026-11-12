/**
 * Contrast gate for the Klein Graphite tokens. Every pair is measured against
 * the surface it actually sits on, not the canvas. Run with `bun run
 * check:contrast`; exits non-zero when any pair is below its floor.
 */

import { buildPalette, type ThemeColors } from "../packages/design/src/palette";

type ColorKey = keyof ThemeColors;

interface Pair {
  readonly label: string;
  readonly fg: ColorKey;
  readonly bg: ColorKey;
  readonly floor: number;
}

const PAIRS: readonly Pair[] = [
  { label: "text / bg", fg: "text", bg: "bg", floor: 4.5 },
  { label: "text / surface", fg: "text", bg: "surface", floor: 4.5 },
  { label: "text / raised", fg: "text", bg: "surfaceRaised", floor: 4.5 },
  { label: "text / accentSoft", fg: "text", bg: "accentSoft", floor: 4.5 },
  { label: "muted / bg", fg: "textMuted", bg: "bg", floor: 4.5 },
  { label: "muted / raised", fg: "textMuted", bg: "surfaceRaised", floor: 4.5 },
  { label: "faint / bg", fg: "textFaint", bg: "bg", floor: 4.5 },
  { label: "faint / raised", fg: "textFaint", bg: "surfaceRaised", floor: 4.5 },
  { label: "white / accent fill", fg: "accentText", bg: "accent", floor: 4.5 },
  { label: "accentForeground / bg", fg: "accentForeground", bg: "bg", floor: 4.5 },
  { label: "accentForeground / accentSoft", fg: "accentForeground", bg: "accentSoft", floor: 4.5 },
  { label: "accent / bg", fg: "accent", bg: "bg", floor: 3 },
  { label: "borderControl / bg", fg: "borderControl", bg: "bg", floor: 3 },
  { label: "borderControl / raised", fg: "borderControl", bg: "surfaceRaised", floor: 3 },
  { label: "wordmark / bg", fg: "wordmark", bg: "bg", floor: 3 },
  { label: "danger / bg", fg: "danger", bg: "bg", floor: 4.5 },
  { label: "danger / dangerSoft", fg: "danger", bg: "dangerSoft", floor: 4.5 },
  { label: "success / bg", fg: "success", bg: "bg", floor: 4.5 },
  { label: "success / successSoft", fg: "success", bg: "successSoft", floor: 4.5 },
  { label: "warning / bg", fg: "warning", bg: "bg", floor: 4.5 },
  { label: "warning / warningSoft", fg: "warning", bg: "warningSoft", floor: 4.5 },
  { label: "accentForeground / accentSoft (badge)", fg: "accentForeground", bg: "accentSoft", floor: 4.5 },
  { label: "muted / surfaceRaised (badge)", fg: "textMuted", bg: "surfaceRaised", floor: 4.5 },
  { label: "faint / surface", fg: "textFaint", bg: "surface", floor: 4.5 },
  { label: "accentForeground / raised", fg: "accentForeground", bg: "surfaceRaised", floor: 3 },
];

function channel(hex: string): readonly [number, number, number] {
  const match = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!match?.[1]) throw new Error(`Expected a six-digit hex colour, got ${hex}`);
  const value = match[1];
  return [
    parseInt(value.slice(0, 2), 16) / 255,
    parseInt(value.slice(2, 4), 16) / 255,
    parseInt(value.slice(4, 6), 16) / 255,
  ];
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = channel(hex);
  const linear = (value: number) =>
    value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

function contrast(a: string, b: string): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const [hi, lo] = la > lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

let failures = 0;

for (const mode of ["light", "dark"] as const) {
  const colors = buildPalette(mode);
  console.log(`\n${mode.toUpperCase()}`);
  for (const pair of PAIRS) {
    const ratio = contrast(colors[pair.fg], colors[pair.bg]);
    const pass = ratio >= pair.floor;
    if (!pass) failures += 1;
    console.log(
      `${pair.label.padEnd(28)} ${ratio.toFixed(2).padStart(6)}  floor ${pair.floor.toFixed(1)}  ${pass ? "pass" : "FAIL"}`,
    );
  }
}

if (failures > 0) {
  console.error(`\n${failures} pair(s) below floor.`);
  process.exitCode = 1;
} else {
  console.log("\nAll pairs pass.");
}
