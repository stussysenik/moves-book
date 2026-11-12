import { describe, expect, it } from "vitest";
import { createActor } from "xstate";
import { battlePlanMachine } from "./battlePlan";
import { drillMachine } from "./drill";
import { freestyleMachine } from "./freestyle";
import { MACHINE_CATALOG } from "./registry";
import { moveComposerMachine } from "./moveComposer";
import { onboardingMachine } from "./onboarding";
import { searchMachine } from "./search";
import { sessionLogMachine } from "./sessionLog";
import { sparMachine } from "./spar";
import { stanceMachine } from "./stance";
import { syncMachine } from "./sync";
import { tabataMachine } from "./tabata";

describe("move composer", () => {
  it("refuses to save an empty draft", () => {
    const actor = createActor(moveComposerMachine).start();
    actor.send({ type: "OPEN" });
    actor.send({ type: "SAVE" });
    expect(actor.getSnapshot().value).toBe("drafting");
  });

  it("refuses duplicate names, ignoring case and padding", () => {
    const actor = createActor(moveComposerMachine).start();
    actor.send({ type: "OPEN", takenNames: ["six step"] });
    actor.send({ type: "PATCH", patch: { name: "  Six Step ", categoryId: "c1" } });
    actor.send({ type: "SAVE" });
    expect(actor.getSnapshot().value).toBe("drafting");
    actor.send({ type: "PATCH", patch: { name: "Six Step Switch" } });
    actor.send({ type: "SAVE" });
    expect(actor.getSnapshot().value).toBe("saving");
  });

  it("ignores a second save while the first is in flight", () => {
    const actor = createActor(moveComposerMachine).start();
    actor.send({ type: "OPEN" });
    actor.send({ type: "PATCH", patch: { name: "Windmill", categoryId: "power" } });
    actor.send({ type: "SAVE" });
    actor.send({ type: "SAVE" });
    actor.send({ type: "SAVED" });
    expect(actor.getSnapshot().value).toBe("saved");
    expect(actor.getSnapshot().context.draft.name).toBe("Windmill");
  });

  it("keeps the draft after a failed save", () => {
    const actor = createActor(moveComposerMachine).start();
    actor.send({ type: "OPEN" });
    actor.send({ type: "PATCH", patch: { name: "Flare", categoryId: "power" } });
    actor.send({ type: "SAVE" });
    actor.send({ type: "FAILED", message: "disk full" });
    const snapshot = actor.getSnapshot();
    expect(snapshot.value).toBe("error");
    expect(snapshot.context.draft.name).toBe("Flare");
    expect(snapshot.context.error).toBe("disk full");
    actor.send({ type: "PATCH", patch: { notes: "ok" } });
    expect(actor.getSnapshot().context.error).toBeNull();
  });
});

describe("session logging", () => {
  it("clears moves and duration when the day is rest", () => {
    const actor = createActor(sessionLogMachine).start();
    actor.send({ type: "OPEN", date: "2026-11-11", today: "2026-11-11" });
    actor.send({ type: "CHOOSE", kind: "training" });
    actor.send({ type: "TOGGLE_MOVE", moveId: "m1" });
    actor.send({ type: "BACK" });
    actor.send({ type: "CHOOSE", kind: "rest" });
    actor.send({ type: "TOGGLE_MOVE", moveId: "m1" });
    const { draft } = actor.getSnapshot().context;
    expect(draft.kind).toBe("rest");
    expect(draft.moveIds).toEqual([]);
    expect(draft.durationMin).toBe(0);
  });

  it("blocks a rest log without a rest type, and allows it once chosen", () => {
    const actor = createActor(sessionLogMachine).start();
    actor.send({ type: "OPEN", date: "2026-11-11", today: "2026-11-11" });
    actor.send({ type: "CHOOSE", kind: "rest" });
    actor.send({ type: "SUBMIT" });
    expect(actor.getSnapshot().matches("details")).toBe(true);
    actor.send({ type: "PATCH", patch: { restType: "rest" } });
    actor.send({ type: "SUBMIT" });
    expect(actor.getSnapshot().value).toBe("saving");
  });

  it("blocks a conditioning log without a session name, and allows it once named", () => {
    const actor = createActor(sessionLogMachine).start();
    actor.send({ type: "OPEN", date: "2026-11-11", today: "2026-11-11" });
    actor.send({ type: "CHOOSE", kind: "conditioning" });
    actor.send({ type: "PATCH", patch: { sessionName: "   " } });
    actor.send({ type: "SUBMIT" });
    expect(actor.getSnapshot().matches("details")).toBe(true);
    actor.send({ type: "PATCH", patch: { sessionName: "Engine builder" } });
    actor.send({ type: "SUBMIT" });
    expect(actor.getSnapshot().value).toBe("saving");
  });

  it("is single-flight on submit", () => {
    const actor = createActor(sessionLogMachine).start();
    actor.send({ type: "OPEN", date: "2026-11-11", today: "2026-11-11" });
    actor.send({ type: "CHOOSE", kind: "training" });
    actor.send({ type: "SUBMIT" });
    actor.send({ type: "SUBMIT" });
    expect(actor.getSnapshot().value).toBe("saving");
    actor.send({ type: "LOGGED" });
    expect(actor.getSnapshot().value).toBe("saved");
  });

  it("sanitizes rest days edited through PATCH and CHOOSE", () => {
    const actor = createActor(sessionLogMachine).start();
    actor.send({ type: "OPEN", date: "2026-11-11", today: "2026-11-11" });
    actor.send({ type: "CHOOSE", kind: "training" });
    actor.send({ type: "PATCH", patch: { durationMin: 45, moveIds: ["m1"], reps: 20 } });
    actor.send({ type: "CHOOSE", kind: "rest" });
    actor.send({ type: "PATCH", patch: { durationMin: 30, moveIds: ["m2"] } });
    const { draft } = actor.getSnapshot().context;
    expect(draft.kind).toBe("rest");
    expect(draft.durationMin).toBe(0);
    expect(draft.moveIds).toEqual([]);
    expect(actor.getSnapshot().matches("details")).toBe(true);
  });

  it("keeps the date when the user steps back to kind choice", () => {
    const actor = createActor(sessionLogMachine).start();
    actor.send({ type: "OPEN", date: "2026-11-09", today: "2026-11-11" });
    actor.send({ type: "CHOOSE", kind: "conditioning" });
    actor.send({ type: "BACK" });
    expect(actor.getSnapshot().context.draft.date).toBe("2026-11-09");
  });

  it("falls back to today when a deep link asks for a future date", () => {
    const actor = createActor(sessionLogMachine).start();
    actor.send({ type: "OPEN", date: "2026-12-01", today: "2026-11-11" });
    expect(actor.getSnapshot().context.draft.date).toBe("2026-11-11");
    actor.send({ type: "CHOOSE", kind: "training" });
    actor.send({ type: "PATCH", patch: { date: "2026-12-02" } });
    expect(actor.getSnapshot().context.draft.date).toBe("2026-11-11");
    actor.send({ type: "SUBMIT" });
    expect(actor.getSnapshot().value).toBe("saving");
  });
});

describe("drill", () => {
  it("cannot finish without reps", () => {
    const actor = createActor(drillMachine).start();
    actor.send({ type: "START", moveId: "m1", target: 20 });
    actor.send({ type: "FINISH" });
    expect(actor.getSnapshot().value).toBe("running");
  });

  it("ignores ticks while paused", () => {
    const actor = createActor(drillMachine).start();
    actor.send({ type: "START", moveId: "m1" });
    actor.send({ type: "TICK", seconds: 5 });
    actor.send({ type: "PAUSE" });
    actor.send({ type: "TICK", seconds: 30 });
    expect(actor.getSnapshot().context.elapsedSec).toBe(5);
    expect(actor.getSnapshot().value).toBe("paused");
  });

  it("accepts a target before the drill starts", () => {
    const actor = createActor(drillMachine).start();
    actor.send({ type: "SET_TARGET", target: 30 });
    actor.send({ type: "START", moveId: "m1" });
    expect(actor.getSnapshot().context.target).toBe(30);
  });

  it("does not pause twice", () => {
    const actor = createActor(drillMachine).start();
    actor.send({ type: "START", moveId: "m1" });
    actor.send({ type: "PAUSE" });
    actor.send({ type: "PAUSE" });
    expect(actor.getSnapshot().value).toBe("paused");
  });

  it("counts reps and finishes", () => {
    const actor = createActor(drillMachine).start();
    actor.send({ type: "START", moveId: "m1", target: 10 });
    actor.send({ type: "ADD_REPS", amount: 4 });
    actor.send({ type: "ADD_REPS", amount: 6 });
    actor.send({ type: "FINISH" });
    expect(actor.getSnapshot().value).toBe("finished");
    expect(actor.getSnapshot().context.reps).toBe(10);
  });
});

describe("tabata", () => {
  it("runs work and rest without ever incrementing a round early", () => {
    const actor = createActor(tabataMachine).start();
    actor.send({ type: "START", config: { rounds: 2, workSeconds: 2, restSeconds: 1 }, bodyCheck: 7 });

    expect(actor.getSnapshot().value).toBe("work");
    expect(actor.getSnapshot().context.round).toBe(1);

    actor.send({ type: "TICK", seconds: 2 });
    expect(actor.getSnapshot().value).toBe("rest");
    expect(actor.getSnapshot().context.round).toBe(1);

    actor.send({ type: "TICK", seconds: 1 });
    expect(actor.getSnapshot().value).toBe("work");
    expect(actor.getSnapshot().context.round).toBe(2);

    actor.send({ type: "TICK", seconds: 2 });
    expect(actor.getSnapshot().value).toBe("rest");
    actor.send({ type: "TICK", seconds: 1 });
    expect(actor.getSnapshot().value).toBe("complete");
    expect(actor.getSnapshot().context.bodyCheck).toBe(7);
  });

  it("keeps the configured body check when START carries none", () => {
    const actor = createActor(tabataMachine).start();
    actor.send({ type: "CONFIGURE", config: { rounds: 2, workSeconds: 5, restSeconds: 2 } });
    actor.send({ type: "SET_BODY_CHECK", bodyCheck: 6 });
    actor.send({ type: "START" });
    expect(actor.getSnapshot().value).toBe("work");
    expect(actor.getSnapshot().context.rounds).toBe(2);
    expect(actor.getSnapshot().context.bodyCheck).toBe(6);
    expect(actor.getSnapshot().context.remaining).toBe(5);
  });

  it("freezes the clock while paused", () => {
    const actor = createActor(tabataMachine).start();
    actor.send({ type: "START", config: { rounds: 1, workSeconds: 10, restSeconds: 5 } });
    actor.send({ type: "TICK", seconds: 3 });
    actor.send({ type: "PAUSE" });
    actor.send({ type: "TICK", seconds: 30 });
    expect(actor.getSnapshot().context.remaining).toBe(7);
    actor.send({ type: "RESUME" });
    expect(actor.getSnapshot().value).toBe("work");
    expect(actor.getSnapshot().context.remaining).toBe(7);
    expect(actor.getSnapshot().context.elapsedSec).toBe(3);
  });

  it("resumes a rest phase without restarting it", () => {
    const actor = createActor(tabataMachine).start();
    actor.send({ type: "START", config: { rounds: 2, workSeconds: 5, restSeconds: 10 } });
    actor.send({ type: "TICK", seconds: 5 });
    expect(actor.getSnapshot().value).toBe("rest");
    actor.send({ type: "TICK", seconds: 4 });
    actor.send({ type: "PAUSE" });
    actor.send({ type: "RESUME" });
    expect(actor.getSnapshot().value).toBe("rest");
    expect(actor.getSnapshot().context.remaining).toBe(6);
  });

  it("does not move when paused twice", () => {
    const actor = createActor(tabataMachine).start();
    actor.send({ type: "START", config: { rounds: 1, workSeconds: 20, restSeconds: 10 } });
    actor.send({ type: "TICK", seconds: 8 });
    actor.send({ type: "PAUSE" });
    actor.send({ type: "PAUSE" });
    expect(actor.getSnapshot().value).toBe("paused");
    expect(actor.getSnapshot().context.remaining).toBe(12);
  });
});

describe("spar", () => {
  it("advances rounds only after a break", () => {
    const actor = createActor(sparMachine).start();
    actor.send({ type: "START", mode: "duo", partnerId: "p1", roundSeconds: 90, rounds: 2 });
    actor.send({ type: "TICK", seconds: 90 });
    expect(actor.getSnapshot().value).toBe("break");
    expect(actor.getSnapshot().context.round).toBe(1);
    actor.send({ type: "TICK", seconds: 30 });
    expect(actor.getSnapshot().value).toBe("round");
    expect(actor.getSnapshot().context.round).toBe(2);
    actor.send({ type: "END" });
    expect(actor.getSnapshot().value).toBe("review");
  });

  it("configures without starting the clock", () => {
    const actor = createActor(sparMachine).start();
    actor.send({ type: "CONFIGURE", config: { totalRounds: 5, roundSeconds: 120 } });
    expect(actor.getSnapshot().value).toBe("setup");
    expect(actor.getSnapshot().context.totalRounds).toBe(5);
    expect(actor.getSnapshot().context.roundSeconds).toBe(120);
    actor.send({ type: "START", mode: "solo" });
    expect(actor.getSnapshot().value).toBe("round");
  });

  it("ends from paused into review with the elapsed time kept", () => {
    const actor = createActor(sparMachine).start();
    actor.send({ type: "START", mode: "solo", roundSeconds: 60, breakSeconds: 10, rounds: 3 });
    actor.send({ type: "TICK", seconds: 25 });
    actor.send({ type: "PAUSE" });
    actor.send({ type: "END" });
    expect(actor.getSnapshot().value).toBe("review");
    expect(actor.getSnapshot().context.elapsedSec).toBe(25);
  });

  it("ignores ticks while paused", () => {
    const actor = createActor(sparMachine).start();
    actor.send({ type: "START", mode: "solo", roundSeconds: 60, rounds: 1 });
    actor.send({ type: "TICK", seconds: 10 });
    actor.send({ type: "PAUSE" });
    actor.send({ type: "TICK", seconds: 30 });
    expect(actor.getSnapshot().context.remaining).toBe(50);
    expect(actor.getSnapshot().value).toBe("paused");
  });

  it("resumes into the phase it was paused in", () => {
    const actor = createActor(sparMachine).start();
    actor.send({ type: "START", mode: "solo", roundSeconds: 60, breakSeconds: 20, rounds: 3 });
    actor.send({ type: "TICK", seconds: 60 });
    expect(actor.getSnapshot().value).toBe("break");
    actor.send({ type: "PAUSE" });
    actor.send({ type: "RESUME" });
    expect(actor.getSnapshot().value).toBe("break");
  });
});

describe("battle plan", () => {
  it("keeps at least one round", () => {
    const actor = createActor(battlePlanMachine).start();
    actor.send({ type: "LOAD", planId: "p", planName: "Top 32", rounds: [{ id: "r1", name: "Top 32", entries: [] }] });
    actor.send({ type: "REMOVE_ROUND", roundId: "r1" });
    expect(actor.getSnapshot().context.rounds).toHaveLength(1);
  });

  it("adds entries and items, and derives nothing it should not store", () => {
    const actor = createActor(battlePlanMachine).start();
    actor.send({ type: "LOAD", planId: "p", planName: "Top 32", rounds: [{ id: "r1", name: "Top 32", entries: [] }] });
    actor.send({ type: "OPEN_ROUND", roundId: "r1" });
    actor.send({ type: "ADD_ENTRY", roundId: "r1" });
    const entry = actor.getSnapshot().context.rounds[0]?.entries[0];
    expect(entry).toBeDefined();
    actor.send({ type: "ADD_ITEM", roundId: "r1", entryId: entry!.id, moveId: "m1", role: "flow" });
    actor.send({ type: "ADD_ITEM", roundId: "r1", entryId: entry!.id, moveId: "m2", role: "peak" });
    const items = actor.getSnapshot().context.rounds[0]?.entries[0]?.items ?? [];
    expect(items.map((item) => item.role)).toEqual(["flow", "peak"]);
  });

  it("renames a round and trims the name", () => {
    const actor = createActor(battlePlanMachine).start();
    actor.send({ type: "LOAD", planId: "p", planName: "P", rounds: [{ id: "r1", name: "Prelims", entries: [] }] });
    actor.send({ type: "RENAME_ROUND", roundId: "r1", name: "  Top 32  " });
    expect(actor.getSnapshot().context.rounds[0]?.name).toBe("Top 32");
  });

  it("ignores a rename that empties the name", () => {
    const actor = createActor(battlePlanMachine).start();
    actor.send({ type: "LOAD", planId: "p", planName: "P", rounds: [{ id: "r1", name: "Prelims", entries: [] }] });
    actor.send({ type: "RENAME_ROUND", roundId: "r1", name: "   " });
    expect(actor.getSnapshot().context.rounds[0]?.name).toBe("Prelims");
  });

  it("locks edits while saving", () => {
    const actor = createActor(battlePlanMachine).start();
    actor.send({ type: "LOAD", planId: "p", planName: "P", rounds: [{ id: "r1", name: "Prelims", entries: [] }] });
    actor.send({ type: "SAVE" });
    const before = actor.getSnapshot().context.rounds.length;
    actor.send({ type: "ADD_ROUND", name: "Sneaky" });
    expect(actor.getSnapshot().context.rounds).toHaveLength(before);
    actor.send({ type: "SAVED" });
    expect(actor.getSnapshot().value).toBe("browsing");
  });

  it("keeps the plan for retry after a failed save", () => {
    const actor = createActor(battlePlanMachine).start();
    actor.send({ type: "LOAD", planId: "p", planName: "P", rounds: [{ id: "r1", name: "Prelims", entries: [] }] });
    actor.send({ type: "SAVE" });
    actor.send({ type: "FAILED", message: "offline" });
    expect(actor.getSnapshot().value).toBe("error");
    expect(actor.getSnapshot().context.rounds).toHaveLength(1);
    expect(actor.getSnapshot().context.error).toBe("offline");
    actor.send({ type: "SAVE" });
    expect(actor.getSnapshot().value).toBe("saving");
  });
});

describe("freestyle + trust mode", () => {
  it("won't arm an empty list", () => {
    const actor = createActor(freestyleMachine).start();
    actor.send({ type: "OPEN" });
    actor.send({ type: "ARM" });
    expect(actor.getSnapshot().value).toBe("building");
  });

  it("starts hidden when trust mode is on and only reveals on request", () => {
    const actor = createActor(freestyleMachine).start();
    actor.send({ type: "OPEN", moveIds: ["m1"], trustMode: true });
    actor.send({ type: "ARM" });
    actor.send({ type: "START_ROUND" });
    expect(actor.getSnapshot().value).toBe("trusted");
    actor.send({ type: "REVEAL" });
    expect(actor.getSnapshot().value).toBe("running");
    expect(actor.getSnapshot().context.revealed).toBe(true);
  });

  it("ends exactly at zero instead of running negative", () => {
    const actor = createActor(freestyleMachine).start();
    actor.send({ type: "OPEN", moveIds: ["m1"], roundSeconds: 90 });
    actor.send({ type: "ARM" });
    actor.send({ type: "START_ROUND" });
    actor.send({ type: "TICK", seconds: 90 });
    expect(actor.getSnapshot().value).toBe("review");
    expect(actor.getSnapshot().context.remaining).toBe(0);
    expect(actor.getSnapshot().context.elapsedSec).toBe(90);
    actor.send({ type: "TICK", seconds: 10 });
    expect(actor.getSnapshot().context.remaining).toBe(0);
  });
});

describe("search", () => {
  it("clamps focus instead of wrapping", () => {
    const actor = createActor(searchMachine).start();
    actor.send({ type: "OPEN" });
    actor.send({ type: "SET_QUERY", query: "win" });
    actor.send({
      type: "SET_RESULTS",
      results: [
        { id: "1", kind: "move", title: "Windmill", detail: "", href: "/move/1" },
        { id: "2", kind: "move", title: "Window", detail: "", href: "/move/2" },
      ],
    });
    actor.send({ type: "MOVE_DOWN" });
    actor.send({ type: "MOVE_DOWN" });
    actor.send({ type: "MOVE_DOWN" });
    expect(actor.getSnapshot().context.focusedIndex).toBe(1);
    actor.send({ type: "MOVE_UP" });
    actor.send({ type: "MOVE_UP" });
    expect(actor.getSnapshot().context.focusedIndex).toBe(0);
  });

  it("resets focus when the scope changes", () => {
    const actor = createActor(searchMachine).start();
    actor.send({ type: "OPEN" });
    actor.send({ type: "SET_QUERY", query: "w" });
    actor.send({
      type: "SET_RESULTS",
      results: [
        { id: "1", kind: "move", title: "Windmill", detail: "", href: "/move/1" },
        { id: "2", kind: "move", title: "Window", detail: "", href: "/move/2" },
      ],
    });
    actor.send({ type: "MOVE_DOWN" });
    actor.send({ type: "SET_SCOPE", scope: "moves" });
    expect(actor.getSnapshot().context.focusedIndex).toBe(0);
  });

  it("selects the focused result", () => {
    const actor = createActor(searchMachine).start();
    actor.send({ type: "OPEN" });
    actor.send({ type: "SET_QUERY", query: "a" });
    actor.send({
      type: "SET_RESULTS",
      results: [{ id: "1", kind: "feature", title: "GAP", detail: "", href: "/gap" }],
    });
    actor.send({ type: "SELECT" });
    expect(actor.getSnapshot().value).toBe("executing");
    expect(actor.getSnapshot().context.executed?.href).toBe("/gap");
  });
});

describe("sync", () => {
  it("never drains while offline but keeps enqueueing", () => {
    const actor = createActor(syncMachine).start();
    actor.send({ type: "OFFLINE" });
    actor.send({ type: "FLUSH" });
    expect(actor.getSnapshot().value).toBe("offline");
    actor.send({ type: "ENQUEUE" });
    actor.send({ type: "ENQUEUE" });
    expect(actor.getSnapshot().context.pending).toBe(2);
    actor.send({ type: "ONLINE" });
    expect(actor.getSnapshot().value).toBe("pending");
  });

  it("keeps the pending count when a drain fails", () => {
    const actor = createActor(syncMachine).start();
    actor.send({ type: "ENQUEUE", count: 3 });
    actor.send({ type: "FLUSH" });
    actor.send({ type: "FAILED", message: "500" });
    expect(actor.getSnapshot().context.pending).toBe(3);
    expect(actor.getSnapshot().value).toBe("error");
  });
});

describe("stance", () => {
  it("requires all five perspectives and remembers the trail", () => {
    const actor = createActor(stanceMachine).start();
    actor.send({ type: "OPEN" });
    actor.send({ type: "NEXT" });
    actor.send({ type: "NEXT" });
    expect(actor.getSnapshot().context.index).toBe(0);

    for (const key of ["foundation", "originality", "dynamics", "execution", "cypher"] as const) {
      actor.send({ type: "SET_SCORE", key, score: 4 });
      actor.send({ type: "NEXT" });
    }
    expect(actor.getSnapshot().value).toBe("review");

    actor.send({ type: "BACK" });
    expect(actor.getSnapshot().value).toBe("assessing");
    expect(actor.getSnapshot().context.visiting).toBe("cypher");
    actor.send({ type: "SUBMIT" });
    expect(actor.getSnapshot().value).toBe("saving");
  });
});

describe("onboarding", () => {
  it("walks forward and back without losing answers", () => {
    const actor = createActor(onboardingMachine).start();
    actor.send({ type: "SET_BIRTH", birthDate: "2004-05-01" });
    actor.send({ type: "NEXT" });
    actor.send({ type: "SET_NAME", displayName: "Thai-Rock" });
    actor.send({ type: "NEXT" });
    actor.send({ type: "BACK" });
    expect(actor.getSnapshot().value).toBe("identity");
    expect(actor.getSnapshot().context.displayName).toBe("Thai-Rock");
    expect(actor.getSnapshot().context.birthDate).toBe("2004-05-01");
  });

  it("skips every question and still reaches a usable book", () => {
    const actor = createActor(onboardingMachine).start();
    actor.send({ type: "SET_BIRTH", birthDate: "2004-05-01" });
    actor.send({ type: "SKIP" });
    expect(actor.getSnapshot().value).toBe("ready");
    expect(actor.getSnapshot().context.skipped).toBe(true);
    expect(actor.getSnapshot().context.displayName).toBe("");
    actor.send({ type: "RESET" });
    expect(actor.getSnapshot().context.birthDate).toBeNull();
  });

});

describe("machine catalog", () => {
  it("only publishes machines with a reachable surface and full contract", () => {
    expect(MACHINE_CATALOG).toHaveLength(11);
    for (const machine of MACHINE_CATALOG) {
      expect(machine.id.trim().length).toBeGreaterThan(0);
      expect(machine.purpose.trim().length).toBeGreaterThan(0);
      expect(machine.states.length).toBeGreaterThan(0);
      expect(machine.events.length).toBeGreaterThan(0);
      expect(machine.invariants.length).toBeGreaterThan(0);
      expect(machine.surface.trim().length).toBeGreaterThan(0);
    }
    expect(MACHINE_CATALOG.map((machine) => machine.id)).not.toContain("paywall");
    expect(MACHINE_CATALOG.map((machine) => machine.id)).not.toContain("auth");
  });
});
