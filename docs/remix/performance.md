# Performance record — 2026-11-12 (Phase 11)

Target: the 500-move fixture (500 moves, deterministic names, mixed difficulty/level, 14 sessions, 2 categories), production web export served by a local static server at **375×812pt @2x, mobile emulation**. Headless Chrome, `--disable-gpu`. **No physical device was used; numbers are a lower bound for a real phone's budget, not proof of one.**

## Fixture

`scripts/shoot.ts --seed-moves 3` seeds 500 moves (`Fixture Move 1…500`, footwork/toprock split, mixed levels, 1 in 5 trained recently) plus 14 sessions.

## Measurements (this machine)

| Screen | CPU | DOMContentLoaded | FCP/FP | DOM nodes |
|---|---:|---:|---:|---:|
| `/moves` | 1× | 91ms | 472ms | 353 |
| `/moves` | 4× throttle | 105ms | 544ms | 353 |
| `/reports` | 1× | 83ms | 448ms | 184 |

`/moves` renders ~353 nodes at 500 moves: the FlatList mounts ~3 rows initially (`initialNumToRender=3`) and tops its window at ~9 rows. Nothing outside the list window ever hits the DOM.

## Changes made in this slice

- Moves Sets tab: move lookups use a memoized `Map` (was O(sets × moves) per render).
- LineageNode in Links renders with `useMemo` for its decay state and `memo` for identity stability.
- Moves / Book / Reports / Search derived arrays were already memoized; the hot paths now are.
- `ListRow` wrapped in shallow `memo` (effective for call sites with stable `trailing`; most current call sites pass inline JSX, so `MoveRow` and `LineageNode` remain the effective wins — recorded honestly).
- Mastery distribution, `byCategory`, `steady`, `report`, sessions sort, month sheet grid: all memoized already (`useMemo`), keyed on book identity.

## What this does not prove

- Device FPS on scroll (not measurable headlessly here); long-task budget on real lower-end Android; 4× throttle deltas landed within measurement noise — treat 4× as "no regression observed", not as a guarantee.
- Native builds and any platform below the web export.
