import {
  emptyDraft,
  moveComposerMachine,
  slugify,
  type Direction,
  type MoveOrigin,
} from "@movesbook/core";
import {
  Badge,
  Box,
  Button,
  Chip,
  Field,
  Gutter,
  Heading,
  IconButton,
  Label,
  Muted,
  Row,
  Screen,
  SectionHeader,
  Stepper,
  Text,
  useTheme,
} from "@movesbook/design";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { useMachine } from "../../src/lib/useMachine";
import { useBook } from "../../src/providers/AppProvider";

const ORIGINS: MoveOrigin[] = ["foundation", "version", "creation"];
const DIRECTIONS: Direction[] = ["none", "left", "right", "both", "front", "back"];

export default function NewMoveScreen() {
  const { book, store } = useBook();
  const { colors } = useTheme();
  const [snapshot, send] = useMachine(moveComposerMachine);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const draft = snapshot.context.draft;

  const takenNames = book.moves
    .filter((move) => !move.archived)
    .map((move) => slugify(move.name));

  // Opening the sheet is an effect, never a render-phase side effect.
  useEffect(() => {
    if (snapshot.matches("closed")) {
      send({ type: "OPEN", takenNames, draft: { categoryId: book.categories[0]?.id ?? "" } });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snapshot.value]);

  const save = () => {
    send({ type: "SAVE" });
    if (!snapshot.can({ type: "SAVE" })) return;
    try {
      store.saveMove({
        name: draft.name.trim(),
        categoryId: draft.categoryId,
        origin: draft.origin,
        direction: draft.direction,
        difficulty: draft.difficulty,
        parentId: draft.parentId,
        videoUrl: draft.videoUrl,
        notes: draft.notes,
        level: draft.level,
      });
      send({ type: "SAVED" });
      router.back();
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "Could not save the move");
      send({ type: "FAILED", message: "Could not save the move" });
    }
  };

  const duplicate = takenNames.includes(slugify(draft.name)) && draft.name.trim().length > 0;

  return (
    <Screen
      footer={
        <Row gap="2">
          <Button label="Cancel" variant="secondary" style={{ flex: 1 }} onPress={() => router.back()} />
          <Button
            label={snapshot.matches("saving") ? "Saving…" : "Save move"}
            style={{ flex: 2 }}
            disabled={!snapshot.can({ type: "SAVE" }) || duplicate}
            loading={snapshot.matches("saving")}
            onPress={save}
          />
        </Row>
      }
    >
      <Row justify="space-between" align="center" style={{ height: 48 }}>
        <Heading>New move</Heading>
        <IconButton icon="close" label="Close" onPress={() => router.back()} />
      </Row>
      <Muted>A move is a word. Name it the way you'd say it in the cypher.</Muted>

      <Gutter size="4" />
      <Field
        label="Name"
        placeholder="Six-step"
        value={draft.name}
        onChangeText={(name) => send({ type: "PATCH", patch: { name } })}
        error={duplicate ? "This move is already in your book" : null}
        autoFocus
      />

      <Gutter size="4" />
      <Screen scroll={false}>
        <Label>CATEGORY</Label>
        <Gutter size="2" />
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

        <Gutter size="4" />
        <Label>ORIGIN</Label>
        <Gutter size="2" />
        <Row gap="2" wrap>
          {ORIGINS.map((origin) => (
            <Chip
              key={origin}
              label={origin === "foundation" ? "Foundation" : origin === "version" ? "My version" : "My creation"}
              active={draft.origin === origin}
              onPress={() => send({ type: "PATCH", patch: { origin } })}
            />
          ))}
        </Row>

        <Gutter size="4" />
        <Label>DIRECTION</Label>
        <Gutter size="2" />
        <Row gap="2" wrap>
          {DIRECTIONS.map((direction) => (
            <Chip
              key={direction}
              label={direction}
              active={draft.direction === direction}
              onPress={() => send({ type: "PATCH", patch: { direction } })}
            />
          ))}
        </Row>

        <Gutter size="4" />
        <SectionHeader title="HOW HARD IS IT TO HOLD?" />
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
        />
        <Gutter size="3" />
        <Field
          label="Notes"
          placeholder="The detail that makes it work"
          value={draft.notes}
          onChangeText={(notes) => send({ type: "PATCH", patch: { notes } })}
          multiline
        />

        {snapshot.matches("error") || submitError ? (
          <View style={{ marginTop: 16 }}>
            <Badge label={snapshot.context.error ?? submitError ?? "Could not save"} tone="warning" />
          </View>
        ) : null}
        <Gutter size="6" />
        <View style={{ height: 1, backgroundColor: colors.border }} />
        <Gutter size="4" />
        <Text variant="micro" color="textFaint">
          The book never invents a move. Everything here is something you did.
        </Text>
      </Screen>
    </Screen>
  );
}
