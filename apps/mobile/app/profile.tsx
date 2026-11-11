import { authMachine, consistency, monthlyReport, today } from "@movesbook/core";
import {
  Badge,
  Box,
  Body,
  Button,
  Chip,
  Divider,
  Field,
  Gutter,
  Heading,
  Icon,
  IconButton,
  Label,
  Muted,
  Row,
  Screen,
  SectionHeader,
  Stat,
  Surface,
  Text,
  useTheme,
} from "@movesbook/design";
import { router } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { View } from "react-native";
import { useMachine } from "../src/lib/useMachine";
import { loadSampleBook, useBook } from "../src/providers/AppProvider";

export default function ProfileScreen() {
  const { book, store } = useBook();
  const { colors } = useTheme();
  const [snapshot, send] = useMachine(authMachine);
  const [name, setName] = useState(book.profile.displayName);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const steady = useMemo(() => consistency(book, store.today), [book, store.today]);
  const report = useMemo(() => monthlyReport(book, store.today), [book, store.today]);
  const initials = (book.profile.displayName || "MB")
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  // Adapter stand-in: the demo has no mail provider, so a requested code is
  // acknowledged locally and the six-digit field becomes available.
  useEffect(() => {
    if (snapshot.matches("requesting")) {
      const id = setTimeout(() => send({ type: "REQUEST_SUCCEEDED" }), 500);
      return () => clearTimeout(id);
    }
    return undefined;
  }, [snapshot, send]);

  return (
    <Screen>
      <Row justify="space-between" align="center" style={{ height: 48 }}>
        <Heading>Profile</Heading>
        <IconButton icon="close" label="Close" onPress={() => router.back()} />
      </Row>

      <Gutter size="4" />
      <Surface p="4" gap="3">
        <Row gap="3" align="center">
          <View
            style={{
              width: 64,
              height: 64,
              borderRadius: 32,
              backgroundColor: colors.accent,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text variant="title" color="accentText">{initials}</Text>
          </View>
          <Box flex={1} gap="1">
            <Text variant="title">{book.profile.displayName || "Unnamed"}</Text>
            <Muted>
              Training since {book.profile.startedAt} · {book.profile.account.status}
            </Muted>
          </Box>
          <Badge label={book.settings.premium} tone={book.settings.premium === "free" ? "neutral" : "accent"} />
        </Row>
        <Divider />
        <Row justify="space-between">
          <Stat label="MOVES" value={book.moves.length} />
          <Stat label="SESSIONS" value={book.sessions.length} />
          <Stat label="OWNED" value={book.moves.filter((move) => move.level >= 90).length} />
        </Row>
        <Muted>{report.narrative}</Muted>
      </Surface>

      <Gutter size="6" />
      <SectionHeader title="IDENTITY" />
      <Gutter size="2" />
      <Field label="Name" value={name} onChangeText={setName} />
      <Gutter size="2" />
      <Button
        label="Save name"
        variant="secondary"
        disabled={name.trim() === book.profile.displayName}
        onPress={() => store.updateProfile({ displayName: name.trim() })}
      />

      <Gutter size="6" />
      <SectionHeader title="ACCOUNT" />
      <Gutter size="2" />
      {snapshot.matches("linked") || book.profile.account.status === "linked" ? (
        <Surface p="4" gap="2">
          <Row justify="space-between" align="center">
            <Body>{book.profile.account.email ?? "Linked"}</Body>
            <Badge label="linked" tone="accent" />
          </Row>
          <Muted>Cross-device sync is on. The book stays yours; sign out keeps everything local.</Muted>
          <Button
            label="Sign out"
            variant="secondary"
            onPress={() => {
              send({ type: "SIGN_OUT" });
              store.updateProfile({ account: { status: "local", email: null } });
            }}
          />
        </Surface>
      ) : (
        <Surface p="4" gap="3">
          <Muted>Optional. A local book is complete without it; an account only adds sync.</Muted>
          {snapshot.matches("local") || snapshot.matches("error") ? (
            <>
              <Field
                label="Email"
                placeholder="breaker@example.com"
                value={email}
                onChangeText={(next) => {
                  setEmail(next);
                  send({ type: "SET_EMAIL", email: next });
                }}
                autoCapitalize="none"
                keyboardType="email-address"
                error={snapshot.matches("error") ? snapshot.context.error : null}
              />
              <Button
                label="Send sign-in code"
                disabled={!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)}
                onPress={() => send({ type: "SUBMIT" })}
              />
            </>
          ) : null}
          {snapshot.matches("requesting") ? <Muted>Sending a code…</Muted> : null}
          {snapshot.matches("verifying") || snapshot.matches("checking") ? (
            <>
              <Field
                label="Six-digit code"
                placeholder="000000"
                value={code}
                onChangeText={(next) => {
                  setCode(next);
                  send({ type: "SET_CODE", code: next });
                }}
                keyboardType="number-pad"
              />
              <Row gap="2">
                <Button
                  label="Verify"
                  style={{ flex: 1 }}
                  disabled={code.length !== 6}
                  onPress={() => send({ type: "SUBMIT" })}
                />
                <Button label="Resend" variant="secondary" onPress={() => send({ type: "RESEND" })} />
              </Row>
              <Muted>Stand-in adapter: any six digits verify in this build.</Muted>
            </>
          ) : null}
          <Button
            label="Continue as guest"
            variant="ghost"
            onPress={() => send({ type: "CONTINUE_AS_GUEST" })}
          />
        </Surface>
      )}
      {snapshot.matches("checking") ? <Muted>Checking the code…</Muted> : null}
      {snapshot.matches("linked") && book.profile.account.status !== "linked" ? (
        <Gutter size="2" />
      ) : null}
      {snapshot.matches("linked") && book.profile.account.status !== "linked" ? (
        <Button
          label="Finish linking on this device"
          onPress={() => store.updateProfile({ account: { status: "linked", email } })}
        />
      ) : null}

      <Gutter size="6" />
      <SectionHeader title="THE BOOK" />
      <Gutter size="2" />
      <Surface p="0" gap="0">
        <Row p="4" justify="space-between" align="center">
          <Body>Started</Body>
          <Muted>{book.profile.startedAt}</Muted>
        </Row>
        <Divider />
        <Row p="4" justify="space-between" align="center">
          <Body>Birth date</Body>
          <Muted>{book.profile.birthDate ?? "not set"}</Muted>
        </Row>
        <Divider />
        <Row p="4" justify="space-between" align="center">
          <Body>Sessions last 28 days</Body>
          <Muted>{steady.sessionsLast28}</Muted>
        </Row>
      </Surface>

      <Gutter size="4" />
      <Row gap="2">
        <Button
          label="Replay onboarding"
          variant="secondary"
          style={{ flex: 1 }}
          onPress={() => {
            store.updateProfile({ displayName: "" });
            router.replace("/onboarding");
          }}
        />
        <Button label="Load sample" variant="ghost" style={{ flex: 1 }} onPress={() => loadSampleBook(store)} />
      </Row>

      <Gutter size="6" />
      <Row gap="2" align="center">
        <Icon name="lock" size={14} tone="textFaint" />
        <Muted>Your book. No feed, no ads, no audience unless you export a card.</Muted>
      </Row>
      <Gutter size="8" />
    </Screen>
  );
}
