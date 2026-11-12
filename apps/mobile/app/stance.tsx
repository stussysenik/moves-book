import { STANCE_COPY, STANCE_KEYS, stanceMachine, type StanceKey } from "@movesbook/core";
import {
  Badge,
  Box,
  Body,
  Button,
  Chip,
  Field,
  Gutter,
  Heading,
  IconButton,
  Label,
  Muted,
  Radar,
  Row,
  Screen,
  SectionHeader,
  Surface,
  Text,
  Title,
  useTheme,
} from "@movesbook/design";
import { router } from "expo-router";
import { dismiss } from "../src/lib/navigation";
import { useEffect, useRef } from "react";
import { View } from "react-native";
import { useMachine } from "../src/lib/useMachine";
import { useBook } from "../src/providers/AppProvider";

export default function StanceScreen() {
  const { book, store } = useBook();
  const { colors } = useTheme();
  const [snapshot, send] = useMachine(stanceMachine);
  const writing = useRef(false);
  const previous = book.stances[0];
  const saving = snapshot.matches("saving");
  const failed = snapshot.matches("error");

  useEffect(() => {
    if (snapshot.matches("closed")) send({ type: "OPEN" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snapshot.value]);

  const scores = snapshot.context.scores;
  const note = snapshot.context.note;
  const answered = STANCE_KEYS.filter((key) => scores[key] > 0).length;

  useEffect(() => {
    if (!saving || writing.current) return;
    writing.current = true;
    try {
      store.saveStance(scores, note);
      send({ type: "SAVED" });
    } catch (error) {
      writing.current = false;
      send({
        type: "FAILED",
        message: error instanceof Error ? error.message : "Could not save the check.",
      });
    }
  }, [saving, scores, note, store, send]);

  useEffect(() => {
    if (snapshot.matches("complete")) dismiss("/book");
  }, [snapshot]);

  return (
    <Screen
      footer={
        snapshot.matches("intro") ? (
          <Button full size="lg" label="Map my stance" onPress={() => send({ type: "NEXT" })} />
        ) : snapshot.matches("assessing") ? (
          <Row gap="2">
            <Button label="Back" variant="secondary" style={{ flex: 1 }} onPress={() => send({ type: "BACK" })} />
            <Button
              label={snapshot.context.index === STANCE_KEYS.length - 1 ? "Review" : "Next"}
              style={{ flex: 2 }}
              disabled={scores[snapshot.context.visiting] === 0}
              onPress={() => send({ type: "NEXT" })}
            />
          </Row>
        ) : snapshot.matches("review") || failed || saving ? (
          <Button
            full
            size="lg"
            label={saving ? "Saving…" : failed ? "Try again" : "Save check"}
            disabled={saving}
            onPress={() => {
              writing.current = false;
              send({ type: "SUBMIT" });
            }}
          />
        ) : (
          <Button full label="Close" onPress={() => dismiss("/book")} />
        )
      }
    >
      <Row justify="space-between" align="center" style={{ height: 44 }}>
        <Title>My stance</Title>
        <IconButton icon="close" label="Close" onPress={() => dismiss("/book")} />
      </Row>

      {snapshot.matches("intro") ? (
        <Box gap="4">
          <Muted>
            Five perspectives on your own training: foundation, originality, dynamics, execution
            and the cypher.
          </Muted>
          <Surface p="4" gap="2">
            <Label>How it works</Label>
            <Body>Five questions. Answer with where you are, not where you want to be.</Body>
            <Muted>About two minutes. Each new map is compared with the last.</Muted>
          </Surface>
          <Row gap="2" wrap>
            {STANCE_KEYS.map((key) => (
              <Badge key={key} label={STANCE_COPY[key].label} />
            ))}
          </Row>
          <Muted>This is a personal self-assessment, not an official O.U.R. score.</Muted>
        </Box>
      ) : null}

      {snapshot.matches("assessing") ? (
        <Box gap="4">
          <Row justify="space-between" align="center">
            <Badge label={`${answered}/5 answered`} />
            <Muted>{snapshot.context.index + 1} of {STANCE_KEYS.length}</Muted>
          </Row>
          <Text variant="label" color="accent">{STANCE_COPY[snapshot.context.visiting].label}</Text>
          <Heading>{STANCE_COPY[snapshot.context.visiting].question}</Heading>
          <Row gap="2" wrap>
            {[1, 2, 3, 4, 5].map((score) => (
              <Chip
                key={score}
                label={`${score}`}
                active={scores[snapshot.context.visiting] === score}
                onPress={() =>
                  send({ type: "SET_SCORE", key: snapshot.context.visiting, score })
                }
              />
            ))}
          </Row>
          <Muted>1 = not mine yet · 5 = I can call on it any time.</Muted>
          <Row gap="2" wrap>
            {STANCE_KEYS.map((key: StanceKey) => (
              <View
                key={key}
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: 3,
                  backgroundColor: scores[key] > 0 ? colors.accent : colors.border,
                }}
              />
            ))}
          </Row>
        </Box>
      ) : null}

      {snapshot.matches("review") || snapshot.matches("saving") || snapshot.matches("complete") ? (
        <Box gap="4">
          <Radar
            axes={STANCE_KEYS.map((key) => ({ label: STANCE_COPY[key].label, value: scores[key], max: 5 }))}
            compare={previous ? STANCE_KEYS.map((key) => previous.scores[key]) : undefined}
          />
          <Muted>
            {previous ? "Dashed outline is your last check. Solid is today." : "This is your first map — it becomes the line you compare against."}
          </Muted>
          <SectionHeader title="Notes" />
          <Field
            label="What moved since last time?"
            placeholder="Optional note for your future self"
            value={note}
            onChangeText={(next) => send({ type: "SET_NOTE", note: next })}
            multiline
          />
          {failed ? (
            <Text variant="bodySm" color="danger">
              {snapshot.context.error ?? "Could not save the check."}
            </Text>
          ) : null}
          <Muted>Not an official O.U.R. score.</Muted>
        </Box>
      ) : null}
    </Screen>
  );
}
