## ADDED Requirements

### Requirement: Visual values come from tokens

Every colour, spacing step, radius, type size, weight, tracking, duration and easing used by a screen SHALL come from `packages/design`. Screens MUST NOT contain raw hex values, raw pixel spacing, ad-hoc font sizes or inline shadows.

#### Scenario: Review rejects a raw value

- **WHEN** a screen file contains a hex colour or a numeric padding not sourced from `SPACE`
- **THEN** the change fails design review and the value is moved into a token or an existing token is reused

#### Scenario: New token requires a decision

- **WHEN** a needed value has no token
- **THEN** the token is added with a one-line rationale and, for a new spacing step, an ADR entry

### Requirement: Two-layer token model

The system SHALL expose global values (raw ramps) and semantic aliases (roles). Components MUST consume semantic aliases only; global ramps are internal to `packages/design`.

#### Scenario: Component reads a role

- **WHEN** a component needs secondary text
- **THEN** it uses the `textMuted` role, not a specific zinc step

#### Scenario: Theme swap does not touch components

- **WHEN** the active mode changes from light to dark
- **THEN** every component re-renders from the same aliases with no conditional colour code in screens

### Requirement: One brand accent with mode-specific roles

The system SHALL expose exactly one brand accent. Light mode SHALL use IKB `#002FA7` for fills and foreground. Dark mode SHALL use `#335CFF` for fills and `#8FA8FF` for foreground text and icons. IKB MUST NOT be used as text or an icon colour on the dark canvas.

#### Scenario: Dark-mode accent text is readable

- **WHEN** accent-coloured text renders on `#09090B`
- **THEN** it uses `accentForeground` at 8.73:1, never `#002FA7` at 1.86:1

#### Scenario: Accent fill holds white text

- **WHEN** a filled primary button renders
- **THEN** its label is white and the fill clears 5.1:1 in dark and 10.69:1 in light

#### Scenario: Wordmark keeps the anchor

- **WHEN** the wordmark renders
- **THEN** it uses `#002FA7` on paper and `#2F55E8` on graphite, and no other text uses the wordmark token

### Requirement: Type ramp with one brand exception

The system SHALL define named type roles (`display`, `title`, `heading`, `subheading`, `body`, `bodySm`, `label`, `micro`, `numeric`, `wordmark`) with fixed size, line height, weight and tracking. UI roles SHALL use the platform grotesque; only `wordmark` MAY use the condensed face. No runtime font download or loading gate is allowed.

#### Scenario: Heading uses a role

- **WHEN** a screen needs a section heading
- **THEN** it uses `heading` rather than a local size/weight pair

#### Scenario: First paint has no font gate

- **WHEN** the app cold-starts
- **THEN** text is painted on the first frame with system faces; no blank frame waits for a font

#### Scenario: Numerals do not jitter

- **WHEN** a countdown or rep count changes
- **THEN** it uses `numeric` with tabular figures and the layout does not shift

### Requirement: 4pt geometry and hairline elevation

Spacing SHALL use the 4pt scale. Surfaces SHALL separate with a 1px border and, where needed, one neutral step; drop shadows MUST NOT be used for hierarchy. Radii SHALL come from the shape scale and remain at or below 16pt for cards.

#### Scenario: Card hierarchy without shadow

- **WHEN** a card sits on the canvas
- **THEN** it uses `border` plus `surface` and renders no box shadow

#### Scenario: Selected state uses the accent

- **WHEN** a calendar day, row or tab is selected
- **THEN** the selection is carried by a 1px accent boundary or a filled accent shape, not by elevation

### Requirement: Primitives expose every state

Every interactive primitive SHALL implement rest, hover (web/pointer), pressed, focus-visible, disabled and loading where the action is asynchronous, and error where input is validated. A disabled control MUST ignore press and MUST NOT fire its action.

#### Scenario: Double press is inert

- **WHEN** a primary button is pressed twice before its action completes
- **THEN** the action runs once and the second press is ignored

#### Scenario: Focus is visible

- **WHEN** a control receives keyboard focus
- **THEN** a 2px accent focus ring with a 2px offset is drawn and layout does not shift

#### Scenario: Loading is announced

- **WHEN** a save is in flight
- **THEN** the control shows a busy state, remains the same size, and announces busy to assistive technology

### Requirement: Motion is tokenised and optional

Transitions SHALL use `MOTION` durations and easings. When the platform reports reduced motion, every non-essential transition SHALL collapse to zero duration and no information may be conveyed by motion alone.

#### Scenario: Reduced motion removes the sheet animation

- **WHEN** reduced motion is enabled and a sheet opens
- **THEN** it appears without translation or opacity animation

#### Scenario: Motion never carries meaning

- **WHEN** a value changes
- **THEN** the new value is visible in text whether or not the transition runs

### Requirement: Icons are semantic

Screens SHALL reference icons by semantic name from `packages/design/src/icons.tsx`. Raw glyphs and emoji MUST NOT be used as interface icons.

#### Scenario: Screen imports a named icon

- **WHEN** a screen needs search
- **THEN** it renders `<Icon name="search" />` and does not inline an SVG path