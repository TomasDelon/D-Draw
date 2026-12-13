# D Draw · From a scientific brief to an editable figure

**Approved for local development.** Use the [verified 2.0 candidate](../v2/report.md) at 56bc477 as the local reference. Preserve that checkout's deliverables and the earlier RC2. Approval covers all four stages, the test interfaces and the local delivery below. Stages are internal checkpoints. The next planned product decision is acceptance of the complete cycle.

Use Sol or Terra for figure generation, evaluation and every subagent. Astra coordinates the cycle. No Astra subagents.

## The experience we want

A teacher asks for a sphere cut by an inclined plane, with a draggable height and no distracting numbers. An AI finds a relevant study, writes a few geometric statements, checks the section radius and delivers a standalone SVG. The teacher later asks for the perpendicular from a point to the moving plane and an autonomous loop. A different AI can recover the source, make that change, preserve the style and prove the perpendicular is correct throughout the motion.

Use that example as the first end-to-end demonstration. Repeat the workflow with a compact parity automaton, an annotated curve, a reflection diagram, a statistical figure and a vector construction. Each must teach something specific. Gallery volume alone earns no credit.

## Operating agreement

- Work in English. Use Matt Pocock's research, domain modeling, prototype, codebase design, TDD and review practices where each helps. Keep upstream skills intact. Use the existing local tracker, Git, SDK, Studio, CLI and optional MCP adapter.
- Plan for several substantial work sessions. Progress is measured by working outcomes and evidence. No artificial timer, scheduled job, cloud worker or custom orchestration system. When an active session ends, leave a usable checkpoint. Resume from it when work continues.
- Record the reference commit and archive checksums, publish the specification and one local issue per approved slice. Start with 01 and 02. Continue through all unblocked work without asking for ticket approval. A blocked item does not stop independent work.
- Choose reversible implementation details autonomously. Reorder, split, merge or replace work when evidence warrants it. Record the observation, decision, affected checks and next action in the tracker. Preserve the original benchmark, failures and acceptance criteria. Report any unmet goal explicitly.
- Escalate only if the product objective changes, an existing public contract must break, a new runtime or service becomes necessary, or an action requires additional authorization. Include evidence, consequences, alternatives and a recommendation. No public release, remote rename, paid operation, global configuration change or destructive migration is included.
- End each stage with a runnable demonstration, a local commit, reproducible checks and a short update. Continue automatically. At the end deliver one consolidated recommendation, known limitations and a rollback path.

## Starting evidence and priorities

The [independent trial](../v2/results.json) produced 49 compilable first drafts out of 50. One valid drawing put phasor tails in the wrong place. Current tests on assisted examples cannot establish correctness on unseen prompts. Median source was 54.5 tokens, while median generated SVG was 6,356 bytes. Track both. Prioritize correct relationships, legibility, editability and speed in that order. Count tokens only among comparable, correct results.

The existing [spatial guide](../../sdk/skills/math-diagrams/references/space.md) excludes a moving section plane as the input to a projected foot. The [graph renderer](../../docs/SCIENTIFIC-CONNECTIVITY.md) already supports automata and networks outside the portable catalog. Start from those facts. Check both implementations before introducing any new primitive.

## Work sequence

The numbers identify approved slices, not separate approval requests. Dependencies describe technical blockers. A dash means work may start immediately. Each slice includes the smallest useful public example, a failing behavioral check where applicable, the implementation, an edit, documentation and verification.

### A. Make correctness measurable and fix the first real failure

1. **Preserve the baseline** · Requires —. Inventory the root library, portable SDK and previous exports by capability and mode. Reproduce the development environment from the local bundle. Record working commands, known gaps, rollback and old revision hashes.
2. **Freeze the evaluation** · Requires —. Write public development briefs, reserve separate unseen evaluation prompts with independent expected properties, and establish review rules before tuning. Include negative examples that compile but violate the request. Record who saw which prompts.
3. **Measure the existing workflow** · Requires 01, 02. Run the development tasks through the packaged skill and CLI. Keep reserved prompts sealed until 18. Keep first drafts, tool calls, diagnostics, corrections, renderings and edits. Identify the most costly failure modes. Separate unsupported tasks from mistakes.
4. **Deliver a moving perpendicular** · Requires 01, 03. Reproduce the rejected construction from the opening example. Try a minimal extension to existing named geometry and one alternative on an isolated prototype. Compare ambiguity, edit locality, token cost and failure messages on equivalent inputs. Implement the simplest viable option. Verify the foot, distance, section and editable export after a drag, during playback and after reopening.

**Checkpoint A** — A baseline report and one complete illustration that previously could not be expressed. If the language already handles a case, improve discoverability and test it before adding syntax.

### B. Make geometric relationships reliable and the defaults clean

5. **Constrain independent controls** · Requires 03. Exercise multiple sliders, bounded arcs and free points together. Drag beyond endpoints, cross the angle wrap, zoom and reset. Verify keyboard and direct edits. A motion track alone must never silently change the declared domain.
6. **Keep dependent geometry valid** · Requires 04, 05. Extend high-value intersections and projections to moving inputs where mathematically defined. Preserve branch identity through tangency. Specify behavior for missing intersections, parallel lines and degeneracy. Never display a stale plausible answer.
7. **Make diagrams readable throughout motion** · Requires 03. Test narrow and wide layouts, both themes, long labels, crossings and nearly coincident points. Keep label offsets continuous. Keep arrows on requested axes. Grids, ticks, numeric values and function text remain opt-in. Exclude decorative mathematical separators.
8. **Improve spatial views** · Requires 04, 07. Test rotation through both poles, plane dragging when nearly edge-on, hidden edges and occlusion of the radius. Compare recognizable views of the same scene. Add the most useful additional section or surface demonstrated by the briefs, with its valid domain documented.
9. **Match output modes** · Requires 06, 08. Compare sampled states with static posters, live interaction, script-free SVG playback and decoded GIF frames. Cover loop seams and fallback behavior. Distinguish exact geometry from interpolation error and preserve previous exports.

**Checkpoint B** — A geometry collection with an adversarial gesture replay and a visual audit. No invalid state, abrupt label jump or silently ignored option in the accepted examples.

### C. Prove the language travels beyond the initial geometry

10. **Compact automata** · Requires 01, 03. Reuse the existing graph work. Produce a portable, editable two-state automaton with compact spacing, short loops, clear reciprocal transitions and explicit acceptance markers. Add a third state without redrawing the first two. Verify labels and transition semantics.
11. **Connectivity and diagrams** · Requires 10. Author a causal diagram and a layered network. Edit a single edge and prove unrelated relationships survive. Check crowded labels and parallel paths. Use a static format where motion carries no meaning.
12. **Calculus and physics** · Requires 05, 07. Create a changing tangent, a vector sum with common tails and a reflection or projectile diagram from fresh briefs. Check slopes, vector identities, angle equality, meaningful domains and user-requested annotations.
13. **Data and statistics** · Requires 03, 07. Create a labeled distribution and a paired observation figure from small explicit data. Verify positions, units, scales, missing values and the effect of replacing one observation. Keep scientific labels where omitting them would mislead.
14. **Reuse appearance and composition** · Requires 11, 12, 13. Assemble related panels with shared typography, spacing and palette through existing profiles and composition. Test a global change and a local exception. Preserve object identity, avoid duplicate SVG identifiers and document any unsupported combinations.

**Checkpoint C** — A coherent scientific collection with source, output and a verified follow-up edit per family. Repeated patterns justify new vocabulary. One unusual drawing can use the existing lower-level interfaces.

### D. Make the whole workflow dependable for another AI

15. **Retrieve only what is needed** · Requires 03. Measure search results, help text and errors for representative requests. Return a short relevant example or actionable diagnostic. Confirm equivalent behavior through the skill, CLI and optional MCP adapter without sending rendered markup into routine model context.
16. **Personalize existing work** · Requires 09, 14, 15. Test a second author changing geometry, color, label, camera or timing from source and from editable SVG. Compare semantic results and changed tokens. Detect conflicting manual edits, preserve originals and provide safe recovery. Keep arbitrary SVG surgery separate from reproducible source edits.
17. **Measure and optimize** · Requires 16. Profile cold and warm generation, interaction latency, animation payloads and revision recovery. Address the largest measured bottleneck first. Compare with the preserved baseline on the same host. Keep JavaScript unless evidence justifies a separate migration decision.
18. **Qualify the candidate** · Requires 17. Run the reserved briefs against both frozen builds through separate fresh author contexts. Compare independent attempts and assisted gallery examples separately. Run compatibility checks, independent standards and spec reviews, repair failures and repeat affected checks. Rebuild offline from the packaged source, verify checksums and bundle history, and deliver the editor, skill, examples, reports and rollback instructions.

**Checkpoint D** — One local release candidate and one user decision. Recommend acceptance, targeted follow-up or retaining 2.0 based on the recorded evidence.

## How we decide what ships

### Evaluation design

Use 60 development briefs and 40 reserved briefs across planar geometry, spatial geometry, analysis, physics, connectivity and data. Include static, interactive and animated tasks, follow-up edits, intentionally invalid inputs and combinations absent from the gallery. Use the same frozen prompts for the reference and candidate with separate fresh authors. Keep reserved solutions away from implementers and author contexts. If isolation is unavailable, label the exercise a replay and disclose the limitation. A failed reserved task becomes a regression case. Retests cannot replace the original score.

Score the first attempt separately for compilation, mathematical correctness, requested behavior and legibility. The primary metric is the fraction passing all four. Report denominators, skipped tasks, unsupported tasks, corrections and representative failures. Use explicit numerical tolerances per task. Check visual results at endpoints, critical events and intermediate phases, plus actual gestures. Independent visual review must inspect arrows, misleading overlaps, hidden structures and labels that bounding boxes miss.

### Acceptance targets

- On the 40 reserved briefs, target at least 34 fully correct first attempts and 38 after at most one correction. Report actuals even if missed. Never pass a mathematically wrong example as a gallery solution.
- Require every delivered example to pass its declared semantic checks, round-trip verification and applicable output-mode checks. Invalid requests must produce an explicit diagnostic or documented undefined state.
- Reopen all 700 candidate exports and 600 earlier RC2 exports. Run root, SDK, media, offline consumer, browser and revision suites. Preserve existing source and public behavior, including legacy timelines and automata. Investigate every unexpected regression.
- For matched correct tasks, target median source tokens at or below baseline and median edit instructions below one quarter of full revised source. Record discovery and response tokens separately. Record unavailable inference metrics as unknown.
- Compare median and p95 generation time, SVG bytes and gesture frame times on a fixed host and viewport. Investigate regressions over 10% with repeated runs and record the reason for any retained tradeoff. Check animation weight separately from still output.
- Verify the final archive without network access, compare the rebuilt editor with the delivered file and demonstrate recovery of an older drawing. Keep an untouched rollback copy.

### Public test interfaces included in the decision

| Interface | What it establishes | What it misses |
| --- | --- | --- |
| Packaged skill and CLI, plus optional MCP adapter | Discovery, short input, errors, generation, edits and recovery | Actual appearance and gesture behavior |
| SDK numerical samples and revision operations | Geometric invariants, invalid states, preserved source and deterministic edits | Browser layout and playback fidelity |
| Studio and standalone SVG in Chromium, Firefox and WebKit | Interaction, label motion, rendering, fallback and offline playback | Every mobile device, font or third-party viewer |
| Extracted archive and decoded GIFs | Portable installation, file integrity, frame count and changing images | Whether the scientific concept was conveyed clearly |

## Limits of this cycle

No general computer algebra system, universal 3D engine, arbitrary script execution, custom orchestration platform or full rewrite. No claim of a globally optimal language. Compare alternatives on the same tasks and keep the simplest one that meets the observed need. Document newly discovered opportunities separately so they cannot silently expand this cycle.
