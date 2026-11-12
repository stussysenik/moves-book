import {
  consistency,
  decayState,
  masteryDistribution,
  monthlyReport,
  stageFor,
} from "@movesbook/core";
import {
  Badge,
  Box,
  Body,
  Divider,
  Gutter,
  Heading,
  IconButton,
  Label,
  Meter,
  Muted,
  Row,
  Screen,
  SectionHeader,
  Stat,
  Surface,
  Text,
  Title,
  useTheme,
} from "@movesbook/design";
import { router } from "expo-router";
import { dismiss } from "../src/lib/navigation";
import { useMemo } from "react";
import { View } from "react-native";
import { useBook } from "../src/providers/AppProvider";

export default function ReportsScreen() {
  const { book, store } = useBook();
  const { colors } = useTheme();
  const todayIso = store.today;
  const moves = useMemo(() => book.moves.filter((move) => !move.archived), [book.moves]);
  const report = useMemo(() => monthlyReport(book, todayIso), [book, todayIso]);
  const steady = useMemo(() => consistency(book, todayIso), [book, todayIso]);
  const effectiveById = useMemo(
    () => new Map(moves.map((move) => [move.id, decayState(move, todayIso).effective])),
    [moves, todayIso],
  );
  const mastery = useMemo(
    () => masteryDistribution(moves, (move) => effectiveById.get(move.id) ?? 0),
    [moves, effectiveById],
  );

  const byCategory = useMemo(() => {
    const counts = new Map<string, number>();
    for (const move of moves) counts.set(move.categoryId, (counts.get(move.categoryId) ?? 0) + 1);
    const sums = new Map<string, number>();
    for (const move of moves) {
      sums.set(move.categoryId, (sums.get(move.categoryId) ?? 0) + (effectiveById.get(move.id) ?? 0));
    }
    return book.categories
      .map((category) => {
        const count = counts.get(category.id) ?? 0;
        const avg = count === 0 ? 0 : (sums.get(category.id) ?? 0) / count;
        return { category, count, avg: Math.round(avg) };
      })
      .filter(({ count }) => count > 0);
  }, [book.categories, moves, effectiveById]);

  const slippingMoves = useMemo(
    () => moves.filter((move) => decayState(move, todayIso).decaying).slice(0, 4),
    [moves, todayIso],
  );

  return (
    <Screen>
      <Row justify="space-between" align="center" style={{ height: 48 }}>
        <Title>Reports</Title>
        <IconButton icon="close" label="Close" onPress={() => dismiss("/book")} />
      </Row>
      <Muted>{report.label} · every number comes from the book, not from a coach.</Muted>

      <Gutter size="4" />
      <Surface p="4" gap="3">
        <Row justify="space-between">
          <Stat label="Sessions" value={report.sessions} />
          <Stat label="Minutes" value={report.minutes} />
          <Stat label="Reps" value={report.reps} />
        </Row>
        <Divider />
        <Muted>{report.narrative}</Muted>
      </Surface>

      <Gutter size="4" />
      <Row gap="2">
        <Surface p="3" gap="1" style={{ flex: 1 }}>
          <Label>Active days</Label>
          <Text variant="title">{steady.activeDays}</Text>
          <Muted>of 28</Muted>
        </Surface>
        <Surface p="3" gap="1" style={{ flex: 1 }}>
          <Label>Per week</Label>
          <Text variant="title">{steady.perWeek}</Text>
          <Muted>average</Muted>
        </Surface>
        <Surface p="3" gap="1" style={{ flex: 1 }}>
          <Label>Rest days</Label>
          <Text variant="title">{steady.restDays}</Text>
          <Muted>logged</Muted>
        </Surface>
      </Row>

      <Gutter size="6" />
      <SectionHeader title="Mastery distribution" />
      <Gutter size="2" />
      <Surface p="4" gap="2">
        <Row justify="space-between" gap="2">
          <Box flex={1}>
            <Muted>
              {mastery.total} moves · {mastery.solidOrBetter} solid or better
            </Muted>
          </Box>
          <Badge label={mastery.sharpest?.stage ?? "—"} />
        </Row>
        {mastery.buckets.map((bucket) => (
          <Row key={bucket.stage} gap="2" align="center">
            <Box style={{ width: 92 }}>
              <Muted numberOfLines={1}>{bucket.stage}</Muted>
            </Box>
            <View style={{ flex: 1 }}>
              <Meter value={(bucket.count / Math.max(1, mastery.total)) * 100} />
            </View>
            <Text variant="micro" color="textFaint" style={{ width: 22, textAlign: "right" }}>
              {bucket.count}
            </Text>
          </Row>
        ))}
      </Surface>

      <Gutter size="6" />
      <SectionHeader title="By category" />
      <Gutter size="2" />
      <Surface p="4" gap="3">
        {byCategory.map(({ category, count, avg }) => (
          <Box key={category.id} gap="1">
            <Row justify="space-between">
              <Body>{category.name}</Body>
              <Muted>{count} moves · {avg} avg</Muted>
            </Row>
            <Meter value={avg} />
          </Box>
        ))}
      </Surface>

      <Gutter size="6" />
      <SectionHeader title="What the book noticed" />
      <Gutter size="2" />
      <Surface rail={report.slipping > 0 ? "warning" : "accent"} p="4" gap="2">
        <Row gap="2" align="center">
          <Label>Slipping</Label>
          <Badge label={`${report.slipping}`} tone={report.slipping > 0 ? "warning" : "neutral"} />
        </Row>
        <Muted>
          {report.slipping > 0
            ? `${report.slipping} moves have lost points to neglect this month. That is the honest part of the mirror.`
            : "Nothing is slipping. Every move you own is inside its grace window."}
        </Muted>
        {slippingMoves.map((move) => (
            <Row key={move.id} justify="space-between">
              <Body>{move.name}</Body>
              <Muted>{stageFor(decayState(move, todayIso).effective)}</Muted>
            </Row>
          ))}
      </Surface>
      <Gutter size="8" />
    </Screen>
  );
}
