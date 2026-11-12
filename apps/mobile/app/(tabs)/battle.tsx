import {
  analyseRound,
  createId,
  daysBetween,
  isISODate,
  decayState,
  ROLE_HINT,
  ROLE_LABEL,
  ROUND_ROLES,
  stageFor,
  battlePlanMachine,
  freestyleMachine,
  type Move,
  type RoundRole,
} from "@movesbook/core";
import {
  Badge,
  Box,
  Body,
  Button,
  Chip,
  ConfirmDialog,
  Divider,
  EmptyState,
  EntryCard,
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
  Segmented,
  Sheet,
  Stat,
  Surface,
  Switch,
  Text,
  Title,
  useTheme,
  space,
} from "@movesbook/design";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { Share, View } from "react-native";
import { AppBar } from "../../src/components/AppBar";
import { plural } from "../../src/lib/copy";
import { useMachine } from "../../src/lib/useMachine";
import { useTicker } from "../../src/lib/useTicker";
import { useBook } from "../../src/providers/AppProvider";

type BattleTab = "plan" | "prep" | "freestyle" | "breakers";

export default function BattleScreen() {
  const { book, store } = useBook();
  const { colors } = useTheme();
  const params = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState<BattleTab>(() => asBattleTab(params.tab));

  useEffect(() => {
    if (params.tab) setTab(asBattleTab(params.tab));
  }, [params.tab]);

  return (
    <Screen bottomInset={false}>
      <AppBar />
      <Gutter size="3" />
      <Segmented
        value={tab}
        onChange={setTab}
        scrollable
        options={[
          { value: "plan", label: "Plan" },
          { value: "prep", label: "Prep" },
          { value: "freestyle", label: "Freestyle" },
          { value: "breakers", label: "Breakers" },
        ]}
      />
      <Gutter size="4" />

      {tab === "plan" ? <PlanPanel /> : null}
      {tab === "prep" ? <PrepPanel /> : null}
      {tab === "freestyle" ? <FreestylePanel /> : null}
      {tab === "breakers" ? <BreakersPanel /> : null}
    </Screen>
  );
}

function PlanPanel() {
  const { book, store } = useBook();
  const [snapshot, send] = useMachine(battlePlanMachine);
  const [roundOpen, setRoundOpen] = useState(false);
  const [itemSheet, setItemSheet] = useState<{ entryId: string } | null>(null);
  const [confirmRound, setConfirmRound] = useState<string | null>(null);
  const writing = useRef(false);
  const saving = snapshot.matches("saving");
  const failed = snapshot.matches("error");
  const plan = book.plans[0];
  const moves = useMemo(() => book.moves.filter((move) => !move.archived), [book.moves]);
  const moveById = useMemo(() => new Map(moves.map((move) => [move.id, move])), [moves]);
  const rounds = snapshot.context.rounds;
  const entryCount = useMemo(
    () => rounds.reduce((total, round) => total + round.entries.length, 0),
    [rounds],
  );
  const activeRound = rounds.find((round) => round.id === snapshot.context.activeRoundId) ?? null;

  // Hooks stay above the empty state: hydration turns an empty book into a plan.
  useEffect(() => {
    if (plan) {
      send({ type: "LOAD", planId: plan.id, planName: plan.name, rounds: plan.rounds });
    }
    // Re-hydrate only when the stored plan changes identity, not on every render.
  }, [plan?.id, send]);

  useEffect(() => {
    if (!plan || !saving || writing.current) return;
    writing.current = true;
    try {
      store.savePlan({
        id: plan.id,
        name: snapshot.context.planName,
        rounds: snapshot.context.rounds,
        updatedAt: new Date().toISOString(),
      });
      send({ type: "SAVED" });
    } catch (error) {
      writing.current = false;
      send({
        type: "FAILED",
        message: error instanceof Error ? error.message : "Could not save the plan.",
      });
    }
  }, [plan, saving, snapshot.context.planName, snapshot.context.rounds, store, send]);

  const openRound = (roundId: string) => {
    send({ type: "OPEN_ROUND", roundId });
    setRoundOpen(true);
  };

  const shareRound = (round: NonNullable<typeof activeRound>) => {
    const lines = [round.name];
    round.entries.forEach((entry, index) => {
      const names = entry.items
        .map((item) => moveById.get(item.moveId)?.name ?? "A removed move")
        .join(", ");
      lines.push(`Entry ${index + 1}: ${names || "empty"}`);
    });
    // navigator.share where available; a dismissed or missing share surface is fine.
    Share.share({ message: lines.join("\n") }).catch(() => undefined);
  };

  if (!plan) {
    return (
      <EmptyState
        icon="calendar"
        title="Get ready for a battle"
        description="Add a battle you're going to. MovesBook plans your training up to the day."
        action={
          <Button
            full
            label="New plan"
            icon="add"
            onPress={() => {
              const seeded = ["Prelims", "Top 32", "Top 16"].map((name) => ({
                id: createId(),
                name,
                entries: [],
              }));
              store.savePlan({ id: createId(), name: "Top 32", rounds: seeded, updatedAt: new Date().toISOString() });
            }}
          />
        }
      />
    );
  }

  return (
    <>
      <Row justify="space-between" align="flex-end">
        <Box gap="1">
          <Label>Battle plan</Label>
          <Title>{plan.name}</Title>
        </Box>
        <Row gap="4">
          <Box align="center" gap="1">
            <Text variant="title">{rounds.length}</Text>
            <Text variant="micro" color="textFaint">
              Rounds
            </Text>
          </Box>
          <Box align="center" gap="1">
            <Text variant="title">{entryCount}</Text>
            <Text variant="micro" color="textFaint">
              Entries
            </Text>
          </Box>
        </Row>
      </Row>
      <Gutter size="3" />
      <Muted>
        Build your battle strategy round by round. The arc is read from your moves, never stored.
      </Muted>

      <Gutter size="4" />
      {/* No battle-view engine exists; the control is present, honest and disabled. */}
      <Row justify="space-between" align="center" gap="3">
        <Row gap="2" align="center" flex={1}>
          <Icon name="eye" size={18} tone="textMuted" />
          <Box gap="1">
            <Text variant="label">Battle view</Text>
            <Muted>Not built yet. The rounds stay as they are.</Muted>
          </Box>
        </Row>
        <Switch label="Battle view" value={false} onChange={() => undefined} disabled />
      </Row>

      <Gutter size="4" />
      <EntryCard
        rail="danger"
        icon="trophy"
        iconTone="danger"
        title="Simulate competition"
        description="Run your planned rounds like a real battle."
        badge="Not built yet"
      />

      <Gutter size="4" />
      <Box gap="2">
        {rounds.map((round, index) => (
          <Surface
            key={round.id}
            rail={ROUND_RAILS[index % ROUND_RAILS.length]}
            p="4"
            gap="2"
            onPress={() => openRound(round.id)}
          >
            <Row justify="space-between" align="center">
              <Row gap="3" align="center" flex={1}>
                <Icon name="next" size={16} tone="textFaint" />
                <Text variant="subheading" weight="700" numberOfLines={1}>
                  {round.name}
                </Text>
              </Row>
              <Row gap="1" align="center">
                <IconButton
                  icon="edit"
                  size="sm"
                  label={`Edit ${round.name}`}
                  onPress={() => openRound(round.id)}
                />
                <IconButton
                  icon="close"
                  size="sm"
                  label={`Remove ${round.name}`}
                  onPress={() => setConfirmRound(round.id)}
                />
              </Row>
            </Row>
          </Surface>
        ))}
      </Box>

      <Gutter size="4" />
      <Row gap="2">
        <Button
          label="Add round"
          variant="secondary"
          icon="add"
          style={{ flex: 1 }}
          onPress={() => send({ type: "ADD_ROUND", name: `Round ${rounds.length + 1}` })}
        />
        <Button
          label={saving ? "Saving…" : failed ? "Try again" : "Save plan"}
          style={{ flex: 1 }}
          disabled={saving}
          onPress={() => {
            writing.current = false;
            send({ type: "SAVE" });
          }}
        />
      </Row>
      {failed ? (
        <>
          <Gutter size="2" />
          <Text variant="bodySm" color="danger" accessibilityLiveRegion="polite">
            {snapshot.context.error ?? "Could not save the plan."}
          </Text>
        </>
      ) : null}

      <Sheet
        open={roundOpen}
        onClose={() => setRoundOpen(false)}
        title={activeRound?.name ?? "Round"}
        footer={
          <Button
            full
            size="lg"
            label={saving ? "Saving…" : failed ? "Try again" : "Save round"}
            loading={saving}
            disabled={saving}
            onPress={() => {
              writing.current = false;
              send({ type: "SAVE" });
            }}
          />
        }
      >
        {activeRound ? (
          <Box gap="3">
            <Row gap="2" align="flex-end">
              <Box flex={1}>
                <Field
                  label="Round name"
                  value={activeRound.name}
                  onChangeText={(name) =>
                    send({ type: "RENAME_ROUND", roundId: activeRound.id, name })
                  }
                  returnKeyType="done"
                />
              </Box>
              <IconButton icon="share" label="Share round" onPress={() => shareRound(activeRound)} />
            </Row>
            <Muted>An entry is one turn on the floor. Build it from your own moves.</Muted>
            {activeRound.entries.map((entry, index) => {
              const arc = analyseRound(entry.items);
              return (
                <Surface key={entry.id} p="3" gap="2">
                  <Row justify="space-between" align="center">
                    <Row gap="2" align="center">
                      <Text variant="label" color="textFaint">
                        {`0${index + 1}`.slice(-2)}
                      </Text>
                      <Text variant="label">Entry {index + 1}</Text>
                      <Badge
                        label={arc.feedback.label}
                        tone={arc.feedback.tone === "warn" ? "warning" : "neutral"}
                      />
                    </Row>
                    <IconButton
                      icon="close"
                      size="sm"
                      label={`Remove entry ${index + 1}`}
                      onPress={() =>
                        send({ type: "REMOVE_ENTRY", roundId: activeRound.id, entryId: entry.id })
                      }
                    />
                  </Row>
                  {entry.items.length === 0 ? (
                    <Muted>Empty — add moves from your library.</Muted>
                  ) : (
                    entry.items.map((item) => {
                      const move = moveById.get(item.moveId);
                      return (
                        <Row key={item.id} justify="space-between" align="center">
                          <Box flex={1} gap="1">
                            <Body>{move?.name ?? "Removed move"}</Body>
                            <Muted>{ROLE_HINT[item.role]}</Muted>
                          </Box>
                          <Row gap="2" align="center">
                            <Badge label={ROLE_LABEL[item.role]} tone="accent" />
                            <IconButton
                              icon="close"
                              size="sm"
                              label={`Remove ${move?.name ?? "move"}`}
                              onPress={() =>
                                send({
                                  type: "REMOVE_ITEM",
                                  roundId: activeRound.id,
                                  entryId: entry.id,
                                  itemId: item.id,
                                })
                              }
                            />
                          </Row>
                        </Row>
                      );
                    })
                  )}
                  <Row gap="2">
                    <Button
                      label="Add move"
                      size="sm"
                      variant="secondary"
                      icon="add"
                      style={{ flex: 1 }}
                      onPress={() => setItemSheet({ entryId: entry.id })}
                    />
                  </Row>
                </Surface>
              );
            })}
            <Button
              label="Add entry"
              variant="secondary"
              icon="add"
              full
              onPress={() => send({ type: "ADD_ENTRY", roundId: activeRound.id })}
            />
            {rounds.length > 1 ? (
              <Button
                label="Remove round"
                variant="subtle"
                full
                onPress={() => setConfirmRound(activeRound.id)}
              />
            ) : null}
          </Box>
        ) : null}
      </Sheet>

      <Sheet open={itemSheet !== null} onClose={() => setItemSheet(null)} title="Add to entry">
        <MovePickerWithRole
          onPick={(moveId, role) => {
            if (!activeRound || !itemSheet) return;
            send({ type: "ADD_ITEM", roundId: activeRound.id, entryId: itemSheet.entryId, moveId, role });
            setItemSheet(null);
          }}
        />
      </Sheet>

      <ConfirmDialog
        open={confirmRound !== null}
        onClose={() => setConfirmRound(null)}
        title="Remove this round?"
        body="The moves stay in your vocabulary. The round and its entries are removed from the plan."
        confirmLabel="Remove round"
        onConfirm={() => {
          if (confirmRound) send({ type: "REMOVE_ROUND", roundId: confirmRound });
          setConfirmRound(null);
          setRoundOpen(false);
        }}
      />
    </>
  );
}

const ROUND_RAILS = ["accent", "danger", "success", "warning", "textMuted"] as const;

function MovePickerWithRole({ onPick }: { onPick: (moveId: string, role: RoundRole) => void }) {
  const { book, store } = useBook();
  const [role, setRole] = useState<RoundRole>("flow");
  const moves = useMemo(() => book.moves.filter((move) => !move.archived), [book.moves]);

  return (
    <Box gap="3">
      <Row gap="2" wrap>
        {ROUND_ROLES.map((option) => (
          <Chip key={option} label={ROLE_LABEL[option]} active={role === option} onPress={() => setRole(option)} />
        ))}
      </Row>
      <Muted>{ROLE_HINT[role]}</Muted>
      <Box gap="2">
        {moves.map((move) => (
          <ListRow
            key={move.id}
            title={move.name}
            detail={stageFor(decayState(move, store.today).effective)}
            onPress={() => onPick(move.id, role)}
          />
        ))}
      </Box>
    </Box>
  );
}

function PrepPanel() {
  const { book, store } = useBook();
  const todayIso = store.today;
  const [sheet, setSheet] = useState(false);
  const [name, setName] = useState("");
  const [date, setDate] = useState(todayIso);
  const [location, setLocation] = useState("");
  const [confirmBattle, setConfirmBattle] = useState<string | null>(null);
  const upcoming = useMemo(
    () => [...book.battles].sort((a, b) => a.date.localeCompare(b.date)),
    [book.battles],
  );
  const dateValid = isISODate(date.trim());

  return (
    <>
      <Muted>Dates you are dancing, and how many days are left.</Muted>
      <Gutter size="4" />
      {upcoming.length === 0 ? (
        <EmptyState
          icon="calendar"
          title="Get ready for a battle"
          description="Add a battle you're going to. MovesBook plans your training up to the day."
          action={<Button full label="Add battle" icon="add" onPress={() => setSheet(true)} />}
        />
      ) : (
        <Box gap="3">
          {upcoming.map((battle) => {
            const days = daysBetween(todayIso, battle.date);
            return (
              <Surface key={battle.id} rail="warning" p="4" gap="2">
                <Row justify="space-between" align="center">
                  <Box gap="1">
                    <Text variant="subheading" weight="700">{battle.name}</Text>
                    <Muted>{battle.date}{battle.location ? ` · ${battle.location}` : ""}</Muted>
                  </Box>
                  <Row gap="2" align="center">
                    <Box align="flex-end">
                      <Text variant="title">{days >= 0 ? days : "—"}</Text>
                      <Text variant="micro" color="textFaint">{days >= 0 ? "days left" : "passed"}</Text>
                    </Box>
                    <IconButton
                      icon="delete"
                      label="Remove battle"
                      size="sm"
                      onPress={() => setConfirmBattle(battle.id)}
                    />
                  </Row>
                </Row>
                <Divider />
                {battle.tasks.map((task) => (
                  <Row key={task.id} justify="space-between" align="center">
                    <Body>{task.label}</Body>
                    <Muted>{task.date.slice(5)}</Muted>
                  </Row>
                ))}
              </Surface>
            );
          })}
          <Button label="Add battle" variant="secondary" icon="add" onPress={() => setSheet(true)} />
        </Box>
      )}

      <Sheet
        open={sheet}
        onClose={() => setSheet(false)}
        title="New battle"
        footer={
          <Button
            full
            label="Add battle"
            disabled={!name.trim() || !dateValid}
            onPress={() => {
              store.addBattle(name, date.trim(), location.trim());
              setName("");
              setLocation("");
              setSheet(false);
            }}
          />
        }
      >
        <Field label="Name" placeholder="Autumn Jam" value={name} onChangeText={setName} autoFocus />
        <Field
          label="Date"
          placeholder="YYYY-MM-DD"
          value={date}
          onChangeText={setDate}
          error={dateValid ? null : "Use a real date, YYYY-MM-DD."}
          keyboardType="numbers-and-punctuation"
        />
        <Field label="Location" placeholder="Rotterdam" value={location} onChangeText={setLocation} />
      </Sheet>

      <ConfirmDialog
        open={confirmBattle !== null}
        onClose={() => setConfirmBattle(null)}
        title="Remove this battle?"
        body="Only the date disappears. Your training history and plans stay in the book."
        confirmLabel="Remove"
        onConfirm={() => {
          if (confirmBattle) store.removeBattle(confirmBattle);
          setConfirmBattle(null);
        }}
      />
    </>
  );
}

function FreestylePanel() {
  const { book, store } = useBook();
  const { colors } = useTheme();
  const [snapshot, send] = useMachine(freestyleMachine);
  const [pickOpen, setPickOpen] = useState(false);
  const moves = useMemo(() => book.moves.filter((move) => !move.archived), [book.moves]);
  const moveById = useMemo(() => new Map(moves.map((move) => [move.id, move])), [moves]);
  const running = snapshot.matches("running") || snapshot.matches("trusted");
  const live = running || snapshot.matches("paused");
  const logged = useRef(false);
  const hidden =
    snapshot.matches("trusted") ||
    (snapshot.matches("paused") && snapshot.context.trustMode && !snapshot.context.revealed);

  useTicker(running, (seconds) => send({ type: "TICK", seconds }));

  const prepared = useMemo(
    () =>
      snapshot.context.moveIds
        .map((id) => moveById.get(id))
        .filter((move): move is Move => Boolean(move)),
    [snapshot.context.moveIds, moveById],
  );

  return (
    <>
      <Muted>Prepare a list, then dance it with or without the list in sight.</Muted>
      <Gutter size="3" />
      <EntryCard
        rail="danger"
        icon="video"
        iconTone="danger"
        title="Replay Cam"
        description="Watch yourself dance a few seconds late, like a mirror with a delay."
        badge="Not built yet"
      />
      <Gutter size="3" />
      {snapshot.matches("closed") ? (
        <EmptyState
          icon="target"
          title="Build your freestyle list"
          description={
            moves.length === 0
              ? "The moves you want to use in your next freestyle. Add a move first."
              : "Choose from the moves you own. Trust mode can hide the list once the round starts."
          }
          action={
            moves.length === 0 ? (
              <Button full label="Add move" icon="add" onPress={() => router.push("/move/new")} />
            ) : (
              <Button
                full
                label="Start a list"
                icon="add"
                onPress={() => {
                  logged.current = false;
                  send({ type: "OPEN", trustMode: book.settings.trustModeDefault, moveIds: [] });
                }}
              />
            )
          }
        />
      ) : null}

      {snapshot.matches("building") || snapshot.matches("armed") ? (
        <Box gap="3">
          <Row justify="space-between" align="center">
            <Heading>{plural(prepared.length, "move")}</Heading>
            <Button label="Add" size="sm" icon="add" onPress={() => setPickOpen(true)} />
          </Row>
          <Box gap="2">
            {prepared.map((move) => (
              <ListRow
                key={move!.id}
                title={move!.name}
                detail={stageFor(decayState(move!, store.today).effective)}
                onPress={() => send({ type: "REMOVE_MOVE", moveId: move!.id })}
                trailing={<Icon name="close" size={14} tone="textFaint" />}
              />
            ))}
          </Box>
          <Row justify="space-between" align="center" p="3" radius="md" border>
            <Box gap="1" flex={1}>
              <Body>Trust mode</Body>
              <Muted>Hide the list. Dance from the body; reveal only if you must.</Muted>
            </Box>
            <Switch
              label="Trust mode"
              value={snapshot.context.trustMode}
              onChange={(trustMode) => send({ type: "SET_TRUST", trustMode })}
            />
          </Row>
          <Button
            label={snapshot.matches("armed") ? "Start round" : "Arm round"}
            disabled={prepared.length === 0}
            onPress={() => {
              if (snapshot.matches("armed")) send({ type: "START_ROUND" });
              else send({ type: "ARM" });
            }}
          />
        </Box>
      ) : null}

      {live ? (
        <Box gap="4">
          <Surface p="4" gap="3">
            <Row justify="space-between" align="center">
              <Badge label={hidden ? "Trust mode" : "List visible"} tone={hidden ? "accent" : "neutral"} />
              <Text variant="numeric">{formatClock(snapshot.context.remaining)}</Text>
            </Row>
            <Meter value={(snapshot.context.remaining / Math.max(1, snapshot.context.roundSeconds)) * 100} />
            {hidden ? (
              <Box gap="2" align="center">
                <Muted>Your list is hidden on purpose.</Muted>
                <Button label="Reveal list" variant="secondary" size="sm" onPress={() => send({ type: "REVEAL" })} />
              </Box>
            ) : (
              <Box gap="2">
                {prepared.map((move) => {
                  const used = snapshot.context.usedMoveIds.includes(move.id);
                  return (
                    <Row key={move.id} justify="space-between" align="center">
                      <Body color={used ? "textFaint" : "text"}>{move.name}</Body>
                      <Pressable
                        onPress={() => send({ type: "MARK_USED", moveId: move.id })}
                        accessibilityLabel={`Mark ${move.name} used`}
                      >
                        <View style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}>
                          <View
                            style={{
                              width: 24,
                              height: 24,
                              borderRadius: 7,
                              borderWidth: 1,
                              borderColor: used ? colors.accent : colors.borderControl,
                              backgroundColor: used ? colors.accent : "transparent",
                              alignItems: "center",
                              justifyContent: "center",
                            }}
                          >
                            {used ? <Icon name="check" size={12} tone="accentText" /> : null}
                          </View>
                        </View>
                      </Pressable>
                    </Row>
                  );
                })}
              </Box>
            )}
          </Surface>
          <Row gap="2">
            <Button
              label={snapshot.matches("paused") ? "Resume" : "Pause"}
              variant="secondary"
              style={{ flex: 1 }}
              onPress={() => send({ type: snapshot.matches("paused") ? "RESUME" : "PAUSE" })}
            />
            <Button label="End round" style={{ flex: 1 }} onPress={() => send({ type: "END" })} />
          </Row>
        </Box>
      ) : null}

      {snapshot.matches("review") ? (
        <Box gap="3">
          <Heading>Round review</Heading>
          <Surface p="4" gap="2">
            <Stat label="Used" value={`${snapshot.context.usedMoveIds.length}/${prepared.length}`} />
            <Divider />
            <Muted>
              {prepared
                .filter((move) => !snapshot.context.usedMoveIds.includes(move.id))
                .map((move) => move.name)
                .join(", ") || "You used everything you prepared."}
            </Muted>
          </Surface>
          <Button
            label="Log freestyle"
            onPress={() => {
              if (logged.current) return;
              logged.current = true;
              store.logSession({
                kind: "training",
                date: store.today,
                durationMin: Math.max(1, Math.round(snapshot.context.elapsedSec / 60)),
                note: "Freestyle round",
                moveIds: snapshot.context.usedMoveIds,
                detail: {
                  type: "plain",
                  felt: null,
                  location: null,
                  event: null,
                  sessionName: null,
                  restType: null,
                  sleepHours: null,
                  sleepQuality: null,
                  sore: null,
                },
              });
              send({ type: "CLOSE" });
            }}
          />
        </Box>
      ) : null}

      <Sheet open={pickOpen} onClose={() => setPickOpen(false)} title="Add moves">
        <Box gap="2">
          {moves.length === 0 ? <Muted>Your vocabulary is empty.</Muted> : null}
          {moves.map((move) => (
            <ListRow
              key={move.id}
              title={move.name}
              detail={stageFor(decayState(move, store.today).effective)}
              onPress={() => send({ type: "ADD_MOVE", moveId: move.id })}
              trailing={snapshot.context.moveIds.includes(move.id) ? <Badge label="In list" tone="accent" /> : null}
            />
          ))}
        </Box>
      </Sheet>
    </>
  );
}

function BreakersPanel() {
  const { book, store } = useBook();
  const { colors } = useTheme();
  const [sheet, setSheet] = useState(false);
  const [name, setName] = useState("");
  const [role, setRole] = useState<"rival" | "sparring" | "crew">("rival");
  const [confirmPerson, setConfirmPerson] = useState<string | null>(null);

  const groups: { role: "rival" | "sparring" | "crew"; title: string; hint: string }[] = [
    {
      role: "rival",
      title: "Rivals",
      hint: "Dancers you'd like to face in the cypher. Plan how you'd answer them.",
    },
    { role: "sparring", title: "Sparring mates", hint: "The people you train and spar with." },
    { role: "crew", title: "Crew mates", hint: "The people you roll with and represent." },
  ];

  const openAdd = (target: "rival" | "sparring" | "crew") => {
    setRole(target);
    setSheet(true);
  };

  return (
    <>
      <Muted>Track your rivals, sparring mates, and crew.</Muted>
      <Gutter size="3" />
      <EntryCard
        rail="danger"
        icon="battle"
        iconTone="danger"
        title="Start spar"
        description="Spar rounds to a beat"
        onPress={() => router.push("/log/spar")}
      />

      {groups.map((group) => {
        const people = book.people.filter((person) => person.role === group.role);
        return (
          <View key={group.role}>
            <Gutter size="6" />
            <Text variant="subheading" weight="700">
              {group.title}
            </Text>
            {people.length > 0 ? (
              <>
                <Gutter size="2" />
                <Box gap="2">
                  {people.map((person) => (
                    <Surface key={person.id} p="4" gap="1">
                      <Row justify="space-between" align="center">
                        <Text variant="subheading" weight="700">
                          {person.name}
                        </Text>
                        <IconButton
                          icon="delete"
                          label={`Remove ${person.name}`}
                          size="sm"
                          onPress={() => setConfirmPerson(person.id)}
                        />
                      </Row>
                      <Muted>{person.note || group.hint}</Muted>
                    </Surface>
                  ))}
                </Box>
              </>
            ) : null}
            <Gutter size="3" />
            <Row gap="4" align="center">
              <Pressable
                onPress={() => openAdd(group.role)}
                accessibilityLabel={`Add ${group.title}`}
                style={{ alignItems: "center", gap: space("1") }}
              >
                <View
                  style={{
                    width: 64,
                    height: 64,
                    borderRadius: RADIUS.pill,
                    borderWidth: 1.5,
                    borderStyle: "dashed",
                    borderColor: colors.danger,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Icon name="add" size={26} tone="danger" />
                </View>
                <Text variant="micro" color="danger" weight="700">
                  Add
                </Text>
              </Pressable>
              <Box flex={1}>
                <Muted>{group.hint}</Muted>
              </Box>
            </Row>
          </View>
        );
      })}

      <Gutter size="6" />
      <Sheet
        open={sheet}
        onClose={() => setSheet(false)}
        title="Add person"
        footer={
          <Button
            full
            label="Add"
            disabled={!name.trim()}
            onPress={() => {
              store.addPerson(name, role);
              setName("");
              setSheet(false);
            }}
          />
        }
      >
        <Field label="Name" placeholder="Mika" value={name} onChangeText={setName} autoFocus />
        <Row gap="2" wrap>
          {(["rival", "sparring", "crew"] as const).map((option) => (
            <Chip
              key={option}
              label={option === "rival" ? "Rival" : option === "sparring" ? "Sparring mate" : "Crew mate"}
              active={role === option}
              onPress={() => setRole(option)}
            />
          ))}
        </Row>
      </Sheet>

      <ConfirmDialog
        open={confirmPerson !== null}
        onClose={() => setConfirmPerson(null)}
        title="Remove this person?"
        body="Only the contact disappears. Sessions and sparring logs keep their history."
        confirmLabel="Remove"
        onConfirm={() => {
          if (confirmPerson) store.removePerson(confirmPerson);
          setConfirmPerson(null);
        }}
      />
    </>
  );
}

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${minutes}:${`${seconds}`.padStart(2, "0")}`;
}

function asBattleTab(value: string | undefined): BattleTab {
  // `people` was the tab name before the reference rename; keep old links working.
  if (value === "people") return "breakers";
  return value === "prep" || value === "freestyle" || value === "breakers" ? value : "plan";
}
