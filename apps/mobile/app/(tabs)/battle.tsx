import {
  analyseRound,
  createId,
  daysBetween,
  isISODate,
  decayState,
  planReadiness,
  ROLE_HINT,
  ROLE_LABEL,
  ROUND_ROLES,
  stageFor,
  battlePlanMachine,
  freestyleMachine,
  type BattlePlan,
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
  Segmented,
  Sheet,
  Stat,
  Surface,
  Switch,
  Text,
  Title,
  useTheme,
} from "@movesbook/design";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { View } from "react-native";
import { AppBar } from "../../src/components/AppBar";
import { plural } from "../../src/lib/copy";
import { useMachine } from "../../src/lib/useMachine";
import { useTicker } from "../../src/lib/useTicker";
import { useBook } from "../../src/providers/AppProvider";

type BattleTab = "plan" | "prep" | "freestyle" | "people";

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
          { value: "people", label: "People" },
        ]}
      />
      <Gutter size="4" />

      {tab === "plan" ? <PlanPanel /> : null}
      {tab === "prep" ? <PrepPanel /> : null}
      {tab === "freestyle" ? <FreestylePanel /> : null}
      {tab === "people" ? <PeoplePanel /> : null}
    </Screen>
  );
}

function PlanPanel() {
  const { book, store } = useBook();
  const { colors } = useTheme();
  const todayIso = store.today;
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
  const readiness = useMemo(() => planReadiness(rounds, moves, todayIso), [rounds, moves, todayIso]);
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

  if (!plan) {
    return (
      <EmptyState
        icon="calendar"
        title="Get ready for a battle"
        description="Add a battle you're going to. MovesBook plans your training up to the day."
        action={
          <Button
            label="New plan"
            icon="add"
            onPress={() => {
              const rounds = ["Prelims", "Top 32", "Top 16"].map((name) => ({
                id: createId(),
                name,
                entries: [],
              }));
              store.savePlan({ id: createId(), name: "Top 32", rounds, updatedAt: new Date().toISOString() });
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
        <Row gap="3">
          <Box align="center">
            <Text variant="title">{rounds.length}</Text>
            <Text variant="micro" color="textFaint">Rounds</Text>
          </Box>
          <Box align="center">
            <Text variant="title">{readiness.entries}</Text>
            <Text variant="micro" color="textFaint">Entries</Text>
          </Box>
        </Row>
      </Row>
      <Gutter size="3" />
      <Muted>
        Build the battle round by round. The arc is read from your moves, never stored.
      </Muted>

      <Gutter size="4" />
      <Surface rail="accent" p="4" gap="1" onPress={() => router.push("/log/spar")}>
        <Row justify="space-between" align="center">
          <Text variant="subheading" weight="700">Open spar timer</Text>
          <Icon name="trophy" size={18} tone="accent" />
        </Row>
        <Muted>Run timed rounds with a partner or solo. Plan rounds stay in the book.</Muted>
      </Surface>

      <Gutter size="3" />
      <Surface p="4" gap="3">
        <Row justify="space-between">
          <Label>Strength</Label>
          <Muted>{Math.round(readiness.strength)} avg level</Muted>
        </Row>
        <Meter value={readiness.strength} />
        <Row justify="space-between">
          <Muted>{plural(readiness.emptyRounds, "empty round")}</Muted>
          <Muted>{readiness.weakRounds} weak arcs</Muted>
        </Row>
      </Surface>

      <Gutter size="4" />
      <Box gap="2">
        {rounds.map((round, index) => {
          const arc = analyseRound(round.entries[0]?.items ?? []);
          return (
            <Surface key={round.id} p="4" gap="2" onPress={() => {
              send({ type: "OPEN_ROUND", roundId: round.id });
              setRoundOpen(true);
            }}>
              <Row justify="space-between" align="center">
                <Row gap="3" align="center">
                  <Text variant="label" color="textFaint">{`0${index + 1}`.slice(-2)}</Text>
                  <Text variant="subheading" weight="700">{round.name}</Text>
                </Row>
                <Row gap="2" align="center">
                  <Muted>{plural(round.entries.length, "entry", "entries")}</Muted>
                  <Icon name="next" size={16} tone="textFaint" />
                </Row>
              </Row>
              <Row gap="2" align="center">
                <Badge label={arc.feedback.label} tone={arc.feedback.tone === "warn" ? "warning" : "neutral"} />
                <Muted numberOfLines={1}>{arc.feedback.detail}</Muted>
              </Row>
            </Surface>
          );
        })}
      </Box>

      <Gutter size="3" />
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
          <Text variant="bodySm" color="danger">
            {snapshot.context.error ?? "Could not save the plan."}
          </Text>
        </>
      ) : null}

      <Sheet open={roundOpen} onClose={() => setRoundOpen(false)} title={activeRound?.name ?? "Round"}>
        {activeRound ? (
          <Box gap="3">
            <Muted>An entry is one turn on the floor. Build it from your own moves.</Muted>
            {activeRound.entries.map((entry, index) => {
              const arc = analyseRound(entry.items);
              return (
                <Surface key={entry.id} p="3" gap="2">
                  <Row justify="space-between" align="center">
                    <Label>Entry {index + 1}</Label>
                    <Badge label={arc.feedback.label} tone={arc.feedback.tone === "warn" ? "warning" : "neutral"} />
                  </Row>
                  {entry.items.map((item) => {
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
                  })}
                  <Row gap="2">
                    <Button
                      label="Add move"
                      size="sm"
                      variant="secondary"
                      icon="add"
                      style={{ flex: 1 }}
                      onPress={() => setItemSheet({ entryId: entry.id })}
                    />
                    <Button
                      label="Remove entry"
                      size="sm"
                      variant="subtle"
                      onPress={() =>
                        send({
                          type: "REMOVE_ENTRY",
                          roundId: activeRound.id,
                          entryId: entry.id,
                        })
                      }
                    />
                  </Row>
                </Surface>
              );
            })}
            <Button
              label="Add entry"
              variant="secondary"
              icon="add"
              onPress={() => send({ type: "ADD_ENTRY", roundId: activeRound.id })}
            />
            {rounds.length > 1 ? (
              <Button
                label="Remove round"
                variant="subtle"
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
          title="No battle on the horizon"
          description="Add the next date you are dancing. The countdown counts days, not practices."
          action={<Button label="Add battle" icon="add" onPress={() => setSheet(true)} />}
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
      {snapshot.matches("closed") ? (
        <EmptyState
          icon="target"
          title="Build a freestyle list"
          description="Choose from the moves you own. Trust mode can hide the list once the round starts."
          action={
            moves.length === 0 ? (
              <Button label="Add a move" icon="add" onPress={() => router.push("/move/new")} />
            ) : (
              <Button
                label="Start a list"
                icon="add"
                onPress={() =>
                  {
                    logged.current = false;
                    send({ type: "OPEN", trustMode: book.settings.trustModeDefault, moveIds: [] });
                  }
                }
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
                detail: { type: "plain" },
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

function PeoplePanel() {
  const { book, store } = useBook();
  const [sheet, setSheet] = useState(false);
  const [name, setName] = useState("");
  const [role, setRole] = useState<"rival" | "sparring" | "crew">("rival");
  const [confirmPerson, setConfirmPerson] = useState<string | null>(null);

  const groups: { role: "rival" | "sparring" | "crew"; title: string; hint: string }[] = [
    { role: "rival", title: "Rivals", hint: "Dancers you'd like to face in the cypher. Plan how you'd answer them." },
    { role: "sparring", title: "Sparring mates", hint: "The people you train and spar with." },
    { role: "crew", title: "Crew mates", hint: "The people you roll with and represent." },
  ];

  return (
    <>
      <Muted>Rivals, sparring mates and crew.</Muted>
      <Gutter size="3" />
      <Surface rail="accent" p="4" gap="1" onPress={() => router.push("/log/spar")}>
        <Row justify="space-between" align="center">
          <Text variant="subheading" weight="700">Start spar</Text>
          <Icon name="battle" size={18} tone="accent" />
        </Row>
        <Muted>Spar rounds to a beat — solo or with a mate.</Muted>
      </Surface>

      {groups.map((group) => {
        const people = book.people.filter((person) => person.role === group.role);
        return (
          <View key={group.role}>
            <Gutter size="6" />
            <Row justify="space-between" align="center">
              <Text variant="heading">{group.title}</Text>
              <Button
                label="Add"
                size="sm"
                variant="subtle"
                icon="add"
                onPress={() => {
                  setRole(group.role);
                  setSheet(true);
                }}
              />
            </Row>
            <Gutter size="2" />
            {people.length === 0 ? (
              <Surface tone="bg" p="4">
                <Muted>{group.hint}</Muted>
              </Surface>
            ) : (
              <Box gap="2">
                {people.map((person) => (
                  <Surface key={person.id} p="4" gap="1">
                    <Row justify="space-between" align="center">
                      <Text variant="subheading" weight="700">{person.name}</Text>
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
            )}
          </View>
        );
      })}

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
        <Field label="Name" placeholder="Mika" value={name} onChangeText={setName} />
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
  return value === "prep" || value === "freestyle" || value === "people" ? value : "plan";
}
