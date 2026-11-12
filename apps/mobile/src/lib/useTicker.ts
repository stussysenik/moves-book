import { useEffect, useRef } from "react";

/**
 * One clock adapter for every timed surface. It reads wall-clock deltas rather
 * than assuming each interval fired on time, so a backgrounded app catches up
 * with a single TICK instead of drifting or firing a burst of catch-up events.
 *
 * `active` must be false while paused: the adapter then stops and resets its
 * deadline, which is what makes pause/resume preserve the machine's remaining
 * time.
 */
export function useTicker(active: boolean, onTick: (seconds: number) => void) {
  const deadline = useRef<number | null>(null);
  const tick = useRef(onTick);
  tick.current = onTick;

  useEffect(() => {
    if (!active) {
      deadline.current = null;
      return;
    }
    deadline.current = Date.now();
    const id = setInterval(() => {
      const now = Date.now();
      const start = deadline.current ?? now;
      const elapsed = Math.floor((now - start) / 1000);
      if (elapsed < 1) return;
      deadline.current = start + elapsed * 1000;
      tick.current(elapsed);
    }, 250);
    return () => clearInterval(id);
  }, [active]);
}
