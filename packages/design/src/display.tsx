import { Feather } from "@expo/vector-icons";
import type { ReactNode } from "react";
import { Modal, Pressable as RNPressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import Animated, { FadeIn, FadeOut, SlideInDown, SlideOutDown } from "react-native-reanimated";
import Svg, { Circle, Line, Polygon, Text as SvgText } from "react-native-svg";
import { Box, Divider, Row } from "./layout";
import { Pressable } from "./controls";
import { resolveIcon, type AnyIconName } from "./icons";
import { useMotionEnabled, useTheme } from "./theme";
import { Body, Label, Muted, Text } from "./typography";
import { BORDER, MOTION, RADIUS, space, type ColorToken } from "./tokens";

/**
 * The workhorse card: a hairline surface with an optional 3pt accent rail.
 * That rail is the app's one recurring shape cue — it marks "this row matters".
 */
export function Surface({
  children,
  rail,
  tone = "surface",
  p = "4",
  gap,
  onPress,
  style,
}: {
  children: ReactNode;
  rail?: ColorToken;
  tone?: "surface" | "raised" | "bg";
  p?: Parameters<typeof Box>[0]["p"];
  gap?: Parameters<typeof Box>[0]["gap"];
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const background = tone === "raised" ? colors.surfaceRaised : tone === "bg" ? colors.bg : colors.surface;
  const card = (
    <View
      style={[
        {
          backgroundColor: background,
          borderRadius: RADIUS.lg,
          borderWidth: BORDER.hairline,
          borderColor: colors.border,
          flexDirection: "row",
          overflow: "hidden",
        },
        style,
      ]}
    >
      {rail ? <View style={{ width: 3, backgroundColor: colors[rail] }} /> : null}
      <Box flex={1} p={p} gap={gap}>
        {children}
      </Box>
    </View>
  );
  if (!onPress) return card;
  return (
    <Pressable onPress={onPress} haptic="medium">
      {card}
    </Pressable>
  );
}

export function SectionHeader({
  title,
  action,
  onAction,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <Row justify="space-between" align="center" style={{ minHeight: 32 }}>
      <Text variant="label" color="textFaint">{title}</Text>
      {action ? (
        <Pressable onPress={onAction} accessibilityLabel={action} haptic="none">
          <Text variant="label" color="textMuted">{action}</Text>
        </Pressable>
      ) : null}
    </Row>
  );
}

export function Stat({
  label,
  value,
  hint,
  align = "left",
}: {
  label: string;
  value: string | number;
  hint?: string;
  align?: "left" | "center";
}) {
  return (
    <Box gap="1" style={{ alignItems: align === "center" ? "center" : "flex-start", flex: 1 }}>
      <Text variant="label" color="textFaint">{label}</Text>
      <Text variant="title" style={{ marginTop: 2 }}>{value}</Text>
      {hint ? <Muted>{hint}</Muted> : null}
    </Box>
  );
}

export function Badge({ label, tone = "neutral" }: { label: string; tone?: "neutral" | "accent" | "warning" }) {
  const { colors } = useTheme();
  const color = tone === "accent" ? colors.accent : tone === "warning" ? colors.warning : colors.textMuted;
  return (
    <View
      style={{
        borderWidth: BORDER.hairline,
        borderColor: tone === "accent" ? colors.accent : colors.border,
        borderRadius: RADIUS.sm,
        paddingHorizontal: space("2"),
        paddingVertical: 3,
      }}
    >
      <Text variant="micro" style={{ color }}>{label}</Text>
    </View>
  );
}

export function Meter({ value, tone = "accent" }: { value: number; tone?: ColorToken }) {
  const { colors } = useTheme();
  const pct = Math.max(0, Math.min(100, value));
  return (
    <View style={{ height: 4, backgroundColor: colors.surfaceRaised, borderRadius: RADIUS.pill, overflow: "hidden" }}>
      <View style={{ width: `${pct}%`, height: "100%", backgroundColor: colors[tone], borderRadius: RADIUS.pill }} />
    </View>
  );
}

/**
 * The execution dial. One number, two rings: stored level and the level you're
 * actually holding after decay. Reading the gap is the point.
 */
export function LevelDial({
  value,
  stored,
  size = 112,
  caption,
}: {
  value: number;
  stored?: number;
  size?: number;
  caption?: string;
}) {
  const { colors } = useTheme();
  const stroke = 6;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, value));
  const storedClamped = Math.max(clamped, Math.min(100, stored ?? clamped));

  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <Svg width={size} height={size} style={{ position: "absolute" }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.surfaceRaised} strokeWidth={stroke} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={colors.borderStrong}
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={`${(storedClamped / 100) * c} ${c}`}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={colors.accent}
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={`${(clamped / 100) * c} ${c}`}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <Text variant="title" align="center">{Math.round(clamped)}</Text>
      {caption ? <Text variant="micro" color="textFaint" align="center">{caption}</Text> : null}
    </View>
  );
}

export interface RadarAxis {
  label: string;
  value: number;
  max?: number;
}

/** Five-axis stance radar. Pure geometry; the numbers are supplied, never invented. */
export function Radar({
  axes,
  size = 240,
  compare,
}: {
  axes: RadarAxis[];
  size?: number;
  /** Optional previous self, drawn as a hairline outline. */
  compare?: number[];
}) {
  const { colors } = useTheme();
  if (axes.length < 3) return null;
  const center = size / 2;
  const radius = center - 30;
  const count = axes.length;
  const point = (index: number, ratio: number) => {
    const angle = (Math.PI * 2 * index) / count - Math.PI / 2;
    return {
      x: center + Math.cos(angle) * radius * ratio,
      y: center + Math.sin(angle) * radius * ratio,
    };
  };

  const rings = [0.25, 0.5, 0.75, 1];
  const shape = axes.map((axis, index) => {
    const ratio = Math.max(0, Math.min(1, axis.value / (axis.max ?? 5)));
    return point(index, ratio);
  });
  const previous = compare?.map((value, index) => {
    const axis = axes[index];
    const ratio = Math.max(0, Math.min(1, value / (axis?.max ?? 5)));
    return point(index, ratio);
  });

  return (
    <View style={{ alignItems: "center" }}>
      <Svg width={size} height={size}>
        {rings.map((ring) => (
          <Polygon
            key={ring}
            points={axes
              .map((_, index) => {
                const p = point(index, ring);
                return `${p.x},${p.y}`;
              })
              .join(" ")}
            fill="none"
            stroke={colors.border}
            strokeWidth={1}
          />
        ))}
        {axes.map((axis, index) => {
          const p = point(index, 1);
          return <Line key={axis.label} x1={center} y1={center} x2={p.x} y2={p.y} stroke={colors.border} strokeWidth={1} />;
        })}
        {previous ? (
          <Polygon
            points={previous.map((p) => `${p.x},${p.y}`).join(" ")}
            fill="none"
            stroke={colors.borderStrong}
            strokeWidth={1}
            strokeDasharray="4 4"
          />
        ) : null}
        <Polygon
          points={shape.map((p) => `${p.x},${p.y}`).join(" ")}
          fill={colors.accent}
          fillOpacity={0.16}
          stroke={colors.accent}
          strokeWidth={1.5}
        />
        {axes.map((axis, index) => {
          const p = point(index, 1.16);
          return (
            <SvgText
              key={`${axis.label}-label`}
              x={p.x}
              y={p.y + 3}
              fill={colors.textMuted}
              fontSize={9}
              fontWeight="600"
              textAnchor="middle"
            >
              {axis.label.toUpperCase()}
            </SvgText>
          );
        })}
      </Svg>
    </View>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: AnyIconName;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <Box align="center" gap="4" py="12">
      <View
        style={{
          width: 96,
          height: 96,
          borderRadius: RADIUS.pill,
          backgroundColor: colors.surfaceRaised,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Feather name={resolveIcon(icon)} size={34} color={colors.accent} />
      </View>
      <Box align="center" gap="2">
        <Text variant="title" align="center">{title}</Text>
        <Muted style={{ textAlign: "center", maxWidth: 320 }}>{description}</Muted>
      </Box>
      {action}
    </Box>
  );
}

export function ListRow({
  leading,
  title,
  detail,
  trailing,
  rail,
  onPress,
  right,
}: {
  leading?: ReactNode;
  title: string;
  detail?: string;
  trailing?: ReactNode;
  rail?: ColorToken;
  onPress?: () => void;
  right?: ReactNode;
}) {
  const { colors } = useTheme();
  const inner = (
    <Row align="center" gap="3" p="4" style={{ backgroundColor: colors.surface, borderRadius: RADIUS.lg, borderWidth: BORDER.hairline, borderColor: colors.border, overflow: "hidden" }}>
      {rail ? <View style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 3, backgroundColor: colors[rail] }} /> : null}
      {leading ? <View style={{ marginLeft: rail ? space("2") : 0 }}>{leading}</View> : null}
      <Box flex={1} gap="1">
        <Text variant="subheading" weight="600" numberOfLines={1}>{title}</Text>
        {detail ? <Muted numberOfLines={2}>{detail}</Muted> : null}
      </Box>
      {trailing}
      {right}
    </Row>
  );
  if (!onPress) return inner;
  return <Pressable onPress={onPress} haptic="light">{inner}</Pressable>;
}

/** Bottom sheet used for pickers, logs and the month calendar. */
export function Sheet({
  open,
  onClose,
  title,
  children,
  footer,
  height = "auto",
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  footer?: ReactNode;
  height?: ViewStyle["height"];
}) {
  const { colors } = useTheme();
  const motion = useMotionEnabled();
  if (!open) return null;
  return (
    <Modal transparent visible animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <View style={{ flex: 1, justifyContent: "flex-end" }}>
        <Animated.View
          entering={motion ? FadeIn.duration(MOTION.fast) : undefined}
          exiting={motion ? FadeOut.duration(MOTION.fast) : undefined}
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: colors.overlay,
          }}
        >
          <RNPressable accessibilityLabel="Close sheet" style={{ flex: 1 }} onPress={onClose} />
        </Animated.View>
        <Animated.View
          entering={motion ? SlideInDown.duration(MOTION.base) : undefined}
          exiting={motion ? SlideOutDown.duration(MOTION.fast) : undefined}
          style={{
            backgroundColor: colors.surface,
            borderTopLeftRadius: RADIUS["2xl"],
            borderTopRightRadius: RADIUS["2xl"],
            borderTopWidth: BORDER.hairline,
            borderColor: colors.border,
            maxHeight: "92%",
            height,
          }}
        >
          <Box p="4" gap="3">
            <Row justify="space-between" align="center">
              <Text variant="title">{title}</Text>
              <Pressable onPress={onClose} accessibilityLabel="Close" haptic="light">
                <Feather name="x" size={20} color={colors.textMuted} />
              </Pressable>
            </Row>
            <Divider />
          </Box>
          <Box p="4" gap="4" style={{ flexShrink: 1 }}>{children}</Box>
          {footer ? <Box p="4">{footer}</Box> : null}
        </Animated.View>
      </View>
    </Modal>
  );
}

export function ProgressDot({ filled, tone = "accent" }: { filled: boolean; tone?: ColorToken }) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: filled ? colors[tone] : colors.border,
      }}
    />
  );
}

export function KeyValue({ label, value }: { label: string; value: string }) {
  return (
    <Row justify="space-between" align="center" p="3">
      <Label>{label}</Label>
      <Body color="text">{value}</Body>
    </Row>
  );
}
