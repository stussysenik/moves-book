import {
  addDays,
  consistency,
  decayState,
  gapCandidates,
  monthlyReport,
  stageFor,
  weekDays,
  type Book,
  type Move,
} from "@movesbook/core";
import {
  Badge,
  Box,
  Body,
  Button,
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
  SectionHeader,
  Sheet,
  Stat,
  Stepper,
  Surface,
  Text,
  Title,
  useTheme,
} from "@movesbook/design";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { View } from "react-native";
import { AppBar } from "../../src/components/AppBar";
import { plural } from "../../src/lib/copy";
import { useBook } from "../../src/providers/AppProvider";

type HubKey = "sessions" | "milestones" | "notes" | "habits" | "goals" | "injuries" | "history" | "gap" | null;

export default function BookScreen() {
  const { book, store } = useBook();
  const { colors } = useTheme();
  const params = useLocalSearchParams<{ panel?: string }>();
  const todayIso = store.today;
  const [open, setOpen] = useState<HubKey>(() => asHubKey(params.panel));

  useEffect(() => {
    if (params.panel) setOpen(asHubKey(params.panel));
  }, [params.panel]);

  const moves = useMemo(() => book.moves.filter((move) => !move.archived), [book.moves]);
  const report = useMemo(() => monthlyReport(book, todayIso), [book, todayIso]);
  const steady = useMemo(() => consistency(book, todayIso), [book, todayIso]);
  const gap = useMemo(() => gapCandidates(moves, todayIso, 50), [moves, todayIso]);

  return (
    <Screen bottomInset={false}>
      <AppBar />
      <Gutter size="3" />
      <Row justify="space-between" align="flex-end">
        <Box gap="1">
          <Label>The book</Label>
          <Title>{book.profile.displayName || "Your training life"}</Title>
        </Box>
        <Badge label={`v${book.schemaVersion} · Local`} />
      </Row>

      <Gutter size="4" />
      <Surface p="4" gap="3">
        <Row justify="space-between">
          <Stat label="Sessions" value={steady.sessionsLast28} />
          <Stat label="Active days" value={steady.activeDays} />
          <Stat label="Rest days" value={steady.restDays} />
        </Row>
        <Divider />
        <Row justify="space-between" align="center">
          <Muted>{steady.perWeek} sessions per week average</Muted>
          <Pressable
            onPress={() => router.push("/reports")}
            accessibilityLabel="Open reports"
            style={{ minHeight: 44, justifyContent: "center" }}
          >
            <Text variant="label" color="accent">Reports</Text>
          </Pressable>
        </Row>
      </Surface>

      <Gutter size="6" />
      <SectionHeader title="Reflect" />
      <Gutter size="2" />
      <Box gap="2">
        <HubRow
          icon="notes"
          title="Sessions"
          detail={`${plural(book.sessions.length, "session")} logged`}
          onPress={() => setOpen("sessions")}
        />
        <HubRow
          icon="trophy"
          title="Milestones"
          detail="Dated achievements, detected retroactively"
          onPress={() => setOpen("milestones")}
        />
        <HubRow
          icon="target"
          title="My Stance"
          detail={
            book.stances[0]
              ? `Last mapped ${book.stances[0].createdAt.slice(0, 10)}`
              : "Map the five perspectives"
          }
          onPress={() => router.push("/stance")}
        />
        <HubRow
          icon="alert"
          title="Gap"
          detail={gap.length > 0 ? `${plural(gap.length, "move")} in the gap` : "Nothing in the gap"}
          onPress={() => setOpen("gap")}
        />
      </Box>

      <Gutter size="6" />
      <SectionHeader title="Track" />
      <Gutter size="2" />
      <Box gap="2">
        <HubRow icon="file-text" title="Notes" detail={`${book.notes.length} in the stream`} onPress={() => setOpen("notes")} />
        <HubRow icon="activity" title="Habits" detail={`${book.habits.length} tracked`} onPress={() => setOpen("habits")} />
        <HubRow icon="flag" title="Goals" detail={`${book.goals.filter((goal) => goal.progress >= goal.target).length} reached`} onPress={() => setOpen("goals")} />
        <HubRow
          icon="info"
          title="Injuries"
          detail={
            book.injuries.find((injury) => injury.archivedAt === null)?.label ?? "Nothing active"
          }
          onPress={() => setOpen("injuries")}
        />
        <HubRow icon="clock" title="History" detail="Archived injuries and moves" onPress={() => setOpen("history")} />
      </Box>

      <Gutter size="6" />
      <SectionHeader title="The month, in words" />
      <Gutter size="2" />
      <Surface p="4" gap="2">
        <Row justify="space-between" align="center">
          <Text variant="subheading" weight="700">{report.label}</Text>
          <Muted>{plural(report.sessions, "session")}</Muted>
        </Row>
        <Muted>{report.narrative}</Muted>
        <Divider />
        <Row justify="space-between">
          <Muted>{report.newMoves} new moves</Muted>
          <Muted>{report.movesTouched} touched</Muted>
          <Muted>{report.slipping} slipping</Muted>
        </Row>
      </Surface>

      <Gutter size="6" />
      <Box gap="2">
        <HubRow icon="settings" title="Settings" detail="Appearance, data, sync" onPress={() => router.push("/settings")} />
        <HubRow icon="profile" title="Profile" detail="Name, birth date, book" onPress={() => router.push("/profile")} />
      </Box>

      <Gutter size="8" />

      <Sheet open={open === "sessions"} onClose={() => setOpen(null)} title="Sessions">
        <Box gap="2">
          {book.sessions.slice(0, 40).map((session) => (
            <ListRow
              key={session.id}
              title={`${session.kind} · ${session.durationMin}m`}
              detail={session.note || session.date}
              trailing={<Muted>{session.date.slice(5)}</Muted>}
            />
          ))}
          {book.sessions.length === 0 ? <Muted>Nothing logged yet.</Muted> : null}
        </Box>
      </Sheet>

      <Sheet open={open === "milestones"} onClose={() => setOpen(null)} title="Milestones">
        <Milestones book={book} />
      </Sheet>

      <Sheet open={open === "notes"} onClose={() => setOpen(null)} title="Notes">
        <NotePanel />
      </Sheet>

      <Sheet open={open === "habits"} onClose={() => setOpen(null)} title="Habits">
        <HabitPanel />
      </Sheet>

      <Sheet open={open === "goals"} onClose={() => setOpen(null)} title="Goals">
        <GoalPanel />
      </Sheet>

      <Sheet open={open === "injuries"} onClose={() => setOpen(null)} title="Injuries">
        <InjuryPanel />
      </Sheet>

      <Sheet open={open === "gap"} onClose={() => setOpen(null)} title="Gap">
        <Box gap="2">
          {gap.length === 0 ? (
            <Muted>Nothing is waiting for attention. Every move you own was touched recently.</Muted>
          ) : (
            gap.map(({ move, daysSinceTrained, effective, lost }) => (
              <ListRow
                key={move.id}
                title={move.name}
                detail={`${daysSinceTrained}d untouched · ${stageFor(effective)}${lost > 0 ? ` · −${lost} pts` : ""}`}
                onPress={() => router.push(`/move/${move.id}`)}
                trailing={<Muted>{Math.round(effective)}</Muted>}
              />
            ))
          )}
        </Box>
      </Sheet>

      <Sheet open={open === "history"} onClose={() => setOpen(null)} title="History">
        <Box gap="3">
          <Label>Archived injuries</Label>
          {book.injuries.filter((injury) => injury.archivedAt !== null).map((injury) => (
            <ListRow
              key={injury.id}
              title={injury.label}
              detail={`Archived ${injury.archivedAt}`}
              onPress={() => store.restoreInjury(injury.id)}
              trailing={<Text variant="bodySm" color="accent">Restore</Text>}
            />
          ))}
          <Divider />
          <Label>Archived moves</Label>
          {book.moves.filter((move) => move.archived).map((move) => (
            <ListRow key={move.id} title={move.name} detail="Archived" onPress={() => router.push(`/move/${move.id}`)} />
          ))}
          <Muted>Open an archived move to restore it.</Muted>
        </Box>
      </Sheet>
      <View style={{ height: 1, backgroundColor: colors.bg }} />
    </Screen>
  );
}

function HubRow({
  icon,
  title,
  detail,
  onPress,
}: {
  icon: React.ComponentProps<typeof Icon>["name"];
  title: string;
  detail: string;
  onPress: () => void;
}) {
  return (
    <Surface p="3" gap="0" onPress={onPress}>
      <Row align="center" gap="3">
        <View style={{ width: 34, height: 34, alignItems: "center", justifyContent: "center" }}>
          <Icon name={icon} size={18} tone="textMuted" />
        </View>
        <Box flex={1} gap="1">
          <Text variant="subheading" weight="600">{title}</Text>
          <Muted numberOfLines={2}>{detail}</Muted>
        </Box>
        <Icon name="next" size={16} tone="textFaint" />
      </Row>
    </Surface>
  );
}

function Milestones({ book }: { book: Book }) {
  const { store } = useBook();
  const totalReps = book.moves.reduce((sum, move) => sum + move.totalReps, 0);
  const owned = book.moves.filter((move) => decayState(move, store.today).stored >= 90);
  const creations = book.moves.filter((move) => move.origin === "creation");
  const hundredDate = useMemo(() => {
    let sum = 0;
    const logs = [...book.moveLogs].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    for (const log of logs) {
      sum += log.reps;
      if (sum >= 100) return log.date;
    }
    return null;
  }, [book.moveLogs]);
  const items = [
    {
      label: "First move entered",
      detail: book.moves.length > 0 ? book.moves[book.moves.length - 1]?.name : "—",
      date: book.moves.length > 0 ? book.moves[book.moves.length - 1]?.createdAt.slice(0, 10) : null,
    },
    {
      label: "100 reps logged",
      detail: `${totalReps} total reps in the book`,
      date: hundredDate,
    },
    {
      label: "First move owned",
      detail: owned[0]?.name ?? "Not yet — and that's honest",
      date: owned.length > 0 ? owned[0]?.lastTrainedAt : null,
    },
    {
      label: "First creation",
      detail: creations[0]?.name ?? "Nothing of yours yet",
      date: creations.length > 0 ? creations[0]?.createdAt.slice(0, 10) : null,
    },
    {
      label: "Stance mapped",
      detail: book.stances.length > 0 ? `${book.stances.length} checks` : "Not mapped",
      date: book.stances[0]?.createdAt.slice(0, 10) ?? null,
    },
  ];

  return (
    <Box gap="2">
      <Muted>No cheerleading. Only what actually happened, dated to the day it happened.</Muted>
      {items.map((item) => (
        <Surface key={item.label} p="3" gap="1">
          <Row justify="space-between" align="center">
            <Text variant="subheading" weight="600">{item.label}</Text>
            <Badge label={item.date ? "reached" : "open"} tone={item.date ? "accent" : "neutral"} />
          </Row>
          <Muted>{item.detail}</Muted>
        </Surface>
      ))}
    </Box>
  );
}

function NotePanel() {
  const { book, store } = useBook();
  const [body, setBody] = useState("");
  return (
    <Box gap="3">
      <Field label="New note" placeholder="What did you notice?" value={body} onChangeText={setBody} />
      <Button
        label="Add note"
        disabled={!body.trim()}
        onPress={() => {
          store.addNote(body);
          setBody("");
        }}
      />
      {book.notes.map((note) => (
        <Surface key={note.id} p="3" gap="2">
          <Row justify="space-between" align="center">
            <Row gap="2" align="center">
              <Muted>{note.date}</Muted>
              {note.pinned ? <Badge label="Pinned" tone="accent" /> : null}
            </Row>
            <Row gap="1" align="center">
              <Button
                label={note.pinned ? "Unpin" : "Pin"}
                size="sm"
                variant="ghost"
                onPress={() => store.toggleNotePin(note.id)}
              />
              <DeleteButton
                label="Delete note"
                title="Delete this note?"
                body="The note is removed from the book. This cannot be undone."
                onConfirm={() => store.removeNote(note.id)}
              />
            </Row>
          </Row>
          <Body>{note.body}</Body>
        </Surface>
      ))}
      {book.notes.length === 0 ? <Muted>Nothing written yet.</Muted> : null}
    </Box>
  );
}

function HabitPanel() {
  const { book, store } = useBook();
  const [name, setName] = useState("");
  const [perWeek, setPerWeek] = useState(4);
  const week = weekDays(store.today);
  return (
    <Box gap="3">
      <Field label="New habit" placeholder="Mobility 10 min" value={name} onChangeText={setName} />
      <Stepper
        label="Times per week"
        value={perWeek}
        onChange={setPerWeek}
        min={1}
        max={14}
      />
      <Button
        label="Add habit"
        disabled={!name.trim()}
        onPress={() => {
          store.addHabit(name, perWeek);
          setName("");
        }}
      />
      {book.habits.map((habit) => {
        const done = habit.checkins.includes(store.today);
        const thisWeek = habit.checkins.filter((date) => week.includes(date)).length;
        return (
          <Surface key={habit.id} p="3" gap="2">
            <Row justify="space-between" align="center">
              <Body>{habit.name}</Body>
              <Row gap="1" align="center">
                <Button
                  label={done ? "Done today" : "Check in"}
                  size="sm"
                  variant={done ? "secondary" : "primary"}
                  onPress={() => store.toggleHabit(habit.id, store.today)}
                />
                <DeleteButton
                  label="Delete habit"
                  title="Delete this habit?"
                  body="Its check-ins disappear with it. Sessions stay in the book."
                  onConfirm={() => store.removeHabit(habit.id)}
                />
              </Row>
            </Row>
            <Meter value={(thisWeek / Math.max(1, habit.perWeek)) * 100} />
            <Muted>{thisWeek} of {habit.perWeek} this week</Muted>
          </Surface>
        );
      })}
      {book.habits.length === 0 ? <Muted>No habits yet.</Muted> : null}
    </Box>
  );
}

function GoalPanel() {
  const { book, store } = useBook();
  const [title, setTitle] = useState("");
  const [target, setTarget] = useState("10");
  return (
    <Box gap="3">
      <Field label="New goal" placeholder="Windmill 20 clean reps" value={title} onChangeText={setTitle} />
      <Field label="Target" value={target} onChangeText={setTarget} keyboardType="number-pad" />
      <Button
        label="Add goal"
        disabled={!title.trim()}
        onPress={() => {
          store.addGoal(title, Number(target) || 1, addDays(store.today, 30));
          setTitle("");
        }}
      />
      {book.goals.map((goal) => (
        <Surface key={goal.id} p="3" gap="2">
          <Row justify="space-between" align="center">
            <Body>{goal.title}</Body>
            <Muted>{goal.progress}/{goal.target}</Muted>
          </Row>
          <Meter value={(goal.progress / Math.max(1, goal.target)) * 100} />
          <Row gap="2" align="center" justify="space-between">
            <Row gap="2" align="center">
              <Button
                label="−1"
                size="sm"
                variant="ghost"
                disabled={goal.progress === 0}
                onPress={() => store.setGoalProgress(goal.id, goal.progress - 1)}
              />
              <Button
                label="+1"
                size="sm"
                variant="secondary"
                disabled={goal.progress >= goal.target}
                onPress={() => store.setGoalProgress(goal.id, goal.progress + 1)}
              />
              <Muted>{goal.dueDate ? `due ${goal.dueDate}` : "no date"}</Muted>
            </Row>
            <DeleteButton
              label="Delete goal"
              title="Delete this goal?"
              body="Only the goal disappears. The training that got you there stays."
              onConfirm={() => store.removeGoal(goal.id)}
            />
          </Row>
        </Surface>
      ))}
    </Box>
  );
}

function InjuryPanel() {
  const { book, store } = useBook();
  const [label, setLabel] = useState("");
  return (
    <Box gap="3">
      <Field label="New injury" placeholder="Left wrist" value={label} onChangeText={setLabel} />
      <Button
        label="Log injury"
        disabled={!label.trim()}
        onPress={() => {
          store.addInjury(label);
          setLabel("");
        }}
      />
      {book.injuries.filter((injury) => injury.archivedAt === null).map((injury) => (
        <Surface key={injury.id} rail="warning" p="3" gap="2">
          <Row justify="space-between" align="center">
            <Body>{injury.label}</Body>
            <Row gap="1" align="center">
              <Button label="Archive" size="sm" variant="secondary" onPress={() => store.archiveInjury(injury.id)} />
              <DeleteButton
                label="Delete injury"
                title="Delete this injury?"
                body="It disappears from the book and from history."
                onConfirm={() => store.removeInjury(injury.id)}
              />
            </Row>
          </Row>
          <Muted>since {injury.startedAt}</Muted>
        </Surface>
      ))}
      {book.injuries.filter((injury) => injury.archivedAt === null).length === 0 ? (
        <Muted>Nothing active.</Muted>
      ) : null}
    </Box>
  );
}

function DeleteButton({
  label,
  title,
  body,
  onConfirm,
}: {
  label: string;
  title: string;
  body: string;
  onConfirm: () => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <IconButton icon="delete" label={label} size="sm" onPress={() => setOpen(true)} />
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        title={title}
        body={body}
        confirmLabel="Delete"
        onConfirm={() => {
          setOpen(false);
          onConfirm();
        }}
      />
    </>
  );
}

function asHubKey(value: string | undefined): HubKey {
  return value === "sessions" ||
    value === "milestones" ||
    value === "notes" ||
    value === "habits" ||
    value === "goals" ||
    value === "injuries" ||
    value === "history" ||
    value === "gap"
    ? value
    : null;
}
