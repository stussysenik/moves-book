import { describe, expect, it } from "vitest";
import { BookStore } from "./repository";
import { createMemoryStore } from "./storage";
import { createEmptyBook, parseBookEnvelope, SCHEMA_VERSION, STORAGE_KEY } from "./schema";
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
    expect(book.settings).toMatchObject({
      themeMode: "light",
      haptics: true,
      onboarded: false,
      reduceMotion: null,
    });
    expect(book.settings).not.toHaveProperty("accent");
    expect(book.settings).not.toHaveProperty("premium");
    expect(book.settings).not.toHaveProperty("trialEndsAt");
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
      detail: {
        type: "plain",
        felt: null,
        location: null,
        event: null,
        sessionName: null,
        restType: null,
        sleepHours: null,
        sleepQuality: null,
        sore: null,
      },
    });
    const session = store.getSnapshot().sessions[0];
    expect(session?.moveIds).toEqual([]);
    expect(session?.durationMin).toBe(0);
  });

  it("clamps a future date to today at the write boundary", async () => {
    const { store } = makeStore();
    await store.hydrate();
    const move = store.saveMove(draft({ name: "Future", level: 10 }));
    const session = store.logSession({
      kind: "training",
      date: "2027-01-01",
      durationMin: 45,
      note: "",
      moveIds: [move.id],
      detail: {
        type: "plain",
        felt: null,
        location: null,
        event: null,
        sessionName: null,
        restType: null,
        sleepHours: null,
        sleepQuality: null,
        sore: null,
      },
    });
    expect(session.date).toBe("2026-11-11");
    expect(store.getSnapshot().sessions[0]?.date).toBe("2026-11-11");
    expect(store.getSnapshot().moves[0]?.lastTrainedAt).toBe("2026-11-11");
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

  it("marks onboarding complete without inventing a profile", async () => {
    const { store } = makeStore();
    await store.hydrate();
    expect(store.getSnapshot().settings.onboarded).toBe(false);
    store.completeOnboarding();
    const book = store.getSnapshot();
    expect(book.settings.onboarded).toBe(true);
    expect(book.profile.displayName).toBe("");
    expect(book.profile.birthDate).toBeNull();
  });

  it("adds and removes book keepsakes through the outbox", async () => {
    const { store } = makeStore();
    await store.hydrate();
    const move = store.saveMove(draft());
    store.addNote("Shoulder felt good today.");
    const note = store.getSnapshot().notes[0]!;
    store.toggleNotePin(note.id);
    expect(store.getSnapshot().notes[0]?.pinned).toBe(true);

    const habit = store.addHabit("Morning stretch", 3);
    store.addGoal("Own the flare", 100, null);
    const created = store.getSnapshot().goals[0]!;
    store.addInjury("Left wrist");
    const injury = store.getSnapshot().injuries[0]!;
    store.archiveInjury(injury.id);
    expect(store.getSnapshot().injuries[0]?.archivedAt).toBe("2026-11-11");
    store.restoreInjury(injury.id);
    expect(store.getSnapshot().injuries[0]?.archivedAt).toBeNull();

    store.addJournalEntry(move.id, "Found the pocket.");
    const journal = store.getSnapshot().journal[0]!;
    expect(store.getOutbox().some((entry) => entry.entity === "journal")).toBe(true);
    store.removeJournalEntry(journal.id);

    store.addBattle("Autumn Jam", "2026-12-01", "Rotterdam");
    const battle = store.getSnapshot().battles[0]!;
    store.addPerson("Mina", "sparring");
    const person = store.getSnapshot().people[0]!;

    store.removeNote(note.id);
    store.removeHabit(habit.id);
    store.removeGoal(created.id);
    store.removeInjury(injury.id);
    store.removeBattle(battle.id);
    store.removePerson(person.id);

    const book = store.getSnapshot();
    expect(book.notes).toHaveLength(0);
    expect(book.habits).toHaveLength(0);
    expect(book.goals).toHaveLength(0);
    expect(book.injuries).toHaveLength(0);
    expect(book.journal).toHaveLength(0);
    expect(book.battles).toHaveLength(0);
    expect(book.people).toHaveLength(0);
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


describe("schema migration", () => {
  it("treats a v1 book with history as already onboarded", () => {
    const base = createEmptyBook(clock());
    const { onboarded: _onboarded, ...legacySettings } = base.settings;
    const parsed = parseBookEnvelope(
      {
        schemaVersion: 1,
        book: { ...base, settings: legacySettings, moves: [{ id: "m1" }] },
      },
      clock(),
    );
    expect(parsed.schemaVersion).toBe(SCHEMA_VERSION);
    expect(parsed.settings.onboarded).toBe(true);
  });

  it("sends an untouched v1 book through optional onboarding", () => {
    const base = createEmptyBook(clock());
    const { onboarded: _onboarded, ...legacySettings } = base.settings;
    const parsed = parseBookEnvelope(
      { schemaVersion: 1, book: { ...base, settings: legacySettings, moves: [] } },
      clock(),
    );
    expect(parsed.settings.onboarded).toBe(false);
  });

  it("drops a v2 accent and keeps every session, move, note and date", () => {
    const base = createEmptyBook(clock());
    const parsed = parseBookEnvelope(
      {
        schemaVersion: 2,
        book: {
          ...base,
          settings: { ...base.settings, accent: "cobalt" },
          moves: [{ id: "m1", name: "Six-step", lastTrainedAt: "2026-11-11" }],
          sessions: [{ id: "s1", at: "2026-11-10", kind: "training" }],
          notes: [{ id: "n1", body: "worked on freezes" }],
        },
      },
      clock(),
    );
    expect(parsed.schemaVersion).toBe(SCHEMA_VERSION);
    expect(parsed.settings).not.toHaveProperty("accent");
    expect(parsed.moves).toEqual([{ id: "m1", name: "Six-step", lastTrainedAt: "2026-11-11" }]);
    expect(parsed.sessions).toEqual([{ id: "s1", at: "2026-11-10", kind: "training" }]);
    expect(parsed.notes).toEqual([{ id: "n1", body: "worked on freezes" }]);
  });

  it("drops an unknown legacy accent value without throwing", () => {
    const base = createEmptyBook(clock());
    const parsed = parseBookEnvelope(
      {
        schemaVersion: 2,
        book: { ...base, settings: { ...base.settings, accent: "neon" } },
      },
      clock(),
    );
    expect(parsed.schemaVersion).toBe(SCHEMA_VERSION);
    expect(parsed.settings).not.toHaveProperty("accent");
  });

  it("fills the v4 plain-detail fields with null and leaves other details alone", () => {
    const base = createEmptyBook(clock());
    const parsed = parseBookEnvelope(
      {
        schemaVersion: 3,
        book: {
          ...base,
          sessions: [
            { id: "s1", kind: "training", date: "2026-11-10", createdAt: clock().toISOString(), durationMin: 45, note: "legs", moveIds: ["m1"], detail: { type: "plain" } },
            { id: "s2", kind: "training", date: "2026-11-09", createdAt: clock().toISOString(), durationMin: 20, note: "", moveIds: ["m2"], detail: { type: "drill", moveId: "m2", reps: 30, target: null } },
          ],
        },
      },
      clock(),
    );
    expect(parsed.schemaVersion).toBe(SCHEMA_VERSION);
    const plain = parsed.sessions.find((session) => session.id === "s1");
    expect(plain?.detail).toEqual({
      type: "plain",
      felt: null,
      location: null,
      event: null,
      sessionName: null,
      restType: null,
      sleepHours: null,
      sleepQuality: null,
      sore: null,
    });
    const drill = parsed.sessions.find((session) => session.id === "s2");
    expect(drill?.detail).toEqual({ type: "drill", moveId: "m2", reps: 30, target: null });
    // Idempotent: reparsing the migrated book is a no-op.
    const again = parseBookEnvelope({ schemaVersion: SCHEMA_VERSION, book: parsed }, clock());
    expect(again.sessions.map((session) => session.detail)).toEqual(
      parsed.sessions.map((session) => session.detail),
    );
  });

  it("is idempotent: a migrated book reparses to the same JSON", () => {
    const base = createEmptyBook(clock());
    const first = parseBookEnvelope(
      {
        schemaVersion: 2,
        book: {
          ...base,
          settings: { ...base.settings, accent: "moss" },
          moves: [{ id: "m1", name: "Six-step" }],
        },
      },
      clock(),
    );
    const second = parseBookEnvelope({ schemaVersion: 3, book: first }, clock());
    expect(JSON.stringify(second)).toBe(JSON.stringify(first));
  });

  it("migrates a v2 book that never stored an accent", () => {
    const base = createEmptyBook(clock());
    const { accent: _legacyAccent, ...settings } = base.settings;
    const parsed = parseBookEnvelope(
      { schemaVersion: 2, book: { ...base, settings } },
      clock(),
    );
    expect(parsed.schemaVersion).toBe(SCHEMA_VERSION);
    expect(parsed.settings).not.toHaveProperty("accent");
  });
});
