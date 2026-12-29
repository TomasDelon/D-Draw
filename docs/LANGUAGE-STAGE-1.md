# Portable scenes and programs

The first production milestone moves a decision, its calculation and its visual consequences into one editable D Draw file. The gallery can still select a starting case. Each of these files also works as an independent interactive SVG.

| Example | Manipulation | Dependent quantities |
| --- | --- | --- |
| [Finite FIFO](../gallery/rs1/queue.dd) | Click the arrival rate, drag time | Occupancy and rejected arrivals |
| [Routing](../gallery/rs1/route.dd) | Toggle either leading destination bit | Address and selected interface |
| [Manometer](../gallery/experiments/manometer.dd) | Change density and liquid level | Signed pressure difference |
| [Spring](../gallery/experiments/spring.dd) | Change stiffness and drag the mass | Force and position on the graph |

The compiler resolves references once. The existing scalar runtime evaluates the next value before applying a choice. Only scenes requesting actions or temporary signals receive the additional event handlers. A choice can pass through an asset parameter. This keeps domain decisions in the authored file.

## Production backlog

| Plan | Working in this iteration | Still open |
| --- | --- | --- |
| 001–010 architecture | [Source audit](LANGUAGE-FINDINGS.md), shared program and scene evaluation | Migrate remaining host calculations, reconcile older family parsers and remove duplicated library code |
| 011–020 authoring | Named arguments, dependent defaults, formatter and editable choices | Broader diagnostics and compatibility coverage across families |
| 021–030 computation | Numeric map, fixed membership filter, reduce and headless observations | General records, richer return types and broader collection semantics |
| 031–040 interaction | Discrete actions, temporary hover and drag signals, undo and reset | Broader control combinations, camera interaction and independent verification of further migrations |

This is a partial milestone. Across 120 RS1 topics under the first notation convention, eight initial sources use drag or choice, 108 have multiple host cases without those native controls, and four have one case. The twelve identity examples are separate. A native control does not imply that every preset relationship has been migrated.

## Reproduction

Run from the repository root with the SDK dependencies and Playwright engines installed.

```sh
node --test sdk/test-scene-actions.cjs
node gallery/rs1/actions-check.cjs
node gallery/rs1/verify.cjs
node gallery/experiments/build.cjs --changes
```

Open output/experiments/Estados.html or the separate SVG files alongside it. The code toggle belongs to the page. Keyboard shortcuts, click history and drag behavior belong to the SVG. History is session-local and applies to discrete changes only.

### Follow-up on frame inspection

Topics 021 and 024 now use [one shared program](../gallery/rs1/frame.dd) to inspect Ethernet fields and nested payload lengths. This brings the source audit to ten topics with native controls, 106 with multiple cases and no native controls, and four single cases. The RS1 host also attaches the shared SDK viewport to interactive downloads. Run `node gallery/check-zoom-settings.cjs` after rebuilding the full gallery to verify the opening zoom floor and both smaller optional floors.
