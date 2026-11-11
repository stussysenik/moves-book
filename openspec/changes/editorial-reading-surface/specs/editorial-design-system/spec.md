## ADDED Requirements

### Requirement: Light-first paper-and-ink palette

The design system SHALL ship light as the default mode, using a warm paper canvas, near-black ink and hairline rules. Dark mode SHALL be designed as a separate night-reading palette, not a mechanical inversion of light.

#### Scenario: First launch is light
- **WHEN** a book has no theme preference
- **THEN** the app renders the light palette and reports `themeMode: "light"`

#### Scenario: Dark mode is legible
- **WHEN** the user selects dark mode or the system is dark with `themeMode: "system"`
- **THEN** the app renders the dark canvas, ink ladder and accent slot with the same hierarchy and contrast rules as light mode

### Requirement: Contrast-checked semantic colours

Every screen SHALL use semantic colour tokens. Body text MUST meet 4.5:1 against its background, and interactive control boundaries MUST meet 3:1 against the adjacent surface. Decorative hairlines MAY be lower contrast.

#### Scenario: Control boundary contrast
- **WHEN** a text input, outline button, chip or segmented control is rendered in either mode
- **THEN** its resting boundary meets at least 3:1 against the adjacent surface

#### Scenario: Muted text contrast
- **WHEN** secondary or tertiary text is rendered on canvas or a raised surface
- **THEN** it meets at least 4.5:1 and remains distinguishable from primary ink

### Requirement: Editorial type scale

The system SHALL use a system serif for display, page titles, figures and the wordmark, and a system sans for body, labels and controls. The scale SHALL define size, line height and tracking together. Body copy SHALL remain at least 16pt with a line height of at least 1.5.

#### Scenario: Reading measure
- **WHEN** prose is rendered on a phone, tablet or the web
- **THEN** the text column is capped near 68–72 characters and never runs edge to edge on a wide viewport

#### Scenario: Narrow screen without cropping
- **WHEN** the app renders at 320pt width with a large system text size
- **THEN** headings, buttons and list rows wrap or grow instead of clipping their text

### Requirement: 4pt spacing and restrained shape

Spacing SHALL come from the documented 4pt scale. Surfaces SHALL use hairlines and small radii; the system MUST NOT introduce shadows or arbitrary pixel values in screens.

#### Scenario: New spacing step
- **WHEN** a screen needs a value not present in the spacing scale
- **THEN** the change requires an ADR rather than adding an inline pixel value

### Requirement: Minimum touch targets

Every interactive element SHALL expose an effective target of at least 44×44pt, including visual controls that are smaller than that (checkboxes, icon buttons, radio chips, calendar cells, mastery bars and inline links).

#### Scenario: Small visual control
- **WHEN** a 24pt checkbox or a 3pt mastery bar is tappable
- **THEN** its pressable wrapper or hit slop provides at least a 44×44pt effective area

#### Scenario: Double tap
- **WHEN** a primary action is tapped twice quickly
- **THEN** the second tap is ignored while the first write is in flight

### Requirement: Safe areas and keyboard behaviour

The page shell SHALL respect top, bottom, left and right safe areas, reserve the home-indicator inset, and keep pinned footers above the keyboard. Scrollable content MUST NOT end underneath a bar or the keyboard without padding.

#### Scenario: iPhone with home indicator
- **WHEN** any route is scrolled to its end
- **THEN** its last element clears the home indicator and any tab bar

#### Scenario: Keyboard open on a form
- **WHEN** a form field near the bottom of a route is focused
- **THEN** the field and the save action remain visible above the keyboard

### Requirement: Motion and haptics are preferences

Press, sheet and meter motion SHALL be disabled when reduced motion is on. Haptics SHALL fire only when the user has enabled them. Both decisions SHALL be read from the book settings, not the OS alone.

#### Scenario: Reduced motion
- **WHEN** reduced motion is enabled
- **THEN** press scaling and sheet enter/exit animations do not run

#### Scenario: Haptics off
- **WHEN** haptics are disabled
- **THEN** no impact or notification feedback is requested

### Requirement: Accessible state and feedback

Controls SHALL expose role, label, selected/checked/busy/disabled state, visible keyboard focus on web, and an announced error on failed validation. Decorative text SHALL NOT be the only carrier of meaning.

#### Scenario: Keyboard focus
- **WHEN** a control receives keyboard focus on the web
- **THEN** a visible focus ring is drawn outside the control without shifting layout

#### Scenario: Validation failure
- **WHEN** a field fails validation
- **THEN** the error is associated with the field, rendered in the danger colour and announced politely
