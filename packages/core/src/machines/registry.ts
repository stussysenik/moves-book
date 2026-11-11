import { authSpec } from "./auth";
import { battlePlanSpec } from "./battlePlan";
import { drillSpec } from "./drill";
import { freestyleSpec } from "./freestyle";
import { moveComposerSpec } from "./moveComposer";
import { onboardingSpec } from "./onboarding";
import { paywallSpec } from "./paywall";
import { searchSpec } from "./search";
import { sessionLogSpec } from "./sessionLog";
import { sparSpec } from "./spar";
import { stanceSpec } from "./stance";
import { syncSpec } from "./sync";
import { tabataSpec } from "./tabata";
import type { MachineSpec } from "./spec";

export const MACHINE_CATALOG: readonly MachineSpec[] = [
  onboardingSpec,
  authSpec,
  moveComposerSpec,
  sessionLogSpec,
  drillSpec,
  tabataSpec,
  sparSpec,
  battlePlanSpec,
  freestyleSpec,
  stanceSpec,
  searchSpec,
  syncSpec,
  paywallSpec,
];

export function machineSpec(id: string): MachineSpec | undefined {
  return MACHINE_CATALOG.find((entry) => entry.id === id);
}

/** Compact text form for prompts, logs and the in-app manual. */
export function describeMachine(id: string): string {
  const spec = machineSpec(id);
  if (!spec) return `Unknown machine: ${id}`;
  return [
    `${spec.title} (${spec.id})`,
    spec.purpose,
    `States: ${spec.states.map((state) => state.name).join(", ")}`,
    `Events: ${spec.events.map((event) => event.type).join(", ")}`,
    `Invariants:\n${spec.invariants.map((line) => `  - ${line}`).join("\n")}`,
  ].join("\n");
}
