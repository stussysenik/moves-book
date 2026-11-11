import { assign, setup } from "xstate";
import { spec } from "./spec";

export type PremiumFeature =
  | "explore"
  | "remix"
  | "combine"
  | "flow"
  | "flashcards"
  | "simulator"
  | "reports"
  | "stance"
  | "gap"
  | "battle-prep"
  | "rivals";

/** The free core. Everything else opens during the 14-day trial. */
export const PREMIUM_FEATURES: readonly PremiumFeature[] = [
  "explore",
  "remix",
  "combine",
  "flow",
  "flashcards",
  "simulator",
  "reports",
  "stance",
  "gap",
  "battle-prep",
  "rivals",
];

export interface PaywallContext {
  feature: PremiumFeature | null;
  tier: "monthly" | "yearly" | "lifetime";
  error: string | null;
  /** True while the user has premium or an active trial. */
  entitled: boolean;
}

export type PaywallEvent =
  | { type: "REQUEST"; feature: PremiumFeature }
  | { type: "DISMISS" }
  | { type: "CHOOSE_TIER"; tier: "monthly" | "yearly" | "lifetime" }
  | { type: "ACTIVATE" }
  | { type: "ACTIVATED" }
  | { type: "FAILED"; message: string }
  | { type: "SET_ENTITLEMENT"; entitled: boolean };

export const paywallSpec = spec({
  id: "paywall",
  title: "Premium gate",
  purpose:
    "Feature gating is a state machine so a locked surface can never flash its contents before the gate resolves, and a purchase can never be double-charged by a double tap.",
  invariants: [
    "A locked feature is never rendered before the gate resolves.",
    "ACTIVATE is ignored while activating.",
    "Dismissing the sheet leaves entitlement untouched.",
    "The trial is an entitlement, not a separate code path in feature screens.",
  ],
  states: [
    { name: "free", summary: "Entitled to the free core only." },
    { name: "locked", summary: "A premium feature was requested; sheet visible." },
    { name: "activating", summary: "Purchase or trial activation in flight." },
    { name: "entitled", summary: "Premium or trial active; sheets never appear." },
    { name: "error", summary: "Activation failed; tier choice preserved." },
  ],
  events: [
    { type: "REQUEST", summary: "Open the gate for a specific feature." },
    { type: "CHOOSE_TIER", summary: "Pick monthly, yearly or lifetime." },
    { type: "ACTIVATE", summary: "Start activation." },
    { type: "ACTIVATED", summary: "Adapter confirms entitlement." },
    { type: "DISMISS", summary: "Close without buying." },
    { type: "SET_ENTITLEMENT", summary: "Hydrate from stored subscription state." },
  ],
  surface: "Any premium surface",
});

export const paywallMachine = setup({
  types: {
    context: {} as PaywallContext,
    events: {} as PaywallEvent,
  },
  guards: {
    isEntitled: ({ context }) => context.entitled,
  },
}).createMachine({
  id: "paywall",
  initial: "free",
  context: { feature: null, tier: "yearly", error: null, entitled: false },
  states: {
    free: {
      on: {
        REQUEST: "locked",
        SET_ENTITLEMENT: [
          { guard: ({ event }) => event.type === "SET_ENTITLEMENT" && event.entitled, target: "entitled" },
        ],
      },
    },
    locked: {
      on: {
        CHOOSE_TIER: {
          actions: assign({ tier: ({ event }) => (event.type === "CHOOSE_TIER" ? event.tier : "yearly") }),
        },
        ACTIVATE: "activating",
        DISMISS: { target: "free", actions: assign({ feature: null }) },
      },
    },
    activating: {
      on: {
        ACTIVATED: {
          target: "entitled",
          actions: assign({ entitled: true, feature: null, error: null }),
        },
        FAILED: {
          target: "error",
          actions: assign({
            error: ({ event }) => (event.type === "FAILED" ? event.message : "Could not activate"),
          }),
        },
      },
    },
    entitled: {
      on: {
        SET_ENTITLEMENT: [
          {
            guard: ({ event }) => event.type === "SET_ENTITLEMENT" && !event.entitled,
            target: "free",
            actions: assign({ entitled: false }),
          },
        ],
      },
    },
    error: {
      on: {
        ACTIVATE: "activating",
        DISMISS: { target: "free", actions: assign({ feature: null, error: null }) },
      },
    },
  },
});

export function isPremiumFeature(id: string): id is PremiumFeature {
  return (PREMIUM_FEATURES as readonly string[]).includes(id);
}
