import {
  consistency,
  dayLabel,
  gapCandidates,
  fromISODate,
  monthLabel,
  monthlyReport,
  decayState,
  stageFor,
  today as todayOf,
  weekDays,
  weekSummary,
  type ISODate,
  type SessionKind,
} from "@movesbook/core";
import {
  Badge,
  Box,
  Body,
  Button,
  Divider,
  EmptyState,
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
  Surface,
  Text,
  Title,
  useTheme,
} from "@movesbook/design";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import { View } from "react-native";
import { AppBar } from "../../src/components/AppBar";
import { MonthSheet, WeekStrip } from "../../src/components/WeekStrip";
import { plural } from "../../src/lib/copy";
import { useBook } from "../../src/providers/AppProvider";

const KIND_LABEL: Record<SessionKind, string> = {
  training: "Training",
  battle: "Battle",
  conditioning: "Conditioning",
  rest: "Rest",
};

export default function HomeScreen() {
  const { book, store } = useBook();
  const { colors } = useTheme();
  const todayIso = store.today;
  const [selected, setSelected] = useState<ISODate>(todayIso);
  const [monthOpen, setMonthOpen] = useState(false);

  const activeMoves = useMemo(() => book.moves.filter((move) => !move.archived), [book.moves]);
  const day = useMemo(
    () => book.sessions.filter((session) => session.date === selected),
    [book.sessions, selected],
  );
  const week = useMemo(() => weekSummary(book, selected), [book, selected]);
  const gap = useMemo(() => gapCandidates(activeMoves, todayIso, 3), [activeMoves, todayIso]);
  const steady = useMemo(() => consistency(book, todayIso), [book, todayIso]);
  const report = useMemo(() => monthlyReport(book, todayIso), [book, todayIso]);
  const injuries = book.injuries.filter((injury) => injury.archivedAt === null);
  const pinnedNote = book.notes.find((note) => note.pinned);
  const date = fromISODate(selected);
  const future = selected > todayIso;

  return (
    <Screen bottomInset={false} footer={null}>
      <AppBar />
      <Gutter size="3" />

      <Row justify="space-between" align="center">
        <Pressable onPress={() => setMonthOpen(true)} accessibilityLabel="Choose a month">
          <Row align="center" gap="2">
            <Title>{monthLabel(date.getFullYear(), date.getMonth())}</Title>
            <Icon name="down" size={16} tone="textMuted" />
          </Row>
        </Pressable>
      </Row>
      <Muted>
        {plural(steady.sessionsLast28, "session")} in the last 28 days
      </Muted>

      <Gutter size="3" />
      <WeekStrip book={book} selected={selected} onSelect={setSelected} todayIso={todayIso} />

      <Gutter size="4" />
      <Surface
        rail={future ? "borderStrong" : "accent"}
        p="4"
        gap="2"
        onPress={
          future
            ? undefined
            : () => router.push({ pathname: "/log/training", params: { date: selected } })
        }
      >
        <Row justify="space-between" align="center">
          <Text variant="micro" color={future ? "textMuted" : "accent"}>
            {future ? "Ahead" : selected === todayIso ? "Today" : "Selected day"} · {dayLabel(selected)}
          </Text>
          {future ? null : <Icon name="next" size={16} tone="textFaint" />}
        </Row>
        <Heading>{future ? "Not yet" : selected === todayIso ? "Log today" : "Log this day"}</Heading>
        <Muted>{future ? "A day is logged after it happens." : "Training, a battle, conditioning or rest"}</Muted>
      </Surface>

      {activeMoves.length === 0 ? (
        <>
          <Gutter size="3" />
          <EmptyState
            icon="moves"
            title="The book starts empty"
            description="Add the first move you own. The app never invents one for you."
            action={
              <Button label="Add a move" onPress={() => router.push("/move/new")} />
            }
          />
        </>
      ) : null}

      {injuries.length > 0 ? (
        <>
          <Gutter size="3" />
          <Surface rail="warning" p="3" gap="1">
            <Row justify="space-between" align="center">
              <Label>Managing</Label>
              <Badge label="Active injury" tone="warning" />
            </Row>
            {injuries.map((injury) => (
              <Box key={injury.id} gap="1" style={{ marginTop: 6 }}>
                <Body>{injury.label}</Body>
                <Muted>{injury.note || `since ${injury.startedAt}`}</Muted>
              </Box>
            ))}
          </Surface>
        </>
      ) : null}

      <Gutter size="6" />
      <SectionHeader title={selected === todayIso ? "Today's log" : "Log"} />
      <Gutter size="2" />
      {day.length === 0 ? (
        <Surface tone="bg" p="4">
          <Muted>Nothing logged for this day. Rest is a log too — record it if that is what it was.</Muted>
        </Surface>
      ) : (
        <Box gap="2">
          {day.map((session) => (
            <ListRow
              key={session.id}
              rail={session.kind === "battle" ? "warning" : session.kind === "rest" ? "textFaint" : "accent"}
              title={KIND_LABEL[session.kind]}
              detail={
                session.note ||
                `${session.durationMin} min${session.moveIds.length ? ` · ${plural(session.moveIds.length, "move")}` : ""}`
              }
              trailing={
                <Box align="flex-end" gap="1">
                  <Text variant="subheading" weight="700">
                    {session.kind === "rest" ? "—" : `${session.durationMin}m`}
                  </Text>
                  <Text variant="micro" color="textFaint">{session.date.slice(5)}</Text>
                </Box>
              }
            />
          ))}
        </Box>
      )}

      <Gutter size="6" />
      <SectionHeader title="This week" action="Report" onAction={() => router.push("/reports")} />
      <Gutter size="2" />
      <Surface p="4" gap="3">
        <Row justify="space-between" align="flex-end">
          <Box gap="1">
            <Text variant="numeric">{week.sessions}</Text>
            <Label>Sessions</Label>
          </Box>
          <Box gap="2" flex={1} style={{ paddingLeft: 24 }}>
            <Row justify="space-between">
              <Muted>{week.minutes} min on the floor</Muted>
              <Muted>{plural(week.reps, "rep")}</Muted>
            </Row>
            <Meter value={Math.min(100, (week.sessions / 7) * 100)} />
            <Muted>{steady.perWeek} sessions / week average over 4 weeks</Muted>
          </Box>
        </Row>
        <Divider />
        <Muted>{report.narrative}</Muted>
      </Surface>

      <Gutter size="6" />
      <SectionHeader title="Gap" />
      <Gutter size="2" />
      {gap.length === 0 ? (
        <Surface tone="bg" p="4">
          <Muted>
            {activeMoves.length === 0
              ? "No moves to watch yet."
              : "Nothing is slipping. Every move you own has been touched inside its grace window."}
          </Muted>
        </Surface>
      ) : (
        <Box gap="2">
          {gap.map(({ move, daysSinceTrained, effective, lost }) => (
            <ListRow
              key={move.id}
              rail={lost > 0 ? "danger" : "borderStrong"}
              title={move.name}
              detail={`${daysSinceTrained}d untouched · now ${stageFor(effective)}${lost > 0 ? ` · −${lost} pts` : ""}`}
              onPress={() => router.push(`/move/${move.id}`)}
              trailing={
                <Box align="flex-end">
                  <Text variant="subheading" weight="700">{Math.round(effective)}</Text>
                  <Text variant="micro" color="textFaint">of {Math.round(decayState(move, todayIso).stored)}</Text>
                </Box>
              }
            />
          ))}
        </Box>
      )}

      {book.habits.length > 0 ? (
        <>
          <Gutter size="6" />
          <SectionHeader title="Habits" />
          <Gutter size="2" />
          <Surface p="0" gap="0">
            {book.habits.map((habit, index) => {
              const done = habit.checkins.includes(selected);
              return (
                <View key={habit.id}>
                  {index > 0 ? <Divider /> : null}
                  <Row justify="space-between" align="center" p="4">
                    <Body>{habit.name}</Body>
                    <Row gap="2" align="center">
                      <Muted>
                        {habit.checkins.filter((date) => weekDays(selected).includes(date)).length}/
                        {habit.perWeek} this week
                      </Muted>
                      <Pressable
                        onPress={() => store.toggleHabit(habit.id, selected)}
                        accessibilityLabel={`Toggle ${habit.name}`}
                        disabled={future}
                      >
                        <View
                          style={{
                            width: 44,
                            height: 44,
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <View
                            style={{
                              width: 26,
                              height: 26,
                              borderRadius: 8,
                              borderWidth: 1,
                              borderColor: done ? colors.accent : colors.borderControl,
                              backgroundColor: done ? colors.accent : "transparent",
                              alignItems: "center",
                              justifyContent: "center",
                            }}
                          >
                            {done ? <Icon name="check" size={14} tone="accentText" /> : null}
                          </View>
                        </View>
                      </Pressable>
                    </Row>
                  </Row>
                </View>
              );
            })}
          </Surface>
        </>
      ) : null}

      {pinnedNote ? (
        <>
          <Gutter size="6" />
          <SectionHeader title="Pinned" />
          <Gutter size="2" />
          <Surface p="4" gap="2">
            <Body>{pinnedNote.body}</Body>
            <Muted>{pinnedNote.date}</Muted>
          </Surface>
        </>
      ) : null}

      <Gutter size="8" />
      <MonthSheet
        open={monthOpen}
        onClose={() => setMonthOpen(false)}
        selected={selected}
        onSelect={setSelected}
        book={book}
        todayIso={todayIso}
      />
    </Screen>
  );
}
