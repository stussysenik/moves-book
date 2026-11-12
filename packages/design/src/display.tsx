import { Feather } from "@expo/vector-icons";
import { memo, useEffect, useRef, type ComponentRef, type ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable as RNPressable,
  ScrollView,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import Animated, { FadeIn, FadeOut, SlideInDown, SlideOutDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, Line, Polygon, Text as SvgText } from "react-native-svg";
import { Button, IconButton, Pressable } from "./controls";
import { Icon, resolveIcon, type AnyIconName } from "./icons";
import { Box, Divider, Row } from "./layout";
import { useMotionEnabled, useTheme } from "./theme";
import { Body, Label, Muted, Text } from "./typography";
import { BORDER, HIT, MOTION, RADIUS, space, type ColorToken } from "./tokens";

/**
 * The workhorse card: one hairline, one radius, no shadow. A rail is the only
 * recurring accent shape and marks a row that carries status.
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
  const background =
    tone === "raised" ? colors.surfaceRaised : tone === "bg" ? colors.bg : colors.surface;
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
      {rail ? <View style={{ width: BORDER.rail, backgroundColor: colors[rail] }} /> : null}
      <Box flex={1} p={p} gap={gap}>
        {children}
      </Box>
    </View>
  );
  if (!onPress) return card;
  return (
    <Pressable onPress={onPress} haptic="light">
      {card}
    </Pressable>
  );
}

/** Consistent route header: back or close on the left, actions on the right. */
export function PageHeader({
  title,
  subtitle,
  onBack,
  close = false,
  backLabel,
  right,
}: {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  close?: boolean;
  backLabel?: string;
  right?: ReactNode;
}) {
  return (
    <Box gap="1" style={{ paddingTop: space("1") }}>
      <Row justify="space-between" align="center" style={{ minHeight: HIT.min + 8, gap: space("2") }}>
        <Row align="center" gap="2" flex={1}>
          {onBack ? (
            <IconButton
              icon={close ? "close" : "back"}
              label={backLabel ?? (close ? "Close" : "Back")}
              onPress={onBack}
              size="md"
            />
          ) : null}
          <Text variant="title" numberOfLines={2} style={{ flexShrink: 1 }}>
            {title}
          </Text>
        </Row>
        {right}
      </Row>
      {subtitle ? (
        <Text variant="bodySm" color="textMuted">
          {subtitle}
        </Text>
      ) : null}
    </Box>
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
    <Row justify="space-between" align="center" style={{ minHeight: 40 }}>
      <Text variant="bodySm" color="textMuted" weight="600">
        {title}
      </Text>
      {action ? (
        <Pressable onPress={onAction} accessibilityLabel={action} haptic="none" hitSlop={4}>
          <View style={{ minHeight: HIT.min, justifyContent: "center" }}>
            <Text variant="bodySm" color="text" weight="600">
              {action}
            </Text>
          </View>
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
      <Text variant="micro" color="textMuted">
        {label}
      </Text>
      <Text variant="figure">{value}</Text>
      {hint ? <Muted>{hint}</Muted> : null}
    </Box>
  );
}

export function Badge({
  label,
  tone = "neutral",
}: {
  label: string;
  tone?: "neutral" | "accent" | "warning" | "danger" | "success";
}) {
  const { colors } = useTheme();
  const color =
    tone === "accent"
      ? colors.accentForeground
      : tone === "warning"
        ? colors.warning
        : tone === "danger"
          ? colors.danger
          : tone === "success"
            ? colors.success
            : colors.textMuted;
  const background =
    tone === "accent"
      ? colors.accentSoft
      : tone === "warning"
        ? colors.warningSoft
        : tone === "danger"
          ? colors.dangerSoft
          : tone === "success"
            ? colors.successSoft
            : colors.surfaceRaised;
  return (
    <View
      style={{
        backgroundColor: background,
        borderRadius: RADIUS.pill,
        paddingHorizontal: space("2"),
        minHeight: 24,
        justifyContent: "center",
      }}
    >
      <Text variant="micro" style={{ color }} weight="600" numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

export function Meter({ value, tone = "accent" }: { value: number; tone?: ColorToken }) {
  const { colors } = useTheme();
  const pct = Math.max(0, Math.min(100, value));
  return (
    <View
      style={{
        height: 6,
        backgroundColor: colors.surfaceRaised,
        borderRadius: RADIUS.pill,
        overflow: "hidden",
      }}
    >
      <View
        style={{ width: `${pct}%`, height: "100%", backgroundColor: colors[tone], borderRadius: RADIUS.pill }}
      />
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
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={colors.surfaceRaised}
          strokeWidth={stroke}
          fill="none"
        />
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
      <Text variant="title" align="center">
        {Math.round(clamped)}
      </Text>
      {caption ? (
        <Text variant="micro" color="textFaint" align="center">
          {caption}
        </Text>
      ) : null}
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
  const radius = center - 34;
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
          return (
            <Line
              key={axis.label}
              x1={center}
              y1={center}
              x2={p.x}
              y2={p.y}
              stroke={colors.border}
              strokeWidth={1}
            />
          );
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
          fillOpacity={0.14}
          stroke={colors.accent}
          strokeWidth={1.5}
        />
        {axes.map((axis, index) => {
          const p = point(index, 1.18);
          return (
            <SvgText
              key={`${axis.label}-label`}
              x={p.x}
              y={p.y + 3}
              fill={colors.textMuted}
              fontSize={10}
              fontWeight="600"
              textAnchor="middle"
            >
              {axis.label}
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
    <Box align="center" gap="4" py="10">
      <View
        style={{
          width: 64,
          height: 64,
          borderRadius: RADIUS.pill,
          backgroundColor: colors.surfaceRaised,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Feather name={resolveIcon(icon)} size={26} color={colors.accent} />
      </View>
      <Box align="center" gap="2">
        <Text variant="heading" align="center">
          {title}
        </Text>
        <Text
          variant="bodySm"
          color="textMuted"
          align="center"
          style={{ maxWidth: 320 }}
        >
          {description}
        </Text>
      </Box>
      {action}
    </Box>
  );
}

export const ListRow = memo(function ListRow({
  leading,
  title,
  detail,
  trailing,
  rail,
  onPress,
  right,
  selected = false,
}: {
  leading?: ReactNode;
  title: string;
  detail?: string;
  trailing?: ReactNode;
  rail?: ColorToken;
  onPress?: () => void;
  right?: ReactNode;
  selected?: boolean;
}) {
  const { colors } = useTheme();
  const inner = (
    <Row
      align="center"
      gap="3"
      style={{
        minHeight: 56,
        paddingVertical: space("3"),
        paddingHorizontal: selected ? space("3") : 0,
        borderRadius: selected ? RADIUS.md : 0,
        backgroundColor: selected ? colors.accentSoft : "transparent",
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: colors.border,
      }}
    >
      {rail ? (
        <View
          style={{
            width: BORDER.rail,
            alignSelf: "stretch",
            borderRadius: 2,
            backgroundColor: colors[rail],
          }}
        />
      ) : null}
      {leading ? <View>{leading}</View> : null}
      <Box flex={1} gap="1">
        <Text variant="subheading" weight="600" numberOfLines={1}>
          {title}
        </Text>
        {detail ? (
          <Text variant="bodySm" color="textMuted" numberOfLines={2}>
            {detail}
          </Text>
        ) : null}
      </Box>
      {trailing}
      {right}
    </Row>
  );
  if (!onPress) return inner;
  return (
    <Pressable onPress={onPress} haptic="light" selected={selected}>
      {inner}
    </Pressable>
  );
});

/**
 * Bottom sheet. One scroll container, safe-area footer, and a keyboard that
 * lifts the whole surface rather than covering the field you are typing in.
 */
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
  const insets = useSafeAreaInsets();
  const sheetRef = useRef<ComponentRef<typeof Animated.View>>(null);

  useEffect(() => {
    if (Platform.OS !== "web" || !open) return;
    const node = sheetRef.current as unknown as HTMLElement | null;
    const previous = document.activeElement as HTMLElement | null;
    const focusable = () =>
      Array.from(
        node?.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
        ) ?? [],
      ).filter((element) => !element.hasAttribute("disabled"));
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab") return;
      const list = focusable();
      const first = list[0];
      const last = list[list.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    const frame = requestAnimationFrame(() => focusable()[0]?.focus());
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("keydown", onKeyDown);
      previous?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <Modal transparent visible animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView
        style={{ flex: 1, justifyContent: "flex-end" }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <Animated.View
          entering={motion ? FadeIn.duration(MOTION.fast) : undefined}
          exiting={motion ? FadeOut.duration(MOTION.fast) : undefined}
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: colors.scrim,
          }}
        >
          <RNPressable accessibilityLabel="Close sheet" style={{ flex: 1 }} onPress={onClose} />
        </Animated.View>
        <Animated.View
          ref={sheetRef}
          accessibilityViewIsModal
          entering={motion ? SlideInDown.duration(MOTION.normal) : undefined}
          exiting={motion ? SlideOutDown.duration(MOTION.fast) : undefined}
          style={{
            backgroundColor: colors.surface,
            borderTopLeftRadius: RADIUS["2xl"],
            borderTopRightRadius: RADIUS["2xl"],
            borderTopWidth: BORDER.hairline,
            borderColor: colors.borderStrong,
            maxHeight: "92%",
            height,
            width: "100%",
            maxWidth: 640,
            alignSelf: "center",
            overflow: "hidden",
          }}
        >
          <View style={{ alignItems: "center", paddingTop: space("2") }}>
            <View
              style={{
                width: 36,
                height: 4,
                borderRadius: 2,
                backgroundColor: colors.borderStrong,
              }}
            />
          </View>
          <Row justify="space-between" align="center" style={{ paddingHorizontal: space("4"), paddingTop: space("3") }}>
            <Text variant="heading" numberOfLines={1} style={{ flex: 1 }}>
              {title}
            </Text>
            <IconButton icon="close" label="Close" onPress={onClose} />
          </Row>
          <ScrollView
            style={{ flexShrink: 1 }}
            contentContainerStyle={{
              paddingHorizontal: space("4"),
              paddingTop: space("3"),
              paddingBottom: space("4"),
            }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <Box gap="4">{children}</Box>
          </ScrollView>
          {footer ? (
            <View
              style={{
                paddingHorizontal: space("4"),
                paddingTop: space("3"),
                paddingBottom: Math.max(insets.bottom, space("3")),
                borderTopWidth: StyleSheet.hairlineWidth,
                borderTopColor: colors.border,
              }}
            >
              {footer}
            </View>
          ) : (
            <View style={{ height: Math.max(insets.bottom, space("2")) }} />
          )}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/** A two-action confirmation for anything destructive. */
export function ConfirmDialog({
  open,
  onClose,
  title,
  body,
  confirmLabel = "Delete",
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  body: string;
  confirmLabel?: string;
  onConfirm: () => void;
}) {
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <Row gap="2">
          <Button label="Cancel" variant="secondary" style={{ flex: 1 }} onPress={onClose} />
          <Button label={confirmLabel} variant="danger" style={{ flex: 1 }} onPress={onConfirm} />
        </Row>
      }
    >
      <Muted>{body}</Muted>
    </Sheet>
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
    <Row justify="space-between" align="center" p="3" style={{ minHeight: HIT.min }}>
      <Text variant="bodySm" color="textMuted">
        {label}
      </Text>
      <Body color="text" numberOfLines={1} style={{ maxWidth: "65%", textAlign: "right" }}>
        {value}
      </Body>
    </Row>
  );
}

/**
 * Entry card for reference-style indexes (Drill three-card, Create five-card).
 * Cards without a backing feature render with a `badge` and no press action;
 * they never fake a flow.
 */
export function EntryCard({
  rail,
  icon,
  iconTone,
  title,
  description,
  badge,
  onPress,
}: {
  rail: ColorToken;
  icon: AnyIconName;
  iconTone: ColorToken;
  title: string;
  description: string;
  badge?: string;
  onPress?: () => void;
}) {
  return (
    <Surface rail={rail} p="4" gap="2" onPress={onPress}>
      <Row gap="3" align="center">
        <Icon name={icon} size={22} tone={iconTone} />
        <Box flex={1} gap="1">
          <Row justify="space-between" align="center" gap="2">
            <Text variant="subheading" weight="700">
              {title}
            </Text>
            {badge ? <Badge label={badge} /> : null}
          </Row>
          <Muted>{description}</Muted>
        </Box>
      </Row>
    </Surface>
  );
}
