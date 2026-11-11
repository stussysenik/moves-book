# The explicit state machines

Thirteen machines live in `packages/core/src/machines/`. Each ships a `MachineSpec` (purpose, states, events, invariants, surface) which is:

- rendered in-code for tests and docs,
- exported at `GET /agent/machines` and `GET /agent/machines/:id`,
- the contract a designer, engineer or agent reads before touching a surface.

Machines own **no side effects**. Clocks and I/O are adapters that send events (`TICK`, `SAVED`, `FAILED`). That is why every invariant below is testable in milliseconds.

| # | Machine | Surface | The state it makes impossible |
| --- | --- | --- | --- |
| 1 | `onboarding` | First launch | Hardcoded Back landing on a step the user skipped |
| 2 | `auth` | Profile → Account | Linking an account without a verified code |
| 3 | `move-composer` | Moves → Add / Edit | Saving a duplicate or double-saved move |
| 4 | `session-log` | Home → Log today | Two sessions from one double tap; a rest day with moves |
| 5 | `drill` | Moves → Drill | Finishing a drill with zero reps; a clock running while paused |
| 6 | `tabata` | Moves → Drill → Tabata | Showing work and rest at once; a round counted before rest ends |
| 7 | `spar` | Battle → Breakers → Start spar | A round timer during a break; pausing losing its phase |
| 8 | `battle-plan` | Battle → Plan | Editing the plan while it is saving; deleting the last round |
| 9 | `freestyle` | Battle → Freestyle | Trust Mode leaking the hidden list; starting with no moves |
| 10 | `stance` | Book → My Stance | Submitting an incomplete radar; Back skipping a perspective |
| 11 | `search` | Global search | Focus wrapping past the last result; selecting nothing |
| 12 | `sync` | Settings → Sync, status | Draining while offline; losing the pending count on failure |
| 13 | `paywall` | Any premium surface | A locked surface flashing before the gate resolves; double charge |

## Invariants worth reading

### onboarding

- Every step can be skipped; `SKIP` reaches `ready` and records that nothing was answered.
- Back walks the visited trail, never a hardcoded predecessor.
- An empty name and an empty birth date are valid.

### drill

- A target can be set before the drill starts; a drill cannot finish with zero reps.
- Ticks freeze while paused; starting again resets the clock.

### move-composer

- `SAVE` is ignored unless name is non-empty, unique (case/whitespace-normalised) and a category is chosen.
- `SAVE` while `saving` is a no-op — single flight.
- A failed save keeps the draft; the error clears on the next edit.

### session-log

- Four kinds, one lifecycle. Choosing or editing into `rest` clears moves, reps and duration.
- `BACK` to kind choice preserves the date.
- `SUBMIT` is ignored while saving.

### tabata

- Phase and `remaining` are one value; boundaries are handled once, by state entry.
- A round increments only when its rest phase completes.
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

### paywall

- `ACTIVATE` in `activating` is a no-op.
- Entitlement is derived from the book (`premium` / `trial`), so feature screens never branch on billing.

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
- double activation and auth verification gating.

`apps/api/src/app.test.ts` covers the catalog, contract validation, idempotent push/pull and the deterministic weekly narrative.
