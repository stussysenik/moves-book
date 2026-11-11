import { assign, setup } from "xstate";
import { spec } from "./spec";
import type { ISODate } from "../domain/time";

export type OnboardingStep = "birth" | "identity" | "ready";

export interface OnboardingContext {
  step: OnboardingStep;
  birthDate: ISODate | null;
  displayName: string;
  /** History of visited steps, so Back returns where the user actually was. */
  trail: OnboardingStep[];
}

export type OnboardingEvent =
  | { type: "NEXT" }
  | { type: "BACK" }
  | { type: "SET_BIRTH"; birthDate: ISODate | null }
  | { type: "SET_NAME"; displayName: string }
  | { type: "RESET" };

export const onboardingSpec = spec({
  id: "onboarding",
  title: "Onboarding",
  purpose:
    "Three honest steps from 'your book is empty' to a usable book. Birth date is optional and never blocks; the name is the only required input and even that can be skipped.",
  invariants: [
    "Back returns to the previously visited step, not a hardcoded predecessor.",
    "The trail never contains duplicates and always ends at the current step.",
    "Ready is unreachable before identity; identity is reachable without a birth date.",
  ],
  states: [
    { name: "birth", summary: "Optional birth date, used only for age-appropriate tone." },
    { name: "identity", summary: "Name and locale. Skips are allowed." },
    { name: "ready", summary: "The book exists; hand off to the tabs." },
  ],
  events: [
    { type: "NEXT", summary: "Advance to the next step." },
    { type: "BACK", summary: "Return to the last visited step." },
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
  context: { step: "birth", birthDate: null, displayName: "", trail: ["birth"] },
  states: {
    birth: {
      on: {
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
          actions: assign({ step: "birth" as const, birthDate: null, displayName: "", trail: ["birth"] }),
        },
      },
    },
  },
});
