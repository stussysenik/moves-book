import type { ReactNode } from "react";
import { Text as RNText, type StyleProp, type TextProps, type TextStyle } from "react-native";
import { useTheme } from "./theme";
import { FONTS, TYPE, type ColorToken, type TypeToken } from "./tokens";

export interface TypeProps extends Omit<TextProps, "style"> {
  children?: ReactNode;
  variant?: TypeToken;
  color?: ColorToken;
  /** Display face is condensed uppercase; labels get tracking automatically. */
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
  uppercase,
  align,
  style,
  weight,
  ...rest
}: TypeProps) {
  const { colors } = useTheme();
  const token = TYPE[variant];
  const display = variant === "display" || variant === "title" || variant === "numeric";
  const isLabel = variant === "label" || variant === "micro";

  return (
    <RNText
      {...rest}
      style={[
        {
          ...token,
          color: colors[color],
          fontFamily: display ? FONTS.display : FONTS.body,
          fontWeight: display ? "400" : isLabel ? "700" : weight ?? "400",
          textTransform: uppercase === undefined ? (display || isLabel ? "uppercase" : "none") : uppercase ? "uppercase" : "none",
          textAlign: align,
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
  return <Text {...props} variant="heading" weight="700" />;
}

export function Body(props: Omit<TypeProps, "variant">) {
  return <Text {...props} variant="body" />;
}

export function Muted(props: Omit<TypeProps, "variant">) {
  return <Text {...props} variant="bodySm" color="textMuted" />;
}

export function Label(props: Omit<TypeProps, "variant">) {
  return <Text {...props} variant="label" color="textFaint" />;
}
