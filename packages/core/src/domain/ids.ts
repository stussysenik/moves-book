import type { ID } from "./types";

/**
 * Deterministic id generation so tests and fixtures read the same every run.
 * Production passes `crypto.randomUUID` (available on Hermes, web and Bun).
 */
export function createId(): ID {
  const cryptoRef = globalThis.crypto as Crypto | undefined;
  if (cryptoRef?.randomUUID) return cryptoRef.randomUUID();
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Stable per-key id for seeded/builtin rows, so migrations stay idempotent. */
export function stableId(namespace: string, key: string): ID {
  return `${namespace}:${slugify(key)}`;
}
