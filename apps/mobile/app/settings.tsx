import { syncMachine } from "@movesbook/core";
import { createSyncClient } from "@movesbook/data";
import {
  Box,
  Body,
  Button,
  Chip,
  ConfirmDialog,
  Divider,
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
  Surface,
  Switch,
  Text,
  Title,
  useTheme,
} from "@movesbook/design";
import { router } from "expo-router";
import Constants from "expo-constants";
import { apiBaseUrl } from "../src/lib/apiUrl";
import { dismiss } from "../src/lib/navigation";
import { useEffect, useRef, useState } from "react";
import { Platform, Share, View } from "react-native";
import { useMachine } from "../src/lib/useMachine";
import { loadSampleBook, useBook } from "../src/providers/AppProvider";
import { UserManual } from "../src/components/UserManual";

const API_URL = apiBaseUrl(Constants.expoConfig?.hostUri, process.env.EXPO_PUBLIC_API_URL);

export default function SettingsScreen() {
  const { book, store } = useBook();
  const { colors } = useTheme();
  const [exported, setExported] = useState(false);
  const [confirmSample, setConfirmSample] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const [syncSnapshot, syncSend] = useMachine(syncMachine);
  const syncing = useRef(false);
  const settings = book.settings;
  const pending = store.getOutbox().length;
  const busy = syncSnapshot.matches("syncing");
  const failed = syncSnapshot.matches("error");

  useEffect(() => {
    if (!busy || syncing.current) return;
    syncing.current = true;
    const client = createSyncClient({
      baseUrl: API_URL,
      deviceId: `${book.profile.startedAt}-${Platform.OS}`,
    });
    void (async () => {
      const outbox = store.getOutbox();
      const result = await client.push(outbox);
      if (result.error) {
        syncing.current = false;
        syncSend({ type: "FAILED", message: result.error });
        return;
      }
      await store.ackOutbox(outbox.map((entry) => entry.id));
      syncing.current = false;
      syncSend({
        type: "SYNCED",
        at: new Date().toISOString(),
        remaining: store.getOutbox().length,
      });
    })();
  }, [busy, book.profile.startedAt, store, syncSend]);

  return (
    <Screen>
      <Row justify="space-between" align="center" style={{ height: 48 }}>
        <Title>Settings</Title>
        <IconButton icon="close" label="Close" onPress={() => dismiss("/")} />
      </Row>

      <Gutter size="4" />
      <SectionHeader title="User manual" />
      <Gutter size="2" />
      <ListRow
        title="How the book works"
        detail="Five plain lines. No jargon."
        onPress={() => setManualOpen(true)}
        trailing={<Icon name="next" size={16} tone="textFaint" />}
      />

      <Gutter size="6" />
      <SectionHeader title="Appearance" />
      <Gutter size="2" />
      <Surface p="4" gap="3">
        <Label>Theme</Label>
        <Row gap="2">
          {(["light", "dark", "system"] as const).map((mode) => (
            <Chip
              key={mode}
              label={mode.charAt(0).toUpperCase() + mode.slice(1)}
              active={settings.themeMode === mode}
              onPress={() => store.updateSettings({ themeMode: mode })}
            />
          ))}
        </Row>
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
      </Surface>

      <Gutter size="6" />
      <SectionHeader title="Behaviour" />
      <Gutter size="2" />
      <Surface p="4" gap="3">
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
      <SectionHeader title="Notifications" />
      <Gutter size="2" />
      <Surface p="4" gap="2">
        <Row justify="space-between" align="center">
          <Box gap="1" flex={1}>
            <Body>Reminders</Body>
            <Muted>Not built yet — the book never taps your shoulder today.</Muted>
          </Box>
          <Switch label="Reminders" value={false} onChange={() => undefined} disabled />
        </Row>
      </Surface>

      <Gutter size="6" />
      <SectionHeader title="Sync" />
      <Gutter size="2" />
      <Surface p="0" gap="0">
        <KeyValue label="Status" value={pending === 0 ? "Everything local" : `${pending} pending`} />
        <Divider />
        <KeyValue label="Sync address" value={API_URL} />
        <Divider />
        <KeyValue label="Last synced" value={syncSnapshot.context.lastSyncedAt?.slice(0, 16) ?? "Never"} />
      </Surface>
      <Gutter size="2" />
      <Button
        label={busy ? "Syncing…" : failed ? "Try again" : "Push now"}
        variant="secondary"
        loading={busy}
        onPress={() => {
          syncing.current = false;
          syncSend({ type: failed ? "RETRY" : "FLUSH" });
        }}
      />
      {failed ? (
        <>
          <Gutter size="2" />
          <Text variant="bodySm" color="danger">
            {syncSnapshot.context.error ?? "Sync failed."} Writes stay queued locally.
          </Text>
        </>
      ) : null}

      <Gutter size="6" />
      <SectionHeader title="Data & Privacy" />
      <Gutter size="2" />
      <Surface p="4" gap="3">
        <Muted>
          The book is yours: local-first, offline by default, exportable as one file. Nothing is shared or sold.
        </Muted>
        <Row gap="2">
          <Button
            label={Platform.OS === "web" ? "Download backup" : "Export"}
            variant="secondary"
            style={{ flex: 1 }}
            onPress={async () => {
              const json = store.exportJson();
              setExported(true);
              if (Platform.OS === "web") {
                const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
                const anchor = document.createElement("a");
                anchor.href = url;
                anchor.download = `movesbook-${store.today}.json`;
                anchor.click();
                URL.revokeObjectURL(url);
                return;
              }
              await Share.share({ message: json, title: "MovesBook backup" }).catch(() => undefined);
            }}
          />
          <Button
            label="Load sample book"
            variant="secondary"
            style={{ flex: 1 }}
            onPress={() => setConfirmSample(true)}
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
              {Platform.OS === "web"
                ? "Backup downloaded. The JSON file contains the whole book."
                : store.exportJson().slice(0, 400) + "…"}
            </Text>
          </View>
        ) : null}
        <Divider />
        <Button label="Reset the book" variant="danger" onPress={() => setConfirmReset(true)} />
        <Muted>Reset removes the local document. Export first if you want a copy.</Muted>
      </Surface>

      <Gutter size="6" />
      <SectionHeader title="About" />
      <Gutter size="2" />
      <Surface p="0" gap="0">
        <KeyValue label="Version" value="0.1.0" />
        <Divider />
        <KeyValue label="Moves" value={`${book.moves.length}`} />
        <Divider />
        <KeyValue label="Sessions" value={`${book.sessions.length}`} />
      </Surface>
      <Gutter size="4" />
      <Muted>
        MovesBook is a mirror, not a coach. No streaks, no shame, no feed. The levels are personal
        estimates, not a certification.
      </Muted>
      <Gutter size="4" />
      <KeyValue label="Build" value="0.1.0 · movesbook-web" />
      <Gutter size="8" />

      <Sheet open={manualOpen} onClose={() => setManualOpen(false)} title="How the book works">
        <UserManual />
      </Sheet>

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

      <ConfirmDialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        title="Reset the book?"
        body="Every move, session and note is deleted from this device. This cannot be undone unless you exported a copy."
        confirmLabel="Reset"
        onConfirm={() => {
          setConfirmReset(false);
          store.reset();
          router.replace("/onboarding");
        }}
      />
    </Screen>
  );
}
