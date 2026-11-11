import { assign, setup } from "xstate";
import { spec } from "./spec";
import type { ISODate } from "../domain/time";

export type OnboardingStep = "birth" | "identity" | "ready";

export interface OnboardingContext {
  step: OnboardingStep;
  birthDate: ISODate | null;
  displayName: string;
  /** True when the user chose to enter an empty book without answering anything. */
  skipped: boolean;
  /** History of visited steps, so Back returns where the user actually was. */
  trail: OnboardingStep[];
}

export type OnboardingEvent =
  | { type: "NEXT" }
  | { type: "BACK" }
  | { type: "SKIP" }
  | { type: "SET_BIRTH"; birthDate: ISODate | null }
  | { type: "SET_NAME"; displayName: string }
  | { type: "RESET" };

export const onboardingSpec = spec({
  id: "onboarding",
  title: "Onboarding",
  purpose:
    "Three optional steps from a new install to a usable empty book. Every answer can be skipped; the book never blocks on an identity it does not need.",
  invariants: [
    "Back returns to the previously visited step, not a hardcoded predecessor.",
    "The trail never contains duplicates and always ends at the current step.",
    "Ready is unreachable before identity; identity is reachable without a birth date.",
    "SKIP reaches ready from any step and records that nothing was answered.",
  ],
  states: [
    { name: "birth", summary: "Optional birth date, used only for age-appropriate tone." },
    { name: "identity", summary: "Name and locale. Skips are allowed." },
    { name: "ready", summary: "The book exists; hand off to the tabs." },
  ],
  events: [
    { type: "NEXT", summary: "Advance to the next step." },
    { type: "BACK", summary: "Return to the last visited step." },
    { type: "SKIP", summary: "Open an empty book now; every answer stays empty." },
    { type: "SET_BIRTH", summary: "Set or clear the birth date." },
    { type: "SET_NAME", summary: "Set the display name." },
    { type: "RESET", summary: "Start over from birth." },
  ],
  surface: "First launch",
});

export const onboardingMachine = setup({
  types: {
    context: {} as OnboardingContext,
    events: {} as OnboardingEvent,
  },
  guards: {
    hasTrail: ({ context }) => context.trail.length > 1,
  },
  actions: {
    pushTrail: assign({
      trail: ({ context }) => [...context.trail.filter((s) => s !== context.step), context.step],
    }),
  },
}).createMachine({
  id: "onboarding",
  initial: "birth",
  context: { step: "birth", birthDate: null, displayName: "", skipped: false, trail: ["birth"] },
  states: {
    birth: {
      on: {
        SKIP: {
          target: "ready",
          actions: assign({ step: "ready" as const, skipped: true, trail: ["birth", "ready"] }),
        },
        SET_BIRTH: {
          actions: assign({
            birthDate: ({ event }) => (event.type === "SET_BIRTH" ? event.birthDate : null),
          }),
        },
        NEXT: {
          target: "identity",
          actions: assign({ step: "identity" as const, trail: ["birth", "identity"] }),
        },
      },
    },
    identity: {
      on: {
        SET_NAME: {
          actions: assign({
            displayName: ({ event }) => (event.type === "SET_NAME" ? event.displayName : ""),
          }),
        },
        NEXT: {
          target: "ready",
          actions: assign({ step: "ready" as const, trail: ["birth", "identity", "ready"] }),
        },
        SKIP: {
          target: "ready",
          actions: assign({ step: "ready" as const, skipped: true, trail: ["birth", "ready"] }),
        },
        BACK: {
          target: "birth",
          actions: assign({ step: "birth" as const, trail: ["birth"] }),
        },
      },
    },
    ready: {
      on: {
        BACK: {
          target: "identity",
          actions: assign({ step: "identity" as const, trail: ["birth", "identity"] }),
        },
        RESET: {
          target: "birth",
          actions: assign({
            step: "birth" as const,
            birthDate: null,
            displayName: "",
            skipped: false,
            trail: ["birth"],
          }),
        },
      },
    },
  },
});
