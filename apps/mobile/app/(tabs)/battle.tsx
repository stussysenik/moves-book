import {
  analyseRound,
  buildSearchIndex,
  createId,
  daysBetween,
  decayState,
  planReadiness,
  ROLE_HINT,
  ROLE_LABEL,
  ROUND_ROLES,
  stageFor,
  battlePlanMachine,
  freestyleMachine,
  type BattlePlan,
  type RoundRole,
} from "@movesbook/core";
import {
  Badge,
  Box,
  Body,
  Button,
  Chip,
  Divider,
  EmptyState,
  Field,
  Gutter,
  Heading,
  Icon,
  Label,
  ListRow,
  Meter,
  Muted,
  Pressable,
  Row,
  Screen,
  SectionHeader,
  Segmented,
  Sheet,
  Stat,
  Surface,
  Switch,
  Text,
  useTheme,
} from "@movesbook/design";
import { router } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { View } from "react-native";
import { AppBar } from "../../src/components/AppBar";
import { useMachine } from "../../src/lib/useMachine";
import { useBook } from "../../src/providers/AppProvider";

type BattleTab = "plan" | "prep" | "freestyle" | "breakers";

export default function BattleScreen() {
  const { book, store } = useBook();
  const { colors } = useTheme();
  const [tab, setTab] = useState<BattleTab>("plan");
  const todayIso = store.today;
  const activeMoves = book.moves.filter((move) => !move.archived);

  return (
    <Screen>
      <AppBar />
      <Gutter size="3" />
      <Segmented
        value={tab}
        onChange={setTab}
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
  const { colors } = useTheme();
  const todayIso = store.today;
  const [snapshot, send] = useMachine(battlePlanMachine);
  const [roundOpen, setRoundOpen] = useState(false);
  const [itemSheet, setItemSheet] = useState<{ entryId: string } | null>(null);
  const plan = book.plans[0];
  const moves = book.moves.filter((move) => !move.archived);

  useEffect(() => {
    if (plan) {
      send({ type: "LOAD", planId: plan.id, planName: plan.name, rounds: plan.rounds });
    }
    // Re-hydrate only when the stored plan changes identity, not on every render.
  }, [plan?.id, send]);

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

  const rounds = snapshot.context.rounds;
  const readiness = planReadiness(rounds, moves, todayIso);
  const activeRound = rounds.find((round) => round.id === snapshot.context.activeRoundId) ?? null;

  return (
    <>
      <Row justify="space-between" align="flex-end">
        <Box gap="1">
          <Label>BATTLE PLAN</Label>
          <Heading>{plan.name}</Heading>
        </Box>
        <Row gap="3">
          <Box align="center">
            <Text variant="title">{rounds.length}</Text>
            <Text variant="micro" color="textFaint">ROUNDS</Text>
          </Box>
          <Box align="center">
            <Text variant="title">{readiness.entries}</Text>
            <Text variant="micro" color="textFaint">ENTRIES</Text>
          </Box>
        </Row>
      </Row>
      <Gutter size="3" />
      <Muted>
        Build your battle strategy round by round. The arc is derived from your moves — never stored.
      </Muted>

      <Gutter size="4" />
      <Surface rail="accent" p="4" gap="1" onPress={() => router.push("/log/spar")}>
        <Row justify="space-between" align="center">
          <Text variant="subheading" weight="700">Simulate competition</Text>
          <Icon name="trophy" size={18} tone="accent" />
        </Row>
        <Muted>Run your planned rounds like a real battle, with the clock against you.</Muted>
      </Surface>

      <Gutter size="3" />
      <Surface p="4" gap="3">
        <Row justify="space-between">
          <Label>STRENGTH</Label>
          <Muted>{Math.round(readiness.strength)} avg level</Muted>
        </Row>
        <Meter value={readiness.strength} />
        <Row justify="space-between">
          <Muted>{readiness.emptyRounds} empty rounds</Muted>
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
                  <Muted>{round.entries.length} entries</Muted>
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
      <Button
        label="Add round"
        variant="secondary"
        icon="add"
        onPress={() => send({ type: "ADD_ROUND", name: `Round ${rounds.length + 1}` })}
      />
      <Gutter size="2" />
      <Button
        label={snapshot.matches("saving") ? "Saving…" : "Save plan"}
        loading={snapshot.matches("saving")}
        onPress={() => {
          send({ type: "SAVE" });
          store.savePlan({
            id: plan.id,
            name: snapshot.context.planName,
            rounds: snapshot.context.rounds,
            updatedAt: new Date().toISOString(),
          });
          send({ type: "SAVED" });
        }}
      />

      <Sheet open={roundOpen} onClose={() => setRoundOpen(false)} title={activeRound?.name ?? "Round"}>
        {activeRound ? (
          <Box gap="3">
            <Muted>An entry is one turn on the floor. Build it from your own moves.</Muted>
            {activeRound.entries.map((entry, index) => {
              const arc = analyseRound(entry.items);
              return (
                <Surface key={entry.id} p="3" gap="2">
                  <Row justify="space-between" align="center">
                    <Label>ENTRY {index + 1}</Label>
                    <Badge label={arc.feedback.label} tone={arc.feedback.tone === "warn" ? "warning" : "neutral"} />
                  </Row>
                  {entry.items.map((item) => {
                    const move = moves.find((candidate) => candidate.id === item.moveId);
                    return (
                      <Row key={item.id} justify="space-between" align="center">
                        <Box flex={1} gap="1">
                          <Body>{move?.name ?? "Removed move"}</Body>
                          <Muted>{ROLE_HINT[item.role]}</Muted>
                        </Box>
                        <Row gap="2" align="center">
                          <Badge label={ROLE_LABEL[item.role]} tone="accent" />
                          <Pressable
                            onPress={() =>
                              send({
                                type: "REMOVE_ITEM",
                                roundId: activeRound.id,
                                entryId: entry.id,
                                itemId: item.id,
                              })
                            }
                            accessibilityLabel={`Remove ${move?.name ?? "move"}`}
                          >
                            <Icon name="close" size={14} tone="textFaint" />
                          </Pressable>
                        </Row>
                      </Row>
                    );
                  })}
                  <Button
                    label="Add move"
                    size="sm"
                    variant="secondary"
                    icon="add"
                    onPress={() => setItemSheet({ entryId: entry.id })}
                  />
                </Surface>
              );
            })}
            <Button
              label="Add entry"
              variant="secondary"
              icon="add"
              onPress={() => send({ type: "ADD_ENTRY", roundId: activeRound.id })}
            />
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
    </>
  );
}

function MovePickerWithRole({ onPick }: { onPick: (moveId: string, role: RoundRole) => void }) {
  const { book } = useBook();
  const [role, setRole] = useState<RoundRole>("flow");
  const moves = book.moves.filter((move) => !move.archived);

  return (
    <Box gap="3">
      <Row gap="2" wrap>
        {ROUND_ROLES.map((option) => (
          <Chip key={option} label={ROLE_LABEL[option]} active={role === option} onPress={() => setRole(option)} />
        ))}
      </Row>
      <Muted>{ROLE_HINT[role]}</Muted>
      <Box gap="2">
        {moves.slice(0, 14).map((move) => (
          <ListRow
            key={move.id}
            title={move.name}
            detail={stageFor(decayState(move, book.profile.startedAt).effective)}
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
  const upcoming = [...book.battles].sort((a, b) => a.date.localeCompare(b.date));

  return (
    <>
      <Muted>Track upcoming battles, prepare your game plan, and review past performances.</Muted>
      <Gutter size="4" />
      {upcoming.length === 0 ? (
        <EmptyState
          icon="calendar"
          title="No battle on the horizon"
          description="Add the next date you're dancing. The countdown is honest: it counts trainings, not days."
          action={<Button label="New plan" icon="add" onPress={() => setSheet(true)} />}
        />
      ) : (
        <Box gap="3">
          {upcoming.map((battle) => {
            const days = daysBetween(todayIso, battle.date);
            const trainings = Math.max(0, Math.round((days * 4) / 7));
            return (
              <Surface key={battle.id} rail="warning" p="4" gap="2">
                <Row justify="space-between" align="center">
                  <Box gap="1">
                    <Text variant="subheading" weight="700">{battle.name}</Text>
                    <Muted>{battle.date}{battle.location ? ` · ${battle.location}` : ""}</Muted>
                  </Box>
                  <Box align="flex-end">
                    <Text variant="title">{days >= 0 ? days : "—"}</Text>
                    <Text variant="micro" color="textFaint">{days >= 0 ? "DAYS LEFT" : "PASSED"}</Text>
                  </Box>
                </Row>
                <Divider />
                <Muted>{trainings} trainings left if you hold four a week. Plan them, don't hope.</Muted>
                {battle.tasks.map((task) => (
                  <Row key={task.id} justify="space-between" align="center">
                    <Body>{task.label}</Body>
                    <Muted>{task.date.slice(5)}</Muted>
                  </Row>
                ))}
              </Surface>
            );
          })}
          <Button label="New plan" variant="secondary" icon="add" onPress={() => setSheet(true)} />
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
            disabled={!name.trim()}
            onPress={() => {
              store.addBattle(name, date, location);
              setName("");
              setLocation("");
              setSheet(false);
            }}
          />
        }
      >
        <Field label="Name" placeholder="Autumn Jam" value={name} onChangeText={setName} />
        <Field label="Date" placeholder="YYYY-MM-DD" value={date} onChangeText={setDate} />
        <Field label="Location" placeholder="Rotterdam" value={location} onChangeText={setLocation} />
      </Sheet>
    </>
  );
}

function FreestylePanel() {
  const { book, store } = useBook();
  const { colors } = useTheme();
  const [snapshot, send] = useMachine(freestyleMachine);
  const [pickOpen, setPickOpen] = useState(false);
  const moves = book.moves.filter((move) => !move.archived);
  const running = snapshot.matches("running") || snapshot.matches("trusted");
  const hidden = snapshot.matches("trusted");

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => send({ type: "TICK", seconds: 1 }), 1000);
    return () => clearInterval(id);
  }, [running, send]);

  const prepared = snapshot.context.moveIds
    .map((id) => moves.find((move) => move.id === id))
    .filter(Boolean);

  return (
    <>
      <Muted>Build freestyle lists from your move vocabulary.</Muted>
      <Gutter size="3" />
      <Surface rail="accent" p="4" gap="1">
        <Row justify="space-between" align="center">
          <Text variant="subheading" weight="700">Replay cam</Text>
          <Icon name="video" size={18} tone="accent" />
        </Row>
        <Muted>Watch yourself dance a few seconds late, like a mirror with a delay.</Muted>
      </Surface>

      <Gutter size="4" />
      {snapshot.matches("closed") ? (
        <EmptyState
          icon="target"
          title="Build your freestyle list"
          description="The moves you want to use in your next freestyle. Add a move first."
          action={<Button label="Add move" icon="add" onPress={() => send({ type: "OPEN", trustMode: book.settings.trustModeDefault, moveIds: [] })} />}
        />
      ) : null}

      {snapshot.matches("building") || snapshot.matches("armed") ? (
        <Box gap="3">
          <Row justify="space-between" align="center">
            <Heading>{prepared.length} moves</Heading>
            <Button label="Add" size="sm" icon="add" onPress={() => setPickOpen(true)} />
          </Row>
          <Box gap="2">
            {prepared.map((move) => (
              <ListRow
                key={move!.id}
                title={move!.name}
                detail={stageFor(decayState(move!, book.profile.startedAt).effective)}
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
              onChange={(next) => {
                if (snapshot.context.trustMode !== next) {
                  send({ type: "CLOSE" });
                  send({ type: "OPEN", moveIds: snapshot.context.moveIds, trustMode: next });
                  send({ type: "ARM" });
                }
              }}
            />
          </Row>
          <Button
            label="Arm round"
            disabled={prepared.length === 0}
            onPress={() => {
              send({ type: "ARM" });
              send({ type: "START_ROUND" });
            }}
          />
        </Box>
      ) : null}

      {running ? (
        <Box gap="4">
          <Surface p="4" gap="3">
            <Row justify="space-between" align="center">
              <Badge label={hidden ? "trust mode" : "list visible"} tone={hidden ? "accent" : "neutral"} />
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
                  const used = snapshot.context.usedMoveIds.includes(move!.id);
                  return (
                    <Row key={move!.id} justify="space-between" align="center">
                      <Body color={used ? "textFaint" : "text"}>{move!.name}</Body>
                      <Pressable
                        onPress={() => send({ type: "MARK_USED", moveId: move!.id })}
                        accessibilityLabel={`Mark ${move!.name} used`}
                      >
                        <View
                          style={{
                            width: 24,
                            height: 24,
                            borderRadius: 7,
                            borderWidth: 1,
                            borderColor: used ? colors.accent : colors.border,
                            backgroundColor: used ? colors.accent : "transparent",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          {used ? <Icon name="check" size={12} tone="accentText" /> : null}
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
            <Stat label="USED" value={`${snapshot.context.usedMoveIds.length}/${prepared.length}`} />
            <Divider />
            <Muted>
              {prepared
                .filter((move) => !snapshot.context.usedMoveIds.includes(move!.id))
                .map((move) => move!.name)
                .join(", ") || "You used everything you prepared."}
            </Muted>
          </Surface>
          <Button
            label="Log freestyle"
            onPress={() => {
              store.logSession({
                kind: "training",
                date: store.today,
                durationMin: 2,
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
          {moves.map((move) => (
            <ListRow
              key={move.id}
              title={move.name}
              detail={stageFor(decayState(move, store.today).effective)}
              onPress={() => send({ type: "ADD_MOVE", moveId: move.id })}
              trailing={snapshot.context.moveIds.includes(move.id) ? <Badge label="in list" tone="accent" /> : null}
            />
          ))}
        </Box>
      </Sheet>
    </>
  );
}

function BreakersPanel() {
  const { book, store } = useBook();
  const [sheet, setSheet] = useState(false);
  const [name, setName] = useState("");
  const [role, setRole] = useState<"rival" | "sparring" | "crew">("rival");

  const groups: { role: "rival" | "sparring" | "crew"; title: string; hint: string }[] = [
    { role: "rival", title: "Rivals", hint: "Dancers you'd like to face in the cypher. Plan how you'd answer them." },
    { role: "sparring", title: "Sparring mates", hint: "The people you train and spar with." },
    { role: "crew", title: "Crew mates", hint: "The people you roll with and represent." },
  ];

  return (
    <>
      <Muted>Track your rivals, sparring mates and crew.</Muted>
      <Gutter size="3" />
      <Surface rail="accent" p="4" gap="1" onPress={() => router.push("/log/spar")}>
        <Row justify="space-between" align="center">
          <Text variant="subheading" weight="700">Start spar</Text>
          <Icon name="crosshair" size={18} tone="accent" />
        </Row>
        <Muted>Spar rounds to a beat — solo or with a mate.</Muted>
      </Surface>

      {groups.map((group) => {
        const people = book.people.filter((person) => person.role === group.role);
        return (
          <View key={group.role}>
            <Gutter size="6" />
            <Row justify="space-between" align="center">
              <SectionHeader title={group.title} />
              <Button
                label="Add"
                size="sm"
                variant="ghost"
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
                      <Pressable onPress={() => store.removePerson(person.id)} accessibilityLabel={`Remove ${person.name}`}>
                        <Icon name="close" size={14} tone="textFaint" />
                      </Pressable>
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
        title="Add breaker"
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
        <Row gap="2">
          {(["rival", "sparring", "crew"] as const).map((option) => (
            <Chip key={option} label={option} active={role === option} onPress={() => setRole(option)} />
          ))}
        </Row>
      </Sheet>
    </>
  );
}

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${minutes}:${`${seconds}`.padStart(2, "0")}`;
}
