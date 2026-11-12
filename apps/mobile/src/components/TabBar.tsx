import {
  BORDER,
  HIT,
  Icon,
  Pressable,
  RADIUS,
  Row,
  Text,
  space,
  useTheme,
  type IconName,
} from "@movesbook/design";
import { router } from "expo-router";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/** Structural subset of the navigator props we actually use. */
type TabBarProps = {
  state: { index: number; routes: { key: string; name: string }[] };
};

const PATH: Record<string, string> = { index: "/", moves: "/moves", battle: "/battle", book: "/book" };

const LABELS: Record<string, { label: string; icon: IconName }> = {
  index: { label: "Home", icon: "home" },
  moves: { label: "Moves", icon: "moves" },
  battle: { label: "Battle", icon: "battle" },
  book: { label: "Book", icon: "book" },
};

export function TabBar({ state }: TabBarProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const left = state.routes.filter((route: { name: string }) => LABELS[route.name]).slice(0, 2);
  const right = state.routes.filter((route: { name: string }) => LABELS[route.name]).slice(2);

  const renderItem = (routeIndex: number) => {
    const route = state.routes[routeIndex];
    if (!route) return null;
    const meta = LABELS[route.name] ?? { label: route.name, icon: "moves" as IconName };
    const active = state.index === routeIndex;
    return (
      <Pressable
        key={route.key}
        onPress={() => {
          if (!active) router.navigate((PATH[route.name] ?? "/") as Parameters<typeof router.navigate>[0]);
        }}
        accessibilityLabel={meta.label}
        selected={active}
        style={{ flex: 1 }}
      >
        <View style={{ alignItems: "center", gap: space("1"), paddingVertical: space("2") }}>
          <Icon name={meta.icon} size={22} tone={active ? "accent" : "textFaint"} />
          <Text variant="micro" color={active ? "text" : "textFaint"}>{meta.label}</Text>
        </View>
      </Pressable>
    );
  };

  return (
    <View
      style={{
        borderTopWidth: BORDER.hairline,
        borderTopColor: colors.border,
        backgroundColor: colors.bg,
        paddingBottom: Math.max(insets.bottom, space("2")),
      }}
    >
      <Row align="center">
        {left.map((route: { key: string; name: string }) => renderItem(state.routes.indexOf(route)))}
        <Pressable onPress={() => router.push("/log/training")} accessibilityLabel="Log today" haptic="medium">
          <View
            style={{
              width: HIT.lg + space("1"),
              height: HIT.lg + space("1"),
              borderRadius: RADIUS.pill,
              backgroundColor: colors.accent,
              alignItems: "center",
              justifyContent: "center",
              marginHorizontal: space("2"),
              marginTop: -space("3"),
            }}
          >
            <Icon name="add" size={26} tone="accentText" />
          </View>
        </Pressable>
        {right.map((route: { key: string; name: string }) => renderItem(state.routes.indexOf(route)))}
      </Row>
    </View>
  );
}
