# D Draw · From mathematical source to a verified illustration

**Current handoff** — Planning complete. Begin with [01](issues/01-baseline.md) at the next implementation session. These are proposed milestone boundaries. No new release is approved. The [specification](spec.md) defines the product and the [research note](research.md) identifies current discrepancies. This plan expands the [geometry direction](../../docs/GEOMETRY-FIRST.md) and carries the [beta plan](../beta/plan.md) forward.

## The first demonstration

Take an unseen inclined plane through a sphere of radius 5. At signed distance 3 the section has radius 4 and area 16π. Drag the plane directly, orbit underneath, zoom, show its planar section and repeat with a changed normal. At distance 5 show one point. Beyond 5 show an empty intersection if the declared domain allows it. A bounded drag stops at its limit. A change of camera cannot change the measured radius.

Repeat with a torus, where two circles merge into one and then disappear. Test a helicoid, where the same gesture changes the direction of a segment. A solution that only recognizes these examples fails the unseen edit check.

## Evidence and scope

- Preserve [2.0](../v2/report.md) at 56bc477 as the compatibility reference. Compare new authoring to 2e57dce. Record unsupported tasks separately when a comparison lacks a common capability.
- The [original inventory](../restoration/inventory.md) records 59 entries. The [restored collection](../../sdk/studies.cjs) adds ten. Reconcile them with the [equation examples](../../sdk/examples/studies/cycle-equations.json) by mathematical behavior. Some overlap. Do not equate example count with coverage.
- The [previous trial](../next/report.md) achieved 17 of 40 complete first attempts and 21 after correction on an earlier candidate. These figures do not score the equation build. Its prompts are now development material. The [style findings](../next/mathematical-style.md) and supplied artwork remain visual references.
- Use the existing [SDK skill](../../sdk/skills/math-diagrams/SKILL.md), [spatial language](../../sdk/skills/math-diagrams/references/space.md) and [equation language](../../sdk/skills/math-diagrams/references/equations.md). A catalog can demonstrate a construction. It cannot be required to render the new source.

## Working method

1. **Research and domain-modeling.** Read both engines and the [glossary](../../GLOSSARY.md). Record the smallest failing example and a numerical or visual oracle. Verify inherited assumptions before proposing a new primitive.
2. **Grilling and prototype.** Resolve questions from code, prior decisions and counterexamples first. Use a disposable experiment for competing language forms, depth rules or camera paths. Compare the same drawings and edits. Keep experiment controls out of delivered SVGs.
3. **Codebase-design.** Keep one small public interface. Make the smallest preparatory change needed to reuse an existing solver. Ask what would break if a proposed module disappeared. Avoid a new abstraction when the answer is nothing.
4. **To-spec and to-tickets.** Keep each task independently demonstrable. Update dependencies and rationale as experiments settle questions. Split a ticket if it stops fitting a fresh context. Keep the product review at milestone level.
5. **TDD.** Fail one public behavior, implement just enough, verify the result and simplify. Repeat with a second example. Use the existing generate, sample, edit and recover interfaces. Geometry samples miss actual display errors. Browser tests miss mathematical intent. Review both.
6. **Code-review and writing-for-agents.** Compare against the milestone start commit for specification and repository standards separately. Fix and rerun. Teach the minimum successful workflow and retain a short failure example. Astra coordinates. Use Sol or Terra exclusively for delegated work.

## Work order

The numbers indicate the recommended sequence. Dependencies identify genuine prerequisites. The coordinator can advance independent work when a task is blocked. A ready ticket describes executable work once its prerequisites and milestone decisions are met.

### A · Trust the geometry

1. [Freeze the evidence and reserve unseen tasks](issues/01-baseline.md) · Start here
   Give a clean installation a reproducible baseline and protect the final trial from example leakage.
2. [Compare two ways to express the same construction](issues/02-language.md) · Requires 01
   Prototype a compact expression and a named construction for the same oblique section, then revise the plane and reuse it for a projection.
3. [Make sphere sections agree across views](issues/03-sphere.md) · Requires 02
   Move an inclined plane through a sphere, inspect the section from below and edit its initial offset.
4. [Keep derived geometry attached under drag](issues/04-constraints.md) · Requires 03
   Move a point constrained to a path and change a plane driving a perpendicular foot and midpoint.
5. [Follow torus and helicoid sections in linked views](issues/05-linked.md) · Requires 03
   Use one height to move a plane and its planar section. Edit the height once to update both views.
6. [Keep depth and scale continuous through orbit](issues/06-visibility.md) · Requires 03
   Orbit, zoom and reset a sphere, torus, twisted band and crossing curve without changing their construction.

### B · Read the mathematics

7. [Infer a consistent mathematical drawing](issues/07-profile.md) · Requires 02
   Apply one profile across a spatial surface, section and planar construction, then customize just one object.
8. [Keep mathematical labels legible in motion](issues/08-labels.md) · Requires 04, 06, 07
   Place optional symbols beside the correct point, line or arc throughout dragging and rotation.
9. [Draw functions, tangents and approximations](issues/09-analysis.md) · Requires 07
   Plot a new expression, move a tangent, then add a Taylor approximation from the same mathematical source.
10. [Connect complex maps and vector fields](issues/10-mapping.md) · Requires 04, 09
   Map a grid under complex squaring and draw a harmonic oscillator field with a selected trajectory.

### C · Animate, edit and migrate

11. [Animate quantities and views explicitly](issues/11-motion.md) · Requires 04, 05, 06, 09
   Animate plane height, a moving tangent or a camera orbit. A trace appears only when requested in new source.
12. [Verify offline SVG and GIF against samples](issues/12-formats.md) · Requires 08, 09, 11
   Export the same changing figure as still, directly interactive, script-free animated SVG and GIF.
13. [Make small AI edits safe and predictable](issues/13-edit.md) · Requires 07
   Recover source and relevant settings from one file, make a local change and substitute a named relationship without resending the full SVG.
14. [Migrate spatial mathematics by family](issues/14-spatial-migration.md) · Requires 08, 11, 13
   Re-author spatial studies as editable constructions, including topology, differential geometry and the new surfaces.
15. [Migrate planar mathematics and linked studies](issues/15-planar-migration.md) · Requires 10, 12, 13
   Re-author planar analysis, complex variables, linear algebra, differential equations and numerical studies while preserving compatibility.
16. [Measure generation, interaction and recovery costs](issues/16-efficiency.md) · Requires 12, 13
   Make common illustrations fast to generate, edit and drag on the existing host.
17. [Teach the AI to construct new figures](issues/17-authoring.md) · Requires 10, 13
   Use the packaged skill and local CLI to go from an unfamiliar brief to source, numerical check, export and correction.

### D · Qualify the package

18. [Run the frozen independent comparison](issues/18-qualification.md) · Requires 14, 15, 16, 17
   Compare the candidate and reference on sealed tasks with identical author instructions and scoring.
19. [Prepare the local release decision](issues/19-candidate.md) · Requires 18
   Deliver the offline package, source, visual evidence, compatibility report and rollback procedure.

## Reviews and decisions

- **A** — Deliver editable sphere, torus and helicoid constructions, a constrained projection, full-orbit captures and the two syntax trials. Decide whether the language and interaction are general enough to carry forward. Prefer compact expressions for single objects and named relationships when a quantity is reused.
- **B** — Review the same mathematical relationships at narrow and wide sizes, dark and light, with sparse and requested annotations. Decide whether the visual defaults match the handoff standard. Include difficult frames, not just favorable views.
- **C** — Deliver source, standalone documents, decoded GIF evidence, migration ledger and a clean AI editing session. Decide whether motion, remaining legacy exceptions and performance tradeoffs are acceptable before opening the reserved tasks.
- **D** — Review the frozen comparison and rollback package. Decide whether to retain 2.0 or adopt the local candidate. Publication requires a separate instruction.

Within each milestone, continue without individual ticket sign-offs. Present one evidence bundle and one recommendation at the boundary. Escalate a genuinely incompatible requirement early. Record each decision, commit, test command, failing case, known gap and next unblocked ticket in the tracker.

## Acceptance and measurement

- **Correctness.** Use independent equations, limiting cases, invariance under camera changes and rescaled plane coefficients. Distinguish invalid source, a valid empty set and out-of-domain input. Report approximation errors in world and projected units. Reject a release with a known silent mathematical error on supported inputs.
- **Visual quality.** Inspect the exported SVG itself in both themes at 365 and 720 CSS pixels and at print scale. Capture front, rear, edge-on, pole and loop transitions. Track point-to-label offsets, clipping, collisions and wrong-side depth. Inspect outliers by eye. No claim of aesthetic approval from automated tests.
- **Motion and recovery.** Compare sampled observations, native SVG playback and decoded frames at corresponding times. Check offline use as a document and image. Round-trip source, settings and ancestry. Preserve unknown or hand-edited files. No mandatory external widgets.
- **Performance.** Use the [prior measurement protocol](../next/report.md) on matched cases. Run three alternating trials on the same host with 20 warm and five fresh samples per case. Report median and p95, uncompressed and compressed bytes, time to recover and pointer frame intervals. Investigate repeatable regressions over 10%. Record why any tradeoff remains.
- **AI authoring.** Proposed retention of the earlier targets is 34 of 40 complete first attempts, 38 after one correction and median edit-to-source cost below 25% on matched successful edits. Score render, mathematics, behavior and legibility separately. Count omissions as failures. Report unsuccessful edits separately and include guidance, tool traffic and retries in the total cost. Evaluate concise syntax on this task set only. No universal optimality claim.
- **Stop rule.** If the sealed trial fails, retain the reference, log the failures and use fresh tasks for the next qualification. An unresolved legacy case stays visibly classified as partial or legacy. No undisclosed capability loss.
