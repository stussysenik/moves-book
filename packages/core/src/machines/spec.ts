/**
 * Every machine ships a spec next to its implementation. The specs are served by
 * the API (`GET /agent/machines`) and rendered in-app, so a designer, an engineer
 * and an agent all read the same contract.
 */
export interface MachineStateSpec {
  name: string;
  summary: string;
}

export interface MachineEventSpec {
  type: string;
  summary: string;
}

export interface MachineSpec {
  id: string;
  title: string;
  purpose: string;
  /** What the machine protects. Each line is a testable invariant. */
  invariants: string[];
  states: MachineStateSpec[];
  events: MachineEventSpec[];
  /** Where the machine lives in the UI, for discoverability. */
  surface: string;
}

export function spec(input: MachineSpec): MachineSpec {
  return input;
}
