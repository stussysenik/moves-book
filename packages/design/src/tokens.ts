/**
 * Tokens are the only source of visual truth. Screens never use raw pixels:
 * they speak in scale steps (`p="4"` = 16pt), type roles and semantic colors.
 *
 * The palette is a 12-step greyscale (Radix-style semantics, 1 = background,
 * 12 = strongest text) with a single swappable accent slot. That keeps the
 * product a design primitive: restyle it by choosing an accent, not by
 * rewriting components.
 */

const grey = {
  light: {
    1: "#FFFFFF",
    2: "#FCFCFC",
    3: "#F9F9F9",
    4: "#F1F1F1",
    5: "#EAEAEA",
    6: "#E2E2E2",
    7: "#D7D7D7",
    8: "#C2C2C2",
    9: "#A0A0A0",
    10: "#8A8A8A",
    11: "#666666",
    12: "#111112",
  },
  dark: {
    1: "#08080A",
    2: "#0D0D10",
    3: "#121216",
    4: "#17171C",
    5: "#1D1D23",
    6: "#25252D",
    7: "#31313A",
    8: "#42424D",
    9: "#5E5E6B",
    10: "#7C7C8A",
    11: "#B2B2BF",
    12: "#F4F4F6",
  },
} as const;

export type GreyStep = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;

/** The one color decision a product team makes. Everything else is scale. */
export const ACCENTS = {
  mono: {
    label: "Mono",
    light: { accent: "#111112", accentText: "#FFFFFF", accentSoft: "#EAEAEA" },
    dark: { accent: "#F4F4F6", accentText: "#08080A", accentSoft: "#25252D" },
  },
  ember: {
    label: "Ember",
    light: { accent: "#C4302B", accentText: "#FFFFFF", accentSoft: "#FBECEB" },
    dark: { accent: "#E2402F", accentText: "#FFF6F5", accentSoft: "#2A1413" },
  },
  cobalt: {
    label: "Cobalt",
    light: { accent: "#2F4BD0", accentText: "#FFFFFF", accentSoft: "#ECEEFB" },
    dark: { accent: "#6E86FF", accentText: "#08080A", accentSoft: "#161B33" },
  },
  moss: {
    label: "Moss",
    light: { accent: "#276749", accentText: "#FFFFFF", accentSoft: "#EAF2ED" },
    dark: { accent: "#5DBB8B", accentText: "#06120C", accentSoft: "#12241B" },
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
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  "2xl": 22,
  pill: 999,
} as const;

export type RadiusToken = keyof typeof RADIUS;

export const TYPE = {
  display: { fontSize: 34, lineHeight: 36, letterSpacing: 0.6 },
  title: { fontSize: 26, lineHeight: 30, letterSpacing: 0.4 },
  heading: { fontSize: 19, lineHeight: 24, letterSpacing: -0.1 },
  subheading: { fontSize: 16, lineHeight: 22, letterSpacing: -0.1 },
  body: { fontSize: 15, lineHeight: 22, letterSpacing: 0 },
  bodySm: { fontSize: 13, lineHeight: 19, letterSpacing: 0 },
  label: { fontSize: 11, lineHeight: 14, letterSpacing: 1.3 },
  micro: { fontSize: 10, lineHeight: 12, letterSpacing: 1 },
  numeric: { fontSize: 44, lineHeight: 46, letterSpacing: 0.5 },
} as const;

export type TypeToken = keyof typeof TYPE;

export const FONTS = {
  display: "BebasNeue_400Regular",
  body: undefined as string | undefined,
} as const;

export const MOTION = {
  instant: 90,
  fast: 150,
  base: 220,
  slow: 320,
  /** Material-ish standard easing; symmetric so reversible motion feels right. */
  standard: [0.2, 0, 0, 1] as const,
  emphasized: [0.2, 0.8, 0.2, 1] as const,
} as const;

export const HIT = { min: 44, sm: 36, lg: 56 } as const;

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
  success: string;
  warning: string;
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
      surfaceRaised: mode === "dark" ? palette[4] : palette[3],
      border: palette[6],
      borderStrong: palette[8],
      text: palette[12],
      textMuted: palette[11],
      textFaint: palette[9],
      accent: accent.accent,
      accentText: accent.accentText,
      accentSoft: accent.accentSoft,
      danger: mode === "dark" ? "#FF6B5E" : "#B42318",
      success: mode === "dark" ? "#5DBB8B" : "#1F7A4D",
      warning: mode === "dark" ? "#E0A94B" : "#8A5A00",
      overlay: mode === "dark" ? "rgba(0,0,0,0.72)" : "rgba(17,17,18,0.42)",
      rail: palette[8],
    },
  };
}

/** Semantic color names usable by primitives, so screens never import hexes. */
export type ColorToken = keyof ThemeColors;
