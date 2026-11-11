import { onboardingMachine, today, type ISODate } from "@movesbook/core";
import {
  Badge,
  Box,
  Body,
  Button,
  Chip,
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
import { useState } from "react";
import { View } from "react-native";
import { useMachine } from "../src/lib/useMachine";
import { useBook } from "../src/providers/AppProvider";

/**
 * Onboarding is three honest steps, and every step is skippable except the
 * name — because an empty book needs an owner before it needs a birth date.
 */
export default function OnboardingScreen() {
  const { store } = useBook();
  const { colors } = useTheme();
  const [snapshot, send] = useMachine(onboardingMachine);
  const [birth, setBirth] = useState("");
  const [name, setName] = useState("");
  const step = snapshot.value;

  const finish = () => {
    store.updateProfile({
      displayName: name.trim() || "Breaker",
      birthDate: (birth || null) as ISODate | null,
      startedAt: today(),
    });
    router.replace("/(tabs)");
  };

  const progress = step === "birth" ? 1 : step === "identity" ? 2 : 3;

  return (
    <Screen
      footer={
        step === "ready" ? (
          <Button full size="lg" label="Open the book" onPress={finish} />
        ) : (
          <Row gap="2">
            {step === "identity" ? (
              <Button label="Back" variant="secondary" style={{ flex: 1 }} onPress={() => send({ type: "BACK" })} />
            ) : null}
            <Button
              label="Continue"
              style={{ flex: 2 }}
              onPress={() => {
                if (step === "birth") send({ type: "SET_BIRTH", birthDate: (birth || null) as ISODate | null });
                if (step === "identity") send({ type: "SET_NAME", displayName: name });
                send({ type: "NEXT" });
              }}
            />
          </Row>
        )
      }
    >
      <Row justify="space-between" align="center" style={{ height: 48 }}>
        <Row align="baseline" gap="0">
          <Text variant="title" style={{ color: colors.accent, letterSpacing: 1.4 }}>MOVES</Text>
          <Text variant="title" style={{ letterSpacing: 1.4 }}>BOOK</Text>
        </Row>
        <Badge label={`${progress}/3`} />
      </Row>
      <Meter value={(progress / 3) * 100} />

      <Gutter size="8" />
      {step === "birth" ? (
        <Box gap="4">
          <Heading>When were you born?</Heading>
          <Muted>
            Optional. It only tunes the tone of the book — no accounts, no ads, nothing sold. You can leave it empty.
          </Muted>
          <Field label="Birth date" placeholder="YYYY-MM-DD" value={birth} onChangeText={setBirth} keyboardType="numbers-and-punctuation" />
          <Button label="Skip" variant="ghost" onPress={() => send({ type: "NEXT" })} />
        </Box>
      ) : null}

      {step === "identity" ? (
        <Box gap="4">
          <Heading>What should the book call you?</Heading>
          <Muted>Your name, a b-boy or b-girl name, whatever you answer to in the cypher.</Muted>
          <Field label="Name" placeholder="Thai-Rock" value={name} onChangeText={setName} autoFocus />
          <Row gap="2" wrap>
            {["Foundation first", "Power first", "Freezes first"].map((label) => (
              <Chip key={label} label={label} onPress={() => setName(name)} />
            ))}
          </Row>
          <Muted>You choose what to work on later. The book does not prescribe a style.</Muted>
        </Box>
      ) : null}

      {step === "ready" ? (
        <Box gap="4">
          <View
            style={{
              width: 96,
              height: 96,
              borderRadius: 48,
              backgroundColor: colors.surfaceRaised,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Icon name="book" size={34} tone="accent" />
          </View>
          <Heading>Your book starts empty</Heading>
          <Muted>
            No seed content, no fake moves. Add your first twenty, film the ones you own, and let the levels tell the truth.
          </Muted>
          <Box gap="2">
            <Row gap="2" align="center">
              <Icon name="check" size={16} tone="accent" />
              <Body>Mirror, not coach. It never generates a move.</Body>
            </Row>
            <Row gap="2" align="center">
              <Icon name="check" size={16} tone="accent" />
              <Body>Skill is rented. Stop training and the level fades.</Body>
            </Row>
            <Row gap="2" align="center">
              <Icon name="check" size={16} tone="accent" />
              <Body>Offline-first. The book works in the basement.</Body>
            </Row>
          </Box>
        </Box>
      ) : null}

      <Gutter size="8" />
      <Label>NO STREAKS · NO SHAME · NO FEED</Label>
    </Screen>
  );
}
