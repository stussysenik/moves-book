import {
  decayState,
  masteryDistribution,
  stageFor,
  stageIndex,
  type Book,
  type Move,
  type MoveOrigin,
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
  Surface,
  Text,
  Title,
  space,
  useTheme,
} from "@movesbook/design";
import { router, useLocalSearchParams } from "expo-router";
import { memo, useEffect, useMemo, useState } from "react";
import { FlatList, Platform, View } from "react-native";
import { AppBar } from "../../src/components/AppBar";
import { plural } from "../../src/lib/copy";
import { useBook } from "../../src/providers/AppProvider";

type MoveTab = "vocabulary" | "sets" | "drill" | "links";
type MoveSort = "recent" | "level" | "name" | "stage";

const ORIGIN_LABEL: Record<MoveOrigin, string> = {
  foundation: "Foundation",
  version: "My version",
  creation: "My creation",
};

export default function MovesScreen() {
  const { book, store } = useBook();
  const { colors } = useTheme();
  const params = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState<MoveTab>(() => asMoveTab(params.tab));

  useEffect(() => {
    if (params.tab) setTab(asMoveTab(params.tab));
  }, [params.tab]);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string | "all">("all");
  const [sort, setSort] = useState<MoveSort>("recent");
  const [setSheet, setSetSheet] = useState(false);
  const [setName, setSetName] = useState("");
  const [setMoves, setSetMoves] = useState<string[]>([]);
  const [editingSetId, setEditingSetId] = useState<string | null>(null);
  const [confirmDeleteSet, setConfirmDeleteSet] = useState<string | null>(null);

  const todayIso = store.today;
  const activeMoves = useMemo(() => book.moves.filter((move) => !move.archived), [book.moves]);
  // Zero moves is a full-screen empty state with the add action pinned above
  // the tab bar — the modules (mastery, search, filters) only earn their place
  // once there is something to find.
  const libraryEmpty = tab === "vocabulary" && activeMoves.length === 0;
  // One decay pass per move; sorting and the distribution read the same map.
  const effectiveById = useMemo(
    () => new Map(activeMoves.map((move) => [move.id, decayState(move, todayIso).effective])),
    [activeMoves, todayIso],
  );
  const categoryNameById = useMemo(
    () => new Map(book.categories.map((entry) => [entry.id, entry.name])),
    [book.categories],
  );
  const distribution = useMemo(
    () => masteryDistribution(activeMoves, (move) => effectiveById.get(move.id) ?? 0),
    [activeMoves, effectiveById],
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const list = activeMoves.filter((move) => {
      const matchesQuery = needle.length === 0 || move.name.toLowerCase().includes(needle);
      const matchesCategory = category === "all" || move.categoryId === category;
      return matchesQuery && matchesCategory;
    });
    const sorted = [...list];
    const effective = (move: Move) => effectiveById.get(move.id) ?? 0;
    if (sort === "level") {
      sorted.sort((a, b) => effective(b) - effective(a));
    } else if (sort === "name") {
      sorted.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sort === "stage") {
      sorted.sort((a, b) => stageIndex(effective(b)) - stageIndex(effective(a)));
    } else {
      sorted.sort((a, b) => (b.lastTrainedAt ?? "").localeCompare(a.lastTrainedAt ?? ""));
    }
    return sorted;
  }, [activeMoves, query, category, sort, effectiveById]);

  return (
    <Screen
      bottomInset={false}
      scroll={tab !== "vocabulary"}
      footer={
        libraryEmpty ? (
          <Button
            full
            size="lg"
            label="Add your first move"
            icon="add"
            onPress={() => router.push("/move/new")}
          />
        ) : undefined
      }
    >
      <AppBar />
      <Gutter size="3" />
      <Segmented
        value={tab}
        onChange={setTab}
        scrollable
        options={[
          { value: "vocabulary", label: "Library" },
          { value: "sets", label: "Sets", badge: book.sets.length || undefined },
          { value: "drill", label: "Drill" },
          { value: "links", label: "Links" },
        ]}
      />
      <Gutter size="4" />

      {tab === "vocabulary" && libraryEmpty ? (
        <Box flex={1} align="center" justify="center" gap="4" pb="8">
          <EmptyState
            icon="moves"
            title="Start your vocabulary"
            description="Every move you know, in one place. Add your first one, like a 6-step."
          />
        </Box>
      ) : null}

      {tab === "vocabulary" && !libraryEmpty ? (
        <FlatList
          data={filtered}
          keyExtractor={(move) => move.id}
          renderItem={({ item }) => (
            <MoveRow
              move={item}
              todayIso={todayIso}
              categoryName={categoryNameById.get(item.categoryId)}
            />
          )}
          ItemSeparatorComponent={ListGap}
          ListHeaderComponent={
            <>
              <Row justify="space-between" align="flex-end">
                <Box gap="1">
                  <Label>The library</Label>
                  <Title>{plural(activeMoves.length, "move")}</Title>
                </Box>
                <Button label="Add move" size="sm" icon="add" onPress={() => router.push("/move/new")} />
              </Row>
              <Gutter size="3" />
              <Surface p="3" gap="3">
                <Row justify="space-between" align="center">
                  <Label>Mastery</Label>
                  <Muted>
                    {distribution.owned} owned · {distribution.solidOrBetter} solid or better
                  </Muted>
                </Row>
                <Pressable
                  onPress={() => setSort("stage")}
                  accessibilityLabel="Sort the library by stage"
                  accessibilityHint="The bars show how many moves sit at each execution stage."
                >
                  <Row gap="0" align="flex-end" style={{ height: 44 }}>
                    {distribution.buckets.map((bucket) => (
                      <View
                        key={bucket.stage}
                        style={{ flex: 1, height: 44, justifyContent: "flex-end" }}
                      >
                        <View
                          style={{
                            height: Math.max(3, (bucket.count / Math.max(1, distribution.total)) * 40),
                            backgroundColor: bucket.count > 0 ? colors.accent : colors.surfaceRaised,
                            marginHorizontal: 1,
                            borderRadius: 2,
                            opacity: bucket.count > 0 ? 0.35 + (bucket.index / 10) * 0.65 : 1,
                          }}
                        />
                      </View>
                    ))}
                  </Row>
                </Pressable>
                <Muted>Each bar is one stage, from trying it to owned.</Muted>
              </Surface>

              <Gutter size="3" />
              <Field placeholder="Search your moves" value={query} onChangeText={setQuery} />
              <Gutter size="2" />
              <Row gap="2" wrap>
                <Chip label="All" active={category === "all"} onPress={() => setCategory("all")} />
                {book.categories.map((cat) => (
                  <Chip
                    key={cat.id}
                    label={cat.name}
                    active={category === cat.id}
                    onPress={() => setCategory(cat.id)}
                  />
                ))}
              </Row>
              <Gutter size="2" />
              <Row gap="2" wrap>
                {(
                  [
                    { value: "recent", label: "Recent" },
                    { value: "level", label: "Level" },
                    { value: "name", label: "Name" },
                    { value: "stage", label: "Stage" },
                  ] as { value: MoveSort; label: string }[]
                ).map((option) => (
                  <Chip
                    key={option.value}
                    label={option.label}
                    active={sort === option.value}
                    onPress={() => setSort(option.value)}
                  />
                ))}
              </Row>

              <Gutter size="3" />
            </>
          }
          ListEmptyComponent={
            <EmptyState
              icon="moves"
              title="Nothing filed here"
              description="No moves match this slice. Widen the filter, or add the move you're working on."
              action={
                <Button
                  label="Clear filters"
                  variant="secondary"
                  onPress={() => {
                    setQuery("");
                    setCategory("all");
                    setSort("recent");
                  }}
                />
              }
            />
          }
          contentContainerStyle={{ paddingBottom: space("8") }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}
          showsVerticalScrollIndicator={false}
          initialNumToRender={3}
          maxToRenderPerBatch={3}
          windowSize={3}
          style={{ flex: 1 }}
        />
      ) : null}

      {tab === "sets" ? (
        <>
          <Row justify="space-between" align="center">
            <Heading>Sets</Heading>
            <Button
              label="New set"
              size="sm"
              icon="add"
              onPress={() => {
                setEditingSetId(null);
                setSetName("");
                setSetMoves([]);
                setSetSheet(true);
              }}
            />
          </Row>
          <Gutter size="2" />
          <Muted>Group moves the way you actually train them.</Muted>
          <Gutter size="3" />
          {book.sets.length === 0 ? (
            <EmptyState
              icon="layers"
              title="Build your first set"
              description="A set is a small, repeatable block you can drill and memorise."
              action={<Button label="New set" icon="add" onPress={() => setSetSheet(true)} />}
            />
          ) : (
            <Box gap="2">
              {book.sets.map((set) => (
                <Surface
                  key={set.id}
                  p="4"
                  gap="2"
                  onPress={() => {
                    setEditingSetId(set.id);
                    setSetName(set.name);
                    setSetMoves(set.moveIds);
                    setSetSheet(true);
                  }}
                >
                  <Row justify="space-between" align="center">
                    <Text variant="subheading" weight="700">{set.name}</Text>
                    <Badge label={`${Math.round(set.level)} · ${stageFor(set.level)}`} />
                  </Row>
                  <Muted>
                    {set.moveIds
                      .map((id) => book.moves.find((move) => move.id === id)?.name)
                      .filter(Boolean)
                      .join(" · ") || "Empty set"}
                  </Muted>
                  <Meter value={set.level} />
                </Surface>
              ))}
            </Box>
          )}
          <Gutter size="4" />
          <Surface rail="accent" p="4" gap="1" onPress={() => router.push("/log/tabata")}>
            <Row justify="space-between" align="center">
              <Text variant="subheading" weight="700">Tabata</Text>
              <Icon name="timer" size={18} tone="accent" />
            </Row>
            <Muted>Conditioning for the days that need a clock, not a set.</Muted>
          </Surface>
        </>
      ) : null}

      {tab === "drill" ? (
        <>
          <Heading>Train from anywhere</Heading>
          <Gutter size="2" />
          <Muted>Reps are counted, dated and remembered per move. The clock never runs without you.</Muted>
          <Gutter size="4" />
          <Surface rail="accent" p="4" gap="1" onPress={() => router.push("/log/tabata")}>
            <Row justify="space-between" align="center">
              <Text variant="subheading" weight="700">Tabata</Text>
              <Icon name="timer" size={18} />
            </Row>
            <Muted>8 × 20s work / 10s rest, with a body-check snapshot.</Muted>
          </Surface>
          <Gutter size="3" />
          <SectionHeader title="Pick a move to drill" />
          <Gutter size="2" />
          {activeMoves.length === 0 ? (
            <EmptyState
              icon="target"
              title="Nothing to drill yet"
              description="A drill counts reps for one move. Add it first."
              action={<Button label="Add a move" onPress={() => router.push("/move/new")} />}
            />
          ) : null}
          {activeMoves.map((move) => (
            <View key={move.id}>
              <ListRow
                title={move.name}
                detail={`${stageFor(decayState(move, todayIso).effective)} · ${Math.round(decayState(move, todayIso).effective)}`}
                onPress={() => router.push(`/log/drill?moveId=${move.id}`)}
                trailing={<Icon name="play" size={16} tone="accent" />}
              />
              <Gutter size="2" />
            </View>
          ))}
        </>
      ) : null}

      {tab === "links" ? <LinksPanel book={book} todayIso={todayIso} /> : null}

      <Sheet
        open={setSheet}
        onClose={() => setSetSheet(false)}
        title={editingSetId ? "Edit set" : "New set"}
        footer={
          <Box gap="2">
            <Button
              full
              label="Save set"
              disabled={setMoves.length === 0}
              onPress={() => {
                store.saveSet(setName, setMoves, editingSetId);
                setSetSheet(false);
                setSetName("");
                setSetMoves([]);
                setEditingSetId(null);
                setTab("sets");
              }}
            />
            {editingSetId ? (
              <Button
                full
                label="Delete set"
                variant="subtle"
                onPress={() => setConfirmDeleteSet(editingSetId)}
              />
            ) : null}
          </Box>
        }
      >
        <Field label="Name" placeholder="Power round" value={setName} onChangeText={setSetName} />
        <Muted>Pick the moves in order.</Muted>
        <Box gap="2">
          {activeMoves.map((move) => {
            const picked = setMoves.includes(move.id);
            const index = setMoves.indexOf(move.id);
            return (
              <ListRow
                key={move.id}
                title={move.name}
                detail={stageFor(decayState(move, todayIso).effective)}
                onPress={() =>
                  setSetMoves((current) =>
                    current.includes(move.id)
                      ? current.filter((id) => id !== move.id)
                      : [...current, move.id],
                  )
                }
                trailing={
                  <View
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: 6,
                      borderWidth: 1,
                      borderColor: picked ? colors.accent : colors.borderControl,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    {picked ? <Text variant="micro" color="accent">{index + 1}</Text> : null}
                  </View>
                }
              />
            );
          })}
        </Box>
      </Sheet>

      <ConfirmDialog
        open={confirmDeleteSet !== null}
        onClose={() => setConfirmDeleteSet(null)}
        title="Delete this set?"
        body="The moves stay in your vocabulary. Only the set disappears."
        onConfirm={() => {
          if (confirmDeleteSet) store.removeSet(confirmDeleteSet);
          setConfirmDeleteSet(null);
          setSetSheet(false);
          setEditingSetId(null);
          setSetName("");
          setSetMoves([]);
        }}
      />
    </Screen>
  );
}

function ListGap() {
  return <Gutter size="2" />;
}

const MoveRow = memo(function MoveRow({
  move,
  todayIso,
  categoryName,
}: {
  move: Move;
  todayIso: string;
  categoryName: string | undefined;
}) {
  const state = decayState(move, todayIso);
  return (
    <Pressable onPress={() => router.push(`/move/${move.id}`)} accessibilityLabel={move.name}>
      <Surface p="3" gap="2">
        <Row justify="space-between" align="center">
          <Box flex={1} gap="1">
            <Row gap="2" align="center">
              <Text variant="subheading" weight="700" numberOfLines={1}>{move.name}</Text>
              <Badge label={ORIGIN_LABEL[move.origin]} />
            </Row>
            <Muted>
              {categoryName ?? "Move"} · {state.stage} · {state.daysSinceTrained === 0 ? "today" : `${state.daysSinceTrained}d ago`}
              {state.lost > 0 ? ` · −${state.lost}` : ""}
            </Muted>
          </Box>
          <Box align="flex-end" gap="1">
            <Text variant="title">{Math.round(state.effective)}</Text>
            <Text variant="micro" color="textFaint">/ 100</Text>
          </Box>
        </Row>
        <Meter value={state.effective} />
      </Surface>
    </Pressable>
  );
});

function LinksPanel({ book, todayIso }: { book: Book; todayIso: string }) {
  const { roots, childrenByParent } = useMemo(() => {
    const roots: Move[] = [];
    const childrenByParent = new Map<string, Move[]>();
    for (const move of book.moves) {
      if (!move.archived && !move.parentId) roots.push(move);
      if (!move.parentId) continue;
      const siblings = childrenByParent.get(move.parentId);
      if (siblings) siblings.push(move);
      else childrenByParent.set(move.parentId, [move]);
    }
    return { roots, childrenByParent };
  }, [book.moves]);
  const children = book.moves.filter((move) => move.parentId);

  return (
    <>
      <Heading>Links</Heading>
      <Gutter size="2" />
      <Muted>What is connected, what isn't — and the transitions you create along the way.</Muted>
      <Gutter size="4" />
      {children.length === 0 ? (
        <EmptyState
          icon="link"
          title="No lineage yet"
          description="When you make a version or a creation from an existing move, link it here and the tree starts growing."
          action={<Button label="Add a move" icon="add" onPress={() => router.push("/move/new")} />}
        />
      ) : (
        <Box gap="3">
          {roots.map((root) => (
            <LineageNode
              key={root.id}
              move={root}
              childrenByParent={childrenByParent}
              depth={0}
              todayIso={todayIso}
            />
          ))}
        </Box>
      )}
    </>
  );
}

function LineageNode({
  move,
  childrenByParent,
  depth,
  todayIso,
}: {
  move: Move;
  childrenByParent: Map<string, Move[]>;
  depth: number;
  todayIso: string;
}) {
  const children = childrenByParent.get(move.id) ?? [];
  const state = decayState(move, todayIso);
  return (
    <Box gap="2" style={{ marginLeft: depth * 16 }}>
      <Row gap="2" align="center">
        <View style={{ width: 3, height: 28, backgroundColor: "transparent" }} />
        <Divider />
        <Pressable
          onPress={() => router.push(`/move/${move.id}`)}
          accessibilityLabel={move.name}
          style={{ minHeight: 44, justifyContent: "center" }}
        >
          <Row gap="2" align="center">
            <Body>{move.name}</Body>
            <Badge label={`${Math.round(state.effective)}`} />
            {move.origin === "creation" ? <Badge label="yours" tone="accent" /> : null}
          </Row>
        </Pressable>
      </Row>
      {children.map((child) => (
        <LineageNode
          key={child.id}
          move={child}
          childrenByParent={childrenByParent}
          depth={depth + 1}
          todayIso={todayIso}
        />
      ))}
    </Box>
  );
}

function asMoveTab(value: string | undefined): MoveTab {
  return value === "sets" || value === "drill" || value === "links" ? value : "vocabulary";
}
