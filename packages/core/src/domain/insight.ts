import { decayState } from "./decay";
import { daysBetween, addDays, startOfWeek, type ISODate } from "./time";
import type { Book, Move } from "./types";

export interface WeekSummary {
  days: { date: ISODate; sessions: number; kind: Book["sessions"][number]["kind"] | null }[];
  sessions: number;
  minutes: number;
  reps: number;
}

export function weekSummary(book: Book, todayIso: ISODate): WeekSummary {
  const start = startOfWeek(todayIso);
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(start, i);
    const todays = book.sessions.filter((session) => session.date === date);
    const latest = todays[todays.length - 1];
    return {
      date,
      sessions: todays.length,
      kind: latest ? latest.kind : null,
    };
  });

  const inWeek = book.sessions.filter(
    (session) => session.date >= start && session.date <= addDays(start, 6),
  );
  const reps = book.moveLogs
    .filter((log) => log.date >= start && log.date <= addDays(start, 6))
    .reduce((sum, log) => sum + log.reps, 0);

  return {
    days,
    sessions: inWeek.length,
    minutes: inWeek.reduce((sum, session) => sum + session.durationMin, 0),
    reps,
  };
}

export interface GapCandidate {
  move: Move;
  daysSinceTrained: number;
  effective: number;
  lost: number;
  severity: number;
}

/**
 * GAP: what you own but aren't holding. Severity weighs how much you're losing
 * against how much of it is left — a rusty Foundation move is not the same
 * problem as a rusty Freeze.
 */
export function gapCandidates(
  moves: readonly Move[],
  todayIso: ISODate,
  limit = 5,
): GapCandidate[] {
  return moves
    .filter((move) => !move.archived && move.level > 0)
    .map((move) => {
      const state = decayState(move, todayIso);
      const severity = state.decaying
        ? (state.lost / Math.max(1, state.stored)) * 100 + state.daysSinceTrained
        : state.daysSinceTrained;
      return {
        move,
        daysSinceTrained: state.daysSinceTrained,
        effective: state.effective,
        lost: state.lost,
        severity,
      };
    })
    .filter((candidate) => candidate.daysSinceTrained > 0)
    .sort((a, b) => b.severity - a.severity)
    .slice(0, limit);
}

export interface Consistency {
  sessionsLast28: number;
  activeDays: number;
  restDays: number;
  /** Honest average, not a streak. */
  perWeek: number;
}

export function consistency(book: Book, todayIso: ISODate): Consistency {
  const from = addDays(todayIso, -27);
  const recent = book.sessions.filter((session) => session.date >= from && session.date <= todayIso);
  const training = recent.filter((session) => session.kind !== "rest");
  const activeDays = new Set(training.map((session) => session.date)).size;
  const restDays = recent.filter((session) => session.kind === "rest").length;
  return {
    sessionsLast28: recent.length,
    activeDays,
    restDays,
    perWeek: Math.round((training.length / 4) * 10) / 10,
  };
}

export interface MonthlyReport {
  label: string;
  from: ISODate;
  to: ISODate;
  sessions: number;
  minutes: number;
  reps: number;
  movesTouched: number;
  newMoves: number;
  improved: number;
  slipping: number;
  sharpestCategory: string | null;
  narrative: string;
}

/** Deterministic written report — a mirror, not a coach. */
export function monthlyReport(book: Book, todayIso: ISODate, locale = "en"): MonthlyReport {
  const to = todayIso;
  const from = addDays(todayIso, -29);
  const inRange = book.sessions.filter((session) => session.date >= from && session.date <= to);
  const training = inRange.filter((session) => session.kind !== "rest");
  const logs = book.moveLogs.filter((log) => log.date >= from && log.date <= to);
  const touched = new Set<string>();
  for (const session of inRange) for (const id of session.moveIds) touched.add(id);
  for (const log of logs) touched.add(log.moveId);

  const newMoves = book.moves.filter((move) => move.createdAt.slice(0, 10) >= from).length;
  const improved = book.moves.filter(
    (move) => move.lastTrainedAt && move.lastTrainedAt >= from && move.level >= 50,
  ).length;
  const slipping = book.moves.filter((move) => decayState(move, todayIso).decaying).length;

  const byCategory = new Map<string, number>();
  for (const id of touched) {
    const move = book.moves.find((candidate) => candidate.id === id);
    if (!move) continue;
    const category = book.categories.find((candidate) => candidate.id === move.categoryId);
    const name = category?.name ?? "Other";
    byCategory.set(name, (byCategory.get(name) ?? 0) + 1);
  }
  const sharpest = [...byCategory.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;

  const minutes = inRange.reduce((sum, session) => sum + session.durationMin, 0);
  const reps = logs.reduce((sum, log) => sum + log.reps, 0);
  const activeDays = new Set(training.map((session) => session.date)).size;

  const parts: string[] = [];
  parts.push(
    `${inRange.length} sessions across ${activeDays} active days, ${minutes} minutes on the floor`,
  );
  if (reps > 0) parts.push(`${reps} logged reps`);
  if (newMoves > 0) parts.push(`${newMoves} new ${newMoves === 1 ? "move" : "moves"} entered`);
  if (sharpest) parts.push(`${sharpest} took most of your attention`);
  const narrative = `${parts.join(". ")}.${slipping > 0 ? ` ${slipping} ${slipping === 1 ? "move is" : "moves are"} slipping from neglect — the book noticed even if you didn't.` : ""}`;

  return {
    label: new Date(`${to}T12:00:00`).toLocaleDateString(locale, {
      month: "long",
      year: "numeric",
    }),
    from,
    to,
    sessions: inRange.length,
    minutes,
    reps,
    movesTouched: touched.size,
    newMoves,
    improved,
    slipping,
    sharpestCategory: sharpest,
    narrative,
  };
}

export function daysSince(iso: ISODate | null, todayIso: ISODate): number | null {
  return iso ? daysBetween(iso, todayIso) : null;
}
