import { useActor } from "@xstate/react";
import type { AnyStateMachine } from "xstate";

/**
 * Screens consume machines through this hook only. When @xstate/react changes
 * (or when we add inspection in dev), there is one place to update.
 */
export function useMachine<TMachine extends AnyStateMachine>(machine: TMachine) {
  return useActor(machine);
}
