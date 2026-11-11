import type { SyncPullResponse, SyncPushRequest } from "@movesbook/contracts";
import type { OutboxEntry } from "@movesbook/contracts";

export type ServerEntry = OutboxEntry & { serverTime: string };

/**
 * Durable-write port. The shipped adapter is in-memory for local development;
 * the production adapter is a D1/Postgres implementation of the same three
 * methods. Nothing above this line knows which one is in use.
 */
export interface SyncJournal {
  apply(deviceId: string, entries: OutboxEntry[]): { accepted: string[]; duplicates: string[] };
  since(cursor: string | null): SyncPullResponse["entries"];
}

export function createMemoryJournal(clock: () => Date = () => new Date()): SyncJournal {
  const byClientId = new Map<string, ServerEntry>();

  return {
    apply(deviceId, entries) {
      const accepted: string[] = [];
      const duplicates: string[] = [];
      for (const entry of entries) {
        if (byClientId.has(entry.clientId)) {
          duplicates.push(entry.clientId);
          continue;
        }
        byClientId.set(entry.clientId, {
          ...entry,
          serverTime: clock().toISOString(),
        });
        accepted.push(entry.clientId);
      }
      void deviceId;
      return { accepted, duplicates };
    },
    since(cursor) {
      const all = [...byClientId.values()].sort((a, b) => a.serverTime.localeCompare(b.serverTime));
      return cursor ? all.filter((entry) => entry.serverTime > cursor) : all;
    },
  };
}

export type { SyncPushRequest };
