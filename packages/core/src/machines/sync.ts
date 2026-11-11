import { assign, setup } from "xstate";
import { spec } from "./spec";

export type SyncStatus = "idle" | "syncing" | "offline" | "error";

export interface SyncContext {
  pending: number;
  lastSyncedAt: string | null;
  attempts: number;
  error: string | null;
  online: boolean;
}

export type SyncEvent =
  | { type: "ONLINE" }
  | { type: "OFFLINE" }
  | { type: "ENQUEUE"; count?: number }
  | { type: "FLUSH" }
  | { type: "SYNCED"; at: string; remaining: number }
  | { type: "FAILED"; message: string }
  | { type: "RETRY" }
  | { type: "RESET" };

export const syncSpec = spec({
  id: "sync",
  title: "Sync",
  purpose:
    "Offline-first outbox. The book never blocks on the network: writes land locally, sync drains when it can, and the UI shows one honest indicator.",
  invariants: [
    "A write is never lost: enqueue happens before any network attempt.",
    "FLUSH is ignored when offline or already syncing (no overlapping drains).",
    "A failure keeps the pending count; retries are explicit and counted.",
    "Online state and sync state are separate; being online does not mean synced.",
  ],
  states: [
    { name: "idle", summary: "No pending writes." },
    { name: "pending", summary: "Writes waiting for a drain." },
    { name: "syncing", summary: "Draining the outbox; single flight." },
    { name: "offline", summary: "No network; writes still enqueue." },
    { name: "error", summary: "Drain failed; retry available." },
  ],
  events: [
    { type: "ONLINE", summary: "Network returned." },
    { type: "OFFLINE", summary: "Network lost." },
    { type: "ENQUEUE", summary: "A local write added to the outbox." },
    { type: "FLUSH", summary: "Attempt a drain." },
    { type: "SYNCED", summary: "Drain completed." },
    { type: "FAILED", summary: "Drain failed." },
    { type: "RETRY", summary: "Retry after failure." },
  ],
  surface: "Settings → Sync, global status dot",
});

export const syncMachine = setup({
  types: {
    context: {} as SyncContext,
    events: {} as SyncEvent,
  },
  guards: {
    online: ({ context }) => context.online,
    hasPending: ({ context }) => context.pending > 0,
  },
}).createMachine({
  id: "sync",
  initial: "idle",
  context: { pending: 0, lastSyncedAt: null, attempts: 0, error: null, online: true },
  states: {
    idle: {
      on: {
        ENQUEUE: {
          target: "pending",
          actions: assign({ pending: ({ context, event }) => context.pending + (event.type === "ENQUEUE" ? (event.count ?? 1) : 1) }),
        },
        OFFLINE: { target: "offline", actions: assign({ online: false }) },
        FLUSH: "syncing",
      },
    },
    pending: {
      on: {
        ENQUEUE: {
          actions: assign({ pending: ({ context, event }) => context.pending + (event.type === "ENQUEUE" ? (event.count ?? 1) : 1) }),
        },
        FLUSH: [{ guard: "online", target: "syncing" }],
        OFFLINE: { target: "offline", actions: assign({ online: false }) },
      },
    },
    syncing: {
      on: {
        SYNCED: [
          {
            guard: ({ event }) => event.type === "SYNCED" && event.remaining > 0,
            target: "pending",
            actions: assign({
              pending: ({ event }) => (event.type === "SYNCED" ? event.remaining : 0),
              lastSyncedAt: ({ event }) => (event.type === "SYNCED" ? event.at : null),
              attempts: 0,
              error: null,
            }),
          },
          {
            target: "idle",
            actions: assign({
              pending: 0,
              lastSyncedAt: ({ event }) => (event.type === "SYNCED" ? event.at : null),
              attempts: 0,
              error: null,
            }),
          },
        ],
        FAILED: {
          target: "error",
          actions: assign({
            attempts: ({ context }) => context.attempts + 1,
            error: ({ event }) => (event.type === "FAILED" ? event.message : "Sync failed"),
          }),
        },
        OFFLINE: { target: "offline", actions: assign({ online: false }) },
        ENQUEUE: {
          actions: assign({ pending: ({ context, event }) => context.pending + (event.type === "ENQUEUE" ? (event.count ?? 1) : 1) }),
        },
      },
    },
    offline: {
      on: {
        ONLINE: { target: "pending", actions: assign({ online: true }) },
        ENQUEUE: {
          actions: assign({ pending: ({ context, event }) => context.pending + (event.type === "ENQUEUE" ? (event.count ?? 1) : 1) }),
        },
      },
    },
    error: {
      on: {
        RETRY: [{ guard: "online", target: "syncing" }],
        ENQUEUE: {
          actions: assign({ pending: ({ context, event }) => context.pending + (event.type === "ENQUEUE" ? (event.count ?? 1) : 1) }),
        },
        OFFLINE: { target: "offline", actions: assign({ online: false }) },
      },
    },
  },
});
