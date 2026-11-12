import { consistency, isISODate, monthlyReport, type ISODate } from "@movesbook/core";
import {
  Badge,
  Box,
  Body,
  Button,
  ConfirmDialog,
  Divider,
  Field,
  Gutter,
  Icon,
  IconButton,
  KeyValue,
  Label,
  ListRow,
  Muted,
  Row,
  Screen,
  SectionHeader,
  Sheet,
  Stat,
  Surface,
  Text,
  Title,
  useTheme,
} from "@movesbook/design";
import { router, usePreventRemove } from "expo-router";
import { dismiss } from "../src/lib/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { View } from "react-native";
import { loadSampleBook, useBook } from "../src/providers/AppProvider";
import { UserManual } from "../src/components/UserManual";

export default function ProfileScreen() {
  const { book, store } = useBook();
  const { colors } = useTheme();
  const [name, setName] = useState(book.profile.displayName);
  const [birth, setBirth] = useState(book.profile.birthDate ?? "");
  const [confirmSample, setConfirmSample] = useState(false);
  const [confirmSetup, setConfirmSetup] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const [discardPrompt, setDiscardPrompt] = useState(false);
  const [discardApproved, setDiscardApproved] = useState(false);
  const pendingRepeat = useRef<(() => void) | null>(null);
  const steady = useMemo(() => consistency(book, store.today), [book, store.today]);
  const report = useMemo(() => monthlyReport(book, store.today), [book, store.today]);
  const displayName = book.profile.displayName.trim();
  const initials = (displayName || "MB")
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const birthInvalid = birth.trim().length > 0 && !isISODate(birth.trim());
  const dirty =
    name.trim() !== book.profile.displayName ||
    (birth.trim() || null) !== book.profile.birthDate;
  // Unsaved profile fields: back button asks first, same as the composer.
  usePreventRemove(dirty && !discardApproved, ({ repeat }) => {
    pendingRepeat.current = repeat;
    setDiscardPrompt(true);
  });

  useEffect(() => {
    setName(book.profile.displayName);
    setBirth(book.profile.birthDate ?? "");
  }, [book.profile.displayName, book.profile.birthDate]);

  return (
    <Screen>
      <Row justify="space-between" align="center" style={{ minHeight: 48 }}>
        <Title>My Profile</Title>
        <IconButton icon="close" label="Close" onPress={() => dismiss("/")} />
      </Row>

      <Gutter size="4" />
      <Surface p="4" gap="3">
        <Row gap="3" align="center">
          <View
            style={{
              width: 64,
              height: 64,
              borderRadius: 32,
              backgroundColor: colors.accentSoft,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text variant="title" color="accent">
              {initials}
            </Text>
          </View>
          <Box flex={1} gap="1">
            <Text variant="title">{displayName || "Your book"}</Text>
            <Muted>Training since {book.profile.startedAt}</Muted>
          </Box>
          <Badge label="Local" />
        </Row>
        <Divider />
        <Row justify="space-between">
          <Stat label="Moves" value={book.moves.filter((move) => !move.archived).length} />
          <Stat label="Sessions" value={book.sessions.length} />
          <Stat label="Owned" value={book.moves.filter((move) => move.level >= 90 && !move.archived).length} />
        </Row>
        <Muted>{report.narrative}</Muted>
      </Surface>

      <Gutter size="6" />
      <SectionHeader title="About you" />
      <Gutter size="2" />
      <Field label="Name" value={name} onChangeText={setName} placeholder="Your name" />
      <Gutter size="3" />
      <Field
        label="Birth date"
        value={birth}
        onChangeText={setBirth}
        placeholder="YYYY-MM-DD"
        keyboardType="numbers-and-punctuation"
        error={birthInvalid ? "Use the format YYYY-MM-DD, or leave it empty." : null}
        hint={birthInvalid ? undefined : "Optional. It stays on this device."}
      />
      <Gutter size="3" />
      <Row gap="2">
        <Button
          label="Cancel"
          variant="secondary"
          style={{ flex: 1 }}
          onPress={() => dismiss("/")}
        />
        <Button
          label="Save profile"
          style={{ flex: 2 }}
          disabled={!dirty || birthInvalid}
          onPress={() =>
            store.updateProfile({
              displayName: name.trim(),
              birthDate: birth.trim() ? (birth.trim() as ISODate) : null,
            })
          }
        />
      </Row>

      <Gutter size="6" />
      <SectionHeader title="On this device" />
      <Gutter size="2" />
      <Surface p="4" gap="3">
        <Row justify="space-between" align="center">
          <Body>This book lives on this device.</Body>
        </Row>
        <Muted>
          Nothing is uploaded unless you point sync at your own endpoint. No account is needed to
          use the book.
        </Muted>
        <Button
          label="Sync settings"
          variant="secondary"
          onPress={() => router.push("/settings")}
        />
      </Surface>

      <Gutter size="6" />
      <SectionHeader title="User manual" />
      <Gutter size="2" />
      <ListRow
        title="How the book works"
        detail="Five plain lines. No jargon."
        onPress={() => setManualOpen(true)}
        trailing={<Icon name="next" size={16} tone="textFaint" />}
      />

      <Gutter size="6" />
      <SectionHeader title="Legal" />
      <Gutter size="2" />
      <Surface p="4" gap="2">
        <Muted>MovesBook is free. No ads, no tracking, no audience.</Muted>
        <Muted>The book stays on this device. Nothing leaves unless you export a file yourself.</Muted>
        <Muted>There is no account. There is no Terms-of-Service you never read.</Muted>
      </Surface>

      <Gutter size="6" />
      <SectionHeader title="The book" />
      <Gutter size="2" />
      <Surface p="0" gap="0">
        <KeyValue label="Started" value={book.profile.startedAt} />
        <Divider />
        <KeyValue label="Birth date" value={book.profile.birthDate ?? "Not set"} />
        <Divider />
        <KeyValue label="Sessions last 28 days" value={`${steady.sessionsLast28}`} />
        <Divider />
        <KeyValue label="Schema" value={`v${book.schemaVersion}`} />
      </Surface>

      <Gutter size="6" />
      <SectionHeader title="Data" />
      <Gutter size="2" />
      <Row gap="2">
        <Button
          label="Replay setup"
          variant="secondary"
          style={{ flex: 1 }}
          onPress={() => setConfirmSetup(true)}
        />
        <Button
          label="Load sample"
          variant="subtle"
          style={{ flex: 1 }}
          onPress={() => setConfirmSample(true)}
        />
      </Row>

      <Gutter size="6" />
      <Row gap="2" align="center">
        <Icon name="lock" size={14} tone="textFaint" />
        <Muted>No feed, no ads, no audience.</Muted>
      </Row>
      <Gutter size="8" />

      <Sheet open={manualOpen} onClose={() => setManualOpen(false)} title="How the book works">
        <UserManual />
      </Sheet>

      <ConfirmDialog
        open={discardPrompt}
        onClose={() => setDiscardPrompt(false)}
        title="Discard your changes?"
        body="Your name and birth date edits will be lost."
        confirmLabel="Discard"
        onConfirm={() => {
          setDiscardApproved(true);
          setDiscardPrompt(false);
          pendingRepeat.current?.();
        }}
      />

      <ConfirmDialog
        open={confirmSetup}
        onClose={() => setConfirmSetup(false)}
        title="Replay setup?"
        body="Your book stays exactly as it is. Setup only asks about your name and birth date again."
        confirmLabel="Replay"
        onConfirm={() => {
          setConfirmSetup(false);
          store.updateSettings({ onboarded: false });
          router.replace("/onboarding");
        }}
      />

      <ConfirmDialog
        open={confirmSample}
        onClose={() => setConfirmSample(false)}
        title="Load the sample book?"
        body="This replaces the current book with the sample. Export first if you want to keep it."
        confirmLabel="Load sample"
        onConfirm={() => {
          setConfirmSample(false);
          loadSampleBook(store);
        }}
      />
    </Screen>
  );
}
