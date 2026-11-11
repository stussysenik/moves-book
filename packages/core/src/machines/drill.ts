import { assign, setup } from "xstate";
import { spec } from "./spec";

export interface DrillContext {
  moveId: string | null;
  reps: number;
  target: number | null;
  elapsedSec: number;
  /** Reps recorded before the current run, for resuming an interrupted drill. */
  carriedReps: number;
}

export type DrillEvent =
  | { type: "START"; moveId: string | null; target?: number | null }
  | { type: "TICK"; seconds: number }
  | { type: "ADD_REPS"; amount: number }
  | { type: "SET_REPS"; reps: number }
  | { type: "SET_TARGET"; target: number | null }
  | { type: "PAUSE" }
  | { type: "RESUME" }
  | { type: "FINISH" }
  | { type: "RESET" };

export const drillSpec = spec({
  id: "drill",
  title: "Drill counter",
  purpose:
    "Counts reps for one move while keeping the clock honest. The clock is an adapter concern: the machine only consumes TICK events, so it is deterministic in tests and identical on every platform.",
  invariants: [
    "A drill can never finish with zero reps.",
    "Ticks are ignored while paused, so elapsed time never runs in the background.",
    "FINISH is ignored unless the machine is running or paused.",
    "Starting a new drill resets reps but keeps the target from the caller.",
  ],
  states: [
    { name: "idle", summary: "Nothing counting; the start control is the only way in." },
    { name: "running", summary: "Reps and seconds advance." },
    { name: "paused", summary: "Frozen; reps still editable." },
    { name: "finished", summary: "Terminal until RESET; the result is ready to log." },
  ],
  events: [
    { type: "START", summary: "Begin a drill for a move, optionally with a rep target." },
    { type: "TICK", summary: "Add elapsed seconds (adapter-supplied, 1s cadence)." },
    { type: "ADD_REPS", summary: "Add reps from the tap counter." },
    { type: "SET_REPS", summary: "Correct the count directly." },
    { type: "SET_TARGET", summary: "Change the rep target mid-drill." },
    { type: "PAUSE", summary: "Freeze time and counting." },
    { type: "RESUME", summary: "Continue from the frozen state." },
    { type: "FINISH", summary: "Close the drill when at least one rep exists." },
    { type: "RESET", summary: "Return to idle with a clean slate." },
  ],
  surface: "Moves → Drill → session",
});

export const drillMachine = setup({
  types: {
    context: {} as DrillContext,
    events: {} as DrillEvent,
  },
  guards: {
    hasReps: ({ context }) => context.reps > 0,
  },
  actions: {
    addReps: assign({
      reps: ({ context, event }) =>
        event.type === "ADD_REPS"
          ? Math.max(0, Math.min(9999, context.reps + event.amount))
          : context.reps,
    }),
  },
}).createMachine({
  id: "drill",
  initial: "idle",
  context: { moveId: null, reps: 0, target: null, elapsedSec: 0, carriedReps: 0 },
  states: {
    idle: {
      on: {
        SET_TARGET: {
          actions: assign({
            target: ({ event }) => (event.type === "SET_TARGET" ? event.target : null),
          }),
        },
        START: {
          target: "running",
          actions: assign({
            moveId: ({ event }) => (event.type === "START" ? event.moveId : null),
            target: ({ event, context }) =>
              event.type === "START" ? (event.target ?? context.target) : context.target,
            reps: 0,
            elapsedSec: 0,
          }),
        },
      },
    },
    running: {
      on: {
        TICK: {
          actions: assign({
            elapsedSec: ({ context, event }) =>
              event.type === "TICK" ? context.elapsedSec + Math.max(0, event.seconds) : context.elapsedSec,
          }),
        },
        ADD_REPS: { actions: "addReps" },
        SET_REPS: {
          actions: assign({
            reps: ({ event }) =>
              event.type === "SET_REPS" ? Math.max(0, Math.min(9999, Math.round(event.reps))) : 0,
          }),
        },
        SET_TARGET: {
          actions: assign({
            target: ({ event }) => (event.type === "SET_TARGET" ? event.target : null),
          }),
        },
        PAUSE: "paused",
        FINISH: { guard: "hasReps", target: "finished" },
      },
    },
    paused: {
      on: {
        RESUME: "running",
        ADD_REPS: { actions: "addReps" },
        SET_REPS: {
          actions: assign({
            reps: ({ event }) =>
              event.type === "SET_REPS" ? Math.max(0, Math.min(9999, Math.round(event.reps))) : 0,
          }),
        },
        FINISH: { guard: "hasReps", target: "finished" },
      },
    },
    finished: {
      on: {
        RESET: {
          target: "idle",
          actions: assign({
            reps: 0,
            elapsedSec: 0,
            carriedReps: ({ context }) => context.reps,
          }),
        },
      },
    },
  },
});

export type DrillMachine = typeof drillMachine;
