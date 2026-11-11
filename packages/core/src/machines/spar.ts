import { assign, setup } from "xstate";
import { spec } from "./spec";

export type SparPhase = "round" | "break";

export interface SparContext {
  mode: "solo" | "duo";
  partnerId: string | null;
  roundSeconds: number;
  breakSeconds: number;
  totalRounds: number;
  round: number;
  remaining: number;
  elapsedSec: number;
  phase: SparPhase;
}

export type SparEvent =
  | {
      type: "CONFIGURE";
      config: Partial<
        Pick<SparContext, "mode" | "partnerId" | "roundSeconds" | "breakSeconds" | "totalRounds">
      >;
    }
  | {
      type: "START";
      mode: "solo" | "duo";
      partnerId?: string | null;
      roundSeconds?: number;
      breakSeconds?: number;
      rounds?: number;
    }
  | { type: "TICK"; seconds: number }
  | { type: "NEXT" }
  | { type: "PAUSE" }
  | { type: "RESUME" }
  | { type: "END" };

export const sparSpec = spec({
  id: "spar",
  title: "Spar",
  purpose:
    "Round-based sparring for one dancer or two. Break is a real state, not a boolean, so the UI can never show a round timer during a break.",
  invariants: [
    "Round never exceeds totalRounds.",
    "Ending before the last round still produces a reviewable result.",
    "Ticks are ignored while paused.",
    "Solo and duo share the same lifecycle; only partnerId differs.",
  ],
  states: [
    { name: "setup", summary: "Choose mode, round length and number of rounds." },
    { name: "round", summary: "A round is running." },
    { name: "break", summary: "Between rounds, short recovery." },
    { name: "paused", summary: "Frozen, remembers round or break." },
    { name: "review", summary: "Terminal summary ready to log." },
  ],
  events: [
    { type: "CONFIGURE", summary: "Adjust mode, partner, round length or rounds before starting." },
    { type: "START", summary: "Begin sparring with the chosen configuration." },
    { type: "TICK", summary: "Advance the clock." },
    { type: "NEXT", summary: "Move to the next round or skip a break." },
    { type: "PAUSE", summary: "Freeze." },
    { type: "RESUME", summary: "Continue." },
    { type: "END", summary: "Finish early." },
  ],
  surface: "Battle → Breakers → Start spar, Home → Log today",
});

export const sparMachine = setup({
  types: {
    context: {} as SparContext,
    events: {} as SparEvent,
  },
  guards: {
    wasRound: ({ context }) => context.phase === "round",
    roundOver: ({ context }) => context.remaining <= 0,
    breakOver: ({ context }) => context.remaining <= 0,
    lastRound: ({ context }) => context.round >= context.totalRounds,
    hasNextRound: ({ context }) => context.round < context.totalRounds,
  },
  actions: {
    tick: assign({
      remaining: ({ context, event }) =>
        Math.max(0, context.remaining - (event.type === "TICK" ? Math.max(0, event.seconds) : 0)),
      elapsedSec: ({ context, event }) =>
        context.elapsedSec + (event.type === "TICK" ? Math.max(0, event.seconds) : 0),
    }),
    enterBreak: assign({
      phase: "break" as const,
      remaining: ({ context }) => context.breakSeconds,
    }),
    enterRound: assign({
      phase: "round" as const,
      remaining: ({ context }) => context.roundSeconds,
      round: ({ context }) => Math.min(context.totalRounds, context.round + 1),
    }),
  },
}).createMachine({
  id: "spar",
  initial: "setup",
  context: {
    mode: "solo",
    partnerId: null,
    roundSeconds: 90,
    breakSeconds: 30,
    totalRounds: 3,
    round: 1,
    remaining: 90,
    elapsedSec: 0,
    phase: "round",
  },
  states: {
    setup: {
      on: {
        CONFIGURE: {
          actions: assign({
            mode: ({ context, event }) =>
              event.type === "CONFIGURE" ? (event.config.mode ?? context.mode) : context.mode,
            partnerId: ({ context, event }) =>
              event.type === "CONFIGURE"
                ? event.config.partnerId !== undefined
                  ? event.config.partnerId
                  : context.partnerId
                : context.partnerId,
            roundSeconds: ({ context, event }) =>
              event.type === "CONFIGURE"
                ? clampInt(event.config.roundSeconds, 15, 600, context.roundSeconds)
                : context.roundSeconds,
            breakSeconds: ({ context, event }) =>
              event.type === "CONFIGURE"
                ? clampInt(event.config.breakSeconds, 5, 300, context.breakSeconds)
                : context.breakSeconds,
            totalRounds: ({ context, event }) =>
              event.type === "CONFIGURE"
                ? clampInt(event.config.totalRounds, 1, 20, context.totalRounds)
                : context.totalRounds,
          }),
        },
        START: {
          target: "round",
          actions: assign({
            mode: ({ event }) => (event.type === "START" ? event.mode : "solo"),
            partnerId: ({ event }) => (event.type === "START" ? (event.partnerId ?? null) : null),
            roundSeconds: ({ context, event }) =>
              clampInt(event.type === "START" ? event.roundSeconds : undefined, 15, 600, context.roundSeconds),
            breakSeconds: ({ context, event }) =>
              clampInt(event.type === "START" ? event.breakSeconds : undefined, 5, 300, context.breakSeconds),
            totalRounds: ({ context, event }) =>
              clampInt(event.type === "START" ? event.rounds : undefined, 1, 20, context.totalRounds),
            round: 1,
            phase: "round" as const,
            remaining: ({ context, event }) =>
              clampInt(event.type === "START" ? event.roundSeconds : undefined, 15, 600, context.roundSeconds),
            elapsedSec: 0,
          }),
        },
      },
    },
    round: {
      always: { guard: "roundOver", target: "break", actions: "enterBreak" },
      on: {
        TICK: { actions: "tick" },
        NEXT: [
          { guard: "lastRound", target: "review" },
          { target: "break", actions: "enterBreak" },
        ],
        PAUSE: "paused",
        END: "review",
      },
    },
    break: {
      always: [
        {
          guard: ({ context }) => context.remaining <= 0 && context.round >= context.totalRounds,
          target: "review",
        },
        {
          guard: ({ context }) => context.remaining <= 0 && context.round < context.totalRounds,
          target: "round",
          actions: "enterRound",
        },
      ],
      on: {
        TICK: { actions: "tick" },
        NEXT: [
          { guard: "lastRound", target: "review" },
          { target: "round", actions: "enterRound" },
        ],
        PAUSE: "paused",
        END: "review",
      },
    },
    paused: {
      on: {
        RESUME: [{ guard: "wasRound", target: "round" }, { target: "break" }],
        END: "review",
      },
    },
    review: {
      on: {
        START: {
          target: "round",
          actions: assign({
            round: 1,
            phase: "round" as const,
            elapsedSec: 0,
            remaining: ({ context }) => context.roundSeconds,
          }),
        },
      },
    },
  },
});

function clampInt(value: number | undefined, min: number, max: number, fallback: number): number {
  if (value === undefined || Number.isNaN(value)) return fallback;
  return Math.max(min, Math.min(max, Math.round(value)));
}
