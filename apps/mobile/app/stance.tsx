import { STANCE_COPY, STANCE_KEYS, stanceMachine, type StanceKey } from "@movesbook/core";
import {
  Badge,
  Box,
  Body,
  Button,
  Chip,
  Gutter,
  Heading,
  Icon,
  IconButton,
  Label,
  Muted,
  Radar,
  Row,
  Screen,
  SectionHeader,
  Surface,
  Text,
  useTheme,
} from "@movesbook/design";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { useMachine } from "../src/lib/useMachine";
import { useBook } from "../src/providers/AppProvider";

export default function StanceScreen() {
  const { book, store } = useBook();
  const { colors } = useTheme();
  const [snapshot, send] = useMachine(stanceMachine);
  const [note, setNote] = useState("");
  const previous = book.stances[0];

  useEffect(() => {
    if (snapshot.matches("closed")) send({ type: "OPEN" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snapshot.value]);

  const scores = snapshot.context.scores;
  const answered = STANCE_KEYS.filter((key) => scores[key] > 0).length;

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
        ) : snapshot.matches("review") ? (
          <Button
            full
            size="lg"
            label="Save check"
            onPress={() => {
              store.saveStance(scores, note);
              send({ type: "SUBMIT" });
              send({ type: "SAVED" });
              router.back();
            }}
          />
        ) : (
          <Button full label="Close" onPress={() => router.back()} />
        )
      }
    >
      <Row justify="space-between" align="center" style={{ height: 44 }}>
        <Heading>My stance</Heading>
        <IconButton icon="close" label="Close" onPress={() => router.back()} />
      </Row>

      {snapshot.matches("intro") ? (
        <Box gap="4">
          <Muted>
            The O.U.R. System's five perspectives, mapped onto your own training book. Created and reviewed by
            pioneers in each dimension — Formula, Flavor, Dynamics, Execution, Exchange.
          </Muted>
          <Surface p="4" gap="2">
            <Label>HOW IT WORKS</Label>
            <Body>Five honest questions. Answer with where you are, not where you want to be.</Body>
            <Muted>Two minutes. Compare each new radar with your past self.</Muted>
          </Surface>
          <Row gap="2" wrap>
            {STANCE_KEYS.map((key) => (
              <Chip key={key} label={STANCE_COPY[key].label} onPress={() => send({ type: "NEXT" })} />
            ))}
          </Row>
          <Muted>Personal self-assessment only — not an official O.U.R. score.</Muted>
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
          <SectionHeader title="NOTES" />
          <Surface p="3" gap="1">
            <Muted>What moved since last time?</Muted>
            <Row gap="2" align="center">
              <Icon name="edit" size={14} tone="textFaint" />
              <Text
                variant="body"
                color={note ? "text" : "textFaint"}
                onPress={() => setNote("Focus on originality next month — everything else is holding.")}
              >
                {note || "Tap to add a note for your future self"}
              </Text>
            </Row>
          </Surface>
          <Muted>Standards by O.U.R. / BLOC. Used and translated with permission from Karl 'Dyzee' Alba.</Muted>
        </Box>
      ) : null}
    </Screen>
  );
}
