import type { ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "./theme";
import { BORDER, RADIUS, space, type ColorToken, type RadiusToken, type SpaceToken } from "./tokens";

/** 68–72 characters at body size; comfortable on tablets and the web. */
export const CONTENT_MAX_WIDTH = 680;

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

/**
 * Page shell: safe areas, one scroll container, a centred reading width and a
 * footer that stays above the keyboard on iOS. Every route uses this so no
 * screen can accidentally crop under a status bar, home indicator or keyboard.
 */
export function Screen({
  children,
  scroll = true,
  gutter = "4",
  background = "bg",
  footer,
  bottomInset = true,
}: {
  children: ReactNode;
  scroll?: boolean;
  gutter?: SpaceToken;
  background?: ColorToken;
  /** Pinned above the home indicator and the keyboard; never scrolls away. */
  footer?: ReactNode;
  /** Off inside tabs, where the tab bar already owns the bottom inset. */
  bottomInset?: boolean;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const horizontal = space(gutter);
  const bottom = bottomInset ? insets.bottom : 0;

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors[background] }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View
        style={{
          flex: 1,
          paddingTop: insets.top,
          paddingLeft: insets.left,
          paddingRight: insets.right,
        }}
      >
        {scroll ? (
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{
              flexGrow: 1,
              width: "100%",
              paddingHorizontal: horizontal,
              paddingTop: space("2"),
              paddingBottom: space("8") + bottom + (footer ? space("4") : 0),
            }}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}
            showsVerticalScrollIndicator={false}
          >
            <View style={{ width: "100%", maxWidth: CONTENT_MAX_WIDTH, alignSelf: "center" }}>
              {children}
            </View>
          </ScrollView>
        ) : (
          <View
            style={{
              flex: 1,
              paddingHorizontal: horizontal,
              paddingTop: space("2"),
              paddingBottom: bottom,
              width: "100%",
              maxWidth: CONTENT_MAX_WIDTH,
              alignSelf: "center",
            }}
          >
            {children}
          </View>
        )}
        {footer ? (
          <View
            style={{
              paddingHorizontal: horizontal,
              paddingTop: space("3"),
              paddingBottom: Math.max(bottom, space("3")),
              borderTopWidth: StyleSheet.hairlineWidth,
              borderTopColor: colors.border,
              backgroundColor: colors[background],
            }}
          >
            <View style={{ width: "100%", maxWidth: CONTENT_MAX_WIDTH, alignSelf: "center" }}>{footer}</View>
          </View>
        ) : null}
      </View>
    </KeyboardAvoidingView>
  );
}
