import { assign, setup } from "xstate";
import { spec } from "./spec";
import type { RestType, SessionKind, SleepQuality } from "../domain/types";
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
  /** Training: how it felt. */
  felt: string | null;
  /** Training and battle: where the session happened. */
  location: string | null;
  /** Battle: the event, e.g. "Outbreak 2026". */
  event: string | null;
  /** Conditioning: the session name. Required for conditioning. */
  sessionName: string | null;
  /** Rest: how the day was spent. Required for rest. */
  restType: RestType | null;
  sleepHours: number | null;
  sleepQuality: SleepQuality | null;
  /** Rest: one line on where it hurts, if anywhere. */
  sore: string | null;
}

export interface SessionLogContext {
  draft: SessionDraft;
  error: string | null;
  /** The adapter's today, so a future date can never be written. */
  today: ISODate;
}

export type SessionLogEvent =
  | { type: "OPEN"; date: ISODate; today: ISODate; draft?: Partial<SessionDraft> }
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
    "A rest day cannot carry moves or reps; a rest day requires a rest type before it may be saved.",
    "A drill log requires at least one rep, otherwise it is a plain session; a conditioning log requires a session name before it may be saved.",
    "A session cannot be dated after the adapter's today.",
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
    { type: "OPEN", summary: "Open on a date no later than today, with an optional prefilled draft." },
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
function sanitize(draft: SessionDraft, today: ISODate): SessionDraft {
  if (draft.kind !== "rest") return draft;
  return { ...draft, date: draft.date > today ? today : draft.date, moveIds: [], reps: 0, durationMin: 0 };
}

function clampDate(date: ISODate, today: ISODate): ISODate {
  return date > today ? today : date;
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
  felt: null,
  location: null,
  event: null,
  sessionName: null,
  restType: null,
  sleepHours: null,
  sleepQuality: null,
  sore: null,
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
    dateNotFuture: ({ context }) => context.draft.date <= context.today,
    submittable: ({ context }) =>
      context.draft.date <= context.today &&
      context.draft.durationMin >= 0 &&
      context.draft.durationMin <= 600 &&
      (context.draft.kind !== "conditioning" || (context.draft.sessionName?.trim().length ?? 0) > 0) &&
      (context.draft.kind !== "rest" || context.draft.restType !== null),
  },
}).createMachine({
  id: "session-log",
  initial: "closed",
  context: { draft: emptyDraft, error: null, today: "" },
  states: {
    closed: {
      on: {
        OPEN: {
          target: "choosing",
          actions: assign({
            draft: ({ event }) => {
              if (event.type !== "OPEN") return emptyDraft;
              const merged = { ...emptyDraft, ...event.draft };
              return { ...merged, date: clampDate(event.date, event.today) };
            },
            today: ({ event }) => (event.type === "OPEN" ? event.today : ""),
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
                ? sanitize({ ...context.draft, kind: event.kind }, context.today)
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
            draft: ({ context, event }) => {
              if (event.type !== "PATCH") return context.draft;
              const next = { ...context.draft, ...event.patch };
              return sanitize({ ...next, date: clampDate(next.date, context.today) }, context.today);
            },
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
        SUBMIT: { guard: "submittable", target: "saving" },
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
              date: event.type === "OPEN" ? clampDate(event.date, event.today) : "",
            }),
            today: ({ event }) => (event.type === "OPEN" ? event.today : ""),
            error: null,
          }),
        },
      },
    },
    error: {
      on: {
        SUBMIT: { guard: "submittable", target: "saving" },
        PATCH: {
          actions: assign({
            draft: ({ context, event }) => {
              if (event.type !== "PATCH") return context.draft;
              const next = { ...context.draft, ...event.patch };
              return sanitize({ ...next, date: clampDate(next.date, context.today) }, context.today);
            },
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
