# Lessons

- **Locked visual decisions still need the owner's review before edits.** A contrast failure is a finding to surface, not permission to change the study. Show the measurement, propose the two values, wait for the veto, then edit.
- **Read the evidence before writing the spec.** The Home composition was specified from memory; the screenshots showed the opposite. Run the 26-image audit first, then write the contract.
- **Persisted-shape changes start with the failing migration test.** Do not sweep an accent removal across design, core and screens in one diff; migrate the data first, then the UI layer.
- **Declare the artifact before the work.** The first artifact is the ledger entry. Large docs written before that declaration are drift, even when they are useful.- **Never pre-mark the ledger.** Tasks 4.7–4.9 and 5.1–5.8 were checked off by an edit pass with no work behind them. A checked box is a claim of verification; re-check it only after the evidence exists, and leave a note when scope or wording had to change.
- **Trust the measurement, not the screenshot report.** Repeated "overflow" reports at 393pt measured nothing: Chrome clamps `--window-size` to 500pt, so every capture clipped. Fix the tool, then measure; the app was never too wide.
- **A visual gate that cannot be run is not a pass.** `scripts/shoot.ts` exists so parity is evidence, not assertion. If a capture cannot be produced, the task stays open.
- **Nested children of our `Text` keep their own variant.** Nesting `<Text>` inside `<Text>` does not inherit like RN's `Text` — a nested half defaulted to `body` and rendered smaller than the outer role. Inherit the role with a nested `Text as RNText` or pass the variant on both halves.
