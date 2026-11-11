/**
 * Tokens are the only source of visual truth. Screens never use raw pixels:
 * they speak in scale steps (`p="4"` = 16pt), type roles and semantic colors.
 *
 * The light palette is the primary one: warm paper, ink and a single accent
 * slot. Dark mode is the same system after dusk, not a second design.
 */

const grey = {
  light: {
    1: "#F7F6F2",
    2: "#FCFBF8",
    3: "#F1EEE7",
    4: "#E9E5DC",
    5: "#E2DDD3",
    6: "#D8D3C7",
    7: "#C8C2B5",
    8: "#B3AC9D",
    9: "#6E6A61",
    10: "#5F5B53",
    11: "#4D4A43",
    12: "#1B1A17",
  },
  dark: {
    1: "#121210",
    2: "#181816",
    3: "#1E1D1A",
    4: "#252420",
    5: "#2C2A26",
    6: "#383631",
    7: "#48453E",
    8: "#5E5A51",
    9: "#8C877B",
    10: "#A6A093",
    11: "#C9C3B6",
    12: "#F5F2EB",
  },
} as const;

export type GreyStep = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;

/** The one color decision a product team makes. Everything else is scale. */
export const ACCENTS = {
  mono: {
    label: "Ink",
    light: { accent: "#1B1A17", accentText: "#FBFAF6", accentSoft: "#E9E5DC" },
    dark: { accent: "#F5F2EB", accentText: "#121210", accentSoft: "#2C2A26" },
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
  sm: 6,
  md: 10,
  lg: 14,
  xl: 18,
  "2xl": 24,
  pill: 999,
} as const;

export type RadiusToken = keyof typeof RADIUS;

/**
 * One family, a handful of sizes. Body stays at 16 so the book is legible for
 * a 12-year-old and a 72-year-old without a font-size setting.
 */
export const TYPE = {
  display: { fontSize: 34, lineHeight: 40, letterSpacing: -0.6 },
  title: { fontSize: 26, lineHeight: 32, letterSpacing: -0.4 },
  heading: { fontSize: 20, lineHeight: 28, letterSpacing: -0.2 },
  subheading: { fontSize: 16, lineHeight: 24, letterSpacing: -0.1 },
  body: { fontSize: 16, lineHeight: 26, letterSpacing: 0 },
  bodySm: { fontSize: 14, lineHeight: 21, letterSpacing: 0 },
  label: { fontSize: 12, lineHeight: 16, letterSpacing: 0.3 },
  micro: { fontSize: 11, lineHeight: 14, letterSpacing: 0.2 },
  numeric: { fontSize: 44, lineHeight: 48, letterSpacing: -0.5 },
  wordmark: { fontSize: 24, lineHeight: 28, letterSpacing: 0.4 },
} as const;

export type TypeToken = keyof typeof TYPE;

export const FONTS = {
  display: "BebasNeue_400Regular",
  body: undefined as string | undefined,
} as const;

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

export const BORDER = { hairline: 1, thick: 2, rail: 3 } as const;

export interface ThemeColors {
  bg: string;
  surface: string;
  surfaceRaised: string;
  border: string;
  borderStrong: string;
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
