import {
  syncPushRequestSchema,
  syncPushResponseSchema,
  syncPullResponseSchema,
  type SyncPushResponse,
  type SyncPullResponse,
} from "@movesbook/contracts";
import type { OutboxEntry } from "./repository";

export interface SyncClientOptions {
  baseUrl: string;
  deviceId: string;
  fetchImpl?: typeof fetch;
}

export interface DrainResult {
  pushed: number;
  duplicates: number;
  error: string | null;
}

/**
 * Transport only. The store owns the outbox; this module turns entries into
 * requests and validates what comes back. Any failure returns data, never throws
 * into the UI thread.
 */
export function createSyncClient({ baseUrl, deviceId, fetchImpl }: SyncClientOptions) {
  const doFetch = fetchImpl ?? fetch;
  const base = baseUrl.replace(/\/$/, "");

  async function push(entries: OutboxEntry[]): Promise<DrainResult> {
    if (entries.length === 0) return { pushed: 0, duplicates: 0, error: null };
    const payload = syncPushRequestSchema.safeParse({
      deviceId,
      entries: entries.map((entry) => ({
        clientId: entry.id,
        entity: entry.entity,
        entityId: entry.entityId,
        op: entry.op,
        updatedAt: entry.updatedAt,
      })),
    });
    if (!payload.success) {
      return { pushed: 0, duplicates: 0, error: "Outbox entry failed validation" };
    }
    try {
      const response = await doFetch(`${base}/sync/push`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload.data),
      });
      if (!response.ok) {
        return { pushed: 0, duplicates: 0, error: `Sync failed (${response.status})` };
      }
      const parsed = syncPushResponseSchema.safeParse(await response.json());
      if (!parsed.success) return { pushed: 0, duplicates: 0, error: "Unexpected sync response" };
      const result: SyncPushResponse = parsed.data;
      return {
        pushed: result.accepted.length,
        duplicates: result.duplicates.length,
        error: null,
      };
    } catch (error) {
      return {
        pushed: 0,
        duplicates: 0,
        error: error instanceof Error ? error.message : "Network unavailable",
      };
    }
  }

  async function pull(since?: string): Promise<SyncPullResponse | null> {
    try {
      const url = new URL(`${base}/sync/pull`);
      if (since) url.searchParams.set("since", since);
      const response = await doFetch(url.toString());
      if (!response.ok) return null;
      const parsed = syncPullResponseSchema.safeParse(await response.json());
      return parsed.success ? parsed.data : null;
    } catch {
      return null;
    }
  }

  return { push, pull };
}

export type SyncClient = ReturnType<typeof createSyncClient>;
