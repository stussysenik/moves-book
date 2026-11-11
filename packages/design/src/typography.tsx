import type { ReactNode } from "react";
import { Platform, Text as RNText, type StyleProp, type TextProps, type TextStyle } from "react-native";
import { useTheme } from "./theme";
import { FONTS, TYPE, type ColorToken, type TypeToken } from "./tokens";

/**
 * The product face is the platform's own sans: San Francisco on iOS, Roboto on
 * Android, a restrained system stack on web. Bebas is reserved for the wordmark
 * so the brand keeps its edge without turning headings into posters.
 */
const SYSTEM_FONT = Platform.select({
  web: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", "Helvetica Neue", Arial, sans-serif',
  default: undefined,
});

const WEIGHT: Record<TypeToken, TextStyle["fontWeight"]> = {
  display: "700",
  title: "700",
  heading: "600",
  subheading: "600",
  body: "400",
  bodySm: "400",
  label: "600",
  micro: "500",
  numeric: "700",
  wordmark: "400",
};

export interface TypeProps extends Omit<TextProps, "style"> {
  children?: ReactNode;
  variant?: TypeToken;
  color?: ColorToken;
  /** Only opt into uppercase; never force it on prose. */
  uppercase?: boolean;
  align?: TextStyle["textAlign"];
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
  weight?: TextStyle["fontWeight"];
}

export function Text({
  children,
  variant = "body",
  color = "text",
  uppercase = false,
  align,
  style,
  weight,
  ...rest
}: TypeProps) {
  const { colors } = useTheme();
  const token = TYPE[variant];
  const wordmark = variant === "wordmark";

  return (
    <RNText
      {...rest}
      style={[
        {
          ...token,
          color: colors[color],
          fontFamily: wordmark ? FONTS.display : SYSTEM_FONT,
          fontWeight: wordmark ? "400" : weight ?? WEIGHT[variant],
          textTransform: uppercase ? "uppercase" : "none",
          textAlign: align,
          ...(variant === "numeric" ? { fontVariant: ["tabular-nums"] as TextStyle["fontVariant"] } : null),
        },
        style,
      ]}
    >
      {children}
    </RNText>
  );
}

export function Display(props: Omit<TypeProps, "variant">) {
  return <Text {...props} variant="display" />;
}

export function Title(props: Omit<TypeProps, "variant">) {
  return <Text {...props} variant="title" />;
}

export function Heading(props: Omit<TypeProps, "variant">) {
  return <Text {...props} variant="heading" />;
}

export function Body(props: Omit<TypeProps, "variant">) {
  return <Text {...props} variant="body" />;
}

export function Muted(props: Omit<TypeProps, "variant">) {
  return <Text {...props} variant="bodySm" color="textMuted" />;
}

export function Label(props: Omit<TypeProps, "variant">) {
  return <Text {...props} variant="label" color="textMuted" />;
}

export function Micro(props: Omit<TypeProps, "variant">) {
  return <Text {...props} variant="micro" color="textFaint" />;
}
