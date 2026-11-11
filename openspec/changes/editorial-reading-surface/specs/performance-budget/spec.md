## ADDED Requirements

### Requirement: Instant first paint

The app SHALL render its shell without waiting for a downloaded or runtime-loaded font. The wordmark and display roles MUST use a platform-provided serif stack.

#### Scenario: Cold start
- **WHEN** the app starts on a device with no cached custom font
- **THEN** the first screen paints the shell and reading content immediately; no blank frame is held for a font

#### Scenario: No network
- **WHEN** the app starts offline
- **THEN** the first paint is unchanged because no font request is made

### Requirement: Interaction latency budget

A press SHALL acknowledge within 100ms. A local write SHALL update the visible snapshot before persistence. No synchronous operation on the UI thread may block for more than 50ms during scrolling, typing or timer ticks.

#### Scenario: Log a session
- **WHEN** the user saves a session
- **THEN** the book snapshot updates immediately and disk persistence happens behind the debounce

#### Scenario: Type in search
- **WHEN** the user types in global search
- **THEN** filtering stays within the frame budget for a personal book of 500 moves and 2,000 sessions

### Requirement: List rendering scales

Lists SHALL derive filtered and sorted data once per dependency change, not once per row. Rows MUST NOT recompute decay or calendar state inside an O(n) nested pass. A personal library of 500 moves MUST render its first screen without a long task.

#### Scenario: Open the library
- **WHEN** 500 active moves are loaded
- **THEN** the initial visible list renders without an O(n²) pass and scrolls at native frame rate

#### Scenario: Change sort
- **WHEN** the user changes sort order
- **THEN** the work is proportional to the move count, not to screen count

### Requirement: One ticker per clock screen

Drill, Tabata, Spar and Freestyle SHALL share one ticker adapter. It SHALL use a timestamp delta, send at most one event per elapsed second and stop when the screen is not active.

#### Scenario: Timer cleanup
- **WHEN** a clock screen unmounts or pauses
- **THEN** its interval is cleared and no further TICK events are sent

#### Scenario: Late tick
- **WHEN** the JS thread is late by 1.8 seconds
- **THEN** the adapter reports the elapsed seconds once, rather than firing two immediate ticks or losing time

### Requirement: Persistence never blocks rendering

Writes SHALL update the in-memory snapshot synchronously, enqueue the outbox entry and debounce the JSON persistence. Hydration and export MUST be the only asynchronous storage operations on the read path.

#### Scenario: Double write
- **WHEN** two writes happen within the debounce window
- **THEN** the final snapshot is persisted once and both outbox entries survive

### Requirement: Bundle discipline

The app MUST NOT add a runtime font package, a UI component library or a second state library for this change. The web entry bundle SHALL not grow beyond the previous checkpoint by more than 5%.

#### Scenario: Dependency review
- **WHEN** this change is merged
- **THEN** `@expo-google-fonts/bebas-neue` is removed and no new runtime dependency is added
