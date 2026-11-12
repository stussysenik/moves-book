import { describe, expect, it } from "vitest";
import { createApp } from "./app";

const clock = () => new Date("2026-11-11T09:00:00.000Z");

function entry(clientId: string) {
  return {
    clientId,
    entity: "move" as const,
    entityId: "move-1",
    op: "upsert" as const,
    updatedAt: "2026-11-11T08:00:00.000Z",
  };
}

describe("api", () => {
  it("answers health", async () => {
    const app = createApp({ clock });
    const response = await app.request("/health");
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ ok: true, service: "movesbook-api" });
  });

  it("publishes the machine catalog for agents", async () => {
    const app = createApp({ clock });
    const response = await app.request("/agent/machines");
    const body = (await response.json()) as {
      machines: { id: string; invariants: string[]; surface: string }[];
    };
    expect(response.status).toBe(200);
    expect(body.machines).toHaveLength(11);
    expect(body.machines.every((machine) => machine.invariants.length > 0)).toBe(true);
    expect(body.machines.every((machine) => machine.surface.trim().length > 0)).toBe(true);
    expect(body.machines.map((machine) => machine.id)).toContain("session-log");
    expect(body.machines.map((machine) => machine.id)).not.toContain("paywall");
    expect(body.machines.map((machine) => machine.id)).not.toContain("auth");
  });

  it("validates a move draft and explains what is wrong", async () => {
    const app = createApp({ clock });
    const bad = await app.request("/agent/move/validate", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "", categoryId: "", origin: "foundation", direction: "none", difficulty: 9, level: 120 }),
    });
    const badBody = (await bad.json()) as { ok: boolean; issues: { path: string }[] };
    expect(badBody.ok).toBe(false);
    expect(badBody.issues.length).toBeGreaterThan(0);

    const good = await app.request("/agent/move/validate", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: "Windmill",
        categoryId: "cat:power",
        origin: "foundation",
        direction: "both",
        difficulty: 5,
        level: 40,
      }),
    });
    expect(((await good.json()) as { ok: boolean }).ok).toBe(true);
  });

  it("is idempotent on push and paginates on pull", async () => {
    const app = createApp({ clock });
    const payload = { deviceId: "device-a", entries: [entry("c1"), entry("c2")] };
    const first = await app.request("/sync/push", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    const firstBody = (await first.json()) as { accepted: string[]; duplicates: string[] };
    expect(firstBody.accepted).toEqual(["c1", "c2"]);
    expect(firstBody.duplicates).toEqual([]);

    const second = await app.request("/sync/push", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    const secondBody = (await second.json()) as { accepted: string[]; duplicates: string[] };
    expect(secondBody.accepted).toEqual([]);
    expect(secondBody.duplicates).toEqual(["c1", "c2"]);

    const pull = await app.request("/sync/pull");
    const pullBody = (await pull.json()) as { entries: unknown[] };
    expect(pullBody.entries).toHaveLength(2);
  });

  it("computes a weekly narrative from the payload, not from a model", async () => {
    const app = createApp({ clock });
    const response = await app.request("/insights/weekly", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        date: "2026-11-11",
        sessions: [
          { date: "2026-11-09", kind: "training", durationMin: 60 },
          { date: "2026-11-10", kind: "rest", durationMin: 0 },
          { date: "2026-11-11", kind: "conditioning", durationMin: 30 },
        ],
        reps: 48,
      }),
    });
    const body = (await response.json()) as { weekStart: string; minutes: number; activeDays: number; narrative: string };
    expect(body.weekStart).toBe("2026-11-08");
    expect(body.minutes).toBe(90);
    expect(body.activeDays).toBe(2);
    expect(body.narrative).toContain("48 reps");
  });
});
