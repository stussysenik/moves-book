import { onboardingMachine, type ISODate } from "@movesbook/core";
import {
  Box,
  Button,
  Chip,
  Field,
  Gutter,
  Icon,
  Label,
  Meter,
  Muted,
  Pressable,
  Row,
  Screen,
  Text,
  Title,
  useTheme,
} from "@movesbook/design";
import { router } from "expo-router";
import { useRef, useState } from "react";
import { View } from "react-native";
import { useMachine } from "../src/lib/useMachine";
import { useBook } from "../src/providers/AppProvider";
import { Wordmark } from "../src/components/AppBar";

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

/**
 * Setup is optional by design. Every step can be skipped, the name is never
 * required, and the book opens empty and usable. No account is asked for.
 */
export default function OnboardingScreen() {
  const { store } = useBook();
  const { colors } = useTheme();
  const [snapshot, send] = useMachine(onboardingMachine);
  const [birthMonth, setBirthMonth] = useState<number | null>(null);
  const [birthYear, setBirthYear] = useState("");
  const [explainerOpen, setExplainerOpen] = useState(false);
  const [name, setName] = useState("");
  const finishing = useRef(false);
  const step = snapshot.value;
  const progress = step === "birth" ? 1 : step === "identity" ? 2 : 3;
  const currentYear = new Date().getFullYear();
  const parsedYear = birthYear.trim().length > 0 ? Number.parseInt(birthYear.trim(), 10) : null;
  const yearInvalid =
    birthYear.trim().length >= 4 &&
    (parsedYear === null ||
      Number.isNaN(parsedYear) ||
      parsedYear < 1900 ||
      parsedYear > currentYear);
  const typedBirth =
    birthMonth !== null && parsedYear !== null && !Number.isNaN(parsedYear) && !yearInvalid
      ? (`${parsedYear}-${`${birthMonth}`.padStart(2, "0")}-01` as ISODate)
      : null;

  /** Skipping ends the questions, it does not erase an answer already given. */
  const finish = () => {
    if (finishing.current) return;
    finishing.current = true;
    store.completeOnboarding({
      displayName: name.trim(),
      birthDate: typedBirth,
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
              disabled={step === "birth" && yearInvalid}
              onPress={() => {
                if (step === "birth") {
                  send({ type: "SET_BIRTH", birthDate: typedBirth });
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
        <Wordmark />
        <Button label="Skip setup" variant="subtle" size="sm" onPress={skip} />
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
          <Title>A little about you</Title>
          <Text variant="body" color="textMuted">
            Optional. Your birth month and year stay on this device.
          </Text>
          <Label>Birth month</Label>
          <Row gap="2" wrap>
            {MONTHS.map((month, index) => (
              <Chip
                key={month}
                label={month}
                active={birthMonth === index + 1}
                onPress={() => setBirthMonth((current) => (current === index + 1 ? null : index + 1))}
              />
            ))}
          </Row>
          <Field
            label="Birth year"
            placeholder="1994"
            value={birthYear}
            onChangeText={setBirthYear}
            keyboardType="number-pad"
            maxLength={4}
            error={yearInvalid ? `Enter a year between 1900 and ${currentYear}.` : null}
            hint={yearInvalid ? undefined : "Leave it empty to skip."}
          />
          <Pressable
            onPress={() => setExplainerOpen((open) => !open)}
            accessibilityLabel="Why do you need this?"
            accessibilityState={{ expanded: explainerOpen }}
            style={{ minHeight: 44, justifyContent: "center" }}
          >
            <Row gap="2" align="center">
              <Text variant="label" color="accent">
                Why do you need this?
              </Text>
              <Icon name={explainerOpen ? "down" : "next"} size={14} tone="accent" />
            </Row>
          </Pressable>
          {explainerOpen ? (
            <Text variant="bodySm" color="textMuted">
              The month and year keep the book's voice right for your age — a nine-year-old gets a
              different sentence than a master's coach. Nothing else. It never leaves this device,
              Profile can change it at any time, and skipping leaves the book just as complete.
            </Text>
          ) : null}
          <Button label="Skip this step" variant="subtle" onPress={() => send({ type: "NEXT" })} />
        </Box>
      ) : null}

      {step === "identity" ? (
        <Box gap="4">
          <Title>What should the book call you?</Title>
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
          <Title>Your book is ready</Title>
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
