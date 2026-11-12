## ADDED Requirements

### Requirement: Closed screen inventory

The rebuild SHALL cover exactly the 26 screens captured in `screenshots/` plus the flows those screens imply. It MUST NOT add schools, classes, stage planner, premium, creator packs or any other surface that is not visible in the reference set.

#### Scenario: Extra surface is rejected

- **WHEN** a route, tab, card or setting has no corresponding reference screenshot or implied flow
- **THEN** it is removed from the change rather than shipped as a bonus

#### Scenario: Missing surface is caught

- **WHEN** a screenshot has no mapped route or view
- **THEN** the parity matrix shows it as `missing` and the change cannot be marked complete

### Requirement: Parity matrix is the contract

The change SHALL maintain `docs/remix/parity.md` mapping every screenshot to a route or view and recording one of `match`, `divergent` or `missing` with a one-line note. Every `divergent` entry SHALL name the improvement and the reason.

#### Scenario: Reviewer traces a screenshot

- **WHEN** a reviewer opens any reference image
- **THEN** the matrix names the file, the route, the sections present and the current status

#### Scenario: Divergence is intentional

- **WHEN** a screen departs from the reference layout
- **THEN** the matrix records the departure as a designed improvement, not an omission

### Requirement: Structural parity

Each screen SHALL preserve the reference's information architecture: the same sections in the same order, the same fields and labels, the same primary action, and the same navigation destination. Visual language MAY change; structure MUST NOT.

#### Scenario: Home keeps the reference skeleton

- **WHEN** Home renders
- **THEN** it shows the wordmark row, month title, seven-day strip, the log-today card, the selected-day summary and the five-destination tab bar with a centre add action

#### Scenario: Navigation destination is stable

- **WHEN** a user taps a tab or a row that exists in the reference
- **THEN** it lands on the same destination the reference implies

### Requirement: Home is the parity proof

Home SHALL be rebuilt first at 393pt and reviewed against its screenshot before any other screen is hardened. It SHALL keep the reference composition: a month title that opens a full-month sheet over a seven-day strip. The matrix corrects an earlier assumption that the reference used an inline month grid; the screenshots show the strip-plus-sheet model.

#### Scenario: Home review gate

- **WHEN** Home is proposed as done
- **THEN** a side-by-side capture at the same viewport shows the same blocks, the same order and the same primary action as the reference

#### Scenario: No invented modules

- **WHEN** Home renders below the log card
- **THEN** it shows the reference's selected-day state and does not add a 28-day trend line, streak or coaching copy

### Requirement: State coverage per screen

Every screen SHALL define its empty, loading, error, offline and success states where the data or action can produce them, plus pressed, focus, disabled and busy states on its controls.

#### Scenario: Empty library is actionable

- **WHEN** a book has zero moves and Moves opens
- **THEN** it shows one sentence of explanation and one primary action to add a move

#### Scenario: Offline is honest

- **WHEN** a save cannot reach storage
- **THEN** the screen says the change is kept on this device and will retry, and does not claim it synced

#### Scenario: Error recovers

- **WHEN** a save fails
- **THEN** the entered values remain in the form and a retry action is offered

### Requirement: Flows have no dead ends

Every action reachable from the 26 screens SHALL either complete or return to a valid route. Cold deep links MUST render a working back or close affordance.

#### Scenario: Log flow closes the loop

- **WHEN** a user logs a session and saves
- **THEN** the sheet closes, Home reflects the session for that date, and a confirmation is visible

#### Scenario: Deep link can go back

- **WHEN** a stack route is opened cold from a link
- **THEN** back or close returns to a valid parent instead of an empty stack

#### Scenario: Double submit writes once

- **WHEN** Save is tapped twice quickly
- **THEN** exactly one session is written

### Requirement: Copy matches the reference

User-facing labels, section titles and action names SHALL match the reference screenshots. New copy is allowed only for states the screenshots do not show, and SHALL follow the product voice: observation, no coaching, no streaks, no shame.

#### Scenario: Action keeps its name

- **WHEN** the primary Home action renders
- **THEN** it reads "Log today", not "Add session" or "Start"

#### Scenario: Voice stays honest

- **WHEN** the app reports progress
- **THEN** it states what the data shows and does not praise, rank or pressure the user

### Requirement: Accountless entry

MovesBook SHALL NOT present an account gate. The reference sign-in capture maps to a first-run welcome view that keeps the wordmark, the one-line promise and a single primary action, states that the book lives on this device, and continues into onboarding. Provider buttons, email fields and password fields MUST NOT render because the product has no account backend.

#### Scenario: Welcome leads to onboarding

- **WHEN** a first-run user opens the app
- **THEN** they see the wordmark, the device-local promise and one action that continues to onboarding

#### Scenario: No dead auth controls

- **WHEN** the welcome view renders
- **THEN** it contains no Apple, Google, email or password control that cannot complete

### Requirement: No foreign product artifacts

The rebuild MUST NOT render or reference any Breakdex feature, asset, name or visual. Breakdex is context for the case study only.

#### Scenario: Search finds nothing foreign

- **WHEN** the user searches the app
- **THEN** results contain only MovesBook vocabulary and routes

#### Scenario: Asset audit is clean

- **WHEN** the bundle and screens are reviewed
- **THEN** no Breakdex name, logo or screen appears