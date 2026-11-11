# ADR 0004 — Local-first document store with a typed outbox

**Status:** accepted

## Context

Training happens in basements, studios and jams with no signal. The book must open instantly, accept writes offline, and sync later without a conflict UI in v1.

## Decision

- One versioned **document** (`Book`) holds profile, settings and all collections.
- `BookStore` keeps an immutable in-memory snapshot. Reads are synchronous (`useSyncExternalStore`); writes commit to memory, enqueue an outbox entry, and persist behind a 250ms debounce.
- Persistence goes through a `KeyValueStore` port. The app injects AsyncStorage; tests inject memory. SQLite is the scale path and replaces only that adapter.
- Boundary parsing with Zod: a damaged document is copied to `movesbook.book.corrupt.<ts>` and replaced with a usable empty book. The app never bricks.
- Sync is a separate client (`createSyncClient`) that pushes outbox entries to `POST /sync/push` and validates responses with shared contracts. Entries leave the outbox only after acknowledgement.
- The API journal is idempotent by `clientId`, so retries are safe by construction.

## Consequences

- No network in the write path; no spinners for saving a move.
- Outbox is inspectable and testable; failures keep the pending count.
- Whole-document writes are fine at this scale (hundreds of moves, tens of KB). Large media would move to R2/files, not this document.
- Conflict resolution is deliberately out of scope for v1; the seam exists (`updatedAt` per entry) for a last-writer-wins or rebase strategy later.

## Alternatives considered

- **Per-entity SQL rows.** Better for partial writes and large datasets, more migration surface; deferred behind the port.
- **Server-first with optimistic cache.** Breaks the offline promise.
- **CRDTs.** Correct, heavy, and unnecessary for a single-user book.
