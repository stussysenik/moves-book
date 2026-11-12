import {
  draftFromMove,
  emptyDraft,
  moveComposerMachine,
  type Direction,
  type MoveDraft,
  type MoveOrigin,
} from "@movesbook/core";
import {
  Box,
  Button,
  Chip,
  ConfirmDialog,
  Field,
  Gutter,
  IconButton,
  Label,
  Muted,
  Row,
  Screen,
  SectionHeader,
  Stepper,
  Text,
  Title,
} from "@movesbook/design";
import { router, useLocalSearchParams, usePreventRemove } from "expo-router";
import { dismiss } from "../../src/lib/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { View } from "react-native";
import { useMachine } from "../../src/lib/useMachine";
import { useBook } from "../../src/providers/AppProvider";

const ORIGINS: { value: MoveOrigin; label: string }[] = [
  { value: "foundation", label: "Foundation" },
  { value: "version", label: "My version" },
  { value: "creation", label: "My creation" },
];

const DIRECTIONS: Direction[] = ["none", "left", "right", "both", "front", "back"];

function directionLabel(direction: Direction): string {
  return direction === "none" ? "None" : direction.charAt(0).toUpperCase() + direction.slice(1);
}

/**
 * One composer for creating and editing. The route stays the same; `?id=`
 * switches the machine into editing mode and keeps the move's identity.
 * `?origin=` and `?parentId=` seed the draft (used by "Add variation").
 */
export default function MoveComposerScreen() {
  const { id, origin, parentId } = useLocalSearchParams<{
    id?: string;
    origin?: string;
    parentId?: string;
  }>();
  const { book, store } = useBook();
  const [snapshot, send] = useMachine(moveComposerMachine);
  const draft = snapshot.context.draft;
  const editing = id ? book.moves.find((move) => move.id === id) ?? null : null;
  const writing = useRef(false);
  const saving = snapshot.matches("saving");
  const failed = snapshot.matches("error");

  const seedOrigin: MoveOrigin | null =
    origin === "foundation" || origin === "version" || origin === "creation" ? origin : null;
  const seedParent = parentId && book.moves.some((move) => move.id === parentId && !move.archived)
    ? parentId
    : null;

  // The baseline the unsaved-changes guard compares against. Frozen at mount:
  // the composer runs once per visit, and the machine merges OPEN's draft
  // over `emptyDraft`, so the baseline is the same merge shape.
  const initialDraft = useMemo<MoveDraft>(() => {
    if (editing) return draftFromMove(editing);
    const base: Partial<MoveDraft> = { categoryId: book.categories[0]?.id ?? "" };
    if (seedParent) {
      base.parentId = seedParent;
      base.origin = seedOrigin ?? "version";
    } else if (seedOrigin) {
      base.origin = seedOrigin;
    }
    return { ...emptyDraft, ...base };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const initialJson = useMemo(() => JSON.stringify(initialDraft), [initialDraft]);
  const dirty =
    !snapshot.matches("saved") && JSON.stringify(snapshot.context.draft) !== initialJson;

  const lineageOptions = book.moves
    .filter((move) => !move.archived && move.id !== editing?.id)
    .sort((a, b) => a.name.localeCompare(b.name));
  const otherNames = book.moves
    .filter((move) => !move.archived && move.id !== editing?.id)
    .map((move) => move.name.trim().toLowerCase());
  const duplicate =
    otherNames.includes(draft.name.trim().toLowerCase()) && draft.name.trim().length > 0;

  useEffect(() => {
    if (!snapshot.matches("closed")) return;
    send({
      type: "OPEN",
      draft: initialDraft,
      editingId: editing?.id ?? null,
      takenNames: otherNames,
    });
    // Runs once; the draft then belongs to the machine.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!saving || writing.current) return;
    writing.current = true;
    try {
      store.saveMove(
        {
          name: draft.name.trim(),
          categoryId: draft.categoryId,
          origin: draft.origin,
          direction: draft.direction,
          difficulty: draft.difficulty,
          parentId: draft.parentId,
          videoUrl: draft.videoUrl.trim(),
          notes: draft.notes,
          level: draft.level,
        },
        editing?.id ?? null,
      );
      send({ type: "SAVED" });
    } catch (error) {
      writing.current = false;
      send({
        type: "FAILED",
        message: error instanceof Error ? error.message : "Could not save the move.",
      });
    }
  }, [saving, draft, editing?.id, store, send]);

  useEffect(() => {
    if (snapshot.matches("saved")) dismiss("/moves");
  }, [snapshot]);

  // Unsaved-changes guard: back button, Close and browser unload all route
  // through here. Save wins; everything else asks first.
  const [discardPrompt, setDiscardPrompt] = useState(false);
  const [discardApproved, setDiscardApproved] = useState(false);
  const pendingRepeat = useRef<(() => void) | null>(null);
  usePreventRemove(dirty && !discardApproved, ({ repeat }) => {
    pendingRepeat.current = repeat;
    setDiscardPrompt(true);
  });

  return (
    <>
    <Screen
      footer={
        <Row gap="2">
          <Button label="Cancel" variant="secondary" style={{ flex: 1 }} onPress={() => dismiss("/moves")} />
          <Button
            label={saving ? "Saving…" : failed ? "Try again" : editing ? "Save changes" : "Save move"}
            style={{ flex: 2 }}
            disabled={saving || (!snapshot.can({ type: "SAVE" }) && !failed) || duplicate}
            onPress={() => {
              writing.current = false;
              send({ type: "SAVE" });
            }}
          />
        </Row>
      }
    >
      <Row justify="space-between" align="center" style={{ minHeight: 48 }}>
        <Title>{editing ? "Edit move" : "New move"}</Title>
        <IconButton icon="close" label="Close" onPress={() => dismiss("/moves")} />
      </Row>
      <Muted>
        {editing
          ? "Change what is wrong. The training history stays with the move."
          : "Name it the way you would say it in the cypher."}
      </Muted>

      <Gutter size="4" />
      <Field
        label="Name"
        placeholder="Six-step"
        value={draft.name}
        onChangeText={(name) => send({ type: "PATCH", patch: { name } })}
        error={duplicate ? "Another move already uses this name." : null}
        autoCapitalize="words"
        autoFocus={!editing}
        returnKeyType="done"
      />

      <Gutter size="5" />
      <Label>Category</Label>
      <Gutter size="2" />
      {book.categories.length === 0 ? (
        <Muted>No categories in this book yet.</Muted>
      ) : (
        <Row gap="2" wrap>
          {book.categories.map((category) => (
            <Chip
              key={category.id}
              label={category.name}
              active={draft.categoryId === category.id}
              onPress={() => send({ type: "PATCH", patch: { categoryId: category.id } })}
            />
          ))}
        </Row>
      )}

      <Gutter size="4" />
      <Label>Origin</Label>
      <Gutter size="2" />
      <Row gap="2" wrap>
        {ORIGINS.map((origin) => (
          <Chip
            key={origin.value}
            label={origin.label}
            active={draft.origin === origin.value}
            onPress={() => send({ type: "PATCH", patch: { origin: origin.value } })}
          />
        ))}
      </Row>

      <Gutter size="4" />
      <Label>Based on (optional)</Label>
      <Gutter size="2" />
      <Row gap="2" wrap>
        <Chip
          label="None"
          active={draft.parentId === null}
          onPress={() => send({ type: "PATCH", patch: { parentId: null } })}
        />
        {lineageOptions.map((move) => (
          <Chip
            key={move.id}
            label={move.name}
            active={draft.parentId === move.id}
            onPress={() => send({ type: "PATCH", patch: { parentId: move.id } })}
          />
        ))}
      </Row>
      <Gutter size="1" />
      <Muted>A version keeps its foundation; a creation can stand alone.</Muted>

      <Gutter size="4" />
      <Label>Direction</Label>
      <Gutter size="2" />
      <Row gap="2" wrap>
        {DIRECTIONS.map((direction) => (
          <Chip
            key={direction}
            label={directionLabel(direction)}
            active={draft.direction === direction}
            onPress={() => send({ type: "PATCH", patch: { direction } })}
          />
        ))}
      </Row>

      <Gutter size="5" />
      <SectionHeader title="How hard is it to hold?" />
      <Stepper
        label="Difficulty (1-5)"
        value={draft.difficulty}
        onChange={(difficulty) => send({ type: "PATCH", patch: { difficulty } })}
        min={1}
        max={5}
      />
      <Stepper
        label="Starting level"
        value={draft.level}
        onChange={(level) => send({ type: "PATCH", patch: { level } })}
        min={0}
        max={100}
        step={5}
      />
      <Muted>Difficulty sets how fast the level fades when you stop training it.</Muted>

      <Gutter size="4" />
      <Field
        label="Video reference"
        placeholder="https://…"
        value={draft.videoUrl}
        onChangeText={(videoUrl) => send({ type: "PATCH", patch: { videoUrl } })}
        autoCapitalize="none"
        keyboardType="url"
      />
      <Gutter size="3" />
      <Field
        label="Notes"
        placeholder="The detail that makes it work"
        value={draft.notes}
        onChangeText={(notes) => send({ type: "PATCH", patch: { notes } })}
        multiline
      />

      {failed ? (
        <View accessibilityRole="alert">
          <Box gap="2" py="4">
            <Text variant="bodySm" color="danger">
              {snapshot.context.error ?? "Could not save the move."}
            </Text>
          </Box>
        </View>
      ) : null}

      <Gutter size="6" />
      <Muted>The book never invents a move. Everything here is something you did.</Muted>
    </Screen>

    <ConfirmDialog
      open={discardPrompt}
      onClose={() => setDiscardPrompt(false)}
      title="Discard changes?"
      body={
        editing
          ? "Your edits to this move will be lost."
          : "This new move and everything you typed will be lost."
      }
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
