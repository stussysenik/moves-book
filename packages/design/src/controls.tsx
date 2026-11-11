import { Feather } from "@expo/vector-icons";
import { resolveIcon, type AnyIconName } from "./icons";
import * as Haptics from "expo-haptics";
import { useState, type ReactNode } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable as RNPressable,
  StyleSheet,
  Switch as RNSwitch,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { Box, Row } from "./layout";
import { useMotionEnabled, useTheme } from "./theme";
import { Text } from "./typography";
import {
  BORDER,
  HIT,
  MOTION,
  RADIUS,
  space,
  type ColorToken,
  type SpaceToken,
} from "./tokens";

function feedback(kind: "light" | "medium" | "success" = "light") {
  if (Platform.OS === "web") return;
  const map = {
    light: Haptics.ImpactFeedbackStyle.Light,
    medium: Haptics.ImpactFeedbackStyle.Medium,
    success: Haptics.NotificationFeedbackType.Success,
  } as const;
  if (kind === "success") {
    void Haptics.notificationAsync(map.success).catch(() => undefined);
  } else {
    void Haptics.impactAsync(map[kind]).catch(() => undefined);
  }
}

export interface PressableProps {
  children: ReactNode;
  onPress?: () => void;
  onLongPress?: () => void;
  disabled?: boolean;
  haptic?: "light" | "medium" | "success" | "none";
  accessibilityLabel?: string;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/** Every tappable thing in the app goes through this: scale + haptics + a11y. */
export function Pressable({
  children,
  onPress,
  onLongPress,
  disabled,
  haptic = "light",
  accessibilityLabel,
  accessibilityHint,
  style,
  testID,
}: PressableProps) {
  const motion = useMotionEnabled();
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <RNPressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: Boolean(disabled) }}
      disabled={disabled}
      onPressIn={() => {
        if (motion) scale.value = withTiming(0.97, { duration: MOTION.instant });
      }}
      onPressOut={() => {
        if (motion) scale.value = withTiming(1, { duration: MOTION.fast });
      }}
      onPress={() => {
        if (haptic !== "none") feedback(haptic);
        onPress?.();
      }}
      onLongPress={onLongPress}
    >
      <Animated.View style={[animated, disabled ? { opacity: 0.45 } : null, style]}>
        {children}
      </Animated.View>
    </RNPressable>
  );
}

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps {
  label: string;
  onPress?: () => void;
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
  const height = size === "lg" ? HIT.lg : size === "sm" ? HIT.sm : HIT.min;
  const isDisabled = disabled || loading;

  const background: Record<ButtonVariant, string> = {
    primary: colors.accent,
    secondary: colors.surfaceRaised,
    ghost: "transparent",
    danger: colors.surfaceRaised,
  };
  const fg: Record<ButtonVariant, ColorToken> = {
    primary: "accentText",
    secondary: "text",
    ghost: "textMuted",
    danger: "danger",
  };

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      haptic={variant === "primary" ? "medium" : "light"}
      accessibilityLabel={label}
      testID={testID}
      style={[{ width: full ? "100%" : undefined }, style]}
    >
      <View
        style={{
          height,
          minWidth: HIT.min,
          borderRadius: variant === "primary" ? RADIUS.md : RADIUS.md,
          borderWidth: variant === "secondary" || variant === "danger" ? BORDER.hairline : 0,
          borderColor: variant === "danger" ? colors.borderStrong : colors.border,
          backgroundColor: background[variant],
          paddingHorizontal: space("4"),
          alignItems: "center",
          justifyContent: "center",
          flexDirection: "row",
          gap: space("2"),
        }}
      >
        {loading ? (
          <ActivityIndicator size="small" color={colors[fg[variant]]} />
        ) : (
          <>
            {icon ? (
              <Feather name={resolveIcon(icon)} size={size === "sm" ? 14 : 16} color={colors[fg[variant]]} />
            ) : null}
            <Text variant={size === "sm" ? "label" : "subheading"} color={fg[variant]} weight="700" uppercase={size === "sm"}>
              {label}
            </Text>
          </>
        )}
      </View>
    </Pressable>
  );
}

export function IconButton({
  icon,
  onPress,
  label,
  size = "md",
  tone = "textMuted",
  testID,
}: {
  icon: AnyIconName;
  onPress?: () => void;
  label: string;
  size?: "sm" | "md" | "lg";
  tone?: ColorToken;
  testID?: string;
}) {
  const { colors } = useTheme();
  const box = size === "sm" ? 32 : size === "lg" ? 48 : 40;
  return (
    <Pressable onPress={onPress} accessibilityLabel={label} testID={testID}>
      <View
        style={{
          width: box,
          height: box,
          borderRadius: RADIUS.pill,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Feather name={resolveIcon(icon)} size={size === "sm" ? 16 : size === "lg" ? 22 : 19} color={colors[tone]} />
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
    <Pressable onPress={onPress} disabled={disabled} accessibilityLabel={label}>
      <View
        style={{
          paddingHorizontal: space("3"),
          height: 34,
          borderRadius: RADIUS.pill,
          borderWidth: BORDER.hairline,
          borderColor: active ? colors.accent : colors.border,
          backgroundColor: active ? colors.accent : "transparent",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Text variant="label" color={active ? "accentText" : "textMuted"}>
          {label}
        </Text>
      </View>
    </Pressable>
  );
}

export function Switch({
  value,
  onChange,
  label,
}: {
  value: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  const { colors } = useTheme();
  return (
    <RNSwitch
      accessibilityLabel={label}
      value={value}
      onValueChange={onChange}
      trackColor={{ false: colors.surfaceRaised, true: colors.accent }}
      thumbColor={value ? colors.accentText : colors.textFaint}
      ios_backgroundColor={colors.surfaceRaised}
    />
  );
}

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  badge?: number;
}

/**
 * Section tabs. The indicator is measured once and animated, so switching
 * never reflows the labels. Keyboard/screen-reader semantics come from role=tab.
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
  const motion = useMotionEnabled();
  const [width, setWidth] = useState(0);
  const index = Math.max(0, options.findIndex((option) => option.value === value));
  const segment = width > 0 ? width / options.length : 0;
  const under = useSharedValue(0);

  const indicator = useAnimatedStyle(() => ({
    transform: [{ translateX: under.value }],
  }));

  under.value = withTiming(index * segment, { duration: motion ? MOTION.base : 0 });

  return (
    <View
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={{
        flexDirection: "row",
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: colors.border,
        overflow: scrollable ? "scroll" : "hidden",
      }}
    >
      {width > 0 && motion ? (
        <Animated.View
          pointerEvents="none"
          style={[
            {
              position: "absolute",
              bottom: 0,
              height: 2,
              width: segment,
              backgroundColor: colors.accent,
            },
            indicator,
          ]}
        />
      ) : (
        <View
          style={{
            position: "absolute",
            bottom: 0,
            height: 2,
            width: segment,
            left: index * segment,
            backgroundColor: colors.accent,
          }}
        />
      )}
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            haptic="light"
            accessibilityLabel={option.label}
            style={{ flex: 1 }}
          >
            <View style={{ paddingVertical: space("3"), alignItems: "center", gap: 2 }}>
              <Text variant="label" color={active ? "text" : "textFaint"}>
                {option.label}
                {option.badge ? ` ${option.badge}` : ""}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

export interface FieldProps extends Omit<TextInputProps, "style"> {
  label?: string;
  hint?: string;
  error?: string | null;
  trailing?: ReactNode;
  size?: "md" | "lg";
}

export function Field({ label, hint, error, trailing, size = "md", ...rest }: FieldProps) {
  const { colors } = useTheme();
  return (
    <Box gap="2">
      {label ? <Text variant="label" color="textFaint">{label}</Text> : null}
      <Row
        align="center"
        style={{
          borderWidth: BORDER.hairline,
          borderColor: error ? colors.danger : colors.border,
          borderRadius: RADIUS.md,
          backgroundColor: colors.surface,
          minHeight: size === "lg" ? 52 : HIT.min,
          paddingHorizontal: space("3"),
        }}
      >
        <TextInput
          {...rest}
          accessibilityLabel={label}
          placeholderTextColor={colors.textFaint}
          style={{
            flex: 1,
            color: colors.text,
            fontSize: 15,
            paddingVertical: space("2"),
          }}
        />
        {trailing}
      </Row>
      {error ? (
        <Text variant="bodySm" color="danger">{error}</Text>
      ) : hint ? (
        <Text variant="bodySm" color="textMuted">{hint}</Text>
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
  return (
    <Row align="center" justify="space-between" style={{ minHeight: HIT.min }}>
      <Text variant="body" color="textMuted">{label}</Text>
      <Row align="center" gap="2">
        <Pressable onPress={() => onChange(clamp(value - step))} accessibilityLabel={`${label} minus`}>
          <View
            style={{
              width: 34,
              height: 34,
              borderRadius: RADIUS.md,
              borderWidth: BORDER.hairline,
              borderColor: colors.border,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Feather name="minus" size={15} color={colors.textMuted} />
          </View>
        </Pressable>
        <Text variant="subheading" weight="700" style={{ minWidth: 58, textAlign: "center" }}>
          {value}
          {suffix ? ` ${suffix}` : ""}
        </Text>
        <Pressable onPress={() => onChange(clamp(value + step))} accessibilityLabel={`${label} plus`}>
          <View
            style={{
              width: 34,
              height: 34,
              borderRadius: RADIUS.md,
              borderWidth: BORDER.hairline,
              borderColor: colors.border,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Feather name="plus" size={15} color={colors.textMuted} />
          </View>
        </Pressable>
      </Row>
    </Row>
  );
}

export function Gutter({ size = "4" }: { size?: SpaceToken }) {
  return <View style={{ height: space(size) }} />;
}
