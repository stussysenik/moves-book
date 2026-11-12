import { assign, setup } from "xstate";
import { spec } from "./spec";

export type SearchScope = "all" | "features" | "moves" | "ideas" | "habits" | "routines";

export interface SearchResult {
  id: string;
  kind: "feature" | "move" | "note" | "session" | "set" | "plan" | "habit";
  title: string;
  detail: string;
  href: string;
}

export interface SearchContext {
  query: string;
  scope: SearchScope;
  results: SearchResult[];
  focusedIndex: number;
  executed: SearchResult | null;
}

export type SearchEvent =
  | { type: "OPEN" }
  | { type: "SET_QUERY"; query: string }
  | { type: "SET_SCOPE"; scope: SearchScope }
  | { type: "SET_RESULTS"; results: SearchResult[] }
  | { type: "MOVE_DOWN" }
  | { type: "MOVE_UP" }
  | { type: "SELECT"; index?: number }
  | { type: "RUN_SUCCEEDED" }
  | { type: "CLOSE" };

export const searchSpec = spec({
  id: "search",
  title: "Search / TextStream",
  purpose:
    "Global search over moves, sets, sessions, plans and every note ever written. Focus is explicit state so keyboard navigation is testable and never wraps unexpectedly.",
  invariants: [
    "Focus never wraps: ArrowDown on the last result stays on the last result.",
    "Focus resets to 0 whenever the query or scope changes.",
    "SELECT is ignored when there are no results.",
    "Closing search preserves the query for the next open in the same session.",
  ],
  states: [
    { name: "closed", summary: "Search sheet hidden." },
    { name: "idle", summary: "Open with an empty query; scope chips visible." },
    { name: "results", summary: "At least one result; focus is meaningful." },
    { name: "empty", summary: "Query has no matches; a real state, not an error." },
    { name: "executing", summary: "Navigating to the chosen result." },
  ],
  events: [
    { type: "OPEN", summary: "Show search." },
    { type: "SET_QUERY", summary: "Change the text." },
    { type: "SET_SCOPE", summary: "Filter by content type." },
    { type: "SET_RESULTS", summary: "Adapter supplies matches." },
    { type: "MOVE_DOWN", summary: "Next result, clamped." },
    { type: "MOVE_UP", summary: "Previous result, clamped." },
    { type: "SELECT", summary: "Open the focused result." },
    { type: "CLOSE", summary: "Dismiss." },
  ],
  surface: "Global search (top bar)",
});

export const searchMachine = setup({
  types: {
    context: {} as SearchContext,
    events: {} as SearchEvent,
  },
  guards: {
    hasResults: ({ context }) => context.results.length > 0,
    hasQuery: ({ context }) => context.query.trim().length > 0,
  },
}).createMachine({
  id: "search",
  initial: "closed",
  context: {
    query: "",
    scope: "all",
    results: [],
    focusedIndex: 0,
    executed: null,
  },
  states: {
    closed: {
      on: {
        OPEN: [
          { guard: "hasResults", target: "results" },
          { guard: "hasQuery", target: "empty" },
          { target: "idle" },
        ],
      },
    },
    idle: {
      on: {
        SET_QUERY: {
          target: "empty",
          actions: assign({ query: ({ event }) => (event.type === "SET_QUERY" ? event.query : ""), focusedIndex: 0 }),
        },
        SET_SCOPE: {
          actions: assign({
            scope: ({ event }) => (event.type === "SET_SCOPE" ? event.scope : "all"),
            focusedIndex: 0,
          }),
        },
        SET_RESULTS: [
          {
            guard: ({ event }) => event.type === "SET_RESULTS" && event.results.length > 0,
            target: "results",
            actions: assign({
              results: ({ event }) => (event.type === "SET_RESULTS" ? event.results : []),
              focusedIndex: 0,
            }),
          },
        ],
        CLOSE: "closed",
      },
    },
    empty: {
      on: {
        SET_QUERY: {
          actions: assign({ query: ({ event }) => (event.type === "SET_QUERY" ? event.query : ""), focusedIndex: 0 }),
        },
        SET_SCOPE: {
          actions: assign({
            scope: ({ event }) => (event.type === "SET_SCOPE" ? event.scope : "all"),
            focusedIndex: 0,
          }),
        },
        SET_RESULTS: [
          {
            guard: ({ event }) => event.type === "SET_RESULTS" && event.results.length > 0,
            target: "results",
            actions: assign({
              results: ({ event }) => (event.type === "SET_RESULTS" ? event.results : []),
              focusedIndex: 0,
            }),
          },
        ],
        CLOSE: "closed",
      },
    },
    results: {
      on: {
        SET_QUERY: [
          { guard: ({ event }) => event.type === "SET_QUERY" && event.query.trim().length === 0, target: "idle" },
          {
            target: "results",
            actions: assign({
              query: ({ event }) => (event.type === "SET_QUERY" ? event.query : ""),
              focusedIndex: 0,
            }),
          },
        ],
        SET_SCOPE: {
          actions: assign({
            scope: ({ event }) => (event.type === "SET_SCOPE" ? event.scope : "all"),
            focusedIndex: 0,
          }),
        },
        SET_RESULTS: [
          {
            guard: ({ event }) => event.type === "SET_RESULTS" && event.results.length > 0,
            actions: assign({
              results: ({ event }) => (event.type === "SET_RESULTS" ? event.results : []),
              focusedIndex: 0,
            }),
          },
          { target: "empty", actions: assign({ results: [] }) },
        ],
        MOVE_DOWN: {
          actions: assign({
            focusedIndex: ({ context }) => Math.min(context.results.length - 1, context.focusedIndex + 1),
          }),
        },
        MOVE_UP: {
          actions: assign({ focusedIndex: ({ context }) => Math.max(0, context.focusedIndex - 1) }),
        },
        SELECT: {
          guard: "hasResults",
          target: "executing",
          actions: assign({
            executed: ({ context, event }) =>
              context.results[event.type === "SELECT" && event.index !== undefined ? event.index : context.focusedIndex] ??
              null,
          }),
        },
        CLOSE: "closed",
      },
    },
    executing: {
      on: {
        RUN_SUCCEEDED: "closed",
        CLOSE: "closed",
      },
    },
  },
});
