import { Box, Screen, Text } from "@movesbook/design";
import { router } from "expo-router";
import { useEffect } from "react";
import { useBook } from "../src/providers/AppProvider";
import { Wordmark } from "../src/components/AppBar";

/**
 * The only screen allowed to decide where the app starts. `settings.onboarded`
 * is the single source of truth: skipping setup writes it once, and Entry can
 * never bounce a finished book back into onboarding.
 */
export default function Entry() {
  const { book, ready } = useBook();

  useEffect(() => {
    if (!ready) return;
    // First visit: the accountless welcome. Returning reader: straight into the book.
    router.replace(book.settings.onboarded ? "/(tabs)" : "/welcome");
  }, [book.settings.onboarded, ready]);

  return (
    <Screen scroll={false}>
      <Box flex={1} align="center" justify="center" gap="3">
        <Wordmark />
        <Text variant="bodySm" color="textFaint">
          Opening your book
        </Text>
      </Box>
    </Screen>
  );
}
