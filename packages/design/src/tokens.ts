/**
 * Tokens are the only source of visual truth. Screens never use raw pixels:
 * they speak in scale steps (`p="4"` = 16pt), type roles and semantic colors.
 *
 * The palette lives in `./palette` so it stays pure and testable. This module
 * adds the React Native faces and the type ramp.
 */

import { Platform } from "react-native";
import { buildPalette, type ColorToken, type ThemeColors } from "./palette";

export type { ColorToken, ThemeColors } from "./palette";

/**
 * 4pt base scale. `space("4") === 16`.
 * Kept as discrete steps so a design review can ask "why 20?" and get an answer.
 */
export const SPACE = {
  "0": 0,
  "1": 4,
  "2": 8,
  "3": 12,
  "4": 16,
  "5": 20,
  "6": 24,
  "8": 32,
  "10": 40,
  "12": 48,
  "16": 64,
  "20": 80,
  "24": 96,
} as const;

export type SpaceToken = keyof typeof SPACE;

export function space(token: SpaceToken | number | undefined): number {
  if (token === undefined) return 0;
  if (typeof token === "number") return token;
  return SPACE[token] ?? 0;
}

export const RADIUS = {
  none: 0,
  sm: 2,
  md: 4,
  lg: 6,
  xl: 8,
  "2xl": 12,
  "3xl": 16,
  pill: 999,
} as const;

export type RadiusToken = keyof typeof RADIUS;

/**
 * Two voices: the platform grotesque for the interface and the platform
 * condensed for the wordmark only. No runtime webfont, no loading gate.
 */
const SANS = Platform.select({
  web: '-apple-system, BlinkMacSystemFont, "Segoe UI", "Helvetica Neue", Arial, sans-serif',
  default: undefined,
});

const CONDENSED = Platform.select({
  ios: "Avenir Next Condensed",
  android: "sans-serif-condensed",
  web: '"Arial Narrow", "Roboto Condensed", "Helvetica Neue Condensed", sans-serif',
  default: "sans-serif-condensed",
});

export const FONTS = {
  sans: SANS,
  condensed: CONDENSED,
} as const;

export const TYPE = {
  display: { fontSize: 34, lineHeight: 40, letterSpacing: -0.5 },
  title: { fontSize: 27, lineHeight: 33, letterSpacing: -0.4 },
  heading: { fontSize: 20, lineHeight: 28, letterSpacing: -0.2 },
  subheading: { fontSize: 16, lineHeight: 24, letterSpacing: -0.1 },
  body: { fontSize: 16, lineHeight: 26, letterSpacing: 0 },
  bodySm: { fontSize: 14, lineHeight: 21, letterSpacing: 0 },
  label: { fontSize: 12, lineHeight: 16, letterSpacing: 0.3 },
  micro: { fontSize: 11, lineHeight: 14, letterSpacing: 0.2 },
  figure: { fontSize: 30, lineHeight: 34, letterSpacing: -0.4 },
  numeric: { fontSize: 44, lineHeight: 48, letterSpacing: -0.5 },
  wordmark: { fontSize: 24, lineHeight: 28, letterSpacing: 0.5 },
} as const;

export type TypeToken = keyof typeof TYPE;

export const MOTION = {
  fast: 120,
  normal: 200,
  slow: 320,
  standard: [0.2, 0, 0, 1] as const,
  decelerate: [0, 0, 0, 1] as const,
  accelerate: [0.3, 0, 1, 1] as const,
} as const;

/** Minimum touch target is 44. Small visual controls carry hit slop to match. */
export const HIT = { min: 44, sm: 40, lg: 52 } as const;

export const BORDER = { hairline: 1, thick: 2, rail: 3 } as const;

export interface Theme {
  mode: "light" | "dark";
  colors: ThemeColors;
}

export function buildTheme(mode: "light" | "dark"): Theme {
  return { mode, colors: buildPalette(mode) };
}
