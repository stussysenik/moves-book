# The explicit state machines

Eleven machines live in `packages/core/src/machines/`. Each ships a `MachineSpec` (purpose, states, events, invariants, surface) which is:

- rendered in-code for tests and docs,
- exported at `GET /agent/machines` and `GET /agent/machines/:id`,
- the contract a designer, engineer or agent reads before touching a surface.

Machines own **no side effects**. Clocks and I/O are adapters that send events (`TICK`, `SAVED`, `FAILED`). That is why every invariant below is testable in milliseconds.

| # | Machine | Surface | The state it makes impossible |
| --- | --- | --- | --- |
| 1 | `onboarding` | First launch | Hardcoded Back landing on a step the user skipped |
| 2 | `move-composer` | Moves → Add / Edit | Saving a duplicate or double-saved move |
| 3 | `session-log` | Home → Log today | Two sessions from one double tap; a rest day with moves |
| 4 | `drill` | Moves → Drill | Finishing a drill with zero reps; a clock running while paused |
| 5 | `tabata` | Moves → Drill → Tabata | Showing work and rest at once; a round counted before rest ends |
| 6 | `spar` | Battle → Breakers → Start spar | A round timer during a break; pausing losing its phase |
| 7 | `battle-plan` | Battle → Plan | Editing the plan while it is saving; deleting the last round |
| 8 | `freestyle` | Battle → Freestyle | Trust Mode leaking the hidden list; starting with no moves |
| 9 | `stance` | Book → My Stance | Submitting an incomplete radar; Back skipping a perspective |
| 10 | `search` | Global search | Focus wrapping past the last result; selecting nothing |
| 11 | `sync` | Settings → Sync, status | Draining while offline; losing the pending count on failure |

## Invariants worth reading

### onboarding

- Every step can be skipped; `SKIP` reaches `ready` and records that nothing was answered.
- Back walks the visited trail, never a hardcoded predecessor.
- An empty name and an empty birth date are valid.

### drill

- A target can be set before the drill starts; a drill cannot finish with zero reps.
- Ticks freeze while paused; resuming continues from the same elapsed seconds.

### move-composer

- `SAVE` is ignored unless name is non-empty, unique (case/whitespace-normalised) and a category is chosen.
- `SAVE` while `saving` is a no-op — single flight.
- A failed save keeps the draft; the error clears on the next edit.

### session-log

- Four kinds, one lifecycle. Choosing or editing into `rest` clears moves, reps and duration.
- `SUBMIT` is ignored while a rest day has no rest type, and while a conditioning session has no name — both are machine-enforced and tested (red-before-green). The UI shows the error only after a blocked attempt.
- `BACK` to kind choice preserves the date.
- `SUBMIT` is ignored while saving and while the draft date is after the adapter's today.
- `OPEN` clamps a future deep-link date to today before the form renders.

### tabata

- Phase and `remaining` are one value; a phase reset happens only on a real transition.
- A round increments only when its rest phase completes.
- Pausing freezes `remaining`; resuming re-enters the phase without rewriting it.
- The body check survives `START` without an override and never blocks the protocol.
- `paused` remembers whether it was work or rest.

### spar

- `round` never exceeds `totalRounds`.
- `break` is a real state, so a round timer cannot render during recovery.
- Ending early still produces a reviewable result.

### battle-plan

- Rounds are a tree: rounds → entries → items. The arc is **derived**, never stored.
- Removing the last round is ignored.
- Edits are only accepted outside `saving`; a failed save keeps the plan for retry.
- A round can be renamed (`RENAME_ROUND`); blank names are ignored.

### freestyle

- `ARM` requires at least one prepared move.
- Starting with Trust Mode goes to `trusted`; `REVEAL` is the only way to `running`.
- Marking a move used never removes it from the prepared list.
- The round ends at zero; remaining time and elapsed time never go negative.

### stance

- All five perspectives must be answered before submit.
- Back walks the visited trail (a real trail, not `index - 1`).

### search

- `ArrowDown` on the last result stays on the last result (clamped, no wrap).
- Focus resets to 0 when the query or scope changes.
- `empty` is a state, not an error.

### sync

- Enqueue happens before any network attempt; writes cannot be lost.
- `FLUSH` is ignored offline and while already syncing.
- A failure keeps `pending`; retries are explicit and counted.

## Testing map

`packages/core/src/machines/machines.test.ts` covers:

- empty/duplicate/double-save composition,
- onboarding skip and answer preservation,
- rest-day field clearing (choose and patch) and date preservation,
- drill target-before-start, zero-rep finish, paused ticks,
- interval boundaries, body-check retention and paused phase memory,
- spar configuration without starting,
- round/break progression and paused phase,
- last-round protection, entry/item editing, save lock, failed-save retry,
- empty arm, trust-mode entry and reveal, exact zero-time end,
- clamped focus, scope reset and selection,
- offline drain and failure accounting,
- five-perspective gating and trail Back,
- future-date clamping at open, patch and submit,
- catalog completeness: every machine has a purpose, states, events, invariants and surface.
- rest-day rest-type requirement and conditioning session-name requirement (machine-enforced at SUBMIT).
- round renaming keeps the last non-empty name.

`apps/api/src/app.test.ts` covers the catalog, contract validation, idempotent push/pull and the deterministic weekly narrative.
