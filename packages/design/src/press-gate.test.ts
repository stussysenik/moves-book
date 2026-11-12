import { describe, expect, it } from "vitest";
import { createPressGate } from "./press-gate";

describe("press gate", () => {
  it("runs one action at a time and ignores a press while the first is in flight", async () => {
    const gate = createPressGate();
    const calls: string[] = [];
    let release: () => void = () => undefined;

    const first = gate(
      () =>
        new Promise<void>((resolve) => {
          calls.push("first");
          release = resolve;
        }),
    );
    const second = gate(() => {
      calls.push("second");
    });

    expect(await second).toBe(false);
    expect(calls).toEqual(["first"]);

    release();
    expect(await first).toBe(true);
    expect(await gate(() => {
      calls.push("third");
    })).toBe(true);
    expect(calls).toEqual(["first", "third"]);
  });

  it("releases the gate when the action rejects", async () => {
    const gate = createPressGate();
    await expect(gate(() => Promise.reject(new Error("nope")))).rejects.toThrow("nope");
    expect(await gate(() => undefined)).toBe(true);
  });

  it("accepts sequential synchronous actions", async () => {
    const gate = createPressGate();
    let count = 0;
    await gate(() => {
      count += 1;
    });
    await gate(() => {
      count += 1;
    });
    expect(count).toBe(2);
  });
});