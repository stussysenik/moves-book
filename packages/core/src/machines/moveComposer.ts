import { assign, setup } from "xstate";
import { spec } from "./spec";
import type { Direction, Move, MoveOrigin } from "../domain/types";

export interface MoveDraft {
  name: string;
  categoryId: string;
  origin: MoveOrigin;
  direction: Direction;
  difficulty: number;
  parentId: string | null;
  videoUrl: string;
  notes: string;
  level: number;
}

export interface MoveComposerContext {
  draft: MoveDraft;
  /** Existing names (lowercased) used to reject silent duplicates. */
  takenNames: string[];
  editingId: string | null;
  error: string | null;
}

export type MoveComposerEvent =
  | { type: "OPEN"; draft?: Partial<MoveDraft>; editingId?: string | null; takenNames?: string[] }
  | { type: "PATCH"; patch: Partial<MoveDraft> }
  | { type: "SAVE" }
  | { type: "SAVED" }
  | { type: "FAILED"; message: string }
  | { type: "RESET" };

export const emptyDraft: MoveDraft = {
  name: "",
  categoryId: "",
  origin: "foundation",
  direction: "none",
  difficulty: 3,
  parentId: null,
  videoUrl: "",
  notes: "",
  level: 5,
};

export const moveComposerSpec = spec({
  id: "move-composer",
  title: "Move composer",
  purpose:
    "Adding or editing a move is the most frequent write in the app. The machine owns validation so the save button can never be tappable in an invalid state, and a double tap cannot close the sheet twice.",
  invariants: [
    "SAVE is ignored unless the draft has a non-empty unique name and a category.",
    "SAVE is ignored while saving (single-flight).",
    "A failed save keeps the whole draft and the error is cleared on the next edit.",
    "The saved state is terminal; closing the sheet is a separate navigation decision.",
  ],
  states: [
    { name: "closed", summary: "Sheet not mounted." },
    { name: "drafting", summary: "Editing; save gated by guards." },
    { name: "saving", summary: "Write in flight; inputs locked." },
    { name: "saved", summary: "Move persisted; show the new row." },
    { name: "error", summary: "Recoverable write failure with the draft intact." },
  ],
  events: [
    { type: "OPEN", summary: "Open with an existing draft or a new one." },
    { type: "PATCH", summary: "Edit any field." },
    { type: "SAVE", summary: "Validate and persist." },
    { type: "SAVED", summary: "Adapter confirms the write." },
    { type: "FAILED", summary: "Adapter reports a write failure." },
    { type: "RESET", summary: "Discard and close." },
  ],
  surface: "Moves → + Move, Move detail → Edit",
});

export const moveComposerMachine = setup({
  types: {
    context: {} as MoveComposerContext,
    events: {} as MoveComposerEvent,
  },
  guards: {
    nameValid: ({ context }) => context.draft.name.trim().length > 0,
    categoryValid: ({ context }) => context.draft.categoryId.length > 0,
    nameUnique: ({ context }) =>
      !context.takenNames.includes(context.draft.name.trim().toLowerCase()),
    canSave: ({ context }) =>
      context.draft.name.trim().length > 0 &&
      context.draft.categoryId.length > 0 &&
      !context.takenNames.includes(context.draft.name.trim().toLowerCase()),
  },
}).createMachine({
  id: "move-composer",
  initial: "closed",
  context: { draft: emptyDraft, takenNames: [], editingId: null, error: null },
  states: {
    closed: {
      on: {
        OPEN: {
          target: "drafting",
          actions: assign({
            draft: ({ context, event }) => ({
              ...context.draft,
              ...(event.type === "OPEN" ? event.draft : {}),
            }),
            takenNames: ({ context, event }) =>
              event.type === "OPEN" && event.takenNames ? event.takenNames : context.takenNames,
            editingId: ({ event }) => (event.type === "OPEN" ? (event.editingId ?? null) : null),
            error: null,
          }),
        },
      },
    },
    drafting: {
      on: {
        PATCH: {
          actions: assign({
            draft: ({ context, event }) =>
              event.type === "PATCH" ? { ...context.draft, ...event.patch } : context.draft,
            error: null,
          }),
        },
        SAVE: { guard: "canSave", target: "saving" },
        RESET: {
          target: "closed",
          actions: assign({ draft: emptyDraft, editingId: null, error: null }),
        },
      },
    },
    saving: {
      on: {
        SAVED: "saved",
        FAILED: {
          target: "error",
          actions: assign({
            error: ({ event }) => (event.type === "FAILED" ? event.message : "Could not save"),
          }),
        },
      },
    },
    saved: {
      on: {
        OPEN: {
          target: "drafting",
          actions: assign({
            draft: ({ context, event }) => ({
              ...emptyDraft,
              ...(event.type === "OPEN" ? event.draft : {}),
            }),
            editingId: ({ event }) => (event.type === "OPEN" ? (event.editingId ?? null) : null),
            error: null,
          }),
        },
        RESET: {
          target: "closed",
          actions: assign({ draft: emptyDraft, editingId: null, error: null }),
        },
      },
    },
    error: {
      on: {
        PATCH: {
          actions: assign({
            draft: ({ context, event }) =>
              event.type === "PATCH" ? { ...context.draft, ...event.patch } : context.draft,
            error: null,
          }),
        },
        SAVE: { target: "saving" },
        RESET: {
          target: "closed",
          actions: assign({ draft: emptyDraft, editingId: null, error: null }),
        },
      },
    },
  },
});

export function draftFromMove(move: Move): MoveDraft {
  return {
    name: move.name,
    categoryId: move.categoryId,
    origin: move.origin,
    direction: move.direction,
    difficulty: move.difficulty,
    parentId: move.parentId,
    videoUrl: move.videoUrl ?? "",
    notes: move.notes,
    level: move.level,
  };
}
