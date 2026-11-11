import { Hono } from "hono";
import { MACHINE_CATALOG, describeMachine, startOfWeek, weekDays } from "@movesbook/core";
import {
  agentValidationResponseSchema,
  moveDraftSchema,
  syncPushRequestSchema,
  weeklyInsightRequestSchema,
} from "@movesbook/contracts";
import { createMemoryJournal, type SyncJournal } from "./store";

export interface AppDeps {
  journal?: SyncJournal;
  clock?: () => Date;
}

export function createApp(deps: AppDeps = {}) {
  const clock = deps.clock ?? (() => new Date());
  const journal = deps.journal ?? createMemoryJournal(clock);
  const app = new Hono();

  app.get("/health", (c) => c.json({ ok: true, service: "movesbook-api", time: clock().toISOString() }));

  /**
   * AX surface: every state machine, its states, events and invariants.
   * An agent can read this before touching a session instead of guessing.
   */
  app.get("/agent/machines", (c) =>
    c.json({ machines: MACHINE_CATALOG, generatedAt: clock().toISOString() }),
  );

  app.get("/agent/machines/:id", (c) => {
    const id = c.req.param("id");
    const machine = MACHINE_CATALOG.find((entry) => entry.id === id);
    if (!machine) return c.json({ error: "unknown_machine", id }, 404);
    return c.json({ machine, text: describeMachine(id) });
  });

  /** Contract validation for anything that wants to write a move. */
  app.post("/agent/move/validate", async (c) => {
    const body = await c.req.json().catch(() => null);
    const parsed = moveDraftSchema.safeParse(body);
    if (parsed.success) {
      return c.json(agentValidationResponseSchema.parse({ ok: true, issues: [] }));
    }
    return c.json(
      agentValidationResponseSchema.parse({
        ok: false,
        issues: parsed.error.issues.map((issue) => ({
          path: issue.path.join(".") || "(root)",
          message: issue.message,
        })),
      }),
    );
  });

  app.post("/sync/push", async (c) => {
    const body = await c.req.json().catch(() => null);
    const parsed = syncPushRequestSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: "invalid_payload", issues: parsed.error.issues.length }, 400);
    }
    const result = journal.apply(parsed.data.deviceId, parsed.data.entries);
    return c.json({ ...result, serverTime: clock().toISOString() });
  });

  app.get("/sync/pull", (c) => {
    const cursor = c.req.query("since") ?? null;
    return c.json({ entries: journal.since(cursor), serverTime: clock().toISOString() });
  });

  /**
   * Deterministic weekly narrative. No model call: the numbers and the sentence
   * come from the same function, so the copy can never contradict the data.
   */
  app.post("/insights/weekly", async (c) => {
    const body = await c.req.json().catch(() => null);
    const parsed = weeklyInsightRequestSchema.safeParse(body);
    if (!parsed.success) return c.json({ error: "invalid_payload" }, 400);
    const { date, sessions, reps } = parsed.data;
    const weekStart = startOfWeek(date);
    const week = new Set(weekDays(date));
    const inWeek = sessions.filter((session) => week.has(session.date));
    const minutes = inWeek.reduce((sum, session) => sum + session.durationMin, 0);
    const activeDays = new Set(inWeek.filter((session) => session.kind !== "rest").map((s) => s.date)).size;

    const narrative =
      inWeek.length === 0
        ? "No sessions logged this week. The book stays empty until you feed it."
        : `${inWeek.length} session${inWeek.length === 1 ? "" : "s"} on ${activeDays} day${activeDays === 1 ? "" : "s"}, ${minutes} minutes.${reps > 0 ? ` ${reps} reps logged.` : ""}`;

    return c.json({ weekStart, sessions: inWeek.length, minutes, reps, activeDays, narrative });
  });

  return app;
}
