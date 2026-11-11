import { levelOf } from "./decay";
import type { ISODate } from "./time";
import type { Move, RoundItem, RoundRole } from "./types";

export const ROUND_ROLES: readonly RoundRole[] = ["flow", "build", "hit", "peak"];

export const ROLE_LABEL: Record<RoundRole, string> = {
  flow: "Flow",
  build: "Build",
  hit: "Hit",
  peak: "Peak",
};

export const ROLE_HINT: Record<RoundRole, string> = {
  flow: "Settle in, find the beat",
  build: "Raise the temperature",
  hit: "The thing they'll remember",
  peak: "Your closer — land it last",
};

export interface ArcFeedback {
  code: "empty" | "no-dynamics" | "front-loaded" | "strong-closer" | "balanced" | "flat";
  label: string;
  detail: string;
  tone: "ok" | "warn" | "info";
}

export interface RoundArc {
  counts: Record<RoundRole, number>;
  /** Tension shape, ordered by role. Empty means "no dynamics". */
  pattern: RoundRole[];
  feedback: ArcFeedback;
}

export function analyseRound(items: readonly RoundItem[]): RoundArc {
  const counts: Record<RoundRole, number> = { flow: 0, build: 0, hit: 0, peak: 0 };
  for (const item of items) counts[item.role] += 1;
  const pattern = ROUND_ROLES.filter((role) => counts[role] > 0);

  if (items.length === 0) {
    return {
      counts,
      pattern,
      feedback: {
        code: "empty",
        label: "No moves yet",
        detail: "A round is a shape. Add the moves you want to hit.",
        tone: "info",
      },
    };
  }

  const last = items[items.length - 1];
  const hasPeak = counts.peak > 0;
  const hasHigh = counts.hit + counts.peak > 0;

  if (!hasHigh) {
    return {
      counts,
      pattern,
      feedback: {
        code: "no-dynamics",
        label: "No dynamics",
        detail: "Everything sits at the same temperature. Give the round a hit or a peak.",
        tone: "warn",
      },
    };
  }

  if (counts.peak > 0 && last?.role !== "peak") {
    return {
      counts,
      pattern,
      feedback: {
        code: "front-loaded",
        label: "Peak lands early",
        detail: "Your biggest move isn't the closer. Judges remember the last thing they see.",
        tone: "warn",
      },
    };
  }

  if (last?.role === "peak") {
    return {
      counts,
      pattern,
      feedback: {
        code: "strong-closer",
        label: "Strong closer",
        detail: "The round builds and lands on your peak. That's the shape.",
        tone: "ok",
      },
    };
  }

  if (pattern.length <= 2) {
    return {
      counts,
      pattern,
      feedback: {
        code: "flat",
        label: "Two notes only",
        detail: "Add a build between the opening and the hit to make it travel.",
        tone: "info",
      },
    };
  }

  return {
    counts,
    pattern,
    feedback: {
      code: "balanced",
      label: "Balanced arc",
      detail: "Flow, build, hit — the round moves. Swap the closer for a peak when you have one.",
      tone: "ok",
    },
  };
}

export interface PlanReadiness {
  rounds: number;
  entries: number;
  moves: number;
  /** Average effective level of the unique moves used, 0-100. */
  strength: number;
  weakRounds: number;
  emptyRounds: number;
}

export function planReadiness(
  rounds: { entries: { items: RoundItem[] }[] }[],
  moves: readonly Move[],
  todayIso: ISODate,
): PlanReadiness {
  const byId = new Map(moves.map((move) => [move.id, move]));
  const used = new Set<string>();
  let entries = 0;
  let weakRounds = 0;
  let emptyRounds = 0;
  let sum = 0;
  let scored = 0;

  for (const round of rounds) {
    if (round.entries.length === 0) emptyRounds += 1;
    entries += round.entries.length;
    const arc = round.entries.map((entry) => analyseRound(entry.items));
    if (arc.some((a) => a.feedback.tone === "warn")) weakRounds += 1;
    for (const entry of round.entries) {
      for (const item of entry.items) {
        used.add(item.moveId);
        const move = byId.get(item.moveId);
        if (move) {
          sum += levelOf(move, todayIso);
          scored += 1;
        }
      }
    }
  }

  return {
    rounds: rounds.length,
    entries,
    moves: used.size,
    strength: scored === 0 ? 0 : Math.round(sum / scored),
    weakRounds,
    emptyRounds,
  };
}
