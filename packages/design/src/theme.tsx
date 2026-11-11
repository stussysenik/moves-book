import { createContext, useContext, useMemo, type ReactNode } from "react";
import { useColorScheme } from "react-native";
import { buildTheme, type AccentId, type Theme } from "./tokens";

export interface DesignSettings {
  /** `system` follows the OS; anything else pins the mode. */
  mode: "system" | "light" | "dark";
  accent: AccentId;
  reduceMotion: boolean;
  haptics: boolean;
}

export const DEFAULT_DESIGN_SETTINGS: DesignSettings = {
  mode: "light",
  accent: "mono",
  reduceMotion: false,
  haptics: true,
};

const ThemeContext = createContext<Theme>(buildTheme("light", "mono"));
const SettingsContext = createContext<DesignSettings>(DEFAULT_DESIGN_SETTINGS);

export function DesignProvider({
  settings = DEFAULT_DESIGN_SETTINGS,
  children,
}: {
  settings?: DesignSettings;
  children: ReactNode;
}) {
  const systemScheme = useColorScheme();
  const resolved = useMemo<"light" | "dark">(() => {
    if (settings.mode === "system") return systemScheme === "dark" ? "dark" : "light";
    return settings.mode;
  }, [settings.mode, systemScheme]);

  const theme = useMemo(() => buildTheme(resolved, settings.accent), [resolved, settings.accent]);

  return (
    <SettingsContext.Provider value={settings}>
      <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>
    </SettingsContext.Provider>
  );
}

export function useTheme(): Theme {
  return useContext(ThemeContext);
}

export function useDesignSettings(): DesignSettings {
  return useContext(SettingsContext);
}

/** Central reduced-motion decision: user preference wins over OS. */
export function useMotionEnabled(): boolean {
  const settings = useDesignSettings();
  return !settings.reduceMotion;
}

/** Central haptics decision: the settings switch is the truth, not the OS. */
export function useHapticsEnabled(): boolean {
  const settings = useDesignSettings();
  return settings.haptics;
}
