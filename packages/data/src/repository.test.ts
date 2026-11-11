import { describe, expect, it } from "vitest";
import { BookStore } from "./repository";
import { createMemoryStore } from "./storage";
import { SCHEMA_VERSION, STORAGE_KEY } from "./schema";
import type { MoveDraftInput } from "./repository";

const clock = () => new Date("2026-11-11T09:00:00.000Z");

const draft = (overrides: Partial<MoveDraftInput> = {}): MoveDraftInput => ({
  name: "Six-step",
  categoryId: "cat:footwork",
  origin: "foundation",
  direction: "both",
  difficulty: 3,
  parentId: null,
  videoUrl: "",
  notes: "",
  level: 50,
  ...overrides,
});

function makeStore(initial: Record<string, string> = {}) {
  const storage = createMemoryStore(initial);
  const store = new BookStore(storage, { now: clock, flushDelayMs: 0 });
  return { storage, store };
}

describe("book store", () => {
  it("starts from an empty book with the five built-in categories", async () => {
    const { store } = makeStore();
    const book = await store.hydrate();
    expect(book.moves).toHaveLength(0);
    expect(book.categories.map((category) => category.name)).toEqual([
      "Toprock",
      "Footwork",
      "Power",
      "Freezes",
      "Drops",
    ]);
    expect(book.settings.premium).toBe("trial");
  });

  it("saves a move optimistically and queues exactly one outbox entry", async () => {
    const { store } = makeStore();
    await store.hydrate();
    const move = store.saveMove(draft());
    expect(store.getSnapshot().moves[0]?.id).toBe(move.id);
    expect(move.lastTrainedAt).toBe("2026-11-11");
    expect(store.getOutbox()).toHaveLength(1);
    expect(store.getOutbox()[0]?.entity).toBe("move");

    store.ackOutbox(store.getOutbox().map((entry) => entry.id));
    expect(store.getOutbox()).toHaveLength(0);
  });

  it("lifts every move a session touches, and logs drill reps", async () => {
    const { store } = makeStore();
    await store.hydrate();
    const a = store.saveMove(draft({ name: "Six-step", level: 50 }));
    const b = store.saveMove(draft({ name: "CC", level: 40 }));

    store.logSession({
      kind: "training",
      date: "2026-11-10",
      durationMin: 60,
      note: "",
      moveIds: [a.id],
      detail: { type: "drill", moveId: a.id, reps: 30, target: 40 },
    });

    const book = store.getSnapshot();
    const updatedA = book.moves.find((move) => move.id === a.id);
    const untouchedB = book.moves.find((move) => move.id === b.id);
    expect(updatedA?.level).toBeGreaterThan(50);
    expect(updatedA?.totalReps).toBe(30);
    expect(untouchedB?.level).toBe(40);
    expect(book.moveLogs).toHaveLength(1);
    expect(book.sessions[0]?.moveIds).toEqual([a.id]);
  });

  it("keeps a rest day free of moves and minutes", async () => {
    const { store } = makeStore();
    await store.hydrate();
    store.logSession({
      kind: "rest",
      date: "2026-11-11",
      durationMin: 90,
      note: "knees",
      moveIds: ["whatever"],
      detail: { type: "plain" },
    });
    const session = store.getSnapshot().sessions[0];
    expect(session?.moveIds).toEqual([]);
    expect(session?.durationMin).toBe(0);
  });

  it("survives a corrupt document and preserves it for recovery", async () => {
    const { storage, store } = makeStore({ [STORAGE_KEY]: "not-json{" });
    const book = await store.hydrate();
    expect(book.moves).toEqual([]);
    const keys = Object.keys(storage.dump());
    expect(keys.some((key) => key.startsWith(`${STORAGE_KEY}.corrupt.`))).toBe(true);
  });

  it("round-trips an export through import without losing data", async () => {
    const { store } = makeStore();
    await store.hydrate();
    store.saveMove(draft({ name: "Windmill", level: 72 }));
    store.saveStance(
      { foundation: 4, originality: 2, dynamics: 3, execution: 4, cypher: 3 },
      "first map",
    );
    const json = store.exportJson();

    const { store: next } = makeStore();
    await next.hydrate();
    next.importJson(json);
    const book = next.getSnapshot();
    expect(book.moves[0]?.name).toBe("Windmill");
    expect(book.stances).toHaveLength(1);
    expect(book.schemaVersion).toBe(SCHEMA_VERSION);
  });

  it("persists to the storage port on write", async () => {
    const { storage, store } = makeStore();
    await store.hydrate();
    store.saveMove(draft({ name: "Flare" }));
    await store.persistNow();
    const raw = storage.dump()[STORAGE_KEY];
    expect(raw).toBeTruthy();
    expect(JSON.parse(raw!).book.moves[0].name).toBe("Flare");
  });
});
