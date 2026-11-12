import { assign, setup } from "xstate";
import { spec } from "./spec";
import type { BattleRound, RoundRole } from "../domain/types";
import { createId } from "../domain/ids";

export interface BattlePlanContext {
  planId: string | null;
  planName: string;
  rounds: BattleRound[];
  activeRoundId: string | null;
  error: string | null;
  dirty: boolean;
}

export type BattlePlanEvent =
  | { type: "LOAD"; planId: string; planName: string; rounds: BattleRound[] }
  | { type: "OPEN_ROUND"; roundId: string }
  | { type: "CLOSE_ROUND" }
  | { type: "ADD_ROUND"; name: string }
  | { type: "REMOVE_ROUND"; roundId: string }
  | { type: "RENAME_ROUND"; roundId: string; name: string }
  | { type: "ADD_ENTRY"; roundId: string }
  | { type: "REMOVE_ENTRY"; roundId: string; entryId: string }
  | { type: "ADD_ITEM"; roundId: string; entryId: string; moveId: string; role: RoundRole }
  | { type: "REMOVE_ITEM"; roundId: string; entryId: string; itemId: string }
  | { type: "SET_ROLE"; roundId: string; entryId: string; itemId: string; role: RoundRole }
  | { type: "SAVE" }
  | { type: "SAVED" }
  | { type: "FAILED"; message: string };

export const battlePlanSpec = spec({
  id: "battle-plan",
  title: "Battle plan",
  purpose:
    "A plan is rounds, rounds are entries, entries are moves with a tension role. Modelling it as a tree instead of a flat list is what makes the Round Arc and the Competition Simulator possible.",
  invariants: [
    "A plan must keep at least one round; removing the last round is ignored.",
    "Items only reference moves; an item is never empty.",
    "Edits are only accepted while not saving.",
    "Round ordering is stable and user-controlled; the arc is derived, never stored.",
  ],
  states: [
    { name: "browsing", summary: "Round list visible; counts and arc preview shown." },
    { name: "editingRound", summary: "A single round is open for entry editing." },
    { name: "saving", summary: "Persisting the whole plan atomically." },
    { name: "error", summary: "Save failed; the in-memory plan is preserved for retry." },
  ],
  events: [
    { type: "LOAD", summary: "Hydrate from storage." },
    { type: "OPEN_ROUND", summary: "Drill into a round." },
    { type: "ADD_ROUND", summary: "Append a round (Prelims, Top 32, …)." },
    { type: "RENAME_ROUND", summary: "Rename a round; blank names are ignored." },
    { type: "ADD_ENTRY", summary: "Entries are the units judges see: one per round turn." },
    { type: "ADD_ITEM", summary: "Add a move with a role." },
    { type: "SET_ROLE", summary: "Retag a move's tension role." },
    { type: "SAVE", summary: "Persist the plan." },
    { type: "SAVED", summary: "Adapter confirms." },
    { type: "FAILED", summary: "Adapter reports failure." },
  ],
  surface: "Battle → Plan",
});

export const battlePlanMachine = setup({
  types: {
    context: {} as BattlePlanContext,
    events: {} as BattlePlanEvent,
  },
  guards: {
    canRemoveRound: ({ context }) => context.rounds.length > 1,
    roundExists: ({ context, event }) => {
      if (!("roundId" in event)) return false;
      return context.rounds.some((round) => round.id === event.roundId);
    },
  },
  actions: {
    touch: assign({ dirty: true, error: null }),
  },
}).createMachine({
  id: "battle-plan",
  initial: "browsing",
  context: {
    planId: null,
    planName: "Untitled plan",
    rounds: [],
    activeRoundId: null,
    error: null,
    dirty: false,
  },
  states: {
    browsing: {
      on: {
        LOAD: {
          actions: assign({
            planId: ({ event }) => (event.type === "LOAD" ? event.planId : null),
            planName: ({ event }) => (event.type === "LOAD" ? event.planName : "Untitled plan"),
            rounds: ({ event }) => (event.type === "LOAD" ? event.rounds : []),
            dirty: false,
            activeRoundId: null,
          }),
        },
        OPEN_ROUND: {
          target: "editingRound",
          actions: assign({
            activeRoundId: ({ event }) => (event.type === "OPEN_ROUND" ? event.roundId : null),
          }),
        },
        ADD_ROUND: {
          actions: assign({
            rounds: ({ context, event }) =>
              event.type === "ADD_ROUND"
                ? [...context.rounds, { id: createId(), name: event.name, entries: [] }]
                : context.rounds,
            dirty: true,
          }),
        },
        REMOVE_ROUND: {
          guard: "canRemoveRound",
          actions: assign({
            rounds: ({ context, event }) =>
              event.type === "REMOVE_ROUND"
                ? context.rounds.filter((round) => round.id !== event.roundId)
                : context.rounds,
            dirty: true,
          }),
        },
        RENAME_ROUND: {
          actions: assign({
            rounds: ({ context, event }) =>
              event.type === "RENAME_ROUND"
                ? context.rounds.map((round) =>
                    round.id === event.roundId
                      ? {
                          ...round,
                          name: event.name.trim().length > 0 ? event.name.trim() : round.name,
                        }
                      : round,
                  )
                : context.rounds,
            dirty: true,
          }),
        },
        ADD_ENTRY: {
          actions: assign({
            rounds: ({ context, event }) =>
              event.type === "ADD_ENTRY"
                ? context.rounds.map((round) =>
                    round.id === event.roundId
                      ? { ...round, entries: [...round.entries, { id: createId(), items: [] }] }
                      : round,
                  )
                : context.rounds,
            dirty: true,
          }),
        },
        SAVE: "saving",
      },
    },
    editingRound: {
      on: {
        CLOSE_ROUND: { target: "browsing", actions: assign({ activeRoundId: null }) },
        ADD_ENTRY: {
          actions: assign({
            rounds: ({ context, event }) =>
              event.type === "ADD_ENTRY"
                ? context.rounds.map((round) =>
                    round.id === event.roundId
                      ? { ...round, entries: [...round.entries, { id: createId(), items: [] }] }
                      : round,
                  )
                : context.rounds,
            dirty: true,
          }),
        },
        REMOVE_ENTRY: {
          actions: assign({
            rounds: ({ context, event }) =>
              event.type === "REMOVE_ENTRY"
                ? context.rounds.map((round) =>
                    round.id === event.roundId
                      ? { ...round, entries: round.entries.filter((entry) => entry.id !== event.entryId) }
                      : round,
                  )
                : context.rounds,
            dirty: true,
          }),
        },
        ADD_ITEM: {
          actions: assign({
            rounds: ({ context, event }) =>
              event.type === "ADD_ITEM"
                ? context.rounds.map((round) =>
                    round.id === event.roundId
                      ? {
                          ...round,
                          entries: round.entries.map((entry) =>
                            entry.id === event.entryId
                              ? {
                                  ...entry,
                                  items: [
                                    ...entry.items,
                                    { id: createId(), moveId: event.moveId, role: event.role, note: "" },
                                  ],
                                }
                              : entry,
                          ),
                        }
                      : round,
                  )
                : context.rounds,
            dirty: true,
          }),
        },
        REMOVE_ITEM: {
          actions: assign({
            rounds: ({ context, event }) =>
              event.type === "REMOVE_ITEM"
                ? context.rounds.map((round) =>
                    round.id === event.roundId
                      ? {
                          ...round,
                          entries: round.entries.map((entry) =>
                            entry.id === event.entryId
                              ? { ...entry, items: entry.items.filter((item) => item.id !== event.itemId) }
                              : entry,
                          ),
                        }
                      : round,
                  )
                : context.rounds,
            dirty: true,
          }),
        },
        SET_ROLE: {
          actions: assign({
            rounds: ({ context, event }) =>
              event.type === "SET_ROLE"
                ? context.rounds.map((round) =>
                    round.id === event.roundId
                      ? {
                          ...round,
                          entries: round.entries.map((entry) =>
                            entry.id === event.entryId
                              ? {
                                  ...entry,
                                  items: entry.items.map((item) =>
                                    item.id === event.itemId ? { ...item, role: event.role } : item,
                                  ),
                                }
                              : entry,
                          ),
                        }
                      : round,
                  )
                : context.rounds,
            dirty: true,
          }),
        },
        SAVE: "saving",
        REMOVE_ROUND: {
          guard: "canRemoveRound",
          actions: assign({
            rounds: ({ context, event }) =>
              event.type === "REMOVE_ROUND"
                ? context.rounds.filter((round) => round.id !== event.roundId)
                : context.rounds,
            activeRoundId: ({ context, event }) =>
              event.type === "REMOVE_ROUND" && context.activeRoundId === event.roundId
                ? null
                : context.activeRoundId,
            dirty: true,
          }),
        },
        RENAME_ROUND: {
          actions: assign({
            rounds: ({ context, event }) =>
              event.type === "RENAME_ROUND"
                ? context.rounds.map((round) =>
                    round.id === event.roundId
                      ? {
                          ...round,
                          name: event.name.trim().length > 0 ? event.name.trim() : round.name,
                        }
                      : round,
                  )
                : context.rounds,
            dirty: true,
          }),
        },
      },
    },
    saving: {
      on: {
        SAVED: { target: "browsing", actions: assign({ dirty: false, error: null }) },
        FAILED: {
          target: "error",
          actions: assign({
            error: ({ event }) => (event.type === "FAILED" ? event.message : "Could not save the plan"),
          }),
        },
      },
    },
    error: {
      on: {
        SAVE: "saving",
      },
    },
  },
});
