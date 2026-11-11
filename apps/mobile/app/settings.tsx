import type { AccentId } from "@movesbook/core";
import { createSyncClient } from "@movesbook/data";
import {
  Badge,
  Box,
  Body,
  Button,
  Chip,
  Divider,
  Gutter,
  Heading,
  IconButton,
  KeyValue,
  Label,
  Muted,
  Row,
  Screen,
  SectionHeader,
  Surface,
  Switch,
  Text,
  useTheme,
} from "@movesbook/design";
import { router } from "expo-router";
import { useState } from "react";
import { Platform, Share, View } from "react-native";
import { loadSampleBook, useBook } from "../src/providers/AppProvider";

const ACCENTS: { id: AccentId; label: string }[] = [
  { id: "mono", label: "Mono" },
  { id: "ember", label: "Ember" },
  { id: "cobalt", label: "Cobalt" },
  { id: "moss", label: "Moss" },
];

const API_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:8787";

export default function SettingsScreen() {
  const { book, store } = useBook();
  const { colors } = useTheme();
  const [exported, setExported] = useState(false);
  const [syncState, setSyncState] = useState<{ status: "idle" | "busy" | "ok" | "error"; message: string }>({
    status: "idle",
    message: "",
  });
  const settings = book.settings;
  const pending = store.getOutbox().length;

  const runSync = async () => {
    setSyncState({ status: "busy", message: "Draining the outbox…" });
    const client = createSyncClient({
      baseUrl: API_URL,
      deviceId: `${book.profile.startedAt}-${Platform.OS}`,
    });
    const result = await client.push(store.getOutbox());
    if (result.error) {
      setSyncState({ status: "error", message: `${result.error} — writes stay queued locally.` });
      return;
    }
    // Only the entries the server acknowledged leave the outbox.
    await store.ackOutbox(store.getOutbox().map((entry) => entry.id));
    setSyncState({ status: "ok", message: `Synced ${result.pushed} change(s).` });
  };

  return (
    <Screen>
      <Row justify="space-between" align="center" style={{ height: 48 }}>
        <Heading>Settings</Heading>
        <IconButton icon="close" label="Close" onPress={() => router.back()} />
      </Row>

      <Gutter size="4" />
      <SectionHeader title="APPEARANCE" />
      <Gutter size="2" />
      <Surface p="4" gap="3">
        <Label>THEME</Label>
        <Row gap="2">
          {(["dark", "light", "system"] as const).map((mode) => (
            <Chip
              key={mode}
              label={mode}
              active={settings.themeMode === mode}
              onPress={() => store.updateSettings({ themeMode: mode })}
            />
          ))}
        </Row>
        <Divider />
        <Label>ACCENT SLOT</Label>
        <Row gap="2" wrap>
          {ACCENTS.map((accent) => (
            <Chip
              key={accent.id}
              label={accent.label}
              active={settings.accent === accent.id}
              onPress={() => store.updateSettings({ accent: accent.id })}
            />
          ))}
        </Row>
        <Muted>
          The interface is a greyscale design primitive. Swapping the accent restyles every surface without touching a
          single component.
        </Muted>
        <Divider />
        <Row justify="space-between" align="center">
          <Box gap="1" flex={1}>
            <Body>Reduce motion</Body>
            <Muted>Removes press, sheet and meter animation.</Muted>
          </Box>
          <Switch
            label="Reduce motion"
            value={settings.reduceMotion ?? false}
            onChange={(reduceMotion) => store.updateSettings({ reduceMotion })}
          />
        </Row>
        <Row justify="space-between" align="center">
          <Box gap="1" flex={1}>
            <Body>Haptics</Body>
            <Muted>Light feedback on primary actions.</Muted>
          </Box>
          <Switch
            label="Haptics"
            value={settings.haptics}
            onChange={(haptics) => store.updateSettings({ haptics })}
          />
        </Row>
        <Row justify="space-between" align="center">
          <Box gap="1" flex={1}>
            <Body>Trust mode by default</Body>
            <Muted>New freestyle rounds start with the list hidden.</Muted>
          </Box>
          <Switch
            label="Trust mode by default"
            value={settings.trustModeDefault}
            onChange={(trustModeDefault) => store.updateSettings({ trustModeDefault })}
          />
        </Row>
      </Surface>

      <Gutter size="6" />
      <SectionHeader title="SYNC" />
      <Gutter size="2" />
      <Surface p="0" gap="0">
        <KeyValue label="Status" value={pending === 0 ? "Everything local" : `${pending} pending`} />
        <Divider />
        <KeyValue label="Endpoint" value={API_URL} />
        <Divider />
        <KeyValue label="Last synced" value={settings.trialEndsAt ? "—" : "—"} />
      </Surface>
      <Gutter size="2" />
      <Row gap="2">
        <Button
          label={syncState.status === "busy" ? "Syncing…" : "Push now"}
          variant="secondary"
          style={{ flex: 1 }}
          loading={syncState.status === "busy"}
          onPress={runSync}
        />
        <Button
          label="Queue a check-in"
          variant="ghost"
          style={{ flex: 1 }}
          onPress={() => store.updateSettings({ reminders: !settings.reminders })}
        />
      </Row>
      {syncState.message ? (
        <Gutter size="2" />
      ) : null}
      {syncState.message ? (
        <Muted>{syncState.message}</Muted>
      ) : null}

      <Gutter size="6" />
      <SectionHeader title="YOUR DATA" />
      <Gutter size="2" />
      <Surface p="4" gap="3">
        <Muted>
          The book is yours: local-first, offline by default, exportable as one file. Nothing is shared or sold.
        </Muted>
        <Row gap="2">
          <Button
            label="Export"
            variant="secondary"
            style={{ flex: 1 }}
            onPress={async () => {
              const json = store.exportJson();
              setExported(true);
              if (Platform.OS === "web") return;
              await Share.share({ message: json, title: "MovesBook backup" }).catch(() => undefined);
            }}
          />
          <Button
            label="Load sample book"
            variant="secondary"
            style={{ flex: 1 }}
            onPress={() => loadSampleBook(store)}
          />
        </Row>
        {exported ? (
          <View
            style={{
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: 8,
              padding: 12,
              maxHeight: 140,
              overflow: "hidden",
            }}
          >
            <Text variant="micro" color="textFaint" numberOfLines={6}>
              {store.exportJson().slice(0, 400)}…
            </Text>
          </View>
        ) : null}
        <Divider />
        <Button
          label="Reset the book"
          variant="danger"
          onPress={() => {
            store.reset();
            router.replace("/onboarding");
          }}
        />
        <Muted>Resetting removes the local document. It asks for no confirmation here in the preview build.</Muted>
      </Surface>

      <Gutter size="6" />
      <SectionHeader title="ACCOUNT" />
      <Gutter size="2" />
      <Surface p="4" gap="2" onPress={() => router.push("/profile")}>
        <Row justify="space-between" align="center">
          <Body>{book.profile.account.status === "linked" ? book.profile.account.email : "Local book"}</Body>
          <Badge label={book.profile.account.status} tone={book.profile.account.status === "linked" ? "accent" : "neutral"} />
        </Row>
        <Muted>An account is optional. It only adds cross-device sync.</Muted>
      </Surface>

      <Gutter size="6" />
      <SectionHeader title="ABOUT" />
      <Gutter size="2" />
      <Surface p="0" gap="0">
        <KeyValue label="Version" value="0.1.0" />
        <Divider />
        <KeyValue label="Schema" value={`v${book.schemaVersion}`} />
        <Divider />
        <KeyValue label="Moves" value={`${book.moves.length}`} />
        <Divider />
        <KeyValue label="Sessions" value={`${book.sessions.length}`} />
      </Surface>
      <Gutter size="4" />
      <Muted>
        MovesBook is a mirror, not a coach. No streaks, no shame, no feed. Stand-in standards by O.U.R. / BLOC used
        with permission for personal self-assessment.
      </Muted>
      <Gutter size="8" />
    </Screen>
  );
}
