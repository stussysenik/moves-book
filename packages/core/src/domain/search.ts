import type { SearchResult, SearchScope } from "../machines/search";
import { FEATURES } from "./features";
import type { Book } from "./types";

export interface SearchIndexEntry extends SearchResult {
  /** Pre-lowercased haystack so filtering stays cheap on every keystroke. */
  haystack: string;
}

export interface SearchIndex {
  entries: SearchIndexEntry[];
}

const SCOPE_KIND: Record<Exclude<SearchScope, "all">, SearchResult["kind"]> = {
  features: "feature",
  moves: "move",
  ideas: "note",
  habits: "habit",
  routines: "set",
};

export function buildSearchIndex(book: Book): SearchIndex {
  const entries: SearchIndexEntry[] = [];

  for (const feature of FEATURES) {
    // Features without a shipped surface are not search destinations; listing
    // them would route the reader to a dead end.
    if (!feature.route) continue;
    entries.push({
      id: `feature:${feature.id}`,
      kind: "feature",
      title: feature.title,
      detail: feature.description,
      href: feature.route ?? "/",
      haystack: `${feature.title} ${feature.description} ${feature.keywords.join(" ")}`.toLowerCase(),
    });
  }

  for (const move of book.moves) {
    const category = book.categories.find((candidate) => candidate.id === move.categoryId);
    entries.push({
      id: `move:${move.id}`,
      kind: "move",
      title: move.name,
      detail: `${category?.name ?? "Move"} · ${move.origin}`,
      href: `/move/${move.id}`,
      haystack: `${move.name} ${category?.name ?? ""} ${move.origin} ${move.notes}`.toLowerCase(),
    });
  }

  for (const set of book.sets) {
    entries.push({
      id: `set:${set.id}`,
      kind: "set",
      title: set.name,
      detail: `${set.moveIds.length} moves`,
      href: "/moves?tab=sets",
      haystack: set.name.toLowerCase(),
    });
  }

  for (const habit of book.habits) {
    entries.push({
      id: `habit:${habit.id}`,
      kind: "habit",
      title: habit.name,
      detail: `${habit.perWeek}× a week`,
      href: "/book?panel=habits",
      haystack: habit.name.toLowerCase(),
    });
  }

  for (const note of book.notes) {
    entries.push({
      id: `note:${note.id}`,
      kind: "note",
      title: note.body.slice(0, 64),
      detail: note.date,
      href: "/book?panel=notes",
      haystack: note.body.toLowerCase(),
    });
  }

  for (const session of book.sessions) {
    entries.push({
      id: `session:${session.id}`,
      kind: "session",
      title: `${session.kind} · ${session.durationMin}m`,
      detail: session.note || session.date,
      href: "/book?panel=sessions",
      haystack: `${session.kind} ${session.note} ${session.date}`.toLowerCase(),
    });
  }

  return { entries };
}

export function searchBook(
  index: SearchIndex,
  query: string,
  scope: SearchScope = "all",
  limit = 24,
): SearchResult[] {
  const needle = query.trim().toLowerCase();
  const scoped =
    scope === "all"
      ? index.entries
      : index.entries.filter((entry) => entry.kind === SCOPE_KIND[scope]);

  // An empty query is the idle state: the field waits for a word instead of
  // dumping an arbitrary slice of the book. The search machine owns that mode.
  if (needle.length === 0) return [];

  const terms = needle.split(/\s+/);
  return scoped
    .map((entry) => {
      let score = 0;
      for (const term of terms) {
        if (!entry.haystack.includes(term)) return { entry, score: -1 };
        if (entry.title.toLowerCase().startsWith(term)) score += 4;
        else if (entry.title.toLowerCase().includes(term)) score += 2;
        else score += 1;
      }
      return { entry, score };
    })
    .filter((candidate) => candidate.score >= 0)
    .sort((a, b) => b.score - a.score || a.entry.title.localeCompare(b.entry.title))
    .slice(0, limit)
    .map(({ entry }) => ({
      id: entry.id,
      kind: entry.kind,
      title: entry.title,
      detail: entry.detail,
      href: entry.href,
    }));
}
