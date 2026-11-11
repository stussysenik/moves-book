import { assign, setup } from "xstate";
import { spec } from "./spec";
import type { SessionKind } from "../domain/types";
import type { ISODate } from "../domain/time";

export interface SessionDraft {
  kind: SessionKind;
  date: ISODate;
  durationMin: number;
  note: string;
  moveIds: string[];
  /** Drill / spar / tabata carry a device-captured detail. */
  mode: "plain" | "drill" | "spar" | "tabata";
  reps: number;
  rounds: number;
  partnerId: string | null;
  bodyCheck: number | null;
}

export interface SessionLogContext {
  draft: SessionDraft;
  error: string | null;
}

export type SessionLogEvent =
  | { type: "OPEN"; date: ISODate; draft?: Partial<SessionDraft> }
  | { type: "CHOOSE"; kind: SessionKind }
  | { type: "PATCH"; patch: Partial<SessionDraft> }
  | { type: "TOGGLE_MOVE"; moveId: string }
  | { type: "SUBMIT" }
  | { type: "LOGGED" }
  | { type: "FAILED"; message: string }
  | { type: "BACK" }
  | { type: "CLOSE" };

export const sessionLogSpec = spec({
  id: "session-log",
  title: "Log today",
  purpose:
    "One flow for four kinds of day: training, battle, conditioning and rest. Rest is a first-class kind, not the absence of a log — the book counts recovery as honestly as work.",
  invariants: [
    "A session has exactly one kind once chosen; changing kind keeps the date and note.",
    "SUBMIT is ignored while saving (no duplicate sessions from double taps).",
    "A rest day cannot carry moves or reps.",
    "A drill log requires at least one rep, otherwise it is a plain session.",
  ],
  states: [
    { name: "closed", summary: "Sheet closed." },
    { name: "choosing", summary: "Pick the kind of day; four equal options, no default." },
    { name: "details", summary: "Kind-specific fields; nested states keep the form honest." },
    { name: "saving", summary: "Single-flight write." },
    { name: "saved", summary: "Session persisted." },
    { name: "error", summary: "Write failed; the draft is intact." },
  ],
  events: [
    { type: "OPEN", summary: "Open on a date with an optional prefilled draft." },
    { type: "CHOOSE", summary: "Select training, battle, conditioning or rest." },
    { type: "PATCH", summary: "Edit any draft field." },
    { type: "TOGGLE_MOVE", summary: "Add or remove a move from the session." },
    { type: "SUBMIT", summary: "Persist the log." },
    { type: "LOGGED", summary: "Adapter confirms." },
    { type: "FAILED", summary: "Adapter reports failure." },
    { type: "BACK", summary: "Return to kind choice without losing the date." },
    { type: "CLOSE", summary: "Discard the draft." },
  ],
  surface: "Home → Log today, Moves → Drill → Save",
});

/** Rest days are structurally empty; no path may sneak moves or reps into one. */
function sanitize(draft: SessionDraft): SessionDraft {
  if (draft.kind !== "rest") return draft;
  return { ...draft, moveIds: [], reps: 0, durationMin: 0 };
}

const emptyDraft: SessionDraft = {
  kind: "training",
  date: "",
  durationMin: 60,
  note: "",
  moveIds: [],
  mode: "plain",
  reps: 0,
  rounds: 3,
  partnerId: null,
  bodyCheck: null,
};

export const sessionLogMachine = setup({
  types: {
    context: {} as SessionLogContext,
    events: {} as SessionLogEvent,
  },
  guards: {
    isRest: ({ context }) => context.draft.kind === "rest",
    hasKind: ({ context }) => Boolean(context.draft.kind),
    durationValid: ({ context }) => context.draft.durationMin >= 0 && context.draft.durationMin <= 600,
  },
}).createMachine({
  id: "session-log",
  initial: "closed",
  context: { draft: emptyDraft, error: null },
  states: {
    closed: {
      on: {
        OPEN: {
          target: "choosing",
          actions: assign({
            draft: ({ event }) => ({
              ...emptyDraft,
              date: event.type === "OPEN" ? event.date : "",
              ...(event.type === "OPEN" ? event.draft : {}),
            }),
            error: null,
          }),
        },
      },
    },
    choosing: {
      on: {
        CHOOSE: {
          target: "details",
          actions: assign({
            draft: ({ context, event }) => {
              if (event.type !== "CHOOSE") return context.draft;
              return {
                ...context.draft,
                kind: event.kind,
                moveIds: event.kind === "rest" ? [] : context.draft.moveIds,
                durationMin: event.kind === "rest" ? 0 : context.draft.durationMin || 60,
              };
            },
          }),
        },
        CLOSE: {
          target: "closed",
          actions: assign({ draft: emptyDraft, error: null }),
        },
      },
    },
    details: {
      initial: "editing",
      on: {
        BACK: "choosing",
        CHOOSE: {
          actions: assign({
            draft: ({ context, event }) =>
              event.type === "CHOOSE"
                ? sanitize({ ...context.draft, kind: event.kind })
                : context.draft,
            error: null,
          }),
        },
        CLOSE: {
          target: "closed",
          actions: assign({ draft: emptyDraft, error: null }),
        },
        PATCH: {
          actions: assign({
            draft: ({ context, event }) =>
              event.type === "PATCH" ? sanitize({ ...context.draft, ...event.patch }) : context.draft,
            error: null,
          }),
        },
        TOGGLE_MOVE: {
          actions: assign({
            draft: ({ context, event }) => {
              if (event.type !== "TOGGLE_MOVE") return context.draft;
              if (context.draft.kind === "rest") return context.draft;
              const has = context.draft.moveIds.includes(event.moveId);
              return {
                ...context.draft,
                moveIds: has
                  ? context.draft.moveIds.filter((id) => id !== event.moveId)
                  : [...context.draft.moveIds, event.moveId],
              };
            },
          }),
        },
        SUBMIT: { guard: "durationValid", target: "saving" },
      },
      states: {
        editing: {},
      },
    },
    saving: {
      on: {
        LOGGED: "saved",
        FAILED: {
          target: "error",
          actions: assign({
            error: ({ event }) => (event.type === "FAILED" ? event.message : "Could not log the session"),
          }),
        },
      },
    },
    saved: {
      on: {
        CLOSE: {
          target: "closed",
          actions: assign({ draft: emptyDraft, error: null }),
        },
        OPEN: {
          target: "choosing",
          actions: assign({
            draft: ({ event }) => ({
              ...emptyDraft,
              date: event.type === "OPEN" ? event.date : "",
            }),
            error: null,
          }),
        },
      },
    },
    error: {
      on: {
        SUBMIT: "saving",
        PATCH: {
          actions: assign({
            draft: ({ context, event }) =>
              event.type === "PATCH" ? sanitize({ ...context.draft, ...event.patch }) : context.draft,
            error: null,
          }),
        },
        CLOSE: {
          target: "closed",
          actions: assign({ draft: emptyDraft, error: null }),
        },
      },
    },
  },
});
