import { IconButton, Row, Text, useTheme } from "@movesbook/design";
import { router } from "expo-router";
import { Platform, View } from "react-native";
import { useBook } from "../providers/AppProvider";

/** The wordmark is a design object: two weights, one accent-ready half. */
export function Wordmark() {
  const { colors } = useTheme();
  return (
    <Row align="baseline" gap="0">
      <Text variant="title" style={{ color: colors.accent, letterSpacing: 1.4 }}>MOVES</Text>
      <Text variant="title" style={{ color: colors.text, letterSpacing: 1.4 }}>BOOK</Text>
    </Row>
  );
}

export function AppBar({ onSearch }: { onSearch?: () => void }) {
  const { colors } = useTheme();
  const { book } = useBook();

  return (
    <View>
      <Row align="center" justify="space-between" style={{ paddingHorizontal: 16, height: 56 }}>
        <Wordmark />
        <Row align="center" gap="1">
          <IconButton
            icon="search"
            label="Search everything"
            size="md"
            onPress={onSearch ?? (() => router.push("/search"))}
          />
          <IconButton
            icon={book.profile.account.status === "linked" ? "user-check" : "user"}
            label="Profile"
            size="md"
            onPress={() => router.push("/profile")}
          />
          <IconButton icon="settings" label="Settings" size="md" onPress={() => router.push("/settings")} />
        </Row>
      </Row>
      <View
        style={{
          height: Platform.OS === "web" ? 1 : 1,
          backgroundColor: colors.border,
        }}
      />
    </View>
  );
}
