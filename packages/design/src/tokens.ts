/**
 * Tokens are the only source of visual truth. Screens never use raw pixels:
 * they speak in scale steps (`p="4"` = 16pt), type roles and semantic colors.
 *
 * The light palette is the primary one: warm paper, ink and a single accent
 * slot. Dark mode is the same system after dusk, not a second design.
 */

import { Platform } from "react-native";

const grey = {
  light: {
    1: "#F6F4EF",
    2: "#FCFAF6",
    3: "#EFEBE2",
    4: "#E7E2D7",
    5: "#DED8CC",
    6: "#DAD4C7",
    7: "#C8C2B5",
    8: "#B3AC9D",
    9: "#6B675D",
    10: "#5A564D",
    11: "#4A473F",
    12: "#14130F",
  },
  dark: {
    1: "#12110F",
    2: "#191815",
    3: "#211F1B",
    4: "#282621",
    5: "#2E2B26",
    6: "#38352F",
    7: "#4A463F",
    8: "#5E594F",
    9: "#948D7E",
    10: "#A8A192",
    11: "#C3BCAD",
    12: "#F2EEE4",
  },
} as const;

/**
 * A decorative hairline is allowed to be quiet; a control boundary is not.
 * These values clear 3:1 against canvas, surface and raised surface in both
 * modes (light 3.2–3.6:1, dark 3.5–4.1:1), while staying below body ink so a
 * form never reads as a heavy box.
 */
const CONTROL_BORDER = { light: "#8A8478", dark: "#7A7468" } as const;

export type GreyStep = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;

/** The one color decision a product team makes. Everything else is scale. */
export const ACCENTS = {
  mono: {
    label: "Ink",
    light: { accent: "#14130F", accentText: "#FBFAF6", accentSoft: "#E7E2D7" },
    dark: { accent: "#F2EEE4", accentText: "#12110F", accentSoft: "#282621" },
  },
  ember: {
    label: "Ember",
    light: { accent: "#B3261E", accentText: "#FFFFFF", accentSoft: "#F8E9E6" },
    dark: { accent: "#F09183", accentText: "#24100C", accentSoft: "#3A1D19" },
  },
  cobalt: {
    label: "Cobalt",
    light: { accent: "#2748B8", accentText: "#FFFFFF", accentSoft: "#E9EDFA" },
    dark: { accent: "#A6B8FF", accentText: "#10162E", accentSoft: "#1D2440" },
  },
  moss: {
    label: "Moss",
    light: { accent: "#1F6B4A", accentText: "#FFFFFF", accentSoft: "#E6F0EA" },
    dark: { accent: "#98D8B6", accentText: "#0A1F14", accentSoft: "#173024" },
  },
} as const;

export type AccentId = keyof typeof ACCENTS;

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
  pill: 999,
} as const;

export type RadiusToken = keyof typeof RADIUS;

/**
 * Two voices: a platform serif for the book's editorial layer (display, page
 * titles, figures, wordmark) and the platform sans for anything the user
 * operates. Body stays at 16pt so the page is legible without a settings trip.
 *
 * Georgia is on every iOS and macOS device; Android's `serif` resolves to Noto
 * Serif. Both paint immediately, which a downloaded webfont does not.
 */
const SERIF = Platform.select({
  ios: "Georgia",
  android: "serif",
  web: 'Georgia, "Iowan Old Style", "Times New Roman", serif',
  default: "serif",
});

const SANS = Platform.select({
  web: '-apple-system, BlinkMacSystemFont, "Segoe UI", "Helvetica Neue", Arial, sans-serif',
  default: undefined,
});

export const FONTS = {
  serif: SERIF,
  sans: SANS,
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
  wordmark: { fontSize: 22, lineHeight: 26, letterSpacing: 2 },
} as const;

export type TypeToken = keyof typeof TYPE;

export const MOTION = {
  instant: 100,
  fast: 160,
  base: 240,
  slow: 340,
  standard: [0.2, 0, 0, 1] as const,
  emphasized: [0.2, 0.8, 0.2, 1] as const,
} as const;

/** Minimum touch target is 44. Small visual controls carry hit slop to match. */
export const HIT = { min: 44, sm: 40, lg: 52 } as const;

export const BORDER = { hairline: 1, thick: 2, rail: 2 } as const;

export interface ThemeColors {
  bg: string;
  surface: string;
  surfaceRaised: string;
  border: string;
  borderStrong: string;
  /** Boundaries of interactive controls; guaranteed 3:1 against adjacent surfaces. */
  borderControl: string;
  text: string;
  textMuted: string;
  textFaint: string;
  accent: string;
  accentText: string;
  accentSoft: string;
  danger: string;
  dangerSoft: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  overlay: string;
  rail: string;
}

export interface Theme {
  mode: "light" | "dark";
  accentId: AccentId;
  colors: ThemeColors;
}

export function buildTheme(mode: "light" | "dark", accentId: AccentId): Theme {
  const palette = grey[mode];
  const accent = ACCENTS[accentId]?.[mode] ?? ACCENTS.mono[mode];
  return {
    mode,
    accentId,
    colors: {
      bg: palette[1],
      surface: palette[2],
      surfaceRaised: palette[3],
      border: palette[6],
      borderStrong: palette[8],
      borderControl: CONTROL_BORDER[mode],
      text: palette[12],
      textMuted: palette[11],
      textFaint: palette[9],
      accent: accent.accent,
      accentText: accent.accentText,
      accentSoft: accent.accentSoft,
      danger: mode === "dark" ? "#FF9A8F" : "#A61B12",
      dangerSoft: mode === "dark" ? "#3A1D19" : "#F8E9E6",
      success: mode === "dark" ? "#8DDCB2" : "#176B44",
      successSoft: mode === "dark" ? "#173024" : "#E6F0EA",
      warning: mode === "dark" ? "#EDC06A" : "#7A4C00",
      warningSoft: mode === "dark" ? "#33280F" : "#F7EFD8",
      overlay: mode === "dark" ? "rgba(0,0,0,0.66)" : "rgba(27,26,23,0.38)",
      rail: palette[8],
    },
  };
}

/** Semantic color names usable by primitives, so screens never import hexes. */
export type ColorToken = keyof ThemeColors;
