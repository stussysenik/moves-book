## ADDED Requirements

### Requirement: One brand, no accent setting

`Settings` SHALL contain an appearance preference (`light`, `dark`, `system`) and MUST NOT contain an accent identifier. The Settings screen SHALL offer appearance only. `AccentId`, `ACCENTS` and every `useAccent` consumer SHALL be removed.

#### Scenario: Settings shows appearance only

- **WHEN** Settings renders
- **THEN** it offers Light, Dark and System and has no accent swatches

#### Scenario: No accent branching remains

- **WHEN** the codebase is searched for `AccentId`, `ACCENTS` or `accent ===`
- **THEN** only the migration test and the removal note reference the old names

### Requirement: Schema migration is explicit and reversible

The persisted envelope SHALL bump `SCHEMA_VERSION`. A document written at the previous version SHALL be migrated by dropping `settings.accent` and filling the new default appearance, without losing sessions, moves, notes or dates. The migration SHALL be idempotent.

#### Scenario: Old book opens as one brand

- **WHEN** a stored book at the previous schema version with `accent: "cobalt"` is parsed
- **THEN** it loads with all data intact and renders in the Klein brand with the stored appearance or the system default

#### Scenario: Migration runs twice

- **WHEN** the migrated document is parsed again
- **THEN** the output is byte-identical and no duplicate write occurs

#### Scenario: Damaged document is preserved

- **WHEN** the stored JSON is unparseable
- **THEN** the original is copied under the recovery key and a usable empty book is returned

### Requirement: Old and new clients tolerate each other

A book written by the new version SHALL remain readable by the previous version; unknown keys SHALL be ignored rather than rejected. A book written by the previous version SHALL remain readable by the new version.

#### Scenario: Forward compatibility

- **WHEN** the previous build opens a book written after this change
- **THEN** it loads without crashing and ignores the new keys

#### Scenario: Rollback is safe

- **WHEN** the change is reverted
- **THEN** existing books remain readable and no migration is required to go back

### Requirement: Migration is tested first

The migration SHALL be covered by a failing test written before the implementation, using fixtures for the previous version, a damaged document and an already-migrated document.

#### Scenario: Test proves the old shape

- **WHEN** the migration test runs against the previous-version fixture
- **THEN** it fails before the migration exists and passes after, asserting the exact resulting shape

#### Scenario: Unknown accent does not throw

- **WHEN** the stored accent is any legacy value including one removed earlier
- **THEN** migration succeeds and the value is discarded