import { buildSearchIndex, searchBook, searchMachine, type SearchScope } from "@movesbook/core";
import {
  Badge,
  Box,
  Chip,
  EmptyState,
  Gutter,
  Heading,
  Icon,
  IconButton,
  Muted,
  Pressable,
  RADIUS,
  Row,
  Screen,
  Surface,
  Text,
  Title,
  space,
  useTheme,
} from "@movesbook/design";
import { router } from "expo-router";
import { dismiss } from "../src/lib/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { TextInput, View } from "react-native";
import type { ComponentRef } from "react";
import { useMachine } from "../src/lib/useMachine";
import { useBook } from "../src/providers/AppProvider";

const SCOPES: { value: SearchScope; label: string }[] = [
  { value: "features", label: "Features" },
  { value: "moves", label: "Moves" },
  { value: "ideas", label: "Ideas" },
  { value: "habits", label: "Habits" },
  { value: "routines", label: "Routines" },
];

const KIND_ICON = {
  feature: "info",
  move: "moves",
  note: "notes",
  session: "clock",
  set: "layers",
  plan: "calendar",
  habit: "activity",
} as const;

export default function SearchScreen() {
  const { book } = useBook();
  const { colors } = useTheme();
  const [snapshot, send] = useMachine(searchMachine);
  const [focused, setFocused] = useState(false);
  const query = snapshot.context.query;
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const index = useMemo(() => buildSearchIndex(book), [book]);
  const results = useMemo(
    () => searchBook(index, query, snapshot.context.scope),
    [index, query, snapshot.context.scope],
  );

  useEffect(() => {
    send({ type: "OPEN" });
    inputRef.current?.focus();
    // The machine is the query's single owner; reopening keeps the last query.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    send({ type: "SET_RESULTS", results });
  }, [results, send]);

  return (
    <Screen>
      <Row justify="space-between" align="center" style={{ height: 48 }}>
        <Title>Search</Title>
        <IconButton icon="close" label="Close search" onPress={() => dismiss("/")} />
      </Row>
      <Gutter size="2" />
      <Row
        align="center"
        gap="2"
        style={{
          borderWidth: 1,
          borderColor: focused ? colors.accent : colors.borderControl,
          borderRadius: RADIUS.md,
          backgroundColor: colors.surface,
          paddingHorizontal: space("3"),
          height: space("12"),
        }}
      >
        <Icon name="search" size={16} tone="textFaint" />
        <TextInput
          ref={inputRef}
          value={query}
          onChangeText={(next) => send({ type: "SET_QUERY", query: next })}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onKeyPress={({ nativeEvent }) => {
            if (nativeEvent.key === "ArrowDown") send({ type: "MOVE_DOWN" });
            if (nativeEvent.key === "ArrowUp") send({ type: "MOVE_UP" });
          }}
          placeholder="Search moves, sets, notes, habits"
          placeholderTextColor={colors.textFaint}
          style={{
            flex: 1,
            color: colors.text,
            fontSize: 16,
            outlineStyle: "solid",
            outlineWidth: 0,
          }}
          accessibilityLabel="Search your book"
          autoCorrect={false}
          returnKeyType="search"
        />
      </Row>

      <Gutter size="3" />
      <Row gap="2" wrap>
        {SCOPES.map((scope) => (
          <Chip
            key={scope.value}
            label={scope.label}
            active={snapshot.context.scope === scope.value}
            onPress={() => send({ type: "SET_SCOPE", scope: scope.value })}
          />
        ))}
      </Row>

      <Gutter size="4" />
      {results.length === 0 ? (
        query.trim().length === 0 ? (
          <EmptyState
            icon="search"
            title="Search the book"
            description="Moves, sets, sessions, notes, habits and features. All of it stays on this device."
          />
        ) : (
          <EmptyState
            icon="search"
            title="No matches"
            description="Try a move name, a category, or a word from a note."
          />
        )
      ) : (
        <Box gap="2">
          {results.map((result, index) => {
            const focused = snapshot.context.focusedIndex === index;
            return (
              <Pressable
                key={result.id}
                onPress={() => {
                  send({ type: "SELECT", index });
                  send({ type: "RUN_SUCCEEDED" });
                  router.replace(result.href as Parameters<typeof router.replace>[0]);
                }}
                accessibilityLabel={result.title}
              >
                <View
                  style={{
                    borderWidth: 1,
                    borderColor: focused ? colors.accent : colors.border,
                    backgroundColor: colors.surface,
                    borderRadius: RADIUS.md,
                  }}
                >
                  <Row p="3" gap="3" align="center">
                    <Icon name={KIND_ICON[result.kind]} size={16} tone="textMuted" />
                    <Box flex={1} gap="1">
                      <Text variant="subheading" weight="600" numberOfLines={1}>{result.title}</Text>
                      <Muted numberOfLines={2}>{result.detail}</Muted>
                    </Box>
                    <Badge label={result.kind} />
                  </Row>
                </View>
              </Pressable>
            );
          })}
        </Box>
      )}

      {results.length > 0 ? (
        <>
          <Gutter size="4" />
          <Surface tone="bg" p="3">
            <Row justify="space-between" align="center">
              <Muted>Search reads only this device.</Muted>
              <Row gap="2">
                <Pressable
                  onPress={() => send({ type: "MOVE_UP" })}
                  accessibilityLabel="Previous result"
                  style={{ minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center" }}
                >
                  <Text variant="label" color="textMuted">
                    ↑
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => send({ type: "MOVE_DOWN" })}
                  accessibilityLabel="Next result"
                  style={{ minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center" }}
                >
                  <Text variant="label" color="textMuted">
                    ↓
                  </Text>
                </Pressable>
              </Row>
            </Row>
          </Surface>
        </>
      ) : null}
    </Screen>
  );
}
