/**
 * Klein Graphite palette. Pure values only: no React Native, no platform
 * selection, no side effects. `tokens.ts` adds the RN-facing fonts and type
 * ramp; screens consume the semantic aliases built here.
 *
 * Light is paper and zinc, dark is graphite, IKB is the single brand, and
 * depth comes from hairlines and surface steps. Dark mode is the same system
 * after dusk, not a second design.
 */

/** Brand and blue ramp. Five steps: tint, haze, foreground, fill, anchor. */
const BRAND = {
  ikb: "#002FA7",
  ikbHover: "#00237E",
  ikbPressed: "#001A5C",
  lift: "#335CFF",
  foregroundDark: "#8FA8FF",
  wordmarkDark: "#2F55E8",
} as const;

const BLUE = {
  tint: "#F2F5FF",
  haze: "#C9D5FF",
  foreground: "#8FA8FF",
  fill: "#335CFF",
  anchor: "#002FA7",
} as const;

const NEUTRAL = {
  light: {
    bg: "#FFFFFF",
    surface: "#FFFFFF",
    surfaceRaised: "#F4F4F5",
    border: "#E4E4E7",
    borderStrong: "#D4D4D8",
    borderControl: "#8A8A8F",
    text: "#09090B",
    textMuted: "#52525B",
    textFaint: "#6B6B73",
  },
  dark: {
    bg: "#09090B",
    surface: "#121212",
    surfaceRaised: "#18181B",
    border: "#27272A",
    borderStrong: "#3F3F46",
    borderControl: "#71717A",
    text: "#FAFAFA",
    textMuted: "#A1A1AA",
    textFaint: "#8A8A93",
  },
} as const;

const STATUS = {
  light: {
    danger: "#B42318",
    dangerSoft: "#FEF2F2",
    success: "#15803D",
    successSoft: "#F0FDF4",
    warning: "#854D0E",
    warningSoft: "#FFFBEB",
  },
  dark: {
    danger: "#FF8A80",
    dangerSoft: "#2A1215",
    success: "#7EE2A8",
    successSoft: "#0E2419",
    warning: "#F5C56B",
    warningSoft: "#2A2210",
  },
} as const;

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
  accentForeground: string;
  accentHover: string;
  accentPressed: string;
  wordmark: string;
  danger: string;
  dangerSoft: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  overlay: string;
  /** Modal scrim. Stronger than the hover wash so the sheet reads as a layer. */
  scrim: string;
  rail: string;
}

export type ColorToken = keyof ThemeColors;

export function buildPalette(mode: "light" | "dark"): ThemeColors {
  const neutral = NEUTRAL[mode];
  const status = STATUS[mode];
  const dark = mode === "dark";
  return {
    bg: neutral.bg,
    surface: neutral.surface,
    surfaceRaised: neutral.surfaceRaised,
    border: neutral.border,
    borderStrong: neutral.borderStrong,
    borderControl: neutral.borderControl,
    text: neutral.text,
    textMuted: neutral.textMuted,
    textFaint: neutral.textFaint,
    accent: dark ? BRAND.lift : BRAND.ikb,
    accentText: "#FFFFFF",
    accentSoft: dark ? "#101528" : BLUE.tint,
    accentForeground: dark ? BRAND.foregroundDark : BRAND.ikb,
    accentHover: dark ? "#4B6BFF" : BRAND.ikbHover,
    accentPressed: dark ? "#2447D8" : BRAND.ikbPressed,
    wordmark: dark ? BRAND.wordmarkDark : BRAND.ikb,
    danger: status.danger,
    dangerSoft: status.dangerSoft,
    success: status.success,
    successSoft: status.successSoft,
    warning: status.warning,
    warningSoft: status.warningSoft,
    overlay: dark ? "rgba(255,255,255,.06)" : "rgba(9,9,11,.04)",
    scrim: dark ? "rgba(0,0,0,.64)" : "rgba(9,9,11,.48)",
    rail: neutral.border,
  };
}
