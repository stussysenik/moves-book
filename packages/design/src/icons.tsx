import { Feather } from "@expo/vector-icons";
import { useTheme } from "./theme";
import type { ColorToken } from "./tokens";

/** Product concepts → glyphs. Swapping an icon is a one-line change here. */
export const ICONS = {
  home: "home",
  moves: "star",
  battle: "crosshair",
  book: "book-open",
  add: "plus",
  search: "search",
  settings: "settings",
  profile: "user",
  close: "x",
  back: "chevron-left",
  next: "chevron-right",
  down: "chevron-down",
  more: "more-horizontal",
  edit: "edit-2",
  delete: "trash-2",
  share: "share-2",
  eye: "eye",
  eyeOff: "eye-off",
  target: "target",
  music: "music",
  shuffle: "shuffle",
  compass: "compass",
  remix: "rotate-cw",
  link: "link-2",
  clock: "clock",
  play: "play",
  pause: "pause",
  check: "check",
  alert: "alert-circle",
  calendar: "calendar",
  flag: "flag",
  activity: "activity",
  reports: "file-text",
  layers: "layers",
  zap: "zap",
  award: "award",
  notes: "file-text",
  download: "download",
  sun: "sun",
  moon: "moon",
  phone: "smartphone",
  plusCircle: "plus-circle",
  minus: "minus",
  refresh: "refresh-cw",
  camera: "camera",
  video: "video",
  bookmark: "bookmark",
  filter: "filter",
  arrowUp: "arrow-up-right",
  trophy: "award",
  timer: "watch",
  users: "users",
  lock: "lock",
  info: "info",
  trash: "trash",
  external: "external-link",
} as const satisfies Record<string, React.ComponentProps<typeof Feather>["name"]>;

export type IconName = keyof typeof ICONS;
export type FeatherGlyph = React.ComponentProps<typeof Feather>["name"];

/** Semantic names are preferred; raw Feather glyphs remain valid for escape hatches. */
export type AnyIconName = IconName | FeatherGlyph;

export function resolveIcon(name: AnyIconName): FeatherGlyph {
  const mapped = (ICONS as Record<string, FeatherGlyph>)[name];
  return mapped ?? (name as FeatherGlyph);
}

export function Icon({
  name,
  size = 20,
  tone = "textMuted",
}: {
  name: AnyIconName;
  size?: number;
  tone?: ColorToken;
}) {
  const { colors } = useTheme();
  return (
    <Feather
      name={resolveIcon(name)}
      size={size}
      color={colors[tone]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    />
  );
}
