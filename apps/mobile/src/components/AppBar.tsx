import { IconButton, Row, space, Text, useTheme } from "@movesbook/design";
import { router } from "expo-router";
import { Text as RNText, View } from "react-native";

/**
 * The wordmark is a design object: the brand half carries the colour, the
 * product half stays in text. Nested RN <Text> inherits the role (family,
 * size, weight, line height, tracking), so both halves measure identically;
 * our own Text children would reset to their own variant.
 */
export function Wordmark() {
  const { colors } = useTheme();
  return (
    <Text variant="wordmark" color="text" accessibilityLabel="MovesBook">
      <RNText style={{ color: colors.wordmark }}>MOVES</RNText>BOOK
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
