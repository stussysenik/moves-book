import {
  decayState,
  drillMachine,
  isISODate,
  sessionLogMachine,
  sparMachine,
  stageFor,
  tabataMachine,
  type SessionKind,
} from "@movesbook/core";
import {
  Badge,
  Box,
  Button,
  Chip,
  ConfirmDialog,
  Divider,
  EmptyState,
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
  RADIUS,
  Row,
  Screen,
  SectionHeader,
  Stepper,
  Surface,
  Text,
  Title,
  space,
  useTheme,
} from "@movesbook/design";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import { dismiss } from "../../src/lib/navigation";
import { useMachine } from "../../src/lib/useMachine";
import { useTicker } from "../../src/lib/useTicker";
import { useBook } from "../../src/providers/AppProvider";

type RouteKind = "training" | "battle" | "conditioning" | "rest" | "drill" | "tabata" | "spar";

const SESSION_KINDS: { id: SessionKind; label: string }[] = [
  { id: "training", label: "Training" },
  { id: "battle", label: "Battle" },
  { id: "conditioning", label: "Conditioning" },
  { id: "rest", label: "Rest" },
];

export default function LogScreen() {
  const { kind: rawKind, moveId, date, target } = useLocalSearchParams<{
    kind: string;
    moveId?: string;
    date?: string;
    target?: string;
  }>();
  const kind = (rawKind ?? "training") as RouteKind;
  const initialDate = date && isISODate(date) ? date : null;
  const initialTarget = target ? Number.parseInt(target, 10) : null;
  const repTarget =
    initialTarget !== null && Number.isFinite(initialTarget) && initialTarget > 0
      ? initialTarget
      : null;

  if (kind === "drill") return <DrillFlow initialMoveId={moveId ?? null} initialTarget={repTarget} />;
  if (kind === "tabata") return <TabataFlow />;
  if (kind === "spar") return <SparFlow />;
  return <SessionFlow initialKind={kind} initialDate={initialDate} />;
}

function Header({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <Box gap="1">
      <Row justify="space-between" align="center" style={{ minHeight: 44 }}>
        <Title>{title}</Title>
        <IconButton icon="close" label="Close" onPress={() => dismiss()} />
      </Row>
      {subtitle ? <Muted>{subtitle}</Muted> : null}
    </Box>
  );
}

/* ── Session form ─────────────────────────────────────────────────────────── */

function SessionFlow({ initialKind, initialDate }: { initialKind: SessionKind; initialDate: string | null }) {
  const { book, store } = useBook();
  const [snapshot, send] = useMachine(sessionLogMachine);
  const draft = snapshot.context.draft;
  const moves = book.moves.filter((move) => !move.archived);
  const logging = useRef(false);
  const saving = snapshot.matches("saving");
  const failed = snapshot.matches("error");
  const date = initialDate && initialDate <= store.today ? initialDate : store.today;
  const loggingToday = date === store.today;

  useEffect(() => {
    if (snapshot.matches("closed")) {
      send({ type: "OPEN", date, today: store.today });
      send({ type: "CHOOSE", kind: initialKind });
    }
    // Runs once for the route's initial kind.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!saving || logging.current) return;
    logging.current = true;
    try {
      store.logSession({
        kind: draft.kind,
        date: draft.date || date,
        durationMin: draft.durationMin,
        note: draft.note,
        moveIds: draft.moveIds,
        detail: { type: "plain" },
      });
      send({ type: "LOGGED" });
    } catch (error) {
      logging.current = false;
      send({
        type: "FAILED",
        message: error instanceof Error ? error.message : "Could not save the session.",
      });
    }
  }, [saving, draft, store, send]);

  useEffect(() => {
    if (snapshot.matches("saved")) dismiss();
  }, [snapshot]);

  return (
    <Screen
      footer={
        <Button
          full
          size="lg"
          label={saving ? "Saving…" : failed ? "Try again" : "Save session"}
          loading={saving}
          disabled={saving || (!snapshot.matches("details") && !failed)}
          onPress={() => {
            logging.current = false;
            send({ type: "SUBMIT" });
          }}
        />
      }
    >
      <Header
        title={loggingToday ? "Log today" : "Log this day"}
        subtitle={
          loggingToday
            ? "A rest day is still a log. Recovery counts the same as work."
            : `${date} · Recovery counts the same as work.`
        }
      />
      <Gutter size="4" />

      <Row gap="2" wrap>
        {SESSION_KINDS.map((option) => (
          <Chip
            key={option.id}
            label={option.label}
            active={draft.kind === option.id}
            onPress={() => send({ type: "CHOOSE", kind: option.id })}
          />
        ))}
      </Row>

      <Gutter size="4" />
      {draft.kind === "rest" ? (
        <Surface p="4" gap="2">
          <Row gap="2" align="center">
            <Icon name="moon" size={16} tone="textMuted" />
            <Text variant="body">No moves, no reps.</Text>
          </Row>
          <Muted>One line in the book so the week tells the truth.</Muted>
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
      <SectionHeader title="Moves touched" />
      <Gutter size="2" />
      {draft.kind === "rest" ? (
        <Muted>None on a rest day.</Muted>
      ) : moves.length === 0 ? (
        <EmptyState
          icon="layers"
          title="No moves yet"
          description="Add a move first and it will appear here."
          action={<Button label="Add a move" variant="secondary" onPress={() => router.push("/move/new")} />}
        />
      ) : (
        <Box gap="1">
          {moves.map((move) => {
            const picked = draft.moveIds.includes(move.id);
            return (
              <ListRow
                key={move.id}
                title={move.name}
                detail={stageFor(decayState(move, store.today).effective)}
                onPress={() => send({ type: "TOGGLE_MOVE", moveId: move.id })}
                trailing={
                  <Row gap="2" align="center">
                    {picked ? <Icon name="check" size={16} tone="accent" /> : null}
                    <Badge label={picked ? "Included" : "Add"} tone={picked ? "accent" : "neutral"} />
                  </Row>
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

      {failed ? (
        <>
          <Gutter size="3" />
          <Text variant="bodySm" color="danger">
            {snapshot.context.error ?? "Could not save the session."}
          </Text>
        </>
      ) : null}

      <Gutter size="5" />
      <Row gap="2" wrap>
        <Button label="Drill" variant="secondary" size="sm" onPress={() => router.replace("/log/drill")} />
        <Button label="Tabata" variant="secondary" size="sm" onPress={() => router.replace("/log/tabata")} />
        <Button label="Spar" variant="secondary" size="sm" onPress={() => router.replace("/log/spar")} />
      </Row>
      <Gutter size="4" />
      <Divider />
      <Gutter size="2" />
      <Muted>Logged sessions lift every move they touch.</Muted>
    </Screen>
  );
}

/* ── Drill ────────────────────────────────────────────────────────────────── */

function DrillFlow({ initialMoveId, initialTarget }: { initialMoveId: string | null; initialTarget: number | null }) {
  const { book, store } = useBook();
  const { colors } = useTheme();
  const [snapshot, send] = useMachine(drillMachine);
  const [moveId, setMoveId] = useState<string | null>(initialMoveId);
  const moves = book.moves.filter((move) => !move.archived);
  const move = moves.find((candidate) => candidate.id === moveId) ?? null;
  const running = snapshot.matches("running");
  const paused = snapshot.matches("paused");
  const reps = snapshot.context.reps;
  const finished = useRef(false);

  useTicker(running, (seconds) => send({ type: "TICK", seconds }));

  // Grind passes ?target=100 so the run starts with a rep goal; the stepper
  // owns it from there. Runs once.
  const targetSent = useRef(false);
  useEffect(() => {
    if (targetSent.current || initialTarget === null) return;
    targetSent.current = true;
    send({ type: "SET_TARGET", target: initialTarget });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!snapshot.matches("finished") || finished.current) return;
    const drilled = moves.find((candidate) => candidate.id === snapshot.context.moveId);
    if (!drilled) return;
    finished.current = true;
    store.logSession({
      kind: "training",
      date: store.today,
      durationMin: Math.max(1, Math.round(snapshot.context.elapsedSec / 60)),
      note: `Drill: ${drilled.name}`,
      moveIds: [drilled.id],
      detail: {
        type: "drill",
        moveId: drilled.id,
        reps: snapshot.context.reps,
        target: snapshot.context.target,
      },
    });
    dismiss();
  }, [snapshot, moves, store]);

  const finish = () => send({ type: "FINISH" });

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
            <Button
              label="Save drill"
              style={{ flex: 1 }}
              disabled={reps === 0}
              onPress={finish}
            />
          </Row>
        )
      }
    >
      <Header title="Drill" subtitle="The clock runs only while you do." />
      <Gutter size="4" />

      {snapshot.matches("idle") ? (
        moves.length === 0 ? (
          <EmptyState
            icon="target"
            title="No move to drill"
            description="A drill belongs to one move. Add it first."
            action={<Button label="Add a move" onPress={() => router.push("/move/new")} />}
          />
        ) : (
          <Box gap="2">
            <SectionHeader title="Pick one move" />
            <Gutter size="1" />
            {moves.map((candidate) => (
              <ListRow
                key={candidate.id}
                title={candidate.name}
                detail={stageFor(decayState(candidate, store.today).effective)}
                selected={moveId === candidate.id}
                onPress={() => setMoveId(candidate.id)}
                trailing={moveId === candidate.id ? <Badge label="Selected" tone="accent" /> : null}
              />
            ))}
            <Gutter size="3" />
            <Stepper
              label="Rep target (optional)"
              value={snapshot.context.target ?? 0}
              onChange={(target) => send({ type: "SET_TARGET", target: target || null })}
              min={0}
              max={500}
              step={10}
            />
          </Box>
        )
      ) : (
        <Box gap="4">
          <Surface p="5" gap="3" style={{ alignItems: "center" }}>
            <Label>{move?.name ?? "Drill"}</Label>
            <Text variant="numeric">{reps}</Text>
            <Muted>{formatClock(snapshot.context.elapsedSec)} elapsed</Muted>
            {snapshot.context.target ? (
              <>
                <Meter
                  value={Math.min(100, (reps / snapshot.context.target) * 100)}
                  tone={reps >= snapshot.context.target ? "success" : "accent"}
                />
                <Muted>
                  {Math.max(0, snapshot.context.target - reps)} to target
                </Muted>
              </>
            ) : null}
          </Surface>
          <Pressable
            onPress={() => send({ type: "ADD_REPS", amount: 1 })}
            accessibilityLabel="Add one rep"
          >
            <View
              style={{
                minHeight: space("16") + space("8"),
                borderRadius: RADIUS["2xl"],
                borderWidth: 1,
                borderColor: colors.borderControl,
                backgroundColor: colors.surfaceRaised,
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
              }}
            >
              <Icon name="add" size={28} tone="accent" />
              <Text variant="label" color="textMuted">
                Tap for one rep
              </Text>
            </View>
          </Pressable>
          <Row gap="2">
            <Button label="+5" variant="secondary" style={{ flex: 1 }} onPress={() => send({ type: "ADD_REPS", amount: 5 })} />
            <Button label="+10" variant="secondary" style={{ flex: 1 }} onPress={() => send({ type: "ADD_REPS", amount: 10 })} />
            <Button
              label="−1"
              variant="subtle"
              style={{ flex: 1 }}
              onPress={() => send({ type: "SET_REPS", reps: Math.max(0, reps - 1) })}
            />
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
  const [confirmStop, setConfirmStop] = useState(false);
  const context = snapshot.context;
  const active = snapshot.matches("work") || snapshot.matches("rest");
  const paused = snapshot.matches("paused");
  const saved = useRef(false);

  useTicker(active, (seconds) => send({ type: "TICK", seconds }));

  const save = () => {
    if (saved.current) return;
    saved.current = true;
    store.logSession({
      kind: "conditioning",
      date: store.today,
      durationMin: Math.max(1, Math.round(context.elapsedSec / 60)),
      note: `Tabata ${context.rounds} × ${context.workSeconds}/${context.restSeconds}`,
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
    dismiss();
  };

  const toggleBodyCheck = (score: number) => {
    send({ type: "SET_BODY_CHECK", bodyCheck: context.bodyCheck === score ? null : score });
  };

  return (
    <>
      <Screen
        footer={
          snapshot.matches("ready") ? (
            <Button full size="lg" label="Start protocol" onPress={() => send({ type: "START" })} />
          ) : snapshot.matches("complete") ? (
            <Button full size="lg" label="Save to the book" onPress={save} />
          ) : (
            <Row gap="2">
              <Button
                label={paused ? "Resume" : "Pause"}
                variant="secondary"
                style={{ flex: 1 }}
                onPress={() => send({ type: paused ? "RESUME" : "PAUSE" })}
              />
              <Button label="Stop" style={{ flex: 1 }} onPress={() => setConfirmStop(true)} />
            </Row>
          )
        }
      >
        <Header title="Tabata" subtitle="Intervals with an optional body check before you start." />
        <Gutter size="4" />

        {snapshot.matches("ready") ? (
          <Box gap="3">
            <Stepper
              label="Rounds"
              value={context.rounds}
              onChange={(rounds) => send({ type: "CONFIGURE", config: { rounds } })}
              min={1}
              max={20}
            />
            <Stepper
              label="Work"
              value={context.workSeconds}
              onChange={(workSeconds) => send({ type: "CONFIGURE", config: { workSeconds } })}
              min={5}
              max={120}
              step={5}
              suffix="s"
            />
            <Stepper
              label="Rest"
              value={context.restSeconds}
              onChange={(restSeconds) => send({ type: "CONFIGURE", config: { restSeconds } })}
              min={5}
              max={120}
              step={5}
              suffix="s"
            />
            <Gutter size="2" />
            <Label>Body check</Label>
            <Row gap="2" wrap>
              {[2, 4, 6, 8, 10].map((score) => (
                <Chip
                  key={score}
                  label={`${score}/10`}
                  active={context.bodyCheck === score}
                  onPress={() => toggleBodyCheck(score)}
                />
              ))}
            </Row>
            <Muted>Optional snapshot. The protocol never waits for it.</Muted>
          </Box>
        ) : snapshot.matches("complete") ? (
          <Surface p="5" gap="3">
            <Badge label="Complete" tone="success" />
            <Heading>Protocol done</Heading>
            <Muted>
              {context.rounds} rounds · {context.workSeconds}s work / {context.restSeconds}s rest
              {context.bodyCheck ? ` · body check ${context.bodyCheck}/10` : ""}
            </Muted>
          </Surface>
        ) : (
          <Box gap="4">
            <Surface p="5" gap="3" style={{ alignItems: "center" }}>
              <Badge
                label={snapshot.matches("work") || (paused && context.phase === "work") ? "Work" : "Rest"}
                tone="accent"
              />
              <Text variant="numeric">{formatClock(context.remaining)}</Text>
              <Muted>
                Round {context.round} of {context.rounds}
              </Muted>
              <Meter
                value={
                  (context.remaining /
                    Math.max(1, context.phase === "work" ? context.workSeconds : context.restSeconds)) *
                  100
                }
              />
            </Surface>
            <Button label="Skip phase" variant="secondary" onPress={() => send({ type: "SKIP_PHASE" })} />
          </Box>
        )}
      </Screen>

      <ConfirmDialog
        open={confirmStop}
        onClose={() => setConfirmStop(false)}
        title="Stop this protocol?"
        body="Nothing is saved when you stop early. The body check stays out of the book."
        confirmLabel="Stop"
        onConfirm={() => {
          setConfirmStop(false);
          send({ type: "ABORT" });
          dismiss();
        }}
      />
    </>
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
  const saved = useRef(false);

  useTicker(active, (seconds) => send({ type: "TICK", seconds }));

  const save = () => {
    if (saved.current) return;
    saved.current = true;
    store.logSession({
      kind: context.mode === "duo" ? "battle" : "training",
      date: store.today,
      durationMin: Math.max(1, Math.round(context.elapsedSec / 60)),
      note: `Spar: ${context.totalRounds} rounds`,
      moveIds: [],
      detail: {
        type: "spar",
        mode: context.mode,
        roundSeconds: context.roundSeconds,
        rounds: context.totalRounds,
        partnerId: context.partnerId,
      },
    });
    dismiss();
  };

  const duoMissingPartner = context.mode === "duo" && !context.partnerId;
  const pickPartner = (personId: string) => {
    if (context.partnerId === personId) {
      send({ type: "CONFIGURE", config: { mode: "solo", partnerId: null } });
      return;
    }
    send({ type: "CONFIGURE", config: { mode: "duo", partnerId: personId } });
  };

  return (
    <Screen
      footer={
        snapshot.matches("setup") ? (
          <Button
            full
            size="lg"
            label="Start spar"
            disabled={duoMissingPartner}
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
          <Button full size="lg" label="Save spar" onPress={save} />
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
        <Box gap="3">
          <Label>Mode</Label>
          <Row gap="2">
            <Chip
              label="Solo"
              active={context.mode === "solo"}
              onPress={() => send({ type: "CONFIGURE", config: { mode: "solo", partnerId: null } })}
            />
            <Chip
              label="1v1"
              active={context.mode === "duo"}
              onPress={() => send({ type: "CONFIGURE", config: { mode: "duo" } })}
            />
          </Row>
          <Muted>
            {duoMissingPartner
              ? "Choose a partner below, or switch to solo."
              : "Picking a partner makes the log a 1v1."}
          </Muted>
          <Stepper
            label="Round length"
            value={context.roundSeconds}
            onChange={(roundSeconds) => send({ type: "CONFIGURE", config: { roundSeconds } })}
            min={30}
            max={300}
            step={15}
            suffix="s"
          />
          <Stepper
            label="Rounds"
            value={context.totalRounds}
            onChange={(totalRounds) => send({ type: "CONFIGURE", config: { totalRounds } })}
            min={1}
            max={10}
          />
          <Gutter size="2" />
          <Label>Partner</Label>
          <Row gap="2" wrap>
            {partners.map((person) => (
              <Chip
                key={person.id}
                label={person.name}
                active={context.partnerId === person.id}
                onPress={() => pickPartner(person.id)}
              />
            ))}
            {partners.length === 0 ? (
              <Muted>No one saved yet. Add training partners under Battle → People.</Muted>
            ) : null}
          </Row>
        </Box>
      ) : snapshot.matches("review") ? (
        <Surface p="5" gap="3">
          <Badge label="Review" tone="accent" />
          <Heading>
            {context.totalRounds} {context.totalRounds === 1 ? "round" : "rounds"} done
          </Heading>
          <Muted>
            {formatClock(context.elapsedSec)} on the floor ·{" "}
            {context.mode === "duo" ? "1v1" : "solo"}
          </Muted>
        </Surface>
      ) : (
        <Box gap="4">
          <Surface p="5" gap="3" style={{ alignItems: "center" }}>
            <Badge label={snapshot.matches("break") ? "Break" : "Round"} tone="accent" />
            <Text variant="numeric">{formatClock(context.remaining)}</Text>
            <Muted>
              Round {context.round} of {context.totalRounds}
            </Muted>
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
