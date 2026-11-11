import { Box, Screen, Text, useTheme } from "@movesbook/design";
import { router } from "expo-router";
import { useEffect } from "react";
import { useBook } from "../src/providers/AppProvider";

/**
 * The only screen allowed to decide where the app starts. `settings.onboarded`
 * is the single source of truth: skipping setup writes it once, and Entry can
 * never bounce a finished book back into onboarding.
 */
export default function Entry() {
  const { book, ready } = useBook();
  const { colors } = useTheme();

  useEffect(() => {
    if (!ready) return;
    router.replace(book.settings.onboarded ? "/(tabs)" : "/onboarding");
  }, [book.settings.onboarded, ready]);

  return (
    <Screen scroll={false}>
      <Box flex={1} align="center" justify="center" gap="3">
        <Text variant="wordmark" style={{ color: colors.text }}>
          MOVESBOOK
        </Text>
        <Text variant="bodySm" color="textFaint">
          Opening your book
        </Text>
      </Box>
    </Screen>
  );
}
