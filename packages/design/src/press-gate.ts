/**
 * A press gate accepts one action at a time. The action owns its completion:
 * a synchronous handler releases immediately, an async save holds the gate
 * until it settles. This is what makes a double tap inert without a timer
 * that would also swallow a legitimate second tap a moment later.
 */
export type PressAction = () => void | Promise<void>;
export type PressGate = (action: PressAction) => Promise<boolean>;

export function createPressGate(): PressGate {
  let busy = false;

  return async function run(action) {
    if (busy) return false;
    busy = true;
    try {
      await action();
      return true;
    } finally {
      busy = false;
    }
  };
}