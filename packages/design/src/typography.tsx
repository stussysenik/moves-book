import type { ReactNode } from "react";
import { Text as RNText, type StyleProp, type TextProps, type TextStyle } from "react-native";
import { useTheme } from "./theme";
import { FONTS, TYPE, type ColorToken, type TypeToken } from "./tokens";

/**
 * Display roles speak in the platform serif; everything operable speaks in the
 * platform sans. That split is the whole typographic idea: the page reads like
 * a book, the controls read like tools.
 */
const WEIGHT: Record<TypeToken, TextStyle["fontWeight"]> = {
  display: "400",
  title: "400",
  heading: "600",
  subheading: "600",
  body: "400",
  bodySm: "400",
  label: "600",
  micro: "500",
  figure: "400",
  numeric: "600",
  wordmark: "400",
};

const SERIF_ROLES: ReadonlySet<TypeToken> = new Set(["display", "title", "figure", "wordmark"]);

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
  const serif = SERIF_ROLES.has(variant);

  return (
    <RNText
      {...rest}
      style={[
        {
          ...token,
          color: colors[color],
          fontFamily: serif ? FONTS.serif : FONTS.sans,
          fontWeight: weight ?? WEIGHT[variant],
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
