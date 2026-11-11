import { assign, setup } from "xstate";
import { spec } from "./spec";

export interface FreestyleContext {
  moveIds: string[];
  usedMoveIds: string[];
  /** Trust Mode hides the prepared list while the round runs. */
  trustMode: boolean;
  revealed: boolean;
  roundSeconds: number;
  remaining: number;
  elapsedSec: number;
}

export type FreestyleEvent =
  | { type: "OPEN"; moveIds?: string[]; trustMode?: boolean; roundSeconds?: number }
  | { type: "ADD_MOVE"; moveId: string }
  | { type: "REMOVE_MOVE"; moveId: string }
  | { type: "SET_TRUST"; trustMode: boolean }
  | { type: "ARM" }
  | { type: "START_ROUND" }
  | { type: "TICK"; seconds: number }
  | { type: "MARK_USED"; moveId: string }
  | { type: "REVEAL" }
  | { type: "PAUSE" }
  | { type: "RESUME" }
  | { type: "END" }
  | { type: "CLOSE" };

export const freestyleSpec = spec({
  id: "freestyle",
  title: "Freestyle + Trust Mode",
  purpose:
    "A freestyle list you prepare, then either tick off round by round or deliberately hide so you dance from the body instead of the list. Trust Mode is a state, not a checkbox sitting next to the list.",
  invariants: [
    "A round cannot start without at least one prepared move.",
    "In Trust Mode the list is hidden while running; REVEAL is the only way back.",
    "Marking a move used never removes it from the prepared list.",
    "Ending a round never loses which moves were actually used.",
    "The clock ends the round at zero; it never runs negative.",
  ],
  states: [
    { name: "closed", summary: "Sheet closed." },
    { name: "building", summary: "Preparing the list." },
    { name: "armed", summary: "List ready, round not started." },
    { name: "running", summary: "Round live, list visible." },
    { name: "trusted", summary: "Round live, list hidden by intent." },
    { name: "paused", summary: "Frozen; remembers whether the list was hidden." },
    { name: "review", summary: "Round over; used/missed moves surfaced." },
  ],
  events: [
    { type: "OPEN", summary: "Open the freestyle sheet." },
    { type: "ADD_MOVE", summary: "Add a move to the list." },
    { type: "REMOVE_MOVE", summary: "Remove a move from the list." },
    { type: "SET_TRUST", summary: "Hide or show the list while preparing." },
    { type: "ARM", summary: "Confirm the list is ready." },
    { type: "START_ROUND", summary: "Start the clock." },
    { type: "TICK", summary: "Advance the clock." },
    { type: "MARK_USED", summary: "Tick a move during the round." },
    { type: "REVEAL", summary: "Break glass: show the hidden list." },
    { type: "PAUSE", summary: "Freeze the round." },
    { type: "RESUME", summary: "Continue the frozen round." },
    { type: "END", summary: "Close the round." },
    { type: "CLOSE", summary: "Discard the list and close." },
  ],
  surface: "Battle → Freestyle",
});

export const freestyleMachine = setup({
  types: {
    context: {} as FreestyleContext,
    events: {} as FreestyleEvent,
  },
  guards: {
    hasMoves: ({ context }) => context.moveIds.length > 0,
    trustModeOn: ({ context }) => context.trustMode,
    wasTrusted: ({ context }) => context.trustMode && !context.revealed,
    timeLeftAfterTick: ({ context, event }) =>
      event.type === "TICK" && context.remaining - Math.max(0, event.seconds) > 0,
  },
  actions: {
    tick: assign({
      remaining: ({ context, event }) =>
        Math.max(0, context.remaining - (event.type === "TICK" ? Math.max(0, event.seconds) : 0)),
      elapsedSec: ({ context, event }) =>
        context.elapsedSec +
        (event.type === "TICK"
          ? Math.min(context.remaining, Math.max(0, event.seconds))
          : 0),
    }),
    addMove: assign({
      moveIds: ({ context, event }) =>
        event.type === "ADD_MOVE" && !context.moveIds.includes(event.moveId)
          ? [...context.moveIds, event.moveId]
          : context.moveIds,
    }),
    markUsed: assign({
      usedMoveIds: ({ context, event }) =>
        event.type === "MARK_USED" && !context.usedMoveIds.includes(event.moveId)
          ? [...context.usedMoveIds, event.moveId]
          : context.usedMoveIds,
    }),
    startClock: assign({
      remaining: ({ context }) => context.roundSeconds,
      elapsedSec: 0,
    }),
  },
}).createMachine({
  id: "freestyle",
  initial: "closed",
  context: {
    moveIds: [],
    usedMoveIds: [],
    trustMode: false,
    revealed: false,
    roundSeconds: 90,
    remaining: 90,
    elapsedSec: 0,
  },
  states: {
    closed: {
      on: {
        OPEN: {
          target: "building",
          actions: assign({
            moveIds: ({ event }) => (event.type === "OPEN" ? (event.moveIds ?? []) : []),
            trustMode: ({ event }) => (event.type === "OPEN" ? Boolean(event.trustMode) : false),
            roundSeconds: ({ event }) =>
              event.type === "OPEN" && event.roundSeconds ? event.roundSeconds : 90,
            remaining: ({ event }) =>
              event.type === "OPEN" && event.roundSeconds ? event.roundSeconds : 90,
            usedMoveIds: [],
            revealed: false,
            elapsedSec: 0,
          }),
        },
      },
    },
    building: {
      on: {
        ADD_MOVE: { actions: "addMove" },
        REMOVE_MOVE: {
          actions: assign({
            moveIds: ({ context, event }) =>
              event.type === "REMOVE_MOVE"
                ? context.moveIds.filter((id) => id !== event.moveId)
                : context.moveIds,
          }),
        },
        SET_TRUST: {
          actions: assign({
            trustMode: ({ event }) => (event.type === "SET_TRUST" ? event.trustMode : false),
          }),
        },
        ARM: { guard: "hasMoves", target: "armed" },
        CLOSE: "closed",
      },
    },
    armed: {
      on: {
        START_ROUND: [
          { guard: "trustModeOn", target: "trusted", actions: "startClock" },
          { target: "running", actions: "startClock" },
        ],
        ADD_MOVE: { actions: "addMove" },
        REMOVE_MOVE: {
          actions: assign({
            moveIds: ({ context, event }) =>
              event.type === "REMOVE_MOVE"
                ? context.moveIds.filter((id) => id !== event.moveId)
                : context.moveIds,
          }),
        },
        SET_TRUST: {
          actions: assign({
            trustMode: ({ event }) => (event.type === "SET_TRUST" ? event.trustMode : false),
          }),
        },
        CLOSE: "closed",
      },
    },
    running: {
      on: {
        TICK: [
          { guard: "timeLeftAfterTick", actions: "tick" },
          { target: "review", actions: "tick" },
        ],
        MARK_USED: { actions: "markUsed" },
        PAUSE: "paused",
        END: "review",
      },
    },
    trusted: {
      on: {
        TICK: [
          { guard: "timeLeftAfterTick", actions: "tick" },
          { target: "review", actions: "tick" },
        ],
        REVEAL: { target: "running", actions: assign({ revealed: true }) },
        PAUSE: "paused",
        END: "review",
      },
    },
    paused: {
      on: {
        RESUME: [{ guard: "wasTrusted", target: "trusted" }, { target: "running" }],
        END: "review",
      },
    },
    review: {
      on: {
        CLOSE: "closed",
        OPEN: {
          target: "building",
          actions: assign({
            usedMoveIds: [],
            revealed: false,
            elapsedSec: 0,
            remaining: ({ context }) => context.roundSeconds,
          }),
        },
      },
    },
  },
});
