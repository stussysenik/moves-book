import {
  addDays,
  stableId,
  today,
  type Book,
  type Category,
  type Profile,
  type Settings,
} from "@movesbook/core";
import { z } from "zod";

export const SCHEMA_VERSION = 4;
export const STORAGE_KEY = "movesbook.book";

/**
 * Built-in categories are seeded once, with stable ids, so importing an older
 * backup can never duplicate "Toprock". Users can rename or delete them.
 */
export const DEFAULT_CATEGORIES: Category[] = [
  { id: stableId("cat", "toprock"), name: "Toprock", builtin: true, order: 0 },
  { id: stableId("cat", "footwork"), name: "Footwork", builtin: true, order: 1 },
  { id: stableId("cat", "power"), name: "Power", builtin: true, order: 2 },
  { id: stableId("cat", "freezes"), name: "Freezes", builtin: true, order: 3 },
  { id: stableId("cat", "drops"), name: "Drops", builtin: true, order: 4 },
];

export function createProfile(now: Date = new Date()): Profile {
  return {
    displayName: "",
    birthDate: null,
    startedAt: today(now),
    locale: "en",
  };
}

export function createSettings(now: Date = new Date()): Settings {
  return {
    themeMode: "light",
    haptics: true,
    reminders: false,
    trustModeDefault: false,
    reduceMotion: null,
    onboarded: false,
  };
}

export function createEmptyBook(now: Date = new Date()): Book {
  return {
    schemaVersion: SCHEMA_VERSION,
    profile: createProfile(now),
    settings: createSettings(now),
    categories: DEFAULT_CATEGORIES.map((category) => ({ ...category })),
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
    updatedAt: now.toISOString(),
  };
}

/** Boundary parsing: storage and imports are untrusted, so shape is checked. */
const categorySchema = z.object({
  id: z.string(),
  name: z.string(),
  builtin: z.boolean().default(false),
  order: z.number().default(0),
});

const bookEnvelopeSchema = z.object({
  schemaVersion: z.number(),
  book: z
    .object({
      profile: z.object({
        displayName: z.string().default(""),
        birthDate: z.string().nullable().default(null),
        startedAt: z.string(),
        locale: z.string().default("en"),
      }),
      settings: z.record(z.string(), z.unknown()).optional(),
      categories: z.array(categorySchema).optional(),
      moves: z.array(z.record(z.string(), z.unknown())).default([]),
      sets: z.array(z.record(z.string(), z.unknown())).default([]),
      sessions: z.array(z.record(z.string(), z.unknown())).default([]),
      moveLogs: z.array(z.record(z.string(), z.unknown())).default([]),
      journal: z.array(z.record(z.string(), z.unknown())).default([]),
      plans: z.array(z.record(z.string(), z.unknown())).default([]),
      battles: z.array(z.record(z.string(), z.unknown())).default([]),
      people: z.array(z.record(z.string(), z.unknown())).default([]),
      habits: z.array(z.record(z.string(), z.unknown())).default([]),
      goals: z.array(z.record(z.string(), z.unknown())).default([]),
      injuries: z.array(z.record(z.string(), z.unknown())).default([]),
      notes: z.array(z.record(z.string(), z.unknown())).default([]),
      stances: z.array(z.record(z.string(), z.unknown())).default([]),
      updatedAt: z.string().optional(),
    })
    .passthrough(),
});

export class BookParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BookParseError";
  }
}

/**
 * Read tolerance is deliberate: a damaged or older document becomes a usable
 * book instead of a dead app. Unknown fields survive; known fields are defaulted.
 */
export function parseBookEnvelope(raw: unknown, now: Date = new Date()): Book {
  const parsed = bookEnvelopeSchema.safeParse(raw);
  if (!parsed.success) {
    throw new BookParseError(`Not a MovesBook document: ${parsed.error.issues[0]?.message ?? "invalid"}`);
  }
  const base = createEmptyBook(now);
  const incoming = parsed.data.book;
  const book: Book = {
    ...base,
    profile: { ...base.profile, ...incoming.profile },
    settings: { ...base.settings, ...(incoming.settings as Partial<Settings>) },
    categories: (incoming.categories as Category[] | undefined)?.length
      ? (incoming.categories as Category[])
      : base.categories,
    moves: incoming.moves as unknown as Book["moves"],
    sets: incoming.sets as unknown as Book["sets"],
    sessions: incoming.sessions as unknown as Book["sessions"],
    moveLogs: incoming.moveLogs as unknown as Book["moveLogs"],
    journal: incoming.journal as unknown as Book["journal"],
    plans: incoming.plans as unknown as Book["plans"],
    battles: incoming.battles as unknown as Book["battles"],
    people: incoming.people as unknown as Book["people"],
    habits: incoming.habits as unknown as Book["habits"],
    goals: incoming.goals as unknown as Book["goals"],
    injuries: incoming.injuries as unknown as Book["injuries"],
    notes: incoming.notes as unknown as Book["notes"],
    stances: incoming.stances as unknown as Book["stances"],
    updatedAt: incoming.updatedAt ?? base.updatedAt,
    schemaVersion: parsed.data.schemaVersion,
  };
  return migrate(book, now);
}

/** Sequential migrations; each step is total and idempotent. */
export function migrate(book: Book, now: Date = new Date()): Book {
  let next = book;
  if (next.schemaVersion < 1) {
    next = { ...next, schemaVersion: 1 };
  }
  if (next.schemaVersion < 2) {
    // Onboarding became skippable in v2. An older book with any history clearly
    // already passed setup; an empty one gets the new optional flow.
    const hasHistory =
      next.profile.displayName.trim().length > 0 ||
      next.moves.length > 0 ||
      next.sessions.length > 0;
    next = {
      ...next,
      schemaVersion: 2,
      settings: { ...next.settings, onboarded: next.settings.onboarded || hasHistory },
    };
  }
  if (next.schemaVersion < 3) {
    // The accent slot was removed in v3. The key is dropped, never rewritten,
    // so parsing a migrated book is byte-identical to the first pass.
    const { accent: _legacyAccent, ...settings } = next.settings as Settings & {
      accent?: unknown;
    };
    next = { ...next, schemaVersion: 3, settings };
  }
  if (next.schemaVersion < 4) {
    // Session plain details gained felt/location/event/sessionName/rest/sleep/
    // sore in v4. Old details parse fine once the keys exist; nothing is
    // rewritten beyond filling the absent fields with null.
    next = {
      ...next,
      schemaVersion: 4,
      sessions: next.sessions.map((session) => {
        const detail = session.detail as unknown as Record<string, unknown> | undefined;
        if (!detail || detail.type !== "plain") return session;
        return {
          ...session,
          detail: {
            felt: null,
            location: null,
            event: null,
            sessionName: null,
            restType: null,
            sleepHours: null,
            sleepQuality: null,
            sore: null,
            ...detail,
          },
        };
      }) as Book["sessions"],
    };
  }
  return { ...next, updatedAt: next.updatedAt ?? now.toISOString() };
}
