import { isISODate, onboardingMachine, type ISODate } from "@movesbook/core";
import {
  Box,
  Button,
  Field,
  Gutter,
  Heading,
  Icon,
  Label,
  Meter,
  Muted,
  Row,
  Screen,
  Text,
  useTheme,
} from "@movesbook/design";
import { router } from "expo-router";
import { useRef, useState } from "react";
import { View } from "react-native";
import { useMachine } from "../src/lib/useMachine";
import { useBook } from "../src/providers/AppProvider";

/**
 * Setup is optional by design. Every step can be skipped, the name is never
 * required, and the book opens empty and usable. No account is asked for.
 */
export default function OnboardingScreen() {
  const { store } = useBook();
  const { colors } = useTheme();
  const [snapshot, send] = useMachine(onboardingMachine);
  const [birth, setBirth] = useState("");
  const [name, setName] = useState("");
  const finishing = useRef(false);
  const step = snapshot.value;
  const progress = step === "birth" ? 1 : step === "identity" ? 2 : 3;
  const birthInvalid = birth.trim().length > 0 && !isISODate(birth.trim());

  /** Skipping ends the questions, it does not erase an answer already given. */
  const finish = () => {
    if (finishing.current) return;
    finishing.current = true;
    const typedBirth = birth.trim();
    store.completeOnboarding({
      displayName: name.trim(),
      birthDate: typedBirth && isISODate(typedBirth) ? typedBirth : null,
    });
    router.replace("/(tabs)");
  };

  const skip = () => {
    send({ type: "SKIP" });
    finish();
  };

  return (
    <Screen
      footer={
        step === "ready" ? (
          <Button full size="lg" label="Open the book" onPress={() => finish()} />
        ) : (
          <Row gap="2">
            {step === "identity" ? (
              <Button
                label="Back"
                variant="secondary"
                style={{ flex: 1 }}
                onPress={() => send({ type: "BACK" })}
              />
            ) : null}
            <Button
              label="Continue"
              style={{ flex: step === "identity" ? 2 : 1 }}
              disabled={step === "birth" && birthInvalid}
              onPress={() => {
                if (step === "birth") {
                  send({
                    type: "SET_BIRTH",
                    birthDate: birth.trim() ? (birth.trim() as ISODate) : null,
                  });
                }
                if (step === "identity") {
                  send({ type: "SET_NAME", displayName: name });
                }
                send({ type: "NEXT" });
              }}
            />
          </Row>
        )
      }
    >
      <Row justify="space-between" align="center" style={{ minHeight: 56 }}>
        <Text variant="wordmark" style={{ color: colors.text }}>
          MOVESBOOK
        </Text>
        <Button label="Skip setup" variant="ghost" size="sm" onPress={skip} />
      </Row>

      <Gutter size="2" />
      <Meter value={(progress / 3) * 100} />
      <Gutter size="2" />
      <Text variant="bodySm" color="textMuted">
        Step {progress} of 3 · optional
      </Text>

      <Gutter size="8" />

      {step === "birth" ? (
        <Box gap="4">
          <Heading>About you</Heading>
          <Text variant="body" color="textMuted">
            Your birth date is optional. It stays on this device and is never shared.
          </Text>
          <Field
            label="Birth date"
            placeholder="YYYY-MM-DD"
            value={birth}
            onChangeText={setBirth}
            keyboardType="numbers-and-punctuation"
            autoCapitalize="none"
            error={birthInvalid ? "Use the format YYYY-MM-DD, or leave it empty." : null}
            hint={birthInvalid ? undefined : "Leave it empty if you would rather not say."}
          />
          <Button label="Skip this step" variant="ghost" onPress={() => send({ type: "NEXT" })} />
        </Box>
      ) : null}

      {step === "identity" ? (
        <Box gap="4">
          <Heading>What should the book call you?</Heading>
          <Text variant="body" color="textMuted">
            Optional. A first name or a b-boy name is enough. You can change it later.
          </Text>
          <Field
            label="Name"
            placeholder="Your name"
            value={name}
            onChangeText={setName}
            autoFocus
            returnKeyType="done"
            onSubmitEditing={() => {
              send({ type: "SET_NAME", displayName: name });
              send({ type: "NEXT" });
            }}
          />
        </Box>
      ) : null}

      {step === "ready" ? (
        <Box gap="4">
          <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: colors.accentSoft, alignItems: "center", justifyContent: "center" }}>
            <Icon name="book" size={26} tone="accent" />
          </View>
          <Heading>Your book is ready</Heading>
          <Text variant="body" color="textMuted">
            Nothing is pre-filled. Add the moves you already own, and the book will keep an honest
            record of how they hold up over time.
          </Text>
          <Box gap="3">
            <Row gap="3" align="flex-start">
              <Icon name="check" size={18} tone="success" />
              <Text variant="body" color="textMuted" style={{ flex: 1 }}>
                It never invents a move or a number.
              </Text>
            </Row>
            <Row gap="3" align="flex-start">
              <Icon name="check" size={18} tone="success" />
              <Text variant="body" color="textMuted" style={{ flex: 1 }}>
                Everything stays on this device.
              </Text>
            </Row>
            <Row gap="3" align="flex-start">
              <Icon name="check" size={18} tone="success" />
              <Text variant="body" color="textMuted" style={{ flex: 1 }}>
                No account, no feed, no streaks.
              </Text>
            </Row>
          </Box>
        </Box>
      ) : null}

      <Gutter size="8" />
      <Label>No account needed. Skip setup and start with an empty book.</Label>
    </Screen>
  );
}
