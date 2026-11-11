import type { ReactNode } from "react";
import { ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "./theme";
import { BORDER, RADIUS, space, type ColorToken, type RadiusToken, type SpaceToken } from "./tokens";

export interface BoxProps {
  children?: ReactNode;
  /** Padding, all sides. */
  p?: SpaceToken;
  px?: SpaceToken;
  py?: SpaceToken;
  pt?: SpaceToken;
  pb?: SpaceToken;
  /** Margin. */
  m?: SpaceToken;
  mt?: SpaceToken;
  mb?: SpaceToken;
  /** Flex/gap. */
  gap?: SpaceToken;
  flex?: number;
  row?: boolean;
  align?: ViewStyle["alignItems"];
  justify?: ViewStyle["justifyContent"];
  wrap?: boolean;
  bg?: ColorToken;
  radius?: RadiusToken;
  border?: boolean;
  borderTop?: boolean;
  borderBottom?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/** Built as an immutable object: React Native 0.88 style types are readonly. */
function toStyle(props: BoxProps, colors: ReturnType<typeof useTheme>["colors"]): ViewStyle {
  return {
    ...(props.p !== undefined ? { padding: space(props.p) } : null),
    ...(props.px !== undefined ? { paddingHorizontal: space(props.px) } : null),
    ...(props.py !== undefined ? { paddingVertical: space(props.py) } : null),
    ...(props.pt !== undefined ? { paddingTop: space(props.pt) } : null),
    ...(props.pb !== undefined ? { paddingBottom: space(props.pb) } : null),
    ...(props.m !== undefined ? { margin: space(props.m) } : null),
    ...(props.mt !== undefined ? { marginTop: space(props.mt) } : null),
    ...(props.mb !== undefined ? { marginBottom: space(props.mb) } : null),
    ...(props.gap !== undefined ? { gap: space(props.gap) } : null),
    ...(props.flex !== undefined ? { flex: props.flex } : null),
    ...(props.row ? { flexDirection: "row" as const } : null),
    ...(props.align ? { alignItems: props.align } : null),
    ...(props.justify ? { justifyContent: props.justify } : null),
    ...(props.wrap ? { flexWrap: "wrap" as const } : null),
    ...(props.bg ? { backgroundColor: colors[props.bg] } : null),
    ...(props.radius ? { borderRadius: RADIUS[props.radius] } : null),
    ...(props.border ? { borderWidth: BORDER.hairline, borderColor: colors.border } : null),
    ...(props.borderTop ? { borderTopWidth: BORDER.hairline, borderTopColor: colors.border } : null),
    ...(props.borderBottom
      ? { borderBottomWidth: BORDER.hairline, borderBottomColor: colors.border }
      : null),
  };
}

export function Box({ children, style, testID, ...rest }: BoxProps) {
  const { colors } = useTheme();
  return (
    <View testID={testID} style={[toStyle(rest, colors), style]}>
      {children}
    </View>
  );
}

export function Row(props: Omit<BoxProps, "row">) {
  return <Box {...props} row />;
}

export function Divider({ inset = false }: { inset?: boolean }) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        height: StyleSheet.hairlineWidth,
        backgroundColor: colors.border,
        marginLeft: inset ? space("4") : 0,
      }}
    />
  );
}

/** Page shell: safe-area aware, one scroll container, consistent gutters. */
export function Screen({
  children,
  scroll = true,
  gutter = "4",
  background = "bg",
  footer,
}: {
  children: ReactNode;
  scroll?: boolean;
  gutter?: SpaceToken;
  background?: ColorToken;
  /** Pinned above the tab bar; never scrolls away. */
  footer?: ReactNode;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const content = <Box px={gutter} pb={footer ? "4" : "6"}>{children}</Box>;

  return (
    <View style={{ flex: 1, backgroundColor: colors[background], paddingTop: insets.top }}>
      {scroll ? (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingBottom: space("6") }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {content}
        </ScrollView>
      ) : (
        <Box flex={1}>{content}</Box>
      )}
      {footer ? (
        <Box px={gutter} pb="2" style={{ paddingBottom: Math.max(insets.bottom, space("2")) }}>
          {footer}
        </Box>
      ) : null}
    </View>
  );
}
