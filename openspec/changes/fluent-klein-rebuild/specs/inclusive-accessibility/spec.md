## ADDED Requirements

### Requirement: Contrast floors

Text SHALL clear 4.5:1 against its actual background; text at 18.66pt bold or 24pt regular MAY clear 3:1. Control boundaries, focus rings, icons that carry meaning and selected-state indicators SHALL clear 3:1 against adjacent colours. Placeholder text SHALL clear 4.5:1.

#### Scenario: Token below floor fails the build

- **WHEN** a semantic token falls below its floor in either mode
- **THEN** the contrast check fails and the token is corrected before merge

#### Scenario: Text on a tinted surface is checked

- **WHEN** muted text sits on `surfaceRaised` rather than the canvas
- **THEN** the ratio is computed against `surfaceRaised`, not the canvas

#### Scenario: Disabled text is exempt but still legible

- **WHEN** a control is disabled
- **THEN** its label remains distinguishable from the background even though it is exempt from 4.5:1

### Requirement: Status is never encoded by hue alone

Danger, warning, success and selected states SHALL pair colour with an icon, a shape, a label or a text change. The interface MUST remain interpretable in grayscale and under protanopia, deuteranopia and tritanopia simulation.

#### Scenario: Grayscale still reads

- **WHEN** a screenshot is desaturated
- **THEN** every status and selection is still identifiable without colour

#### Scenario: Session kinds are distinguishable

- **WHEN** training, battle, conditioning and rest appear in a list or calendar
- **THEN** each carries a label or icon in addition to its colour

#### Scenario: Required field error is explicit

- **WHEN** a field fails validation
- **THEN** the message names the field and the fix, and the field carries an error icon or border, not only a red tint

### Requirement: Target size and spacing

Every interactive target SHALL be at least 44×44pt, including calendar cells, chips, checkboxes, switches, steppers, icon buttons and inline remove actions. Adjacent targets SHALL have at least 8pt between their effective bounds.

#### Scenario: Calendar day is tappable

- **WHEN** a day cell renders at 393pt width
- **THEN** its hit area is at least 44×44pt even if the visible circle is 26pt

#### Scenario: Inline action has hit slop

- **WHEN** a small icon sits inside a row
- **THEN** its pressable wrapper supplies the missing hit area without moving the icon

### Requirement: Text scaling

Layouts SHALL tolerate platform text scaling to 200% without clipping, overlap or loss of the primary action. Text containers MUST NOT use fixed heights; truncation is allowed only for single-line labels that also expose the full value to assistive technology.

#### Scenario: Accessibility size still works

- **WHEN** the device text size is set to the largest accessibility step
- **THEN** Home, Moves, the log sheet and Settings scroll without clipped labels or hidden buttons

#### Scenario: Numbers scale with their container

- **WHEN** a stat or timer scales up
- **THEN** its container grows and the value is not ellipsised

### Requirement: Focus, order and keyboard

Every focusable element SHALL show a visible focus indicator at 3:1 or better. Focus order SHALL follow reading order. Sheets and dialogs SHALL trap focus while open, close on Escape where a keyboard exists, and restore focus to the trigger on close.

#### Scenario: Focus ring is visible

- **WHEN** a keyboard user tabs through a form
- **THEN** the focused control shows a 2px accent ring with a 2px offset

#### Scenario: Sheet focus is contained

- **WHEN** a sheet is open
- **THEN** Tab does not move focus behind it, and closing returns focus to the control that opened it

### Requirement: Reduced motion

The interface SHALL honour the platform reduce-motion setting. Non-essential transitions SHALL collapse to zero duration; parallax, autoplay and looping decoration MUST NOT run.

#### Scenario: No animation under reduced motion

- **WHEN** reduce motion is on and a sheet or screen transition occurs
- **THEN** the destination appears immediately with no transform or opacity animation

### Requirement: Plain language and legibility

Body text SHALL be at least 16pt, secondary text at least 14pt, and no essential information SHALL render below 12pt. Copy SHALL use short sentences, sentence case, concrete verbs and no idiom that assumes breaking-culture fluency. Errors SHALL state what happened and what to do next.

#### Scenario: Error tells the user what to do

- **WHEN** a save fails
- **THEN** the message says the change was kept on the device and offers "Try again"

#### Scenario: A newcomer can read the labels

- **WHEN** a user who does not know breaking terminology opens the log sheet
- **THEN** every option is labelled in plain words and the advanced term appears only as secondary text

### Requirement: Assistive-technology semantics

Controls SHALL expose a role, a label and, where relevant, a value and state. Selected, expanded, busy and disabled states SHALL be announced. Decorative icons and rules SHALL be hidden from assistive technology.

#### Scenario: Calendar day is announced

- **WHEN** a screen reader focuses 6 November
- **THEN** it announces the date, that it is selected, and whether a session is logged

#### Scenario: Busy button is announced

- **WHEN** a save is in flight
- **THEN** the button announces its busy state and its label does not change size