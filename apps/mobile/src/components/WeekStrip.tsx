import {
  addDays,
  dayLabel,
  fromISODate,
  isFuture,
  monthLabel,
  monthMatrix,
  today as todayOf,
  weekDays,
  type Book,
  type ISODate,
  type SessionKind,
} from "@movesbook/core";
import {
  Box,
  Divider,
  HIT,
  IconButton,
  Pressable,
  RADIUS,
  Row,
  Sheet,
  Text,
  space,
  useTheme,
} from "@movesbook/design";
import { useMemo, useState } from "react";
import { View } from "react-native";

const KIND_DOT: Record<SessionKind, "accent" | "success" | "warning" | "textFaint"> = {
  training: "accent",
  battle: "warning",
  conditioning: "success",
  rest: "textFaint",
};

/**
 * Kinds are never carried by hue alone. Each kind owns a shape, so the strip
 * and the month sheet read without colour, and notes get a hollow square.
 */
function KindMark({ kind, size = 4, color }: { kind?: SessionKind; size?: number; color: string }) {
  const base = { width: size, height: size };
  if (!kind) return <View style={{ ...base, borderRadius: 1, borderWidth: 1, borderColor: color }} />;
  if (kind === "rest") {
    return <View style={{ ...base, borderRadius: size / 2, borderWidth: 1, borderColor: color }} />;
  }
  if (kind === "battle") return <View style={{ ...base, borderRadius: 1, backgroundColor: color }} />;
  if (kind === "conditioning") {
    return (
      <View
        style={{ ...base, borderRadius: 1, backgroundColor: color, transform: [{ rotate: "45deg" }] }}
      />
    );
  }
  return <View style={{ ...base, borderRadius: size / 2, backgroundColor: color }} />;
}

export function WeekStrip({
  book,
  selected,
  onSelect,
  todayIso,
}: {
  book: Book;
  selected: ISODate;
  onSelect: (date: ISODate) => void;
  todayIso: ISODate;
}) {
  const { colors } = useTheme();
  const days = weekDays(selected);
  const kindByDate = useMemo(() => {
    const map = new Map<ISODate, SessionKind>();
    for (const session of book.sessions) map.set(session.date, session.kind);
    return map;
  }, [book.sessions]);

  return (
    <Row gap="1">
      {days.map((date) => {
        const kind = kindByDate.get(date);
        const active = date === selected;
        const isToday = date === todayIso;
        return (
          <Pressable
            key={date}
            onPress={() => onSelect(date)}
            accessibilityLabel={`${dayLabel(date)}${kind ? `, ${kind} logged` : ""}`}
            accessibilityState={{ selected: active }}
            style={{ flex: 1 }}
          >
            <View
              style={{
                borderRadius: RADIUS["2xl"],
                paddingVertical: space("2") + 2,
                alignItems: "center",
                gap: 4,
                backgroundColor: active ? colors.accent : "transparent",
              }}
            >
              <Text variant="micro" color={active ? "accentText" : "textFaint"}>
                {fromISODate(date).toLocaleDateString("en", { weekday: "narrow" })}
              </Text>
              <Text
                variant="subheading"
                weight="700"
                color={active ? "accentText" : isToday ? "text" : "textMuted"}
              >
                {fromISODate(date).getDate()}
              </Text>
              {kind ? (
                <KindMark
                  kind={kind}
                  color={active ? colors.accentText : colors[KIND_DOT[kind]]}
                />
              ) : (
                // keep the 4pt rhythm so logged and unlogged days align
                <View style={{ width: 4, height: 4 }} />
              )}
            </View>
          </Pressable>
        );
      })}
    </Row>
  );
}

export function MonthSheet({
  open,
  onClose,
  selected,
  onSelect,
  book,
  todayIso,
}: {
  open: boolean;
  onClose: () => void;
  selected: ISODate;
  onSelect: (date: ISODate) => void;
  book: Book;
  todayIso: ISODate;
}) {
  const { colors } = useTheme();
  const [cursor, setCursor] = useState(() => {
    const date = fromISODate(selected);
    return { year: date.getFullYear(), month: date.getMonth() };
  });
  const cells = monthMatrix(cursor.year, cursor.month);
  const kindByDate = useMemo(() => {
    const map = new Map<ISODate, SessionKind>();
    for (const session of book.sessions) map.set(session.date, session.kind);
    return map;
  }, [book.sessions]);
  const noteDates = useMemo(() => new Set(book.notes.map((note) => note.date)), [book.notes]);
  const shift = (delta: number) => {
    const date = new Date(cursor.year, cursor.month + delta, 1);
    setCursor({ year: date.getFullYear(), month: date.getMonth() });
  };

  return (
    <Sheet open={open} onClose={onClose} title={monthLabel(cursor.year, cursor.month)}>
      <Row justify="space-between" align="center">
        <IconButton icon="back" label="Previous month" onPress={() => shift(-1)} />
        <Text variant="label" color="textFaint">
          {monthLabel(cursor.year, cursor.month)}
        </Text>
        <IconButton icon="next" label="Next month" onPress={() => shift(1)} />
      </Row>
      <Row>
        {["S", "M", "T", "W", "T", "F", "S"].map((label, index) => (
          <Box key={`${label}-${index}`} flex={1} align="center">
            <Text variant="micro" color="textFaint">{label}</Text>
          </Box>
        ))}
      </Row>
      <Row wrap>
        {cells.map((cell, index) => {
          if (!cell) return <View key={`empty-${index}`} style={{ width: `${100 / 7}%`, height: HIT.min }} />;
          const active = cell === selected;
          const kind = kindByDate.get(cell);
          const noted = noteDates.has(cell);
          const future = isFuture(cell, todayIso);
          return (
            <Pressable
              key={cell}
              onPress={() => {
                onSelect(cell);
                onClose();
              }}
              accessibilityLabel={`${dayLabel(cell)}${kind ? `, ${kind} logged` : noted ? ", note" : ""}`}
              accessibilityState={{ selected: active }}
              style={{ width: `${100 / 7}%` }}
            >
              <View
                style={{
                  height: HIT.min,
                  alignItems: "center",
                  justifyContent: "center",
                  borderRadius: RADIUS.xl,
                  borderWidth: active ? 1 : 0,
                  borderColor: colors.accent,
                }}
              >
                <Text
                  variant="body"
                  color={active ? "text" : future ? "textFaint" : "textMuted"}
                  weight={active ? "700" : "400"}
                >
                  {fromISODate(cell).getDate()}
                </Text>
                {kind ? (
                  <View style={{ marginTop: 2 }}>
                    <KindMark kind={kind} color={colors[KIND_DOT[kind]]} />
                  </View>
                ) : noted ? (
                  <View style={{ marginTop: 2 }}>
                    <KindMark color={colors.textMuted} />
                  </View>
                ) : null}
              </View>
            </Pressable>
          );
        })}
      </Row>
      <Divider />
      <Row justify="space-between" wrap>
        {([
          ["rest", "Rest"],
          ["training", "Training"],
          ["battle", "Battle"],
          ["conditioning", "Conditioning"],
        ] as const).map(([kind, label]) => (
          <Row key={kind} gap="1" align="center">
            <KindMark kind={kind} size={6} color={colors[KIND_DOT[kind]]} />
            <Text variant="micro" color="textFaint">
              {label}
            </Text>
          </Row>
        ))}
        <Row gap="1" align="center">
          <KindMark size={6} color={colors.textMuted} />
          <Text variant="micro" color="textFaint">
            Notes
          </Text>
        </Row>
      </Row>
    </Sheet>
  );
}

export function shiftWeek(date: ISODate, weeks: number): ISODate {
  return addDays(date, weeks * 7);
}

export function startOfToday(): ISODate {
  return todayOf();
}
