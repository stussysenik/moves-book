import {
  drillMachine,
  sessionLogMachine,
  sparMachine,
  tabataMachine,
  stageFor,
  decayState,
  type SessionKind,
} from "@movesbook/core";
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
  ListRow,
  Meter,
  Muted,
  Pressable,
  Row,
  Screen,
  SectionHeader,
  Stepper,
  Surface,
  Switch,
  Text,
  useTheme,
} from "@movesbook/design";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { View } from "react-native";
import { useMachine } from "../../src/lib/useMachine";
import { useBook } from "../../src/providers/AppProvider";

type RouteKind = "training" | "battle" | "conditioning" | "rest" | "drill" | "tabata" | "spar";

export default function LogScreen() {
  const { kind: rawKind, moveId } = useLocalSearchParams<{ kind: string; moveId?: string }>();
  const kind = (rawKind ?? "training") as RouteKind;

  if (kind === "drill") return <DrillFlow initialMoveId={moveId ?? null} />;
  if (kind === "tabata") return <TabataFlow />;
  if (kind === "spar") return <SparFlow />;
  return <SessionFlow initialKind={kind} />;
}

function Header({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <Box gap="1">
      <Row justify="space-between" align="center" style={{ height: 44 }}>
        <Heading>{title}</Heading>
        <IconButton icon="close" label="Close" onPress={() => router.back()} />
      </Row>
      {subtitle ? <Muted>{subtitle}</Muted> : null}
    </Box>
  );
}

/* ── Session form ─────────────────────────────────────────────────────────── */

function SessionFlow({ initialKind }: { initialKind: SessionKind }) {
  const { book, store } = useBook();
  const { colors } = useTheme();
  const [snapshot, send] = useMachine(sessionLogMachine);
  const draft = snapshot.context.draft;
  const moves = book.moves.filter((move) => !move.archived);

  useEffect(() => {
    if (snapshot.matches("closed")) {
      send({ type: "OPEN", date: store.today });
      send({ type: "CHOOSE", kind: initialKind });
    }
    // Intentionally runs once for the route's kind.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submit = () => {
    store.logSession({
      kind: draft.kind,
      date: draft.date || store.today,
      durationMin: draft.durationMin,
      note: draft.note,
      moveIds: draft.moveIds,
      detail: { type: "plain" },
    });
    router.back();
  };

  return (
    <Screen footer={<Button full size="lg" label="Save session" disabled={!snapshot.matches("details")} onPress={submit} />}>
      <Header
        title="Log today"
        subtitle="Rest is a log too. The book counts recovery as honestly as work."
      />
      <Gutter size="4" />
      <Row gap="2" wrap>
        {(["training", "battle", "conditioning", "rest"] as SessionKind[]).map((option) => (
          <Chip
            key={option}
            label={option}
            active={draft.kind === option}
            onPress={() => send({ type: "PATCH", patch: { kind: option } })}
          />
        ))}
      </Row>

      <Gutter size="4" />
      {draft.kind === "rest" ? (
        <Surface p="4" gap="2">
          <Row gap="2" align="center">
            <Icon name="moon" size={16} tone="textMuted" />
            <Body>Rest is training you can't log any other way.</Body>
          </Row>
          <Muted>A rest day carries no moves and no reps. It exists so the week tells the truth.</Muted>
        </Surface>
      ) : (
        <Stepper
          label="Duration"
          value={draft.durationMin}
          onChange={(durationMin) => send({ type: "PATCH", patch: { durationMin } })}
          min={0}
          max={300}
          step={5}
          suffix="min"
        />
      )}

      <Gutter size="4" />
      <SectionHeader title="MOVES TOUCHED" />
      <Gutter size="2" />
      {draft.kind === "rest" ? (
        <Muted>None on a rest day.</Muted>
      ) : (
        <Box gap="2">
          {moves.slice(0, 20).map((move) => {
            const picked = draft.moveIds.includes(move.id);
            return (
              <ListRow
                key={move.id}
                title={move.name}
                detail={stageFor(decayState(move, store.today).effective)}
                onPress={() => send({ type: "TOGGLE_MOVE", moveId: move.id })}
                trailing={
                  <View
                    style={{
                      width: 22,
                      height: 22,
                      borderRadius: 6,
                      borderWidth: 1,
                      borderColor: picked ? colors.accent : colors.border,
                      backgroundColor: picked ? colors.accent : "transparent",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    {picked ? <Icon name="check" size={12} tone="accentText" /> : null}
                  </View>
                }
              />
            );
          })}
        </Box>
      )}

      <Gutter size="4" />
      <Field
        label="Note"
        placeholder="What happened on the floor?"
        value={draft.note}
        onChangeText={(note) => send({ type: "PATCH", patch: { note } })}
        multiline
      />
      <Gutter size="4" />
      <Row gap="2">
        <Button label="Drill" variant="secondary" size="sm" onPress={() => router.replace("/log/drill")} />
        <Button label="Tabata" variant="secondary" size="sm" onPress={() => router.replace("/log/tabata")} />
        <Button label="Spar" variant="secondary" size="sm" onPress={() => router.replace("/log/spar")} />
      </Row>
      <Gutter size="4" />
      <Divider />
      <Gutter size="2" />
      <Muted>
        Logged sessions lift every move they touch. Nothing is lifted by thinking about it.
      </Muted>
    </Screen>
  );
}

/* ── Drill ────────────────────────────────────────────────────────────────── */

function DrillFlow({ initialMoveId }: { initialMoveId: string | null }) {
  const { book, store } = useBook();
  const { colors } = useTheme();
  const [snapshot, send] = useMachine(drillMachine);
  const [moveId, setMoveId] = useState<string | null>(initialMoveId);
  const moves = book.moves.filter((move) => !move.archived);
  const move = moves.find((candidate) => candidate.id === moveId) ?? null;
  const running = snapshot.matches("running");
  const paused = snapshot.matches("paused");

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => send({ type: "TICK", seconds: 1 }), 1000);
    return () => clearInterval(id);
  }, [running, send]);

  const finish = () => {
    send({ type: "FINISH" });
    if (move && snapshot.context.reps > 0) {
      // logSession owns reps, the level lift and the log entry in one write.
      store.logSession({
        kind: "training",
        date: store.today,
        durationMin: Math.max(1, Math.round(snapshot.context.elapsedSec / 60)),
        note: `Drill · ${move.name}`,
        moveIds: [move.id],
        detail: { type: "drill", moveId: move.id, reps: snapshot.context.reps, target: snapshot.context.target },
      });
    }
    router.back();
  };

  return (
    <Screen
      footer={
        snapshot.matches("idle") ? (
          <Button
            full
            size="lg"
            label="Start drill"
            disabled={!move}
            onPress={() => send({ type: "START", moveId, target: snapshot.context.target })}
          />
        ) : (
          <Row gap="2">
            <Button
              label={paused ? "Resume" : "Pause"}
              variant="secondary"
              style={{ flex: 1 }}
              onPress={() => send({ type: paused ? "RESUME" : "PAUSE" })}
            />
            <Button label="Finish" style={{ flex: 1 }} onPress={finish} />
          </Row>
        )
      }
    >
      <Header title="Drill" subtitle="Reps counted, dated, remembered. The clock only runs while you do." />
      <Gutter size="4" />

      {snapshot.matches("idle") ? (
        <Box gap="2">
          <SectionHeader title="PICK THE MOVE" />
          {moves.slice(0, 16).map((candidate) => (
            <ListRow
              key={candidate.id}
              title={candidate.name}
              detail={stageFor(decayState(candidate, store.today).effective)}
              onPress={() => {
                setMoveId(candidate.id);
                send({ type: "START", moveId: candidate.id, target: snapshot.context.target });
                send({ type: "RESET" });
              }}
              trailing={moveId === candidate.id ? <Badge label="selected" tone="accent" /> : null}
            />
          ))}
        </Box>
      ) : (
        <Box gap="4">
          <Surface p="5" gap="3" style={{ alignItems: "center" }}>
            <Label>{move?.name ?? "Drill"}</Label>
            <Text variant="numeric">{snapshot.context.reps}</Text>
            <Muted>{formatClock(snapshot.context.elapsedSec)} elapsed</Muted>
            {snapshot.context.target ? (
              <>
                <Meter value={(snapshot.context.reps / snapshot.context.target) * 100} />
                <Muted>target {snapshot.context.target}</Muted>
              </>
            ) : null}
          </Surface>
          <Pressable
            onPress={() => send({ type: "ADD_REPS", amount: 1 })}
            accessibilityLabel="Add one rep"
          >
            <View
              style={{
                height: 120,
                borderRadius: 16,
                borderWidth: 1,
                borderColor: colors.borderStrong,
                backgroundColor: colors.surfaceRaised,
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
              }}
            >
              <Icon name="plus" size={28} tone="accent" />
              <Text variant="label" color="textMuted">TAP FOR A REP</Text>
            </View>
          </Pressable>
          <Row gap="2">
            <Button label="+5" variant="secondary" style={{ flex: 1 }} onPress={() => send({ type: "ADD_REPS", amount: 5 })} />
            <Button label="+10" variant="secondary" style={{ flex: 1 }} onPress={() => send({ type: "ADD_REPS", amount: 10 })} />
            <Button label="−1" variant="ghost" style={{ flex: 1 }} onPress={() => send({ type: "SET_REPS", reps: Math.max(0, snapshot.context.reps - 1) })} />
          </Row>
          <Stepper
            label="Target"
            value={snapshot.context.target ?? 0}
            onChange={(target) => send({ type: "SET_TARGET", target: target || null })}
            min={0}
            max={500}
            step={10}
          />
        </Box>
      )}
    </Screen>
  );
}

/* ── Tabata ───────────────────────────────────────────────────────────────── */

function TabataFlow() {
  const { store } = useBook();
  const [snapshot, send] = useMachine(tabataMachine);
  const context = snapshot.context;
  const active = snapshot.matches("work") || snapshot.matches("rest");
  const paused = snapshot.matches("paused");

  useEffect(() => {
    if (!active && !paused) return;
    if (paused) return;
    const id = setInterval(() => send({ type: "TICK", seconds: 1 }), 1000);
    return () => clearInterval(id);
  }, [active, paused, send]);

  const finish = () => {
    store.logSession({
      kind: "conditioning",
      date: store.today,
      durationMin: Math.max(1, Math.round((context.elapsedSec || 0) / 60)),
      note: `Tabata ${context.rounds}×${context.workSeconds}/${context.restSeconds}`,
      moveIds: [],
      detail: {
        type: "tabata",
        rounds: context.rounds,
        workSeconds: context.workSeconds,
        restSeconds: context.restSeconds,
        bodyCheck: context.bodyCheck,
      },
    });
    send({ type: "ABORT" });
    router.back();
  };

  return (
    <Screen
      footer={
        snapshot.matches("ready") ? (
          <Button full size="lg" label="Start protocol" onPress={() => send({ type: "START" })} />
        ) : snapshot.matches("complete") ? (
          <Button full size="lg" label="Save to the book" onPress={finish} />
        ) : (
          <Row gap="2">
            <Button
              label={paused ? "Resume" : "Pause"}
              variant="secondary"
              style={{ flex: 1 }}
              onPress={() => send({ type: paused ? "RESUME" : "PAUSE" })}
            />
            <Button label="Stop" style={{ flex: 1 }} onPress={finish} />
          </Row>
        )
      }
    >
      <Header title="Tabata" subtitle="Interval protocol with a body-check snapshot." />
      <Gutter size="4" />

      {snapshot.matches("ready") ? (
        <Box gap="2">
          <Stepper
            label="Rounds"
            value={context.rounds}
            onChange={(rounds) => send({ type: "START", config: { rounds } })}
            min={1}
            max={20}
          />
          <Stepper
            label="Work"
            value={context.workSeconds}
            onChange={(workSeconds) => send({ type: "START", config: { workSeconds } })}
            min={5}
            max={120}
            step={5}
            suffix="s"
          />
          <Stepper
            label="Rest"
            value={context.restSeconds}
            onChange={(restSeconds) => send({ type: "START", config: { restSeconds } })}
            min={5}
            max={120}
            step={5}
            suffix="s"
          />
          <Gutter size="2" />
          <Label>BODY CHECK</Label>
          <Row gap="2" wrap>
            {[2, 4, 6, 8, 10].map((score) => (
              <Chip
                key={score}
                label={`${score}/10`}
                active={context.bodyCheck === score}
                onPress={() => send({ type: "START", bodyCheck: score })}
              />
            ))}
          </Row>
          <Muted>Snapshot only. The protocol never blocks on it.</Muted>
        </Box>
      ) : snapshot.matches("complete") ? (
        <Surface p="5" gap="3">
          <Badge label="complete" tone="accent" />
          <Heading>Protocol done</Heading>
          <Muted>
            {context.rounds} rounds · {context.workSeconds}s work / {context.restSeconds}s rest
            {context.bodyCheck ? ` · body check ${context.bodyCheck}/10` : ""}
          </Muted>
        </Surface>
      ) : (
        <Box gap="4">
          <Surface p="5" gap="3" style={{ alignItems: "center" }}>
            <Badge label={snapshot.matches("work") || (paused && context.phase === "work") ? "WORK" : "REST"} tone="accent" />
            <Text variant="numeric">{formatClock(context.remaining)}</Text>
            <Muted>round {context.round} of {context.rounds}</Muted>
            <Meter value={(context.remaining / Math.max(1, context.phase === "work" ? context.workSeconds : context.restSeconds)) * 100} />
          </Surface>
          <Row gap="2">
            <Button label="Skip phase" variant="secondary" style={{ flex: 1 }} onPress={() => send({ type: "SKIP_PHASE" })} />
          </Row>
        </Box>
      )}
    </Screen>
  );
}

/* ── Spar ─────────────────────────────────────────────────────────────────── */

function SparFlow() {
  const { book, store } = useBook();
  const [snapshot, send] = useMachine(sparMachine);
  const context = snapshot.context;
  const active = snapshot.matches("round") || snapshot.matches("break");
  const paused = snapshot.matches("paused");
  const partners = book.people.filter((person) => person.role !== "rival");

  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => send({ type: "TICK", seconds: 1 }), 1000);
    return () => clearInterval(id);
  }, [active, send]);

  const finish = () => {
    store.logSession({
      kind: book.people.length > 0 ? "battle" : "training",
      date: store.today,
      durationMin: Math.max(1, Math.round(context.elapsedSec / 60)),
      note: `Spar ${context.totalRounds} rounds`,
      moveIds: [],
      detail: {
        type: "spar",
        mode: context.mode,
        roundSeconds: context.roundSeconds,
        rounds: context.totalRounds,
        partnerId: context.partnerId,
      },
    });
    router.back();
  };

  return (
    <Screen
      footer={
        snapshot.matches("setup") ? (
          <Button
            full
            size="lg"
            label="Start spar"
            onPress={() =>
              send({
                type: "START",
                mode: context.mode,
                partnerId: context.partnerId,
                roundSeconds: context.roundSeconds,
                rounds: context.totalRounds,
              })
            }
          />
        ) : snapshot.matches("review") ? (
          <Button full size="lg" label="Save spar" onPress={finish} />
        ) : (
          <Row gap="2">
            <Button
              label={paused ? "Resume" : "Pause"}
              variant="secondary"
              style={{ flex: 1 }}
              onPress={() => send({ type: paused ? "RESUME" : "PAUSE" })}
            />
            <Button label="End" style={{ flex: 1 }} onPress={() => send({ type: "END" })} />
          </Row>
        )
      }
    >
      <Header title="Spar" subtitle="Round-based practice, solo or with a mate." />
      <Gutter size="4" />

      {snapshot.matches("setup") ? (
        <Box gap="2">
          <Label>MODE</Label>
          <Row gap="2">
            <Chip
              label="Solo"
              active={context.mode === "solo"}
              onPress={() => send({ type: "END" })}
            />
            <Chip label="1v1" active={context.mode === "duo"} onPress={() => send({ type: "END" })} />
          </Row>
          <Muted>Configuration applies when you start. Picking a partner makes it a 1v1 log.</Muted>
          <Gutter size="2" />
          <Stepper
            label="Round length"
            value={context.roundSeconds}
            onChange={(roundSeconds) => send({ type: "START", mode: context.mode, roundSeconds })}
            min={30}
            max={300}
            step={15}
            suffix="s"
          />
          <Stepper
            label="Rounds"
            value={context.totalRounds}
            onChange={(rounds) => send({ type: "START", mode: context.mode, rounds })}
            min={1}
            max={10}
          />
          <Gutter size="2" />
          <Label>PARTNER</Label>
          <Row gap="2" wrap>
            {partners.map((person) => (
              <Chip
                key={person.id}
                label={person.name}
                active={context.partnerId === person.id}
                onPress={() => send({ type: "START", mode: "duo", partnerId: person.id })}
              />
            ))}
            {partners.length === 0 ? <Muted>Add sparring mates under Battle → Breakers.</Muted> : null}
          </Row>
        </Box>
      ) : snapshot.matches("review") ? (
        <Surface p="5" gap="3">
          <Badge label="review" tone="accent" />
          <Heading>{context.totalRounds} rounds done</Heading>
          <Muted>{formatClock(context.elapsedSec)} on the floor · {context.mode === "duo" ? "1v1" : "solo"}</Muted>
        </Surface>
      ) : (
        <Box gap="4">
          <Surface p="5" gap="3" style={{ alignItems: "center" }}>
            <Badge label={snapshot.matches("break") ? "BREAK" : "ROUND"} tone="accent" />
            <Text variant="numeric">{formatClock(context.remaining)}</Text>
            <Muted>round {context.round} of {context.totalRounds}</Muted>
            <Meter value={(context.remaining / Math.max(1, context.roundSeconds)) * 100} />
          </Surface>
          <Button label="Next" variant="secondary" onPress={() => send({ type: "NEXT" })} />
        </Box>
      )}
    </Screen>
  );
}

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${minutes}:${`${seconds}`.padStart(2, "0")}`;
}
