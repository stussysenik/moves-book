import { assign, setup } from "xstate";
import { spec } from "./spec";
import type { StanceKey } from "../domain/types";

export const STANCE_KEYS: readonly StanceKey[] = [
  "foundation",
  "originality",
  "dynamics",
  "execution",
  "cypher",
];

export const STANCE_COPY: Record<StanceKey, { label: string; question: string; pioneer: string }> = {
  foundation: {
    label: "Foundation",
    question: "Toprock, footwork, freezes: are they clean and yours to call on?",
    pioneer: "Formula",
  },
  originality: {
    label: "Originality",
    question: "How much of what you do started with you, not with a clip?",
    pioneer: "Concept",
  },
  dynamics: {
    label: "Dynamics",
    question: "Does your dance change temperature, level and speed on purpose?",
    pioneer: "Dynamics",
  },
  execution: {
    label: "Execution",
    question: "When it matters, do the moves land the way you intend?",
    pioneer: "Flavor & form",
  },
  cypher: {
    label: "Cypher / Battle",
    question: "Can you answer, react and stay yourself under pressure?",
    pioneer: "Exchange",
  },
};

export interface StanceContext {
  /** 1-5 answers, 0 means unanswered. */
  scores: Record<StanceKey, number>;
  index: number;
  visiting: StanceKey;
  note: string;
  error: string | null;
  history: number[];
}

export type StanceEvent =
  | { type: "OPEN" }
  | { type: "SET_SCORE"; key: StanceKey; score: number }
  | { type: "NEXT" }
  | { type: "BACK" }
  | { type: "SET_NOTE"; note: string }
  | { type: "SUBMIT" }
  | { type: "SAVED" }
  | { type: "FAILED"; message: string }
  | { type: "CLOSE" };

export const stanceSpec = spec({
  id: "stance",
  title: "My Stance",
  purpose:
    "A five-perspective self-assessment (O.U.R. System) that is comparable over time. The wizard is a machine because Back must return to the previously answered perspective, and submission must be impossible until all five are answered.",
  invariants: [
    "All five perspectives must be answered before submit.",
    "Scores are clamped to 1-5 and never stored as 0.",
    "Back returns to the previously visited perspective, using a trail, not index-1.",
    "A failed save keeps every answer.",
  ],
  states: [
    { name: "closed", summary: "Not assessing." },
    { name: "intro", summary: "Explains the standard and that it is personal, not official." },
    { name: "assessing", summary: "One perspective at a time." },
    { name: "review", summary: "Radar preview + note." },
    { name: "saving", summary: "Single-flight save." },
    { name: "complete", summary: "Stored; comparable with past checks." },
    { name: "error", summary: "Retry with answers intact." },
  ],
  events: [
    { type: "OPEN", summary: "Start a new check." },
    { type: "SET_SCORE", summary: "Answer the current perspective 1-5." },
    { type: "NEXT", summary: "Advance when answered." },
    { type: "BACK", summary: "Return to the previously visited perspective." },
    { type: "SUBMIT", summary: "Save the check." },
    { type: "SAVED", summary: "Adapter confirms." },
    { type: "FAILED", summary: "Adapter reports failure." },
  ],
  surface: "Book → My Stance",
});

const emptyScores: Record<StanceKey, number> = {
  foundation: 0,
  originality: 0,
  dynamics: 0,
  execution: 0,
  cypher: 0,
};

export const stanceMachine = setup({
  types: {
    context: {} as StanceContext,
    events: {} as StanceEvent,
  },
  guards: {
    currentAnswered: ({ context }) => context.scores[context.visiting] > 0,
    allAnswered: ({ context }) => STANCE_KEYS.every((key) => context.scores[key] > 0),
    isLast: ({ context }) => context.index >= STANCE_KEYS.length - 1,
  },
}).createMachine({
  id: "stance",
  initial: "closed",
  context: {
    scores: emptyScores,
    index: 0,
    visiting: "foundation",
    note: "",
    error: null,
    history: [],
  },
  states: {
    closed: {
      on: {
        OPEN: {
          target: "intro",
          actions: assign({ scores: emptyScores, index: 0, visiting: "foundation" as const, note: "", history: [], error: null }),
        },
      },
    },
    intro: {
      on: {
        NEXT: { target: "assessing", actions: assign({ history: [0] }) },
        CLOSE: "closed",
      },
    },
    assessing: {
      on: {
        SET_SCORE: {
          actions: assign({
            scores: ({ context, event }) =>
              event.type === "SET_SCORE"
                ? { ...context.scores, [event.key]: Math.max(1, Math.min(5, Math.round(event.score))) }
                : context.scores,
          }),
        },
        SUBMIT: { guard: "allAnswered", target: "saving" },
        NEXT: [
          {
            guard: ({ context }) =>
              context.scores[context.visiting] > 0 && context.index >= STANCE_KEYS.length - 1,
            target: "review",
          },
          {
            guard: "currentAnswered",
            target: "assessing",
            actions: assign({
              index: ({ context }) => context.index + 1,
              visiting: ({ context }) => STANCE_KEYS[context.index + 1] ?? context.visiting,
              history: ({ context }) => [...context.history, context.index + 1],
            }),
          },
        ],
        BACK: [
          {
            guard: ({ context }) => context.history.length > 1,
            target: "assessing",
            actions: assign({
              history: ({ context }) => context.history.slice(0, -1),
              index: ({ context }) => context.history[context.history.length - 2] ?? 0,
              visiting: ({ context }) =>
                STANCE_KEYS[context.history[context.history.length - 2] ?? 0] ?? "foundation",
            }),
          },
          { target: "intro" },
        ],
        CLOSE: "closed",
      },
    },
    review: {
      on: {
        SET_NOTE: { actions: assign({ note: ({ event }) => (event.type === "SET_NOTE" ? event.note : "") }) },
        SUBMIT: { guard: "allAnswered", target: "saving" },
        BACK: {
          target: "assessing",
          actions: assign({
            index: ({ context }) => STANCE_KEYS.length - 1,
            visiting: ({ context }) => STANCE_KEYS[STANCE_KEYS.length - 1] ?? "foundation",
          }),
        },
        CLOSE: "closed",
      },
    },
    saving: {
      on: {
        SAVED: "complete",
        FAILED: {
          target: "error",
          actions: assign({
            error: ({ event }) => (event.type === "FAILED" ? event.message : "Could not save the check"),
          }),
        },
      },
    },
    complete: {
      on: {
        CLOSE: "closed",
        OPEN: {
          target: "intro",
          actions: assign({ scores: emptyScores, index: 0, visiting: "foundation" as const, note: "", history: [], error: null }),
        },
      },
    },
    error: {
      on: {
        SUBMIT: "saving",
        CLOSE: "closed",
      },
    },
  },
});
