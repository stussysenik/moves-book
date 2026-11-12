import { describe, expect, it } from "vitest";
import { decayState, levelOf } from "./decay";
import {
  defaultDifficulty,
  levelFromStage,
  masteryDistribution,
  stageFor,
  stageIndex,
  stageProgress,
} from "./execution";
import { analyseRound, planReadiness } from "./rounds";
import { searchBook, buildSearchIndex, type SearchIndex } from "./search";
import { FEATURES } from "./features";
import { addDays, daysBetween, isISODate, startOfWeek, weekDays } from "./time";
import type { Book, Move, RoundItem } from "./types";

const baseMove: Move = {
  id: "m1",
  name: "Six-step",
  categoryId: "c1",
  origin: "foundation",
  parentId: null,
  direction: "both",
  level: 62,
  difficulty: 3,
  attributes: {},
  videoUrl: null,
  notes: "",
  totalReps: 0,
  createdAt: "2026-01-01T10:00:00.000Z",
  updatedAt: "2026-01-01T10:00:00.000Z",
  lastTrainedAt: null,
  archived: false,
};

describe("execution battery", () => {
  it("maps the 0-100 battery onto ten named stages", () => {
    expect(stageFor(0)).toBe("Trying it");
    expect(stageFor(9.9)).toBe("Trying it");
    expect(stageFor(10)).toBe("Getting it");
    expect(stageFor(62)).toBe("Solid");
    expect(stageFor(100)).toBe("Owned");
    expect(stageIndex(100)).toBe(9);
  });

  it("clamps out-of-range values instead of throwing", () => {
    expect(stageIndex(-20)).toBe(0);
    expect(stageIndex(Number.NaN)).toBe(0);
    expect(stageProgress(99)).toBeCloseTo(0.9, 5);
  });

  it("round-trips a stage into a level that lands in the same stage", () => {
    for (let index = 0; index < 10; index += 1) {
      expect(stageIndex(levelFromStage(index))).toBe(index);
    }
  });

  it("summarises mastery without inventing numbers", () => {
    const moves: Move[] = [
      { ...baseMove, id: "a", level: 95 },
      { ...baseMove, id: "b", level: 72 },
      { ...baseMove, id: "c", level: 22 },
      { ...baseMove, id: "d", level: 12 },
    ];
    const distribution = masteryDistribution(moves, (move) => move.level);
    expect(distribution.total).toBe(4);
    expect(distribution.owned).toBe(1);
    expect(distribution.solidOrBetter).toBe(2);
    expect(distribution.sharpest?.count).toBe(1);
  });

  it("gives harder categories a higher default difficulty", () => {
    expect(defaultDifficulty("Power")).toBe(4);
    expect(defaultDifficulty("Freezes")).toBe(4);
    expect(defaultDifficulty("Toprock")).toBe(2);
  });
});

describe("decay", () => {
  it("does not decay inside the grace window", () => {
    const state = decayState({ ...baseMove, lastTrainedAt: "2026-03-01" }, "2026-03-05");
    expect(state.effective).toBe(62);
    expect(state.decaying).toBe(false);
    expect(state.graceDays).toBe(11);
  });

  it("decays after the grace window, monotonically", () => {
    const monday = decayState({ ...baseMove, lastTrainedAt: "2026-03-01" }, "2026-03-20");
    const later = decayState({ ...baseMove, lastTrainedAt: "2026-03-01" }, "2026-04-20");
    expect(monday.effective).toBeLessThan(62);
    expect(later.effective).toBeLessThan(monday.effective);
  });

  it("never decays below the floor", () => {
    const state = decayState({ ...baseMove, lastTrainedAt: "2020-01-01" }, "2026-11-11");
    expect(state.effective).toBeCloseTo(62 * 0.55, 1);
    expect(state.stage).not.toBe("Trying it");
  });

  it("decays harder moves faster than easy ones", () => {
    const easy = decayState({ ...baseMove, difficulty: 1, lastTrainedAt: "2026-01-01" }, "2026-02-15");
    const hard = decayState({ ...baseMove, difficulty: 5, lastTrainedAt: "2026-01-01" }, "2026-02-15");
    expect(hard.lost).toBeGreaterThan(easy.lost);
  });

  it("anchors untrained moves to their creation date", () => {
    expect(levelOf(baseMove, "2026-01-02")).toBe(62);
    expect(levelOf(baseMove, "2026-03-01")).toBeLessThan(62);
  });
});

describe("round arc", () => {
  const item = (role: RoundItem["role"], id: string): RoundItem => ({
    id,
    moveId: `move-${id}`,
    role,
    note: "",
  });

  it("flags a round with no dynamics", () => {
    const arc = analyseRound([item("flow", "1"), item("build", "2")]);
    expect(arc.feedback.code).toBe("no-dynamics");
    expect(arc.feedback.tone).toBe("warn");
  });

  it("recognises a strong closer", () => {
    const arc = analyseRound([item("flow", "1"), item("hit", "2"), item("peak", "3")]);
    expect(arc.feedback.code).toBe("strong-closer");
    expect(arc.pattern).toEqual(["flow", "hit", "peak"]);
  });

  it("flags a peak that lands early", () => {
    const arc = analyseRound([item("peak", "1"), item("flow", "2")]);
    expect(arc.feedback.code).toBe("front-loaded");
  });

  it("treats an empty round as information, not an error", () => {
    expect(analyseRound([]).feedback.code).toBe("empty");
  });

  it("computes plan readiness across rounds", () => {
    const readiness = planReadiness(
      [
        { entries: [{ items: [item("flow", "1"), item("peak", "2")] }] },
        { entries: [{ items: [item("flow", "3")] }] },
        { entries: [] },
      ],
      [baseMove, { ...baseMove, id: "move-1", level: 80 }, { ...baseMove, id: "move-2", level: 40 }],
      "2026-01-02",
    );
    expect(readiness.rounds).toBe(3);
    expect(readiness.entries).toBe(2);
    expect(readiness.weakRounds).toBe(1);
    expect(readiness.emptyRounds).toBe(1);
    expect(readiness.moves).toBe(3);
    // Only moves that exist in the library contribute to strength: 80 and 40.
    expect(readiness.strength).toBe(60);
  });
});

describe("calendar helpers", () => {
  it("counts whole days and adds days across month boundaries", () => {
    expect(daysBetween("2026-02-27", "2026-03-01")).toBe(2);
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });

  it("builds a Sunday-first week", () => {
    expect(startOfWeek("2026-11-11")).toBe("2026-11-08");
    expect(weekDays("2026-11-11")).toHaveLength(7);
  });

  it("rejects dates the calendar does not have", () => {
    expect(isISODate("2026-02-28")).toBe(true);
    expect(isISODate("2024-02-29")).toBe(true);
    expect(isISODate("2026-02-29")).toBe(false);
    expect(isISODate("2026-13-01")).toBe(false);
    expect(isISODate("11/11/2026")).toBe(false);
  });
});

describe("feature catalog", () => {
  it("lists only real, unique surfaces", () => {
    const ids = new Set(FEATURES.map((feature) => feature.id));
    expect(ids.size).toBe(FEATURES.length);
    expect(FEATURES).toHaveLength(29);
    for (const feature of FEATURES) {
      expect(feature.route).toMatch(/^\//);
      expect(feature.title.trim().length).toBeGreaterThan(0);
      expect(feature.description.trim().length).toBeGreaterThan(0);
      expect(feature.keywords.length).toBeGreaterThan(0);
      expect(feature).not.toHaveProperty("premium");
    }
  });
});

function makeBook(overrides: Partial<Book> = {}): Book {
  return {
    schemaVersion: 4,
    profile: { displayName: "T", birthDate: null, startedAt: "2026-01-01", locale: "en" },
    settings: {
      themeMode: "light",
      haptics: true,
      reminders: false,
      trustModeDefault: false,
      reduceMotion: null,
      onboarded: true,
    },
    categories: [{ id: "c1", name: "Toprock", builtin: true, order: 0 }],
    moves: [],
    sets: [],
    sessions: [],
    moveLogs: [],
    journal: [],
    plans: [],
    battles: [],
    people: [],
    habits: [],
    goals: [],
    injuries: [],
    notes: [],
    stances: [],
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("search", () => {
  const index: SearchIndex = {
    entries: [
      {
        id: "feature:moves",
        kind: "feature",
        title: "Library",
        detail: "Every move you own.",
        href: "/moves",
        haystack: "library every move you own",
      },
    ],
  };

  it("waits for a word instead of browsing on an empty query", () => {
    expect(searchBook(index, "")).toEqual([]);
    expect(searchBook(index, "   ")).toEqual([]);
  });

  it("finds an entry by title or detail", () => {
    expect(searchBook(index, "library")).toHaveLength(1);
    expect(searchBook(index, "own")).toHaveLength(1);
    expect(searchBook(index, "nothing")).toEqual([]);
  });

  it("indexes habits and reaches them through the habits scope", () => {
    const book = makeBook({
      habits: [{ id: "h1", name: "Stretching", perWeek: 4, checkins: [] }],
    });
    const built = buildSearchIndex(book);
    const hits = searchBook(built, "stretch", "habits");
    expect(hits).toHaveLength(1);
    expect(hits[0]?.kind).toBe("habit");
    expect(hits[0]?.title).toBe("Stretching");
    expect(searchBook(built, "stretch", "moves")).toEqual([]);
  });

  it("reaches sets through the routines scope", () => {
    const book = makeBook({
      moves: [{ ...baseMove, id: "m1" }],
      sets: [
        { id: "set-1", name: "Power round", moveIds: ["m1"], level: 40, createdAt: "2026-01-01T00:00:00.000Z" },
      ],
    });
    const built = buildSearchIndex(book);
    const hits = searchBook(built, "power", "routines");
    expect(hits).toHaveLength(1);
    expect(hits[0]?.kind).toBe("set");
  });
});
