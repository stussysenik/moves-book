## ADDED Requirements

### Requirement: Onboarding is optional

A new book SHALL be usable without a name, birth date or account. Skipping setup MUST record the choice once and open the product. Skipping at the final step MUST preserve any answers already typed.

#### Scenario: Skip from the first step
- **WHEN** the user taps "Skip setup" before entering anything
- **THEN** the book is marked onboarded and the tabs open with an empty, usable book

#### Scenario: Skip from the final step
- **WHEN** the user has typed a name and reaches the ready step, then skips
- **THEN** the typed name is kept rather than discarded

#### Scenario: Replaying setup
- **WHEN** the user chooses "Replay setup" from Profile
- **THEN** the existing book is preserved and setup opens again

### Requirement: Every shipped machine is reachable

The machine catalog SHALL contain only machines that own a reachable surface in this build. Each entry MUST expose purpose, states, events, invariants and surface. Removing a machine MUST remove its route, component and documentation together.

#### Scenario: Catalog audit
- **WHEN** `GET /agent/machines` is called
- **THEN** every returned machine has a non-empty surface and a corresponding screen or primitive in the app

#### Scenario: Dead machine
- **WHEN** a machine has no reachable surface
- **THEN** it is not registered in `MACHINE_CATALOG`

### Requirement: Timers are drift-correcting and pause-safe

Clock screens SHALL drive machines through one ticker adapter that reports elapsed whole seconds from a monotonic deadline. Pausing MUST freeze the remaining time without resetting the phase; resuming MUST continue from the frozen value. Returning from the background MUST catch up rather than restart.

#### Scenario: Pause mid-work
- **WHEN** a Tabata work interval is paused at 12 seconds remaining and resumed
- **THEN** the work interval resumes at 12 seconds, not the configured work duration

#### Scenario: Backgrounded round
- **WHEN** the app is backgrounded for 30 seconds during a running clock
- **THEN** the next tick accounts for the elapsed 30 seconds

#### Scenario: Double pause
- **WHEN** PAUSE is sent while already paused
- **THEN** the remaining time does not change

### Requirement: The drill reaches its terminal state

Saving a drill MUST transition the drill machine to `finished` and persist exactly once. A zero-rep drill MUST NOT save.

#### Scenario: Save a drill
- **WHEN** the user has counted at least one rep and taps Save
- **THEN** one session and one move log are written and the machine ends in `finished`

#### Scenario: Zero reps
- **WHEN** the user has counted zero reps
- **THEN** Save is disabled and no write occurs

### Requirement: CRUD paths are reachable and honest

Every entity the book exposes SHALL have a reachable read path and the write path its product meaning requires. Moves, notes, habits, goals, injuries, sets, plans, battles, people and journal entries MUST support creation and removal or archiving. Moves MUST support editing and lineage. Sessions are an append-only record of what happened and MUST NOT be silently rewritten.

#### Scenario: Move lineage
- **WHEN** the user creates a move based on an existing move
- **THEN** the composer stores the parent and the Links tab shows the relationship

#### Scenario: Restore archived move
- **WHEN** an archived move is opened from History
- **THEN** it can be restored without losing its logs

#### Scenario: Delete a note
- **WHEN** the user confirms deletion of a note
- **THEN** it disappears from the book and from search

### Requirement: Future days are not logged

The app SHALL NOT write a session dated in the future. Future calendar cells MAY be viewed but MUST be disabled for logging.

#### Scenario: Future date selected
- **WHEN** the user selects a future day
- **THEN** the log action is unavailable and no session can be saved for that date

#### Scenario: Deep link with a future date
- **WHEN** the log route receives `?date=` in the future
- **THEN** it falls back to today rather than writing a future session

### Requirement: Feature catalog contains only real surfaces

The searchable feature catalog SHALL list only features that exist and have a navigable route. Features without a route MUST NOT appear in search, the agent catalog or any "open" action. Premium flags MUST NOT describe a purchase flow that is not shipped.

#### Scenario: Search a feature
- **WHEN** the user searches for a feature and selects a result
- **THEN** the app navigates to an existing route

#### Scenario: Unbuilt feature
- **WHEN** a feature has no route in this build
- **THEN** it is absent from the catalog

### Requirement: Navigation has no dead ends

Every pushed or modal route SHALL offer a back or close action that works from a cold deep link. After a successful write, the app SHALL return to the surface that owns the record. Destructive actions SHALL confirm first.

#### Scenario: Cold deep link
- **WHEN** a route is opened directly with no navigation history
- **THEN** its close action returns to the tab shell instead of doing nothing

#### Scenario: Save a move
- **WHEN** a new move is saved
- **THEN** the composer closes and the move is visible in the library and in search
