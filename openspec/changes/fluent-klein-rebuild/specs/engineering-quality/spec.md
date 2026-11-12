## ADDED Requirements

### Requirement: Type discipline

`packages/core`, `packages/data` and `packages/design` SHALL compile under `strict`, `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`. Public boundaries SHALL narrow `unknown` rather than use `any`. Multi-state values SHALL be discriminated unions, exhaustive switches SHALL end in a `never` guard, literal maps SHALL use `satisfies`, and `enum` SHALL NOT be introduced. Identifiers that cross a boundary (dates, move IDs, session IDs) SHALL use the existing branded or nominal types rather than bare strings.

#### Scenario: Illegal state cannot be written

- **WHEN** a surface can be idle, saving, saved or failed
- **THEN** the state is one discriminated union, not four booleans

#### Scenario: New variant fails compilation

- **WHEN** a union gains a member and a switch does not handle it
- **THEN** the `never` guard produces a compile error

#### Scenario: Boundary is narrowed

- **WHEN** parsed JSON enters the store
- **THEN** it is validated and narrowed from `unknown`; no `any` is used to silence the boundary

### Requirement: Test-driven behaviour changes

Every machine, store, selector or migration change SHALL begin with a failing test. Bug fixes SHALL begin with a reproduction test that fails on the current code. Tests SHALL assert behaviour and state, not internal call order, and test names SHALL describe the expected behaviour.

#### Scenario: Red before green

- **WHEN** a store method is added
- **THEN** a test exists that fails for the missing behaviour before the method is implemented

#### Scenario: Forbidden transition is tested

- **WHEN** a machine forbids double submit or a future date
- **THEN** a test asserts that the event leaves the state unchanged

#### Scenario: Bug has a reproduction

- **WHEN** a defect is reported
- **THEN** a test reproduces it and is shown failing before the fix

### Requirement: Machines are contracts

Every interactive surface with more than two meaningful modes SHALL have a `MachineSpec` (purpose, states, events, invariants, surface), an entry in `MACHINE_CATALOG`, and tests for its invariants and forbidden transitions. Machines MUST NOT call storage, `fetch` or platform APIs; effects arrive as events.

#### Scenario: Catalog stays truthful

- **WHEN** a machine is added or removed
- **THEN** the catalog test verifies every entry has a purpose, states, events, invariants and surface, and that every surface route exists

#### Scenario: Side effects stay outside

- **WHEN** a machine transition needs persistence
- **THEN** the screen or adapter performs the write and sends `SAVED` or `FAILED` back

### Requirement: Performance budgets

The change SHALL record a measured budget: first contentful paint under 1s on a mid-range phone profile, no long task over 50ms on a 500-move library at 1× CPU, and 60fps scrolling. Lists SHALL memoise derived arrays and rows; per-row searches over the full collection SHALL be replaced by maps.

#### Scenario: Budget is measured, not asserted

- **WHEN** the performance task is marked done
- **THEN** the change records the device profile, fixture size, commands and the observed numbers

#### Scenario: Regression is visible

- **WHEN** a later change exceeds the recorded budget
- **THEN** the verification section names the regression and the next action

### Requirement: Verification is recorded

Before completion the change SHALL run `bun run typecheck`, `bun run test`, `bun run export:web` and `openspec validate fluent-klein-rebuild`, and SHALL record the exact results. A visual pass SHALL cover 320pt, 393pt and 1440pt in both modes. Unverified areas (native builds, real devices, payments, auth) SHALL be listed explicitly.

#### Scenario: Commands are quoted

- **WHEN** the change is marked complete
- **THEN** the verification section lists each command with its result and date

#### Scenario: Coverage gaps are named

- **WHEN** native builds or a physical device were not exercised
- **THEN** the record says so and does not imply they were

### Requirement: Small, traceable commits

Work SHALL land in logical Conventional Commits. Each commit SHALL describe the behaviour change and the verification that ran. Unrelated working-tree files MUST NOT be staged. No secrets, `node_modules`, `.expo`, `dist` or local env files SHALL be committed.

#### Scenario: Commit is reviewable

- **WHEN** a foundation, screen or test slice is complete
- **THEN** it is committed separately with a `feat:`, `fix:`, `refactor:`, `docs:` or `test:` prefix and the checks that ran

#### Scenario: Scope stays clean

- **WHEN** unrelated edits exist in the working tree
- **THEN** only the files for the current task are staged

### Requirement: Debugging follows evidence

A failing test, build or visual defect SHALL be diagnosed by reproducing it, isolating the smallest failing layer, and proving the cause before changing code. A fix SHALL add or update the test that would have caught it.

#### Scenario: No speculative fix

- **WHEN** a test fails
- **THEN** the cause is demonstrated with a minimal reproduction before an implementation change is proposed

#### Scenario: Regression guard lands with the fix

- **WHEN** the defect is fixed
- **THEN** the reproduction test remains in the suite