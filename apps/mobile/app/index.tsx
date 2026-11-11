import { Box, Screen, Text, useTheme } from "@movesbook/design";
import { router } from "expo-router";
import { useEffect } from "react";
import { useBook } from "../src/providers/AppProvider";

/**
 * The only screen allowed to decide where the app starts. Keeping this decision
 * in one place is why onboarding can be replayed from Settings without a
 * "partially onboarded" state existing anywhere else.
 */
export default function Entry() {
  const { book, ready } = useBook();
  const { colors } = useTheme();

  useEffect(() => {
    if (!ready) return;
    if (!book.profile.displayName) {
      router.replace("/onboarding");
    } else {
      router.replace("/(tabs)");
    }
  }, [book.profile.displayName, ready]);

  return (
    <Screen scroll={false}>
      <Box flex={1} align="center" justify="center" gap="2">
        <Text variant="title" style={{ color: colors.accent }}>MOVESBOOK</Text>
        <Text variant="label" color="textFaint">OPENING THE BOOK</Text>
      </Box>
    </Screen>
  );
}
