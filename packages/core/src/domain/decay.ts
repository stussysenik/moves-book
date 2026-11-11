import { clampLevel, stageFor } from "./execution";
import { daysBetween, type ISODate } from "./time";
import type { ExecutionStage, Move } from "./types";

export interface DecayCurve {
  /** Days you can skip a move before it starts to slip. */
  graceDays: number;
  /** Battery points lost per day once past the grace window. */
  pointsPerDay: number;
  /** Hard floor: long neglect never zeroes the move, it goes rusty. */
  floorRatio: number;
}

/**
 * "Skill is rented." Difficulty-aware, deterministic decay.
 * Grace: 5 days + 2 per difficulty point (7-15 days).
 * Slope: steeper for harder moves and for higher levels (more to lose).
 * Floor: 55% of the stored level — neglect makes it rusty, not gone.
 */
export function decayCurve(move: Pick<Move, "difficulty" | "level">): DecayCurve {
  const difficulty = Math.max(1, Math.min(5, move.difficulty));
  return {
    graceDays: 5 + difficulty * 2,
    pointsPerDay: 0.15 + difficulty * 0.05 + clampLevel(move.level) / 1000,
    floorRatio: 0.55,
  };
}

export interface DecayState {
  stored: number;
  effective: number;
  lost: number;
  daysSinceTrained: number;
  graceDays: number;
  decaying: boolean;
  stage: ExecutionStage;
  /** True when the move is past half its grace window — feed this to GAP. */
  atRisk: boolean;
}

export function decayState(move: Move, todayIso: ISODate): DecayState {
  const stored = clampLevel(move.level);
  const anchor = move.lastTrainedAt ?? move.createdAt.slice(0, 10);
  const daysSinceTrained = Math.max(0, daysBetween(anchor, todayIso));
  const curve = decayCurve(move);
  const overdue = Math.max(0, daysSinceTrained - curve.graceDays);
  const floor = stored * curve.floorRatio;
  const effective = Math.max(floor, stored - overdue * curve.pointsPerDay);
  const rounded = Math.round(effective * 10) / 10;

  return {
    stored,
    effective: rounded,
    lost: Math.round((stored - rounded) * 10) / 10,
    daysSinceTrained,
    graceDays: curve.graceDays,
    decaying: rounded < stored - 0.05,
    stage: stageFor(rounded),
    atRisk: daysSinceTrained > curve.graceDays * 0.5,
  };
}

/** Decay is a read model: training restamps the anchor instead of mutating level. */
export function levelOf(move: Move, todayIso: ISODate): number {
  return decayState(move, todayIso).effective;
}

/** Applying a session lifts the stored level by a measurable amount and restamps. */
export function applyTraining(
  move: Move,
  amount: number,
  trainedOn: ISODate,
  nowIso: string,
): Move {
  return {
    ...move,
    level: Math.round(clampLevel(move.level + amount) * 10) / 10,
    lastTrainedAt: trainedOn,
    updatedAt: nowIso,
  };
}
