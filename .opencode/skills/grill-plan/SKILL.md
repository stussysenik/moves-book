---
name: grill-plan
description: Interviews before implementation. Use when a feature, redesign or ambiguous request is about to become code, when assumptions are hiding in the ask, or when the user says "grill me" or "plan this". Produces a shared plan before production code. For critiquing work that already exists, use grill-me.
---

# Grill Plan

The cheapest bug is the one prevented before the first line. This skill is the
gate between an idea and a diff. It is an interview, not a critique: `grill-me`
challenges finished work; `grill-plan` challenges an unfinished request.

## When to use

- A request contains words like "better", "modern", "match", "remix", "clean up".
- More than one reasonable interpretation exists.
- The change touches more than one package, screen or public contract.
- You are about to write code from an assumption the user has not confirmed.

Do not use for a one-line typo, a pure docs edit, or a task whose acceptance
criteria are already written down and verified.

## The interview

Ask **one question at a time**. Each question is short, names the fork, and
carries your recommended answer so the user can say yes. Do the inference
yourself; never make the user read a paragraph of setup.

Resolve these five forks, in order, stopping as soon as each is clear:

1. **Outcome** — what exists after this that did not exist before?
2. **First artifact** — the smallest thing that proves the direction. A spec, a
   style tile, one screen, a failing test, or the full change?
3. **Invariant** — what must not change? Name the contracts, files or behaviours.
4. **Non-goals** — what are we deliberately not doing in this pass?
5. **Proof** — which command, screenshot or review proves it worked?

If the user says "just do it", state the assumption you are making, record it in
the plan, and proceed. Do not manufacture a question to look thorough.

## The plan

Before production code, write a short shared plan:

```
Outcome:      one sentence
Includes:     the first artifact and its acceptance criteria
Excludes:     non-goals for this pass
Invariants:   what must stay true
Order:        the smallest sequence that reaches the first artifact
Proof:        commands and human review that will actually run
Open risks:   unknowns, with the cheapest way to resolve each
```

Get an explicit yes on the plan. For UI work, the yes comes from the owner's
visual review of the first artifact — not from the agent declaring it good.

## Rules

- Do not create files, install dependencies or write production code during the
  interview.
- Distinguish **observation** (what the repo or screenshots show), **derivation**
  (what a rule computes) and **unknown** (what nobody has checked).
- Prefer the smallest plan that tests the riskiest assumption first.
- If two sources of truth disagree (screenshot vs. repo, PRD vs. code), surface
  the conflict instead of silently choosing.
- In this repo, check `AGENTS.md`, the active OpenSpec change and `screenshots/`
  before asking a question the repository already answers.