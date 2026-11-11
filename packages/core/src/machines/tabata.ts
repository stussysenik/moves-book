import { assign, setup } from "xstate";
import { spec } from "./spec";

export interface TabataConfig {
  rounds: number;
  workSeconds: number;
  restSeconds: number;
}

export interface TabataContext extends TabataConfig {
  phase: "work" | "rest";
  round: number;
  remaining: number;
  /** 1-10 body check taken before the protocol. */
  bodyCheck: number | null;
  elapsedSec: number;
}

export type TabataEvent =
  | { type: "CONFIGURE"; config: Partial<TabataConfig> }
  | { type: "SET_BODY_CHECK"; bodyCheck: number | null }
  | { type: "START"; config?: Partial<TabataConfig>; bodyCheck?: number | null }
  | { type: "TICK"; seconds: number }
  | { type: "PAUSE" }
  | { type: "RESUME" }
  | { type: "SKIP_PHASE" }
  | { type: "ABORT" };

export const tabataSpec = spec({
  id: "tabata",
  title: "Tabata protocol",
  purpose:
    "Runs work/rest intervals for N rounds without ever leaving the user in an ambiguous phase. Phase and remaining time are one value, so the screen cannot show 'work' and a rest countdown at once.",
  invariants: [
    "The protocol starts with a body check available but never blocks on it.",
    "A round only increments after its rest phase completes.",
    "Pausing freezes the remaining seconds; ticks in paused are ignored.",
    "The protocol always ends in complete, never in work.",
  ],
  states: [
    { name: "ready", summary: "Configuration visible, clock stopped." },
    { name: "work", summary: "Work interval counting down." },
    { name: "rest", summary: "Rest interval counting down." },
    { name: "paused", summary: "Frozen during either phase, remembers which." },
    { name: "complete", summary: "All rounds done; body-check snapshot available for the session." },
  ],
  events: [
    { type: "CONFIGURE", summary: "Adjust rounds or intervals while the clock is stopped." },
    { type: "SET_BODY_CHECK", summary: "Record the 1-10 body check before starting." },
    { type: "START", summary: "Start with the configured rounds, work and rest." },
    { type: "TICK", summary: "Advance the clock by N seconds." },
    { type: "PAUSE", summary: "Freeze the clock." },
    { type: "RESUME", summary: "Continue the phase that was frozen." },
    { type: "SKIP_PHASE", summary: "Jump to the next phase without waiting." },
    { type: "ABORT", summary: "End early and return to ready." },
  ],
  surface: "Moves → Drill → Tabata",
});

export const tabataMachine = setup({
  types: {
    context: {} as TabataContext,
    events: {} as TabataEvent,
  },
  guards: {
    wasWorking: ({ context }) => context.phase === "work",
    workDone: ({ context }) => context.remaining <= 0,
    restDone: ({ context }) => context.remaining <= 0,
    lastRound: ({ context }) => context.round >= context.rounds,
  },
  actions: {
    decrement: assign({
      remaining: ({ context, event }) =>
        Math.max(0, context.remaining - (event.type === "TICK" ? Math.max(0, event.seconds) : 0)),
      elapsedSec: ({ context, event }) =>
        context.elapsedSec + (event.type === "TICK" ? Math.max(0, event.seconds) : 0),
    }),
    resetForWork: assign({
      phase: "work" as const,
      remaining: ({ context }) => context.workSeconds,
    }),
    resetForRest: assign({
      phase: "rest" as const,
      remaining: ({ context }) => context.restSeconds,
    }),
    nextRound: assign({
      round: ({ context }) => Math.min(context.rounds, context.round + 1),
      phase: "work" as const,
      remaining: ({ context }) => context.workSeconds,
    }),
  },
}).createMachine({
  id: "tabata",
  initial: "ready",
  context: {
    rounds: 8,
    workSeconds: 20,
    restSeconds: 10,
    phase: "work",
    round: 1,
    remaining: 20,
    bodyCheck: null,
    elapsedSec: 0,
  },
  states: {
    ready: {
      on: {
        CONFIGURE: {
          actions: assign({
            rounds: ({ context, event }) =>
              event.type === "CONFIGURE"
                ? clampInt(event.config.rounds, 1, 99, context.rounds)
                : context.rounds,
            workSeconds: ({ context, event }) =>
              event.type === "CONFIGURE"
                ? clampInt(event.config.workSeconds, 1, 600, context.workSeconds)
                : context.workSeconds,
            restSeconds: ({ context, event }) =>
              event.type === "CONFIGURE"
                ? clampInt(event.config.restSeconds, 1, 600, context.restSeconds)
                : context.restSeconds,
          }),
        },
        SET_BODY_CHECK: {
          actions: assign({
            bodyCheck: ({ event }) =>
              event.type === "SET_BODY_CHECK" ? clampBodyCheck(event.bodyCheck) : null,
          }),
        },
        START: {
          target: "work",
          actions: assign({
            rounds: ({ context, event }) =>
              clampInt(event.type === "START" ? event.config?.rounds : undefined, 1, 99, context.rounds),
            workSeconds: ({ context, event }) =>
              clampInt(
                event.type === "START" ? event.config?.workSeconds : undefined,
                1,
                600,
                context.workSeconds,
              ),
            restSeconds: ({ context, event }) =>
              clampInt(
                event.type === "START" ? event.config?.restSeconds : undefined,
                1,
                600,
                context.restSeconds,
              ),
            bodyCheck: ({ context, event }) =>
              event.type === "START" && event.bodyCheck !== undefined
                ? clampBodyCheck(event.bodyCheck)
                : context.bodyCheck,
            phase: "work" as const,
            round: 1,
            remaining: ({ context, event }) =>
              clampInt(
                event.type === "START" ? event.config?.workSeconds : undefined,
                1,
                600,
                context.workSeconds,
              ),
            elapsedSec: 0,
          }),
        },
      },
    },
    work: {
      entry: { type: "resetForWork" },
      always: { guard: "workDone", target: "rest" },
      on: {
        TICK: { actions: "decrement" },
        PAUSE: "paused",
        SKIP_PHASE: "rest",
        ABORT: "ready",
      },
    },
    rest: {
      entry: { type: "resetForRest" },
      always: [
        {
          guard: ({ context }) => context.remaining <= 0 && context.round >= context.rounds,
          target: "complete",
        },
        { guard: "restDone", target: "work", actions: "nextRound" },
      ],
      on: {
        TICK: { actions: "decrement" },
        PAUSE: "paused",
        SKIP_PHASE: { target: "work", actions: "nextRound" },
        ABORT: "ready",
      },
    },
    paused: {
      on: {
        RESUME: [{ guard: "wasWorking", target: "work" }, { target: "rest" }],
        ABORT: "ready",
      },
    },
    complete: {
      on: {
        ABORT: "ready",
      },
    },
  },
});

function clampBodyCheck(value: number | null): number | null {
  if (value === null || Number.isNaN(value)) return null;
  return Math.max(1, Math.min(10, Math.round(value)));
}

function clampInt(value: number | undefined, min: number, max: number, fallback: number): number {
  if (value === undefined || Number.isNaN(value)) return fallback;
  return Math.max(min, Math.min(max, Math.round(value)));
}

export type TabataMachine = typeof tabataMachine;
