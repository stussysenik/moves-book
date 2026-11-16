---
name: pre-merge-review
description: Three-stage pre-merge review — spec compliance, code quality, domain integrity. Use before committing or merging any change, after a feature or bug fix, or when asked to review a diff. Produces a verdict with blocking findings and the verification that actually ran.
---

# Pre-Merge Review

Review is the last cheap moment to stop the wrong change. This skill runs three
stages in order; a failure in an earlier stage blocks the later ones. Do not
collapse them into a single pass over the diff.

## Stage 1 — Spec compliance

Find the source of truth and quote it:

- the OpenSpec change, issue, screenshot or user request;
- the acceptance criteria, including empty, loading, error and forbidden states;
- the non-goals.

Then answer, with file and line:

- Does every acceptance criterion have a corresponding change?
- Is anything in the diff that the spec did not ask for? (scope creep)
- Are any criteria claimed but not implemented, or implemented but not tested?
- Does the change alter copy, data or navigation the spec said to preserve?

A change that is well-written but solves the wrong problem fails here.

## Stage 2 — Code quality

Load and apply `code-review-and-quality` (five axes: correctness, readability,
architecture, security, performance). Review tests first, then implementation.
Categorise every finding: **Critical**, **Required**, **Nit**, **Optional**, **FYI**.

Also check:

- the smallest expression that keeps the invariant; no speculative abstraction;
- no dead code, stray logs, commented-out blocks or debug flags;
- naming matches the surrounding code;
- dependencies did not grow without a reason.

## Stage 3 — Domain integrity

Check the repository's own contracts, not generic taste:

- **Dependency direction:** `apps/* → packages/{design,data,contracts} → core`.
  Core imports no React, React Native, storage, `fetch` or Expo.
- **State machines:** a surface with more than two meaningful modes has a
  `MachineSpec`; guards cover forbidden transitions and double taps; effects
  arrive as `TICK` / `SAVED` / `FAILED`, never as storage or network calls.
- **Design system:** no raw hex, pixel spacing or ad-hoc font sizes in screens;
  every visual value comes from `packages/design`.
- **Data:** new persisted fields have a core type, a schema default, a migration
  step and a test; a damaged document still recovers.
- **Contracts:** a wire field changes on both sides or neither.
- **Composition:** routes compose; domain logic lives in `core`.

Run what the repo requires, and report exactly what ran:

```bash
bun run typecheck
bun run test
bun run export:web   # when routes or native dependencies changed
```

For UI changes, compare the rendered result with the reference at the agreed
breakpoints. A passing test suite is not visual evidence.

## Verdict

End with one of:

- **Ship** — no blocking findings; list what was verified.
- **Fix first** — blocking findings with `file:line` and the smallest fix.
- **Rethink** — the spec or architecture is wrong; say why before touching code.

Never claim a check you did not run. Distinguish `verified`, `observed` and
`not verified` explicitly. The human reviewer owns the final call.