import { EXECUTION_STAGES, type ExecutionStage, type Move } from "./types";

export const STAGE_COUNT = EXECUTION_STAGES.length;
export const STAGE_WIDTH = 100 / STAGE_COUNT;

export function clampLevel(level: number): number {
  if (Number.isNaN(level)) return 0;
  return Math.max(0, Math.min(100, level));
}

export function stageIndex(level: number): number {
  return Math.min(STAGE_COUNT - 1, Math.floor(clampLevel(level) / STAGE_WIDTH));
}

export function stageFor(level: number): ExecutionStage {
  return EXECUTION_STAGES[stageIndex(level)] ?? "Trying it";
}

/** 0-1 progress inside the current stage — drives the dial and the list meter. */
export function stageProgress(level: number): number {
  const inStage = clampLevel(level) % STAGE_WIDTH;
  return inStage / STAGE_WIDTH;
}

export interface MasteryBucket {
  stage: ExecutionStage;
  index: number;
  count: number;
}

export interface MasteryDistribution {
  total: number;
  buckets: MasteryBucket[];
  owned: number;
  solidOrBetter: number;
  inProgress: number;
  /** Stage with the most moves — the honest answer to "where am I". */
  sharpest: MasteryBucket | null;
}

export function masteryDistribution(
  moves: readonly Move[],
  levelOf: (move: Move) => number,
): MasteryDistribution {
  const buckets: MasteryBucket[] = EXECUTION_STAGES.map((stage, index) => ({
    stage,
    index,
    count: 0,
  }));

  for (const move of moves) {
    const bucket = buckets[stageIndex(levelOf(move))];
    if (bucket) bucket.count += 1;
  }

  const total = moves.length;
  const owned = buckets[STAGE_COUNT - 1]?.count ?? 0;
  const solidOrBetter = buckets
    .filter((bucket) => bucket.index >= 6)
    .reduce((sum, bucket) => sum + bucket.count, 0);
  const inProgress = total - owned;

  const sharpest = buckets.reduce<MasteryBucket | null>((best, bucket) => {
    if (bucket.count === 0) return best;
    if (!best || bucket.count > best.count) return bucket;
    return best;
  }, null);

  return { total, buckets, owned, solidOrBetter, inProgress, sharpest };
}

export function levelDelta(current: number, previous: number): number {
  return Math.round((clampLevel(current) - clampLevel(previous)) * 10) / 10;
}

/** Difficulty is a user-facing 1-5 scale; category gives an honest default. */
export function defaultDifficulty(categoryName: string): number {
  const name = categoryName.toLowerCase();
  if (name.includes("power") || name.includes("freeze")) return 4;
  if (name.includes("footwork")) return 3;
  if (name.includes("toprock")) return 2;
  return 3;
}

export function levelFromStage(index: number): number {
  const safe = Math.max(0, Math.min(STAGE_COUNT - 1, Math.round(index)));
  return safe * STAGE_WIDTH + STAGE_WIDTH / 2;
}
