import { IconButton, Row, space, Text, useTheme } from "@movesbook/design";
import { router } from "expo-router";
import { View } from "react-native";
import { useBook } from "../providers/AppProvider";

/** The wordmark is a design object: two weights, one accent-ready half. */
export function Wordmark() {
  const { colors } = useTheme();
  return (
    <Text variant="wordmark" style={{ color: colors.text }}>
      MOVESBOOK
    </Text>
  );
}

export function AppBar({ onSearch }: { onSearch?: () => void }) {
  const { colors } = useTheme();
  const { book } = useBook();

  return (
    <View>
      <Row
        align="center"
        justify="space-between"
        style={{ paddingHorizontal: space("4"), minHeight: space("12") + space("2") }}
      >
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
        style={{ height: 1, backgroundColor: colors.border }}
      />
    </View>
  );
}
