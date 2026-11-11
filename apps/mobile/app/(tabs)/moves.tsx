import {
  decayState,
  masteryDistribution,
  stageFor,
  stageProgress,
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
  useTheme,
} from "@movesbook/design";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import { View } from "react-native";
import { AppBar } from "../../src/components/AppBar";
import { PaywallSheet, usePremium } from "../../src/components/PremiumGate";
import { useBook } from "../../src/providers/AppProvider";

type MoveTab = "vocabulary" | "sets" | "drill" | "links" | "create";
type MoveSort = "recent" | "level" | "name" | "stage";

const ORIGIN_LABEL: Record<MoveOrigin, string> = {
  foundation: "Foundation",
  version: "My version",
  creation: "My creation",
};

const CREATE_TOOLS: {
  id: string;
  title: string;
  description: string;
  icon: React.ComponentProps<typeof Icon>["name"];
  premium: boolean;
}[] = [
  { id: "explore", title: "Explore", description: "Constraints breed invention — the weirder the combo, the more original the result.", icon: "compass", premium: true },
  { id: "remix", title: "Restore / Remix / Rebuild", description: "Three ways to evolve your existing vocabulary. Pick a move and choose your path.", icon: "remix", premium: true },
  { id: "combine", title: "Combine", description: "Spin random combinations from your library. The stranger the combo, the more you learn.", icon: "shuffle", premium: true },
  { id: "flow", title: "Flow", description: "Ride the music. Stop thinking. Move with what you hear.", icon: "music", premium: true },
  { id: "switch", title: "Switch", description: "Switch between your categories on the beat, as the app calls them.", icon: "link", premium: true },
];

export default function MovesScreen() {
  const { book, store } = useBook();
  const { colors } = useTheme();
  const [tab, setTab] = useState<MoveTab>("vocabulary");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string | "all">("all");
  const [sort, setSort] = useState<MoveSort>("recent");
  const [setSheet, setSetSheet] = useState(false);
  const [setName, setSetName] = useState("");
  const [setMoves, setSetMoves] = useState<string[]>([]);
  const [paywall, setPaywall] = useState<string | null>(null);
  const premium = usePremium();

  const todayIso = store.today;
  const activeMoves = useMemo(() => book.moves.filter((move) => !move.archived), [book.moves]);
  const distribution = useMemo(
    () => masteryDistribution(activeMoves, (move) => decayState(move, todayIso).effective),
    [activeMoves, todayIso],
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const list = activeMoves.filter((move) => {
      const matchesQuery = needle.length === 0 || move.name.toLowerCase().includes(needle);
      const matchesCategory = category === "all" || move.categoryId === category;
      return matchesQuery && matchesCategory;
    });
    const sorted = [...list];
    if (sort === "level") {
      sorted.sort((a, b) => decayState(b, todayIso).effective - decayState(a, todayIso).effective);
    } else if (sort === "name") {
      sorted.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sort === "stage") {
      sorted.sort((a, b) => stageFor(decayState(b, todayIso).effective).localeCompare(stageFor(decayState(a, todayIso).effective)));
    } else {
      sorted.sort((a, b) => (b.lastTrainedAt ?? "").localeCompare(a.lastTrainedAt ?? ""));
    }
    return sorted;
  }, [activeMoves, query, category, sort, todayIso]);

  const openTool = (tool: (typeof CREATE_TOOLS)[number]) => {
    if (tool.premium && !premium.entitled) {
      premium.request("explore");
      setPaywall(tool.title);
      return;
    }
    if (tool.id === "combine") {
      const picks = [...activeMoves].sort(() => Math.random() - 0.5).slice(0, 3);
      if (picks.length < 2) return;
      setSetMoves(picks.map((move) => move.id));
      setSetName(`Combine · ${picks.map((move) => move.name).join(" + ").slice(0, 40)}`);
      setSetSheet(true);
      return;
    }
    router.push("/reports");
  };

  return (
    <Screen>
      <AppBar />
      <Gutter size="3" />
      <Segmented
        value={tab}
        onChange={setTab}
        options={[
          { value: "vocabulary", label: "Vocabulary" },
          { value: "sets", label: "Sets", badge: book.sets.length || undefined },
          { value: "drill", label: "Drill" },
          { value: "links", label: "Links" },
          { value: "create", label: "Create" },
        ]}
      />
      <Gutter size="4" />

      {tab === "vocabulary" ? (
        <>
          <Row justify="space-between" align="flex-end">
            <Box gap="1">
              <Label>THE LIBRARY</Label>
              <Heading>{activeMoves.length} moves</Heading>
            </Box>
            <Button label="Add move" size="sm" icon="add" onPress={() => router.push("/move/new")} />
          </Row>
          <Gutter size="3" />
          <Surface p="3" gap="3">
            <Row justify="space-between" align="center">
              <Label>MASTERY</Label>
              <Muted>
                {distribution.owned} owned · {distribution.solidOrBetter} solid+
              </Muted>
            </Row>
            <Row gap="0" align="flex-end" style={{ height: 34 }}>
              {distribution.buckets.map((bucket) => (
                <Pressable
                  key={bucket.stage}
                  onPress={() => setSort("stage")}
                  accessibilityLabel={`${bucket.stage}: ${bucket.count}`}
                  style={{ flex: 1 }}
                >
                  <View
                    style={{
                      height: Math.max(3, (bucket.count / Math.max(1, distribution.total)) * 32),
                      backgroundColor: bucket.count > 0 ? colors.accent : colors.surfaceRaised,
                      marginHorizontal: 1,
                      borderRadius: 2,
                      opacity: bucket.count > 0 ? 0.35 + (bucket.index / 10) * 0.65 : 1,
                    }}
                  />
                </Pressable>
              ))}
            </Row>
            <Muted>Trying it → Owned. Each bar is one honest stage.</Muted>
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
          <Row gap="2">
            {(["recent", "level", "name", "stage"] as MoveSort[]).map((option) => (
              <Chip key={option} label={option} active={sort === option} onPress={() => setSort(option)} />
            ))}
          </Row>

          <Gutter size="3" />
          {filtered.length === 0 ? (
            <EmptyState
              icon="moves"
              title="Nothing filed here"
              description="No moves match this slice. Widen the filter, or add the move you're working on."
              action={<Button label="Add move" icon="add" onPress={() => router.push("/move/new")} />}
            />
          ) : (
            <Box gap="2">
              {filtered.map((move) => (
                <MoveRow key={move.id} move={move} book={book} todayIso={todayIso} />
              ))}
            </Box>
          )}
        </>
      ) : null}

      {tab === "sets" ? (
        <>
          <Row justify="space-between" align="center">
            <Heading>Sets</Heading>
            <Button label="New set" size="sm" icon="add" onPress={() => setSetSheet(true)} />
          </Row>
          <Gutter size="2" />
          <Muted>Group moves the way you actually train them — not the way a syllabus does.</Muted>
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
                <Surface key={set.id} p="4" gap="2" onPress={() => router.push("/log/training")}>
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
              <Heading>FlashCards</Heading>
              <Badge label={premium.entitled ? "open" : "premium"} tone={premium.entitled ? "accent" : "neutral"} />
            </Row>
            <Muted>See the set name, recall every move inside.</Muted>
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
          <SectionHeader title="PICK A MOVE TO DRILL" />
          <Gutter size="2" />
          {activeMoves.slice(0, 12).map((move) => (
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

      {tab === "create" ? (
        <>
          <Heading>Create</Heading>
          <Gutter size="2" />
          <Muted>Tools that force new movement. The app never writes a combo for you — it just changes the constraints.</Muted>
          <Gutter size="4" />
          <Box gap="3">
            {CREATE_TOOLS.map((tool) => (
              <Surface key={tool.id} rail="accent" p="4" gap="1" onPress={() => openTool(tool)}>
                <Row justify="space-between" align="center">
                  <Row gap="2" align="center">
                    <Icon name={tool.icon} size={18} tone="accent" />
                    <Text variant="subheading" weight="700">{tool.title}</Text>
                  </Row>
                  {!premium.entitled ? <Badge label="premium" /> : null}
                </Row>
                <Muted>{tool.description}</Muted>
              </Surface>
            ))}
          </Box>
        </>
      ) : null}

      <Sheet
        open={setSheet}
        onClose={() => setSetSheet(false)}
        title="New set"
        footer={
          <Button
            full
            label="Save set"
            disabled={setMoves.length === 0}
            onPress={() => {
              store.saveSet(setName, setMoves);
              setSetSheet(false);
              setSetName("");
              setSetMoves([]);
              setTab("sets");
            }}
          />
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
                      borderColor: picked ? colors.accent : colors.border,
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

      <PaywallSheet open={paywall !== null} onClose={() => setPaywall(null)} feature={paywall} />
    </Screen>
  );
}

function MoveRow({ move, book, todayIso }: { move: Move; book: Book; todayIso: string }) {
  const state = decayState(move, todayIso);
  const category = book.categories.find((candidate) => candidate.id === move.categoryId);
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
              {category?.name ?? "Move"} · {state.stage} · {state.daysSinceTrained === 0 ? "today" : `${state.daysSinceTrained}d ago`}
              {state.lost > 0 ? ` · −${state.lost}` : ""}
            </Muted>
          </Box>
          <Box align="flex-end" gap="1">
            <Text variant="title">{Math.round(state.effective)}</Text>
            <Text variant="micro" color="textFaint">/ 100</Text>
          </Box>
        </Row>
        <Meter value={state.effective} />
        <View style={{ flexDirection: "row", gap: 3 }}>
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((index) => (
            <View
              key={index}
              style={{
                flex: 1,
                height: 2,
                borderRadius: 1,
                backgroundColor:
                  index <= Math.floor(state.effective / 10) ? undefined : undefined,
              }}
            />
          ))}
        </View>
      </Surface>
    </Pressable>
  );
}

function LinksPanel({ book, todayIso }: { book: Book; todayIso: string }) {
  const roots = book.moves.filter((move) => !move.parentId && !move.archived);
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
            <LineageNode key={root.id} move={root} book={book} depth={0} todayIso={todayIso} />
          ))}
        </Box>
      )}
    </>
  );
}

function LineageNode({
  move,
  book,
  depth,
  todayIso,
}: {
  move: Move;
  book: Book;
  depth: number;
  todayIso: string;
}) {
  const children = book.moves.filter((candidate) => candidate.parentId === move.id);
  const state = decayState(move, todayIso);
  return (
    <Box gap="2" style={{ marginLeft: depth * 16 }}>
      <Row gap="2" align="center">
        <View style={{ width: 3, height: 28, backgroundColor: "transparent" }} />
        <Divider />
        <Pressable onPress={() => router.push(`/move/${move.id}`)} accessibilityLabel={move.name}>
          <Row gap="2" align="center">
            <Body>{move.name}</Body>
            <Badge label={`${Math.round(state.effective)}`} />
            {move.origin === "creation" ? <Badge label="yours" tone="accent" /> : null}
          </Row>
        </Pressable>
      </Row>
      {children.map((child) => (
        <LineageNode key={child.id} move={child} book={book} depth={depth + 1} todayIso={todayIso} />
      ))}
    </Box>
  );
}
