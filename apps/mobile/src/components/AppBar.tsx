import { IconButton, Row, space, Text, useTheme } from "@movesbook/design";
import { router } from "expo-router";
import { View } from "react-native";

/**
 * The wordmark is a design object: the brand half carries the colour, the
 * product half stays in text. It is the only place two tones meet.
 */
export function Wordmark() {
  const { colors } = useTheme();
  return (
    <Text variant="wordmark" style={{ color: colors.text }} accessibilityLabel="MovesBook">
      <Text style={{ color: colors.wordmark }}>MOVES</Text>
      BOOK
    </Text>
  );
}

export function AppBar({ onSearch }: { onSearch?: () => void }) {
  const { colors } = useTheme();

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
            icon="profile"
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
