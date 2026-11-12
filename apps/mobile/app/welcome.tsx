import { Box, Button, Gutter, Muted, Screen, Text } from "@movesbook/design";
import { router } from "expo-router";
import { Wordmark } from "../src/components/AppBar";

/**
 * The accountless entry (ADR-002). The reference shows provider sign-in,
 * email and password — none of it exists here and none of it is faked. One
 * promise, one honest line about data, one primary action into onboarding.
 */
export default function WelcomeScreen() {
  return (
    <Screen
      scroll={false}
      footer={
        <Box gap="3">
          <Button full size="lg" label="Open your book" onPress={() => router.replace("/onboarding")} />
          <Muted align="center">Free forever. No account, no ads, no audience.</Muted>
        </Box>
      }
    >
      <Box flex={1} align="center" justify="center" gap="5">
        <Gutter size="4" />
        <Wordmark />
        <Gutter size="2" />
        <Text variant="display" align="center">
          All your moves, in one place.
        </Text>
        <Muted align="center">Your moves. Your progress. Your story.</Muted>
        <Text variant="bodySm" color="textFaint" align="center">
          Your data stays yours — never shared, never sold.
        </Text>
      </Box>
    </Screen>
  );
}
