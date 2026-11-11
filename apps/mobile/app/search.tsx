import { buildSearchIndex, searchBook, searchMachine, type SearchScope } from "@movesbook/core";
import {
  Badge,
  Box,
  Body,
  Chip,
  EmptyState,
  Field,
  Gutter,
  Heading,
  Icon,
  IconButton,
  Muted,
  Pressable,
  Row,
  Screen,
  Surface,
  Text,
  useTheme,
} from "@movesbook/design";
import { router } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { TextInput, View } from "react-native";
import type { ComponentRef } from "react";
import { useMachine } from "../src/lib/useMachine";
import { useBook } from "../src/providers/AppProvider";

const SCOPES: { value: SearchScope; label: string }[] = [
  { value: "all", label: "All" },
  { value: "features", label: "Features" },
  { value: "moves", label: "Moves" },
  { value: "ideas", label: "Notes" },
];

const KIND_ICON = {
  feature: "info",
  move: "moves",
  note: "notes",
  session: "clock",
  set: "layers",
  plan: "calendar",
} as const;

export default function SearchScreen() {
  const { book } = useBook();
  const { colors } = useTheme();
  const [snapshot, send] = useMachine(searchMachine);
  const [query, setQuery] = useState("");
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const index = useMemo(() => buildSearchIndex(book), [book]);
  const results = useMemo(
    () => searchBook(index, query, snapshot.context.scope),
    [index, query, snapshot.context.scope],
  );

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    send({ type: "SET_RESULTS", results });
  }, [results, send]);

  return (
    <Screen>
      <Row justify="space-between" align="center" style={{ height: 48 }}>
        <Heading>Search</Heading>
        <IconButton icon="close" label="Close search" onPress={() => router.back()} />
      </Row>
      <Gutter size="2" />
      <Row
        align="center"
        gap="2"
        style={{
          borderWidth: 1,
          borderColor: colors.border,
          borderRadius: 10,
          backgroundColor: colors.surface,
          paddingHorizontal: 12,
          height: 48,
        }}
      >
        <Icon name="search" size={16} tone="textFaint" />
        <TextInput
          ref={inputRef}
          value={query}
          onChangeText={(next) => {
            setQuery(next);
            send({ type: "SET_QUERY", query: next });
          }}
          placeholder="Search your notes, journals, plans…"
          placeholderTextColor={colors.textFaint}
          style={{ flex: 1, color: colors.text, fontSize: 15 }}
          accessibilityLabel="Search everything"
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
            title="Your textstream"
            description="Every move, set and session — and every word you ever wrote. Start typing."
          />
        ) : (
          <EmptyState
            icon="search"
            title="No matches"
            description="Nothing in the book answers to that. Try a move name, a category, or a word from a note."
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
                  router.push(result.href as Parameters<typeof router.push>[0]);
                }}
                accessibilityLabel={result.title}
              >
                <View
                  style={{
                    borderWidth: 1,
                    borderColor: focused ? colors.accent : colors.border,
                    backgroundColor: colors.surface,
                    borderRadius: 10,
                  }}
                >
                  <Row p="3" gap="3" align="center">
                    <Icon name={KIND_ICON[result.kind]} size={16} tone="textMuted" />
                    <Box flex={1} gap="1">
                      <Text variant="subheading" weight="600" numberOfLines={1}>{result.title}</Text>
                      <Muted numberOfLines={1}>{result.detail}</Muted>
                    </Box>
                    <Badge label={result.kind} />
                  </Row>
                </View>
              </Pressable>
            );
          })}
        </Box>
      )}

      <Gutter size="4" />
      <Surface tone="bg" p="3">
        <Row justify="space-between">
          <Row gap="2" align="center">
            <Icon name="arrowUp" size={14} tone="textFaint" />
            <Muted>Focus follows the list, no wrap</Muted>
          </Row>
          <Row gap="2">
            <Pressable onPress={() => send({ type: "MOVE_UP" })} accessibilityLabel="Previous result">
              <Text variant="label" color="textMuted">↑</Text>
            </Pressable>
            <Pressable onPress={() => send({ type: "MOVE_DOWN" })} accessibilityLabel="Next result">
              <Text variant="label" color="textMuted">↓</Text>
            </Pressable>
          </Row>
        </Row>
      </Surface>
      <Gutter size="6" />
      <Field label="SCOPE" value={snapshot.context.scope} editable={false} />
      <Muted>Search reads the local book. Nothing leaves the device.</Muted>
    </Screen>
  );
}
