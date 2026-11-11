import {
  addDays,
  consistency,
  decayState,
  gapCandidates,
  monthlyReport,
  stageFor,
  type Book,
  type Move,
} from "@movesbook/core";
import {
  Badge,
  Box,
  Body,
  Button,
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
  Sheet,
  Stat,
  Surface,
  Text,
  useTheme,
} from "@movesbook/design";
import { router } from "expo-router";
import { useMemo, useState, type ReactNode } from "react";
import { View } from "react-native";
import { AppBar } from "../../src/components/AppBar";
import { useBook } from "../../src/providers/AppProvider";

type HubKey = "sessions" | "milestones" | "notes" | "habits" | "goals" | "injuries" | "history" | "gap" | null;

export default function BookScreen() {
  const { book, store } = useBook();
  const { colors } = useTheme();
  const todayIso = store.today;
  const [open, setOpen] = useState<HubKey>(null);

  const moves = book.moves.filter((move) => !move.archived);
  const report = useMemo(() => monthlyReport(book, todayIso), [book, todayIso]);
  const steady = useMemo(() => consistency(book, todayIso), [book, todayIso]);
  const gap = useMemo(() => gapCandidates(moves, todayIso, 8), [moves, todayIso]);

  return (
    <Screen>
      <AppBar />
      <Gutter size="3" />
      <Row justify="space-between" align="flex-end">
        <Box gap="1">
          <Label>THE BOOK</Label>
          <Heading>{book.profile.displayName || "Your training life"}</Heading>
        </Box>
        <Badge label={`${book.schemaVersion === 1 ? "v1" : "v1"} · local`} />
      </Row>

      <Gutter size="4" />
      <Surface p="4" gap="3">
        <Row justify="space-between">
          <Stat label="SESSIONS 28D" value={steady.sessionsLast28} />
          <Stat label="ACTIVE DAYS" value={steady.activeDays} />
          <Stat label="REPS" value={report.reps} />
        </Row>
        <Divider />
        <Row justify="space-between" align="center">
          <Muted>{steady.perWeek} sessions per week average</Muted>
          <Pressable onPress={() => router.push("/reports")} accessibilityLabel="Open reports">
            <Text variant="label" color="accent">REPORTS</Text>
          </Pressable>
        </Row>
      </Surface>

      <Gutter size="6" />
      <SectionHeader title="REFLECT" />
      <Gutter size="2" />
      <Box gap="2">
        <HubRow
          icon="notes"
          title="Sessions"
          detail={`${book.sessions.length} logged`}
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
          title="GAP"
          detail={gap.length > 0 ? `${gap.length} moves slipping` : "Nothing slipping"}
          onPress={() => setOpen("gap")}
        />
      </Box>

      <Gutter size="6" />
      <SectionHeader title="TRACK" />
      <Gutter size="2" />
      <Box gap="2">
        <HubRow icon="file-text" title="Notes" detail={`${book.notes.length} in the stream`} onPress={() => setOpen("notes")} />
        <HubRow icon="activity" title="Habits" detail={`${book.habits.length} tracked`} onPress={() => setOpen("habits")} />
        <HubRow icon="flag" title="Goals" detail={`${book.goals.filter((goal) => goal.progress >= goal.target).length} hit`} onPress={() => setOpen("goals")} />
        <HubRow
          icon="info"
          title="Injury tracking"
          detail={
            book.injuries.find((injury) => injury.archivedAt === null)?.label ?? "Nothing active"
          }
          onPress={() => setOpen("injuries")}
        />
        <HubRow icon="clock" title="History" detail="Archived injuries, goals and notes" onPress={() => setOpen("history")} />
      </Box>

      <Gutter size="6" />
      <SectionHeader title="THE MONTH, IN WORDS" />
      <Gutter size="2" />
      <Surface p="4" gap="2">
        <Row justify="space-between" align="center">
          <Text variant="subheading" weight="700">{report.label}</Text>
          <Muted>{report.sessions} sessions</Muted>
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
        <HubRow icon="settings" title="Settings" detail="Appearance, data, sync, account" onPress={() => router.push("/settings")} />
        <HubRow icon="profile" title="Profile" detail={book.profile.account.email ?? "Local book"} onPress={() => router.push("/profile")} />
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

      <Sheet open={open === "gap"} onClose={() => setOpen(null)} title="GAP">
        <Box gap="2">
          {gap.length === 0 ? (
            <Muted>Nothing is slipping. Every move you own is inside its grace window.</Muted>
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
          <Label>ARCHIVED INJURIES</Label>
          {book.injuries.filter((injury) => injury.archivedAt !== null).map((injury) => (
            <ListRow key={injury.id} title={injury.label} detail={`archived ${injury.archivedAt}`} />
          ))}
          <Divider />
          <Label>ARCHIVED MOVES</Label>
          {book.moves.filter((move) => move.archived).map((move) => (
            <ListRow key={move.id} title={move.name} detail="Archived" onPress={() => router.push(`/move/${move.id}`)} />
          ))}
          <Muted>Restore any archived move from its detail screen.</Muted>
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
          <Muted numberOfLines={1}>{detail}</Muted>
        </Box>
        <Icon name="next" size={16} tone="textFaint" />
      </Row>
    </Surface>
  );
}

function Milestones({ book }: { book: Book }) {
  const totalReps = book.moves.reduce((sum, move) => sum + move.totalReps, 0);
  const owned = book.moves.filter((move) => decayState(move, book.profile.startedAt).stored >= 90);
  const creations = book.moves.filter((move) => move.origin === "creation");
  const items = [
    {
      label: "First move entered",
      detail: book.moves.length > 0 ? book.moves[book.moves.length - 1]?.name : "—",
      date: book.moves.length > 0 ? book.moves[book.moves.length - 1]?.createdAt.slice(0, 10) : null,
    },
    {
      label: "100 reps logged",
      detail: `${totalReps} total reps in the book`,
      date: totalReps >= 100 ? "reached" : null,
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
        <Pressable key={note.id} onPress={() => store.toggleNotePin(note.id)} accessibilityLabel="Toggle pin">
          <Surface p="3" gap="1">
            <Row justify="space-between" align="center">
              <Muted>{note.date}</Muted>
              {note.pinned ? <Badge label="pinned" tone="accent" /> : null}
            </Row>
            <Body>{note.body}</Body>
          </Surface>
        </Pressable>
      ))}
      {book.notes.length === 0 ? <Muted>Nothing written yet. The stream starts when you do.</Muted> : null}
    </Box>
  );
}

function HabitPanel() {
  const { book, store } = useBook();
  const [name, setName] = useState("");
  return (
    <Box gap="3">
      <Field label="New habit" placeholder="Mobility 10 min" value={name} onChangeText={setName} />
      <Button
        label="Add habit"
        disabled={!name.trim()}
        onPress={() => {
          store.addHabit(name, 4);
          setName("");
        }}
      />
      {book.habits.map((habit) => {
        const done = habit.checkins.includes(store.today);
        return (
          <Surface key={habit.id} p="3" gap="2">
            <Row justify="space-between" align="center">
              <Body>{habit.name}</Body>
              <Button
                label={done ? "Done today" : "Check in"}
                size="sm"
                variant={done ? "secondary" : "primary"}
                onPress={() => store.toggleHabit(habit.id, store.today)}
              />
            </Row>
            <Meter value={(habit.checkins.length / Math.max(1, habit.perWeek)) * 100} />
            <Muted>{habit.checkins.length} of {habit.perWeek} this week</Muted>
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
          <Row gap="2">
            <Button
              label="+1"
              size="sm"
              variant="secondary"
              onPress={() => store.setGoalProgress(goal.id, goal.progress + 1)}
            />
            <Muted>{goal.dueDate ? `due ${goal.dueDate}` : "no date"}</Muted>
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
            <Button label="Archive" size="sm" variant="secondary" onPress={() => store.archiveInjury(injury.id)} />
          </Row>
          <Muted>since {injury.startedAt}</Muted>
        </Surface>
      ))}
      {book.injuries.filter((injury) => injury.archivedAt === null).length === 0 ? (
        <Muted>Nothing active. Keep it that way.</Muted>
      ) : null}
    </Box>
  );
}
