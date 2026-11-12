import {
  applyTraining,
  createId,
  levelOf,
  stageFor,
  today,
  type Book,
  type Battle,
  type BattlePlan,
  type Habit,
  type Move,
  type Person,
  type RoundRole,
  type SessionDraft as _SessionDraft,
  type Session,
  type SessionKind,
  type MoveSet,
  type StanceKey,
} from "@movesbook/core";
import { createEmptyBook, parseBookEnvelope, SCHEMA_VERSION, STORAGE_KEY } from "./schema";
import type { KeyValueStore } from "./storage";

export type OutboxEntity =
  | "profile"
  | "settings"
  | "move"
  | "set"
  | "session"
  | "plan"
  | "person"
  | "habit"
  | "goal"
  | "note"
  | "injury"
  | "stance"
  | "journal";

export interface OutboxEntry {
  id: string;
  entity: OutboxEntity;
  entityId: string;
  op: "upsert" | "delete";
  updatedAt: string;
}

export interface MoveDraftInput {
  name: string;
  categoryId: string;
  origin: Move["origin"];
  direction: Move["direction"];
  difficulty: number;
  parentId: string | null;
  videoUrl: string;
  notes: string;
  level: number;
}

export interface SessionInput {
  kind: SessionKind;
  date: string;
  durationMin: number;
  note: string;
  moveIds: string[];
  detail: Session["detail"];
}

export interface BookStoreOptions {
  now?: () => Date;
  /** Debounce for disk writes; 0 writes synchronously. */
  flushDelayMs?: number;
  onChange?: (book: Book, outbox: OutboxEntry[]) => void;
}

/**
 * The single write path for the app. Reads are synchronous against an immutable
 * snapshot (so React can render without await), writes update the snapshot in
 * memory and persist behind a debounce. Nothing here touches the network.
 */
export class BookStore {
  private snapshot: Book;
  private listeners = new Set<() => void>();
  private outbox: OutboxEntry[] = [];
  private timer: ReturnType<typeof setTimeout> | null = null;
  private hydrated = false;
  private readonly now: () => Date;

  constructor(
    private readonly storage: KeyValueStore,
    private readonly options: BookStoreOptions = {},
  ) {
    this.now = options.now ?? (() => new Date());
    this.snapshot = createEmptyBook(this.now());
  }

  async hydrate(): Promise<Book> {
    if (this.hydrated) return this.snapshot;
    this.hydrated = true;
    const raw = await this.storage.read(STORAGE_KEY);
    if (!raw) return this.snapshot;
    try {
      const envelope = JSON.parse(raw) as unknown;
      this.snapshot = parseBookEnvelope(envelope, this.now());
    } catch {
      // A corrupt document must not brick the app: keep the in-memory book and
      // preserve the unreadable payload under a recovery key.
      await this.storage.write(`${STORAGE_KEY}.corrupt.${Date.now()}`, raw);
    }
    this.emit();
    return this.snapshot;
  }

  getSnapshot = (): Book => this.snapshot;

  getOutbox = (): OutboxEntry[] => this.outbox;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  get today(): string {
    return today(this.now());
  }

  private emit() {
    for (const listener of this.listeners) listener();
    this.options.onChange?.(this.snapshot, this.outbox);
  }

  private commit(next: Book, entries: Omit<OutboxEntry, "id" | "updatedAt">[] = []) {
    const at = this.now().toISOString();
    this.snapshot = { ...next, updatedAt: at, schemaVersion: SCHEMA_VERSION };
    if (entries.length > 0) {
      this.outbox = [
        ...this.outbox,
        ...entries.map((entry) => ({ ...entry, id: createId(), updatedAt: at })),
      ];
    }
    this.emit();
    this.schedulePersist();
  }

  private schedulePersist() {
    if (this.timer) clearTimeout(this.timer);
    const delay = this.options.flushDelayMs ?? 250;
    if (delay === 0) {
      void this.persistNow();
      return;
    }
    this.timer = setTimeout(() => {
      void this.persistNow();
    }, delay);
  }

  async persistNow(): Promise<void> {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    const envelope = { schemaVersion: SCHEMA_VERSION, book: this.snapshot };
    await this.storage.write(STORAGE_KEY, JSON.stringify(envelope));
  }

  async ackOutbox(ids: string[]): Promise<void> {
    const acked = new Set(ids);
    this.outbox = this.outbox.filter((entry) => !acked.has(entry.id));
    this.emit();
  }

  // ── Profile & settings ────────────────────────────────────────────────────

  updateProfile(patch: Partial<Book["profile"]>) {
    this.commit(
      { ...this.snapshot, profile: { ...this.snapshot.profile, ...patch } },
      [{ entity: "profile", entityId: "self", op: "upsert" }],
    );
  }

  updateSettings(patch: Partial<Book["settings"]>) {
    this.commit(
      { ...this.snapshot, settings: { ...this.snapshot.settings, ...patch } },
      [{ entity: "settings", entityId: "self", op: "upsert" }],
    );
  }

  /**
   * Onboarding is optional: an empty name, an empty birth date and an empty
   * book are all valid. One commit marks the choice so Entry never loops back.
   */
  completeOnboarding(input: { displayName?: string; birthDate?: string | null } = {}) {
    const profile = {
      ...this.snapshot.profile,
      displayName: input.displayName?.trim() ?? this.snapshot.profile.displayName,
      birthDate: input.birthDate === undefined ? this.snapshot.profile.birthDate : input.birthDate,
      startedAt: this.snapshot.profile.startedAt || this.today,
    };
    this.commit(
      { ...this.snapshot, profile, settings: { ...this.snapshot.settings, onboarded: true } },
      [
        { entity: "profile", entityId: "self", op: "upsert" },
        { entity: "settings", entityId: "self", op: "upsert" },
      ],
    );
  }

  // ── Vocabulary ────────────────────────────────────────────────────────────

  saveMove(draft: MoveDraftInput, editingId?: string | null): Move {
    const at = this.now().toISOString();
    const date = this.today;
    if (editingId) {
      const existing = this.snapshot.moves.find((move) => move.id === editingId);
      if (!existing) throw new Error("Move not found");
      const updated: Move = {
        ...existing,
        ...draft,
        videoUrl: draft.videoUrl.trim() ? draft.videoUrl.trim() : null,
        updatedAt: at,
      };
      this.commit(
        { ...this.snapshot, moves: this.snapshot.moves.map((move) => (move.id === editingId ? updated : move)) },
        [{ entity: "move", entityId: editingId, op: "upsert" }],
      );
      return updated;
    }
    const move: Move = {
      id: createId(),
      ...draft,
      attributes: {},
      videoUrl: draft.videoUrl.trim() ? draft.videoUrl.trim() : null,
      totalReps: 0,
      createdAt: at,
      updatedAt: at,
      lastTrainedAt: null,
      archived: false,
    };
    // A brand new move starts its decay clock today, not at the epoch.
    const seeded = { ...move, lastTrainedAt: date };
    this.commit({ ...this.snapshot, moves: [seeded, ...this.snapshot.moves] }, [
      { entity: "move", entityId: seeded.id, op: "upsert" },
    ]);
    return seeded;
  }

  archiveMove(moveId: string, archived = true) {
    this.commit(
      {
        ...this.snapshot,
        moves: this.snapshot.moves.map((move) =>
          move.id === moveId ? { ...move, archived, updatedAt: this.now().toISOString() } : move,
        ),
      },
      [{ entity: "move", entityId: moveId, op: "upsert" }],
    );
  }

  addCategory(name: string) {
    const trimmed = name.trim();
    if (!trimmed) return;
    const exists = this.snapshot.categories.some(
      (category) => category.name.toLowerCase() === trimmed.toLowerCase(),
    );
    if (exists) return;
    this.commit({
      ...this.snapshot,
      categories: [
        ...this.snapshot.categories,
        {
          id: createId(),
          name: trimmed,
          builtin: false,
          order: this.snapshot.categories.length,
        },
      ],
    });
  }

  /** A rep log lifts the move's stored level, restamps it and records history. */
  logReps(moveId: string, reps: number, note = "") {
    const move = this.snapshot.moves.find((candidate) => candidate.id === moveId);
    if (!move || reps <= 0) return;
    const date = this.today;
    const gain = Math.min(2.4, 0.35 + reps / 40);
    const updated = {
      ...applyTraining(move, gain, date, this.now().toISOString()),
      totalReps: move.totalReps + reps,
    };
    this.commit(
      {
        ...this.snapshot,
        moves: this.snapshot.moves.map((candidate) => (candidate.id === moveId ? updated : candidate)),
        moveLogs: [
          {
            id: createId(),
            moveId,
            date,
            reps,
            note,
            createdAt: this.now().toISOString(),
          },
          ...this.snapshot.moveLogs,
        ],
      },
      [{ entity: "move", entityId: moveId, op: "upsert" }],
    );
  }

  addJournalEntry(moveId: string, body: string) {
    if (!body.trim()) return;
    const entry = {
      id: createId(),
      moveId,
      body: body.trim(),
      createdAt: this.now().toISOString(),
    };
    this.commit(
      { ...this.snapshot, journal: [entry, ...this.snapshot.journal] },
      [{ entity: "journal", entityId: entry.id, op: "upsert" }],
    );
  }

  removeJournalEntry(entryId: string) {
    this.commit(
      { ...this.snapshot, journal: this.snapshot.journal.filter((entry) => entry.id !== entryId) },
      [{ entity: "journal", entityId: entryId, op: "delete" }],
    );
  }

  // ── Sessions ──────────────────────────────────────────────────────────────

  /** Logging a session also lifts every move it touched. One write, one truth. */
  logSession(input: SessionInput): Session {
    const at = this.now().toISOString();
    // A log is a record of what happened. A future day has not happened yet.
    const date = input.date > this.today ? this.today : input.date;
    const session: Session = {
      id: createId(),
      kind: input.kind,
      date,
      createdAt: at,
      durationMin: input.kind === "rest" ? 0 : Math.max(0, Math.round(input.durationMin)),
      note: input.note,
      detail: input.detail,
      moveIds: input.kind === "rest" ? [] : input.moveIds,
    };
    const reps = input.detail.type === "drill" ? input.detail.reps : 0;
    const baseGain = input.kind === "battle" ? 1.6 : input.kind === "conditioning" ? 0.5 : 1;
    const gain = Math.min(2.6, baseGain + reps / 60);

    // One session lifts every move it touched. A drill also owns the rep count,
    // so totalReps is incremented here exactly once — callers must not double log.
    const moves = this.snapshot.moves.map((move) => {
      if (input.kind === "rest" || !session.moveIds.includes(move.id)) return move;
      const trained = applyTraining(move, gain, date, at);
      if (input.detail.type === "drill" && input.detail.moveId === move.id) {
        return { ...trained, totalReps: trained.totalReps + input.detail.reps };
      }
      return trained;
    });

    const logs =
      input.detail.type === "drill"
        ? [
            {
              id: createId(),
              moveId: input.detail.moveId,
              date,
              reps: input.detail.reps,
              note: input.note,
              createdAt: at,
            },
            ...this.snapshot.moveLogs,
          ]
        : this.snapshot.moveLogs;

    this.commit(
      { ...this.snapshot, sessions: [session, ...this.snapshot.sessions], moves, moveLogs: logs },
      [{ entity: "session", entityId: session.id, op: "upsert" }],
    );
    return session;
  }

  // ── Sets, plans, people, habits, goals, notes, injuries, stance ───────────

  saveSet(name: string, moveIds: string[], editingId?: string | null): MoveSet {
    const existing = editingId ? this.snapshot.sets.find((set) => set.id === editingId) : undefined;
    const level = averageLevel(moveIds, this.snapshot, this.today);
    const set: MoveSet = {
      id: existing?.id ?? createId(),
      name: name.trim() || "Untitled set",
      moveIds,
      level,
      createdAt: existing?.createdAt ?? this.now().toISOString(),
    };
    this.commit(
      {
        ...this.snapshot,
        sets: existing
          ? this.snapshot.sets.map((candidate) => (candidate.id === set.id ? set : candidate))
          : [set, ...this.snapshot.sets],
      },
      [{ entity: "set", entityId: set.id, op: "upsert" }],
    );
    return set;
  }

  removeSet(id: string) {
    this.commit({ ...this.snapshot, sets: this.snapshot.sets.filter((set) => set.id !== id) }, [
      { entity: "set", entityId: id, op: "delete" },
    ]);
  }

  savePlan(plan: BattlePlan) {
    const exists = this.snapshot.plans.some((candidate) => candidate.id === plan.id);
    this.commit(
      {
        ...this.snapshot,
        plans: exists
          ? this.snapshot.plans.map((candidate) => (candidate.id === plan.id ? plan : candidate))
          : [plan, ...this.snapshot.plans],
      },
      [{ entity: "plan", entityId: plan.id, op: "upsert" }],
    );
  }

  addBattle(name: string, date: string, location = "") {
    const battle: Battle = {
      id: createId(),
      name: name.trim() || "Battle",
      date,
      location,
      planId: null,
      tasks: [],
    };
    this.commit({ ...this.snapshot, battles: [...this.snapshot.battles, battle] });
    return battle;
  }

  removeBattle(id: string) {
    this.commit({ ...this.snapshot, battles: this.snapshot.battles.filter((battle) => battle.id !== id) });
  }

  addPerson(name: string, role: Person["role"], note = ""): Person {
    const person: Person = {
      id: createId(),
      name: name.trim(),
      role,
      note,
      signatureMoveIds: [],
      gamePlan: "",
      createdAt: this.now().toISOString(),
    };
    this.commit({ ...this.snapshot, people: [...this.snapshot.people, person] }, [
      { entity: "person", entityId: person.id, op: "upsert" },
    ]);
    return person;
  }

  removePerson(id: string) {
    this.commit({ ...this.snapshot, people: this.snapshot.people.filter((person) => person.id !== id) }, [
      { entity: "person", entityId: id, op: "delete" },
    ]);
  }

  addHabit(name: string, perWeek: number): Habit {
    const habit: Habit = { id: createId(), name: name.trim(), perWeek, checkins: [] };
    this.commit({ ...this.snapshot, habits: [...this.snapshot.habits, habit] }, [
      { entity: "habit", entityId: habit.id, op: "upsert" },
    ]);
    return habit;
  }

  toggleHabit(habitId: string, date: string) {
    this.commit(
      {
        ...this.snapshot,
        habits: this.snapshot.habits.map((habit) => {
          if (habit.id !== habitId) return habit;
          const has = habit.checkins.includes(date);
          return {
            ...habit,
            checkins: has ? habit.checkins.filter((day) => day !== date) : [...habit.checkins, date],
          };
        }),
      },
      [{ entity: "habit", entityId: habitId, op: "upsert" }],
    );
  }

  removeHabit(habitId: string) {
    this.commit(
      { ...this.snapshot, habits: this.snapshot.habits.filter((habit) => habit.id !== habitId) },
      [{ entity: "habit", entityId: habitId, op: "delete" }],
    );
  }

  addGoal(title: string, target: number, dueDate: string | null) {
    const goal = { id: createId(), title: title.trim(), target, progress: 0, dueDate };
    this.commit(
      { ...this.snapshot, goals: [...this.snapshot.goals, goal] },
      [{ entity: "goal", entityId: goal.id, op: "upsert" }],
    );
  }

  setGoalProgress(goalId: string, progress: number) {
    this.commit(
      {
        ...this.snapshot,
        goals: this.snapshot.goals.map((goal) =>
          goal.id === goalId ? { ...goal, progress: Math.max(0, Math.min(goal.target, progress)) } : goal,
        ),
      },
      [{ entity: "goal", entityId: goalId, op: "upsert" }],
    );
  }

  removeGoal(goalId: string) {
    this.commit(
      { ...this.snapshot, goals: this.snapshot.goals.filter((goal) => goal.id !== goalId) },
      [{ entity: "goal", entityId: goalId, op: "delete" }],
    );
  }

  addNote(body: string, date = this.today) {
    if (!body.trim()) return;
    const note = {
      id: createId(),
      body: body.trim(),
      date,
      createdAt: this.now().toISOString(),
      pinned: false,
    };
    this.commit(
      { ...this.snapshot, notes: [note, ...this.snapshot.notes] },
      [{ entity: "note", entityId: note.id, op: "upsert" }],
    );
  }

  toggleNotePin(noteId: string) {
    this.commit(
      {
        ...this.snapshot,
        notes: this.snapshot.notes.map((note) =>
          note.id === noteId ? { ...note, pinned: !note.pinned } : note,
        ),
      },
      [{ entity: "note", entityId: noteId, op: "upsert" }],
    );
  }

  removeNote(noteId: string) {
    this.commit(
      { ...this.snapshot, notes: this.snapshot.notes.filter((note) => note.id !== noteId) },
      [{ entity: "note", entityId: noteId, op: "delete" }],
    );
  }

  addInjury(label: string, note = "") {
    const injury = {
      id: createId(),
      label: label.trim(),
      startedAt: this.today,
      archivedAt: null,
      note,
    };
    this.commit(
      { ...this.snapshot, injuries: [injury, ...this.snapshot.injuries] },
      [{ entity: "injury", entityId: injury.id, op: "upsert" }],
    );
  }

  archiveInjury(id: string) {
    this.commit(
      {
        ...this.snapshot,
        injuries: this.snapshot.injuries.map((injury) =>
          injury.id === id ? { ...injury, archivedAt: this.today } : injury,
        ),
      },
      [{ entity: "injury", entityId: id, op: "upsert" }],
    );
  }

  restoreInjury(id: string) {
    this.commit(
      {
        ...this.snapshot,
        injuries: this.snapshot.injuries.map((injury) =>
          injury.id === id ? { ...injury, archivedAt: null } : injury,
        ),
      },
      [{ entity: "injury", entityId: id, op: "upsert" }],
    );
  }

  removeInjury(id: string) {
    this.commit(
      { ...this.snapshot, injuries: this.snapshot.injuries.filter((injury) => injury.id !== id) },
      [{ entity: "injury", entityId: id, op: "delete" }],
    );
  }

  saveStance(scores: Record<StanceKey, number>, note: string) {
    const stance = { id: createId(), createdAt: this.now().toISOString(), scores, note };
    this.commit(
      { ...this.snapshot, stances: [stance, ...this.snapshot.stances] },
      [{ entity: "stance", entityId: stance.id, op: "upsert" }],
    );
    return stance;
  }

  // ── Backups ───────────────────────────────────────────────────────────────

  exportJson(): string {
    return JSON.stringify({ schemaVersion: SCHEMA_VERSION, book: this.snapshot }, null, 2);
  }

  importJson(raw: string): Book {
    const parsed = parseBookEnvelope(JSON.parse(raw), this.now());
    this.snapshot = parsed;
    this.emit();
    void this.persistNow();
    return parsed;
  }

  replaceBook(book: Book) {
    this.snapshot = book;
    this.emit();
    void this.persistNow();
  }

  reset() {
    const empty = createEmptyBook(this.now());
    this.snapshot = empty;
    this.outbox = [];
    this.emit();
    void this.persistNow();
  }
}

export function averageLevel(moveIds: string[], book: Book, todayIso: string): number {
  const levels = moveIds
    .map((id) => book.moves.find((move) => move.id === id))
    .filter((move): move is Move => Boolean(move))
    .map((move) => levelOf(move, todayIso));
  if (levels.length === 0) return 0;
  return Math.round(levels.reduce((sum, level) => sum + level, 0) / levels.length);
}

export function stageLabelFor(level: number): string {
  return stageFor(level);
}

export function nextRoundRole(roles: RoundRole[]): RoundRole {
  const order: RoundRole[] = ["flow", "build", "hit", "peak"];
  const index = Math.min(order.length - 1, roles.length % order.length);
  return order[index] ?? "flow";
}
