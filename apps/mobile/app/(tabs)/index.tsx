import { dayLabel, fromISODate, monthLabel, type ISODate, type SessionKind } from "@movesbook/core";
import {
  Box,
  EmptyState,
  Gutter,
  Heading,
  Icon,
  IconButton,
  ListRow,
  Muted,
  Pressable,
  Row,
  Screen,
  Surface,
  Text,
  Title,
} from "@movesbook/design";
import { router } from "expo-router";
import { useMemo, useState } from "react";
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

/**
 * Home is a strip and a sheet, not a grid. The month title opens the sheet; the
 * strip selects the day; the card logs it. Everything below the card belongs
 * to the selected day and nothing else.
 */
export default function HomeScreen() {
  const { book, store } = useBook();
  const todayIso = store.today;
  const [selected, setSelected] = useState<ISODate>(todayIso);
  const [monthOpen, setMonthOpen] = useState(false);

  const day = useMemo(
    () => book.sessions.filter((session) => session.date === selected),
    [book.sessions, selected],
  );
  const date = fromISODate(selected);
  const future = selected > todayIso;
  const isToday = selected === todayIso;

  return (
    <Screen bottomInset={false}>
      <AppBar />
      <Gutter size="3" />

      <Row justify="space-between" align="center">
        <Pressable
          onPress={() => setMonthOpen(true)}
          accessibilityLabel={`${monthLabel(date.getFullYear(), date.getMonth())}, open the month`}
          accessibilityHint="Opens a sheet with every day of the month"
        >
          <Row align="center" gap="2">
            <Title>{monthLabel(date.getFullYear(), date.getMonth())}</Title>
            <Icon name="down" size={16} tone="textMuted" />
          </Row>
        </Pressable>
        <IconButton
          icon="more"
          label="Month options"
          onPress={() => setMonthOpen(true)}
        />
      </Row>

      <Gutter size="3" />
      <WeekStrip book={book} selected={selected} onSelect={setSelected} todayIso={todayIso} />

      <Gutter size="3" />
      <Muted>Training, a battle or rest for the day.</Muted>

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
          <Text variant="micro" color={future ? "textMuted" : "accentForeground"}>
            {future ? "Ahead" : isToday ? "Today" : "Selected day"} · {dayLabel(selected)}
          </Text>
          {future ? null : <Icon name="next" size={16} tone="textFaint" />}
        </Row>
        <Heading>{future ? "Not yet" : isToday ? "Log today" : "Log this day"}</Heading>
        <Muted>
          {future ? "A day is logged after it happens." : "Record training, a battle or a rest day"}
        </Muted>
      </Surface>

      <Gutter size="6" />
      {future ? (
        <Surface tone="bg" p="4">
          <Muted>This day has not happened yet. Log it once it has.</Muted>
        </Surface>
      ) : day.length === 0 ? (
        <EmptyState
          icon="add"
          title="Your day starts here"
          description="Tap + to log training, a battle or rest."
        />
      ) : (
        <Box gap="2">
          {day.map((session) => (
            <ListRow
              key={session.id}
              rail={
                session.kind === "battle"
                  ? "warning"
                  : session.kind === "rest"
                    ? "textFaint"
                    : "accent"
              }
              title={KIND_LABEL[session.kind]}
              detail={
                session.note ||
                `${session.durationMin} min${
                  session.moveIds.length ? ` · ${plural(session.moveIds.length, "move")}` : ""
                }`
              }
              trailing={
                <Box align="flex-end" gap="1">
                  <Text variant="subheading" weight="700">
                    {session.kind === "rest" ? "—" : `${session.durationMin}m`}
                  </Text>
                  <Text variant="micro" color="textFaint">
                    {session.date.slice(5)}
                  </Text>
                </Box>
              }
            />
          ))}
        </Box>
      )}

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
