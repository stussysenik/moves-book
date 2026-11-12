import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useState, useRef, useCallback, useEffect, type ReactNode } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable as RNPressable,
  ScrollView,
  TextInput,
  View,
  type AccessibilityRole,
  type AccessibilityState,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { resolveIcon, type AnyIconName } from "./icons";
import { Box, Row } from "./layout";
import { createPressGate } from "./press-gate";
import { useHapticsEnabled, useMotionEnabled, useTheme } from "./theme";
import { Text } from "./typography";
import {
  BORDER,
  HIT,
  MOTION,
  RADIUS,
  TYPE,
  space,
  type ColorToken,
  type SpaceToken,
} from "./tokens";

function impact(kind: "light" | "medium" | "success") {
  if (Platform.OS === "web") return;
  if (kind === "success") {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
    return;
  }
  const style = kind === "medium" ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light;
  void Haptics.impactAsync(style).catch(() => undefined);
}

export interface PressableProps {
  children: ReactNode;
  onPress?: () => void;
  onHoverIn?: () => void;
  onHoverOut?: () => void;
  /** Web only: arrow-key movement for a composite control. */
  onKeyDown?: (event: { key: string; preventDefault: () => void }) => void;
  onLongPress?: () => void;
  disabled?: boolean;
  haptic?: "light" | "medium" | "success" | "none";
  accessibilityLabel?: string;
  accessibilityHint?: string;
  role?: AccessibilityRole;
  selected?: boolean;
  accessibilityState?: AccessibilityState;
  hitSlop?: number;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * Every tappable thing goes through this: 44pt semantics, press feedback,
 * haptics that honour Settings, and a visible keyboard focus ring on web.
 */
export function Pressable({
  children,
  onPress,
  onHoverIn,
  onHoverOut,
  onKeyDown,
  onLongPress,
  disabled,
  haptic = "light",
  accessibilityLabel,
  accessibilityHint,
  role = "button",
  selected,
  accessibilityState,
  hitSlop,
  style,
  testID,
}: PressableProps) {
  const motion = useMotionEnabled();
  const haptics = useHapticsEnabled();
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <RNPressable
      testID={testID}
      style={style}
      accessibilityRole={role}
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: Boolean(disabled), selected, ...accessibilityState }}
      disabled={disabled}
      hitSlop={hitSlop ?? (role === "tab" || role === "link" ? 0 : 2)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      onHoverIn={onHoverIn}
      onHoverOut={onHoverOut}
      {...(Platform.OS === "web" && onKeyDown ? ({ onKeyDown } as Record<string, unknown>) : {})}
      onPressIn={() => {
        if (motion) scale.value = withTiming(0.98, { duration: MOTION.fast });
      }}
      onPressOut={() => {
        if (motion) scale.value = withTiming(1, { duration: MOTION.fast });
      }}
      onPress={() => {
        if (haptic !== "none" && haptics) impact(haptic);
        onPress?.();
      }}
      onLongPress={onLongPress}
    >
      <Animated.View
        style={[
          animated,
          focused && Platform.OS === "web"
            ? {
                outlineColor: colors.accent,
                outlineOffset: 2,
                outlineStyle: "solid",
                outlineWidth: 2,
              }
            : null,
          disabled ? { opacity: 0.45 } : null,
        ]}
      >
        {children}
      </Animated.View>
    </RNPressable>
  );
}

type ButtonVariant = "primary" | "secondary" | "subtle" | "danger";
type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps {
  label: string;
  onPress?: () => void | Promise<void>;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: AnyIconName;
  loading?: boolean;
  disabled?: boolean;
  full?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function Button({
  label,
  onPress,
  variant = "primary",
  size = "md",
  icon,
  loading,
  disabled,
  full,
  style,
  testID,
}: ButtonProps) {
  const { colors } = useTheme();
  const [hovered, setHovered] = useState(false);
  const minHeight = size === "lg" ? HIT.lg + 4 : size === "sm" ? HIT.sm : HIT.min;
  const isDisabled = Boolean(disabled || loading);

  // One action at a time. Synchronous presses release immediately; a returned
  // promise holds the gate until the save settles.
  const gate = useRef(createPressGate()).current;
  const action = useRef(onPress);
  useEffect(() => {
    action.current = onPress;
  }, [onPress]);
  const pressHandler = useCallback(() => {
    if (isDisabled) return;
    void gate(() => action.current?.());
  }, [gate, isDisabled]);

  const background: Record<ButtonVariant, string> = {
    primary: hovered ? colors.accentHover : colors.accent,
    secondary: hovered ? colors.surfaceRaised : colors.surface,
    subtle: hovered ? colors.border : colors.surfaceRaised,
    danger: colors.dangerSoft,
  };
  const fg: Record<ButtonVariant, ColorToken> = {
    primary: "accentText",
    secondary: "text",
    subtle: "textMuted",
    danger: "danger",
  };

  return (
    <Pressable
      onPress={pressHandler}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      disabled={isDisabled}
      haptic={variant === "primary" ? "medium" : "light"}
      accessibilityLabel={label}
      accessibilityState={{ busy: Boolean(loading) }}
      testID={testID}
    >
      <Animated.View
        style={[
          {
            minHeight,
            minWidth: HIT.min,
            borderRadius: RADIUS.md,
            borderWidth: variant === "secondary" || variant === "danger" ? BORDER.hairline : 0,
            borderColor: variant === "danger" ? colors.danger : colors.borderControl,
            backgroundColor: background[variant],
            paddingHorizontal: space(size === "sm" ? "3" : "4"),
            paddingVertical: space("2"),
            alignItems: "center",
            justifyContent: "center",
            flexDirection: "row",
            gap: space("2"),
            width: full ? "100%" : undefined,
          },
          style,
        ]}
      >
        {loading ? (
          <ActivityIndicator size="small" color={colors[fg[variant]]} />
        ) : icon ? (
          <Feather
            name={resolveIcon(icon)}
            size={size === "sm" ? 15 : 17}
            color={colors[fg[variant]]}
          />
        ) : null}
        <Text
          variant={size === "sm" ? "bodySm" : "subheading"}
          color={fg[variant]}
          weight="600"
          style={{ flexShrink: 1 }}
        >
          {label}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

export function IconButton({
  icon,
  onPress,
  label,
  size = "md",
  tone = "textMuted",
  disabled,
  testID,
}: {
  icon: AnyIconName;
  onPress?: () => void;
  label: string;
  size?: "sm" | "md" | "lg";
  tone?: ColorToken;
  disabled?: boolean;
  testID?: string;
}) {
  const { colors } = useTheme();
  const [hovered, setHovered] = useState(false);
  const box = size === "sm" ? HIT.min : size === "lg" ? 50 : HIT.min;
  return (
    <Pressable
      onPress={onPress}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      accessibilityLabel={label}
      disabled={disabled}
      testID={testID}
    >
      <View
        style={{
          width: box,
          height: box,
          borderRadius: RADIUS.pill,
          backgroundColor: hovered ? colors.overlay : "transparent",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Feather
          name={resolveIcon(icon)}
          size={size === "sm" ? 17 : size === "lg" ? 23 : 20}
          color={colors[tone]}
        />
      </View>
    </Pressable>
  );
}

export function Chip({
  label,
  active,
  onPress,
  disabled,
}: {
  label: string;
  active?: boolean;
  onPress?: () => void;
  disabled?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityLabel={label}
      selected={Boolean(active)}
      haptic="light"
      hitSlop={2}
    >
      <View
        style={{
          paddingHorizontal: space("3"),
          minHeight: HIT.min,
          borderRadius: RADIUS.md,
          borderWidth: BORDER.hairline,
          borderColor: active ? colors.accent : colors.borderControl,
          backgroundColor: active ? colors.accent : colors.surface,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Text variant="bodySm" weight="600" color={active ? "accentText" : "textMuted"}>
          {label}
        </Text>
      </View>
    </Pressable>
  );
}

export function Checkbox({
  checked,
  onPress,
  label,
  disabled,
}: {
  checked: boolean;
  onPress: () => void;
  label: string;
  disabled?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityLabel={label}
      role="checkbox"
      accessibilityState={{ checked }}
      disabled={disabled}
    >
      <View
        style={{
          width: HIT.min,
          height: HIT.min,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <View
          style={{
            width: 26,
            height: 26,
            borderRadius: RADIUS.sm,
            borderWidth: checked ? 0 : BORDER.thick,
            borderColor: colors.borderControl,
            backgroundColor: checked ? colors.accent : "transparent",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {checked ? <Feather name="check" size={15} color={colors.accentText} /> : null}
        </View>
      </View>
    </Pressable>
  );
}

export function Switch({
  value,
  onChange,
  label,
  disabled = false,
}: {
  value: boolean;
  onChange: (next: boolean) => void;
  label: string;
  /** Renders the switch inert and dimmed; announced as disabled. Use for surfaces that are not built yet. */
  disabled?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      role="switch"
      accessibilityState={{ checked: value, disabled }}
      accessibilityLabel={label}
      disabled={disabled}
      onPress={() => onChange(!value)}
      style={{ minWidth: 44, minHeight: 44, justifyContent: "center", alignItems: "flex-end" }}
    >
      <View
        style={{
          width: 48,
          height: 28,
          borderRadius: RADIUS.pill,
          padding: space("1"),
          borderWidth: 1,
          borderColor: value ? colors.accent : colors.borderControl,
          backgroundColor: value ? colors.accent : colors.surfaceRaised,
          flexDirection: "row",
          justifyContent: value ? "flex-end" : "flex-start",
          alignItems: "center",
          opacity: disabled ? 0.45 : 1,
        }}
      >
        <View
          style={{
            width: 18,
            height: 18,
            borderRadius: RADIUS.pill,
            backgroundColor: value ? colors.accentText : colors.textMuted,
          }}
        />
      </View>
    </Pressable>
  );
}

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  badge?: number;
}

/**
 * Section tabs. Sentence case, 48pt tall, and horizontally scrollable when a
 * screen has more tabs than fit. The active rule sits under the label, so no
 * measurement step can leave the indicator stranded.
 */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  scrollable,
}: {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (next: T) => void;
  scrollable?: boolean;
}) {
  const { colors } = useTheme();
  const index = options.findIndex((option) => option.value === value);
  const moveSelection = (event: { key: string; preventDefault: () => void }) => {
    const delta = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (delta === 0) return;
    event.preventDefault();
    const next = options[(index + delta + options.length) % options.length];
    if (next) onChange(next.value);
  };
  return (
    <View style={{ borderBottomWidth: 1, borderBottomColor: colors.border }}>
      <ScrollView
        horizontal={Boolean(scrollable)}
        scrollEnabled={Boolean(scrollable)}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ flexGrow: scrollable ? 0 : 1, flexDirection: "row" }}
      >
        {options.map((option) => {
          const active = option.value === value;
          return (
            <Pressable
              key={option.value}
              onPress={() => onChange(option.value)}
              onKeyDown={moveSelection}
              role="tab"
              selected={active}
              accessibilityLabel={option.badge ? `${option.label}, ${option.badge}` : option.label}
              haptic="light"
              style={scrollable ? undefined : { flex: 1 }}
            >
              <View
                style={{
                  minHeight: 48,
                  paddingHorizontal: space(scrollable ? "4" : "2"),
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Text
                  variant="bodySm"
                  weight={active ? "600" : "500"}
                  color={active ? "text" : "textMuted"}
                  numberOfLines={1}
                >
                  {option.label}
                  {option.badge ? ` · ${option.badge}` : ""}
                </Text>
                <View
                  style={{
                    height: 2,
                    width: "100%",
                    marginTop: 6,
                    borderRadius: 1,
                    backgroundColor: active ? colors.accent : "transparent",
                  }}
                />
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

export interface FieldProps extends Omit<TextInputProps, "style"> {
  label?: string;
  hint?: string;
  error?: string | null;
  trailing?: ReactNode;
  size?: "md" | "lg";
  required?: boolean;
}

export function Field({
  label,
  hint,
  error,
  trailing,
  size = "md",
  required,
  multiline,
  ...rest
}: FieldProps) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  const minHeight = size === "lg" ? HIT.lg + space("1") : HIT.min + space("1");

  return (
    <Box gap="2">
      {label ? (
        <Text variant="label" color="textMuted">
          {label}
          {required ? " *" : ""}
        </Text>
      ) : null}
      <Row
        align={multiline ? "flex-start" : "center"}
        style={{
          borderWidth: BORDER.hairline,
          borderColor: error ? colors.danger : focused ? colors.accent : colors.borderControl,
          borderRadius: RADIUS.md,
          backgroundColor: colors.surface,
          minHeight: multiline ? 112 : minHeight,
          paddingHorizontal: space("3"),
        }}
      >
        <TextInput
          {...rest}
          multiline={multiline}
          accessibilityLabel={
            rest.accessibilityLabel ?? (label ? `${label}${required ? ", required" : ""}` : undefined)
          }
          placeholderTextColor={colors.textFaint}
          onFocus={(event) => {
            setFocused(true);
            rest.onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            rest.onBlur?.(event);
          }}
          style={{
            flex: 1,
            color: rest.editable === false ? colors.textMuted : colors.text,
            fontSize: TYPE.body.fontSize,
            lineHeight: TYPE.body.lineHeight,
            minHeight: multiline ? 108 : minHeight - 4,
            paddingVertical: space("3"),
            textAlignVertical: multiline ? "top" : "center",
            // The Field's own border is the focus indicator (accent on focus);
            // the browser's default input outline would double it on web.
            outlineStyle: "solid" as const,
            outlineWidth: 0,
          }}
        />
        {trailing}
      </Row>
      {error ? (
        <Text variant="bodySm" color="danger" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : hint ? (
        <Text variant="bodySm" color="textMuted">
          {hint}
        </Text>
      ) : null}
    </Box>
  );
}

/** A compact numeric stepper used for duration, rounds and reps. */
export function Stepper({
  value,
  onChange,
  min = 0,
  max = 999,
  step = 1,
  suffix,
  label,
}: {
  value: number;
  onChange: (next: number) => void;
  min?: number;
  max?: number;
  step?: number;
  suffix?: string;
  label: string;
}) {
  const { colors } = useTheme();
  const clamp = (next: number) => Math.max(min, Math.min(max, next));
  const button = (direction: -1 | 1) => {
    const disabled = direction < 0 ? value <= min : value >= max;
    return (
      <Pressable
        onPress={() => onChange(clamp(value + direction * step))}
        accessibilityLabel={`${direction < 0 ? "Decrease" : "Increase"} ${label}`}
        disabled={disabled}
        haptic="light"
      >
        <View
          style={{
            width: HIT.min,
            height: HIT.min,
            borderRadius: RADIUS.md,
            borderWidth: BORDER.hairline,
            borderColor: colors.borderControl,
            backgroundColor: colors.surface,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Feather
            name={direction < 0 ? "minus" : "plus"}
            size={17}
            color={disabled ? colors.textFaint : colors.textMuted}
          />
        </View>
      </Pressable>
    );
  };

  return (
    <Row align="center" justify="space-between" style={{ minHeight: HIT.min + 8, gap: space("3") }}>
      <Text variant="body" color="textMuted" style={{ flexShrink: 1 }}>
        {label}
      </Text>
      <Row align="center" gap="2">
        {button(-1)}
        <Text
          variant="subheading"
          weight="600"
          style={{ minWidth: 64, textAlign: "center", fontVariant: ["tabular-nums"] }}
        >
          {value}
          {suffix ? ` ${suffix}` : ""}
        </Text>
        {button(1)}
      </Row>
    </Row>
  );
}

export function Gutter({ size = "4" }: { size?: SpaceToken }) {
  return <View style={{ height: space(size) }} />;
}
