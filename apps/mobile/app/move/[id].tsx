import {
  decayCurve,
  decayState,
  levelFromStage,
  relativeDays,
  stageFor,
  stageIndex,
  STAGE_COUNT,
  EXECUTION_STAGES,
} from "@movesbook/core";
import {
  Badge,
  Box,
  Body,
  Button,
  ConfirmDialog,
  Divider,
  Field,
  Gutter,
  Heading,
  IconButton,
  KeyValue,
  Label,
  LevelDial,
  ListRow,
  Meter,
  Muted,
  Pressable,
  Row,
  Screen,
  SectionHeader,
  Surface,
  Text,
  Title,
  useTheme,
} from "@movesbook/design";
import { router, useLocalSearchParams, usePreventRemove } from "expo-router";
import { dismiss } from "../../src/lib/navigation";
import { useRef, useState } from "react";
import { View } from "react-native";
import { useBook } from "../../src/providers/AppProvider";

export default function MoveDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { book, store } = useBook();
  const { colors } = useTheme();
  const [journal, setJournal] = useState("");
  const [reps, setReps] = useState(20);
  const [confirmArchive, setConfirmArchive] = useState(false);
  const [confirmJournal, setConfirmJournal] = useState<string | null>(null);
  // Unsaved journal note: back button routes through here.
  const [discardPrompt, setDiscardPrompt] = useState(false);
  const [discardApproved, setDiscardApproved] = useState(false);
  const pendingRepeat = useRef<(() => void) | null>(null);
  usePreventRemove(journal.trim().length > 0 && !discardApproved, ({ repeat }) => {
    pendingRepeat.current = repeat;
    setDiscardPrompt(true);
  });

  const move = book.moves.find((candidate) => candidate.id === id);
  if (!move) {
    return (
      <Screen>
        <Row justify="space-between" align="center" style={{ height: 48 }}>
          <IconButton icon="back" label="Back" onPress={() => dismiss("/moves")} />
        </Row>
        <Muted>This move is no longer in the book.</Muted>
      </Screen>
    );
  }

  const todayIso = store.today;
  const state = decayState(move, todayIso);
  const curve = decayCurve(move);
  const category = book.categories.find((candidate) => candidate.id === move.categoryId);
  const parent = book.moves.find((candidate) => candidate.id === move.parentId);
  const children = book.moves.filter((candidate) => candidate.parentId === move.id);
  const entries = book.journal.filter((entry) => entry.moveId === move.id);
  const logs = book.moveLogs.filter((log) => log.moveId === move.id).slice(0, 6);

  return (
    <>
    <Screen
      footer={
        <Row gap="2">
          <Button
            label={`+${reps} reps`}
            icon="add"
            style={{ flex: 1 }}
            onPress={() => store.logReps(move.id, reps)}
          />
          <Button
            label="Drill"
            variant="secondary"
            style={{ flex: 1 }}
            onPress={() => router.push(`/log/drill?moveId=${move.id}`)}
          />
        </Row>
      }
    >
      <Row justify="space-between" align="center" style={{ height: 48 }}>
        <IconButton icon="back" label="Back" onPress={() => dismiss("/moves")} />
        <Row gap="1" align="center">
          <Badge label={move.archived ? "Archived" : stageFor(state.effective)} />
          <IconButton
            icon="edit"
            label="Edit move"
            onPress={() => router.push({ pathname: "/move/new", params: { id: move.id } })}
          />
          <IconButton
            icon={move.archived ? "refresh" : "minus"}
            label={move.archived ? "Restore move" : "Archive move"}
            onPress={() => {
              if (move.archived) store.archiveMove(move.id, false);
              else setConfirmArchive(true);
            }}
          />
        </Row>
      </Row>

      <Title>{move.name}</Title>
      <Muted>
        {category?.name ?? "Move"} · {move.origin === "foundation" ? "Foundation" : move.origin === "version" ? "My version" : "My creation"}
        {move.direction !== "none" ? ` · ${move.direction}` : ""}
      </Muted>

      <Gutter size="4" />
      <Surface p="4" gap="4">
        <Row justify="space-between" align="center">
          <LevelDial value={state.effective} stored={state.stored} caption="effective" />
          <Box flex={1} gap="2" style={{ paddingLeft: 24 }}>
            <Row justify="space-between">
              <Label>Stored</Label>
              <Body>{Math.round(state.stored)}</Body>
            </Row>
            <Row justify="space-between">
              <Label>Holding</Label>
              <Body>{Math.round(state.effective)}</Body>
            </Row>
            <Row justify="space-between">
              <Label>Last trained</Label>
              <Body>{move.lastTrainedAt ? relativeDays(state.daysSinceTrained) : "never"}</Body>
            </Row>
            <Meter value={state.effective} />
            <Muted>
              {state.decaying
                ? `Slipping ${curve.pointsPerDay.toFixed(2)} pts/day past a ${curve.graceDays}-day grace window.`
                : `Grace window: ${curve.graceDays} days.`}
            </Muted>
          </Box>
        </Row>
        <Divider />
        <Row gap="2" wrap>
          {EXECUTION_STAGES.map((stage, index) => {
            const active = stageIndex(state.effective) === index;
            const reached = stageIndex(state.effective) >= index;
            return (
              <Pressable
                key={stage}
                accessibilityLabel={stage}
                onPress={() => store.saveMove({ ...draftOf(move), level: levelFromStage(index) }, move.id)}
                style={{ width: `${100 / 5 - 2}%` }}
              >
                <View
                  style={{
                    minHeight: 44,
                    paddingVertical: 8,
                    justifyContent: "center",
                    borderRadius: 4,
                    borderWidth: 1,
                    borderColor: active ? colors.accent : colors.borderControl,
                    backgroundColor: reached ? colors.surfaceRaised : "transparent",
                    alignItems: "center",
                  }}
                >
                  <Text variant="micro" color={active ? "text" : reached ? "textMuted" : "textFaint"}>
                    {stage}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </Row>
        <Muted>Tap a stage to correct the level. Honesty beats optimism.</Muted>
      </Surface>

      <Gutter size="6" />
      <SectionHeader
        title="Origin and lineage"
        action="Add variation"
        onAction={() =>
          router.push({ pathname: "/move/new", params: { origin: "version", parentId: move.id } })
        }
      />
      <Gutter size="2" />
      <Surface p="0" gap="0">
        <KeyValue label="Foundation" value={parent?.name ?? "This is a root"} />
        <Divider />
        <KeyValue label="Variations" value={`${children.length}`} />
        <Divider />
        <KeyValue label="Total reps" value={`${move.totalReps}`} />
        <Divider />
        <KeyValue label="Difficulty" value={`${move.difficulty}/5`} />
        {move.videoUrl ? (
          <>
            <Divider />
            <KeyValue label="Video" value={move.videoUrl} />
          </>
        ) : null}
      </Surface>
      {children.length > 0 ? (
        <>
          <Gutter size="2" />
          {children.map((child) => (
            <ListRow
              key={child.id}
              title={child.name}
              detail={child.origin}
              onPress={() => router.push(`/move/${child.id}`)}
            />
          ))}
        </>
      ) : null}

      <Gutter size="6" />
      <SectionHeader title="Training log" />
      <Gutter size="2" />
      {logs.length === 0 ? (
        <Surface tone="bg" p="4">
          <Muted>No reps recorded yet. Count the next set right here.</Muted>
        </Surface>
      ) : (
        <Surface p="0" gap="0">
          {logs.map((log, index) => (
            <View key={log.id}>
              {index > 0 ? <Divider /> : null}
              <Row justify="space-between" align="center" p="3">
                <Body>{log.reps} reps</Body>
                <Muted>{log.date}</Muted>
              </Row>
            </View>
          ))}
        </Surface>
      )}

      <Gutter size="6" />
      <SectionHeader title="Journal" />
      <Gutter size="2" />
      <Field
        placeholder="What clicked? What still doesn't?"
        value={journal}
        onChangeText={setJournal}
        multiline
      />
      <Gutter size="2" />
      <Button
        label="Add entry"
        variant="secondary"
        disabled={!journal.trim()}
        onPress={() => {
          store.addJournalEntry(move.id, journal);
          setJournal("");
        }}
      />
      <Gutter size="3" />
      {entries.map((entry) => (
        <Surface key={entry.id} p="3" gap="1">
          <Row justify="space-between" align="center">
            <Muted>{entry.createdAt.slice(0, 10)}</Muted>
            <IconButton
              icon="delete"
              label="Delete journal entry"
              size="sm"
              onPress={() => setConfirmJournal(entry.id)}
            />
          </Row>
          <Body>{entry.body}</Body>
        </Surface>
      ))}
      {entries.length === 0 ? <Muted>Nothing written about this move yet.</Muted> : null}

      <Gutter size="6" />
      <SectionHeader title="Set the count" />
      <Gutter size="2" />
      <Row gap="2">
        {[10, 20, 50, 100].map((amount) => (
          <Pressable key={amount} onPress={() => setReps(amount)} accessibilityLabel={`${amount} reps`}>
            <View
              style={{
                minWidth: 44,
                minHeight: 44,
                paddingHorizontal: 14,
                justifyContent: "center",
                alignItems: "center",
                borderRadius: 4,
                borderWidth: 1,
                borderColor: reps === amount ? colors.accent : colors.borderControl,
              }}
            >
              <Text variant="label" color={reps === amount ? "text" : "textMuted"}>{amount}</Text>
            </View>
          </Pressable>
        ))}
        <Muted>{STAGE_COUNT} stages, one number.</Muted>
      </Row>
      <Gutter size="8" />
    </Screen>

    <ConfirmDialog
      open={confirmArchive}
      onClose={() => setConfirmArchive(false)}
      title="Archive this move?"
      body="It leaves the active vocabulary and stops appearing in logs. Its history is kept, and you can restore it from this screen."
      confirmLabel="Archive"
      onConfirm={() => {
        setConfirmArchive(false);
        store.archiveMove(move.id, true);
        dismiss("/moves");
      }}
    />
    <ConfirmDialog
      open={confirmJournal !== null}
      onClose={() => setConfirmJournal(null)}
      title="Delete this journal entry?"
      body="The note is removed from this move. Rep logs and the move itself stay."
      confirmLabel="Delete"
      onConfirm={() => {
        if (confirmJournal) store.removeJournalEntry(confirmJournal);
        setConfirmJournal(null);
      }}
    />
    <ConfirmDialog
      open={discardPrompt}
      onClose={() => setDiscardPrompt(false)}
      title="Discard journal entry?"
      body="Your note is not saved yet. Leave and lose it, or keep typing."
      confirmLabel="Discard"
      onConfirm={() => {
        setDiscardApproved(true);
        setDiscardPrompt(false);
        pendingRepeat.current?.();
      }}
    />
    </>
  );
}

function draftOf(move: {
  name: string;
  categoryId: string;
  origin: "foundation" | "version" | "creation";
  direction: "none" | "left" | "right" | "both" | "front" | "back";
  difficulty: number;
  parentId: string | null;
  videoUrl: string | null;
  notes: string;
  level: number;
}) {
  return {
    name: move.name,
    categoryId: move.categoryId,
    origin: move.origin,
    direction: move.direction,
    difficulty: move.difficulty,
    parentId: move.parentId,
    videoUrl: move.videoUrl ?? "",
    notes: move.notes,
    level: move.level,
  };
}
