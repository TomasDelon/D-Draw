# D Draw · From mathematical source to a verified illustration

**Current handoff** — Tomás approved [Geometry A](report.md) and authorized all of B. [B is ready for bundled review](report-b.md). The [local review build](review-c.md) includes the interaction audit and initial C work. The [linked functions review](linked-functions.md) extends C3 and C4. Continue with the remaining access, compatibility and performance checks. No new release is approved. The [specification](spec.md) defines the product and the [research note](research.md) identifies current discrepancies. This plan expands the [geometry direction](../../docs/GEOMETRY-FIRST.md) and carries the [beta plan](../beta/plan.md) forward.

## Execution order after the orbit correction

Use this sequence for scheduling. The ticket tables below define scope and dependencies. A was approved at `1d09cfe`. B remains open at `19ea184`. The [B evidence](report-b.md) and [interaction checks](interaction-b.md) distinguish export coverage from actual manipulation. The last correction made near-side motion follow horizontal drags. Do not equate 32 successful zoom checks with 32 fully verified experiments.

### Next assignment within B

Start with the saddle and helix. The current picker in `sdk/lab.cjs` identifies the point by the circle radius. Change marker styling in a test and show that dragging still selects the same mathematical point. Give the renderer an explicit handle identity, writable parameter, permitted domain and branch rule. Keep author syntax unchanged for unambiguous cases. Use the existing signed sphere inverse to test ambiguity. See the [language study](interaction-language.md) before extending syntax.

Apply the same checks to all 32 review studies. For each visible point, plane or vector, record which input it edits or why it is derived. Exercise each distinct allowed gesture and a rejected gesture after zooming. Verify that orbit preserves the mathematical state, that a drag updates dependents and that Home restores the source state. Retest the original six briefs and their variations at 365 and 720 pixels in both themes. Inspect the critical frames for depth errors, sudden label motion and clipping. Fix failures, preserve prior revisions and present the six results together for B review.

### Delivery batches

Each row finishes with runnable evidence. Only the ends of B, C and D call for a product decision. Within C, start independent work as soon as its listed prerequisites pass. Keep one integration owner. Use Sol or Terra for independent authoring and review.

| Batch | Tickets | Evidence required to finish |
| --- | --- | --- |
| A · Geometry, approved | 01 02 18 03 04 19 20 05 06 21 | Retain the [geometry regressions](report.md) throughout later work. |
| B · Experiments and interaction, open | 07 08 09 10 22 23 24 25 26 27 28 29 30 31 32 | Deliver the interaction audit above, six working demonstrations and their limits. Decide whether the interaction standard is met. |
| C1 · AI editing | 13 42 41 43 45 | Recover a drawing, inspect its dependencies, edit one relationship, undo, reuse it and show a failing mathematical assertion. Compare source-only and embedded edits. |
| C2 · Motion and export | 11 12 33 34 35 | Move a plane independently of the camera, construct a proof in stages and trace a locus. Check a still, interactive SVG, script-free SVG and decoded GIF against samples. |
| C3 · Visual quality and access | 36 37 38 39 40 44 | Link a detail view, select a legible camera, typeset requested symbols, reuse a style, test keyboard and touch, then detect and repair a clipped example. |
| C4 · Compatibility and cost | 14 15 16 17 | Classify every original family as reproduced, partial or legacy. Measure latency, bytes and edit cost. Teach the packaged skill with unfamiliar public examples. |
| C5 · Transfer and candidate freeze | 46 | Sol and Terra attempt fresh combinations without example lookup. Repair general failures and repeat on new material. Review the candidate and decide whether to freeze it. |
| D1 · Independent qualification | 47 | Compare against 2.0 on the reserved 40 core and 20 transfer briefs. Score mathematics, behavior, appearance, rendering and follow-up edits separately. |
| D2 · Local adoption | 48 | Deliver a verified offline package, known failures, hashes and rollback. Decide whether to adopt or retain 2.0. Publication remains separate. |

Run C1 and C2 together after B approval. For each, use the same inclined sphere and a second unrelated construction before adding an abstraction. Begin compatibility measurements early and repeat them on the frozen build. Keep the reserved briefs sealed until D1. Use the thresholds and failure rule in [Acceptance and measurement](#acceptance-and-measurement).

## Product direction

An author describes relationships once. The result can act as a diagram, a constrained experiment, a sequence of proof steps or an animation. Another author can ask which quantity controls a feature, change that quantity, and check the consequences. The [six demonstration briefs](challenges.md) define how to tell whether this works on genuinely different problems.

The original 19 tickets concentrated on restoration, reliability and release. This revision adds 29 capability tickets. Original tickets 01–17 retain their IDs. Qualification and delivery move from 18–19 to 47–48. The [design constraints and experiments](design.md) keep the language and exported files small as the scope grows.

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

Ticket numbers are stable identifiers. Follow the order below, which respects all dependencies. Parallel work is optional. Start with one complete construction and use the next one to challenge the design. Finish each ticket through authoring, rendering, interaction where relevant, revision and verification. Record unsupported modes explicitly.

### A · Geometry that survives direct manipulation

| Ticket | Requires | Demonstrable result |
| --- | --- | --- |
| [01 · Freeze the evidence and reserve unseen tasks](issues/01-baseline.md) | Start | Give a clean installation a reproducible baseline and protect the final trial from example leakage. |
| [02 · Compare two ways to express the same construction](issues/02-language.md) | 01 | Prototype a compact expression and a named construction for the same oblique section, then revise the plane and reuse it for a projection. |
| [18 · Compose named objects and expressions](issues/18-objects.md) | 02 | Define a surface once, mark a point on it and reference both from another construction. |
| [03 · Make sphere sections agree across views](issues/03-sphere.md) | 02 | Move an inclined plane through a sphere, inspect the section from below and edit its initial offset. |
| [04 · Keep derived geometry attached under drag](issues/04-constraints.md) | 03 | Move a point constrained to a path and change a plane driving a perpendicular foot and midpoint. |
| [19 · Follow intersection branches through contact](issues/19-branches.md) | 04, 18 | Drag a secant through a circle and keep both labeled roots on their geometric branches. |
| [20 · Drag a dependent object through a permitted input](issues/20-inverse.md) | 19 | Drag the rim of a sphere section to vary height when the author explicitly permits that inverse relationship. |
| [05 · Follow torus and helicoid sections in linked views](issues/05-linked.md) | 03 | Use one height to move a plane and its planar section. Edit the height once to update both views. |
| [06 · Keep depth and scale continuous through orbit](issues/06-visibility.md) | 03 | Orbit, zoom and reset a sphere, torus, twisted band and crossing curve without changing their construction. |
| [21 · Repeat a construction under a transformation](issues/21-patterns.md) | 18 | Create a regular polygon, then use the same bounded repetition to build a family of rotated chords and a finite spiral. |

**Review** — Decide whether compact expressions plus named relationships are sufficient. Inspect the oblique sphere, torus and helicoid, a reversible branch crossing and a constrained inverse drag. Demonstrate that a new construction can be authored with example lookup removed.

### B · Mathematical analysis and scientific experiments

**Review remains open.** See the [camera and direct manipulation checks](interaction-b.md) and [language study](interaction-language.md).

| Ticket | Requires | Demonstrable result |
| --- | --- | --- |
| [07 · Infer a consistent mathematical drawing](issues/07-profile.md) | 02 | Apply one profile across a spatial surface, section and planar construction, then customize just one object. |
| [08 · Keep mathematical labels legible in motion](issues/08-labels.md) | 04, 06, 07 | Place optional symbols beside the correct point, line or arc throughout dragging and rotation. |
| [09 · Draw functions, tangents and approximations](issues/09-analysis.md) | 07 | Plot a new expression, move a tangent, then add a Taylor approximation from the same mathematical source. |
| [10 · Connect complex maps and vector fields](issues/10-mapping.md) | 04, 09 | Map a grid under complex squaring and draw a harmonic oscillator field with a selected trajectory. |
| [22 · Shade regions defined by relationships](issues/22-regions.md) | 09, 19 | Draw the overlap of two disks, the signed area between crossing functions and a region with a hole. |
| [23 · Trace implicit curves and changing level sets](issues/23-implicit.md) | 09, 19 | Describe a curve by an equation and move its level through a split or merger. |
| [24 · Cut a bounded implicit surface](issues/24-implicit-space.md) | 05, 23 | Explore a bounded level surface and its plane section without manually parameterizing the intersection. |
| [25 · Follow local geometry along a space curve](issues/25-curve-frame.md) | 06, 18 | Move a point along a helix and show its tangent, normal, binormal and osculating circle on demand. |
| [26 · Explore a tangent plane and directional derivative](issues/26-surface-frame.md) | 08, 18 | Move a surface point in its two-parameter domain. Share the point with its normal, tangent plane and a linked directional section. |
| [27 · Transform a basis, shapes and area together](issues/27-linear.md) | 07, 18 | Apply one parameterized linear map to vectors, the unit circle, a lattice and an oriented area patch. |
| [28 · Explore branch cuts and complex mappings](issues/28-complex.md) | 10, 23 | Move a complex point across a declared branch cut and track its image and mapped grid. |
| [29 · Integrate trajectories in a planar field](issues/29-flows.md) | 10, 18 | Seed trajectories by dragging an initial condition and explore equilibria in a phase portrait. |
| [30 · Link a physical system to its phase portrait](issues/30-mechanics.md) | 05, 29 | Show a pendulum, phase trajectory and energy together. A drag sets initial angle and playback advances the same state. |
| [31 · Derive reflection and refraction from geometry](issues/31-optics.md) | 08, 19 | Drag an incident ray across a boundary and derive the normal, reflected ray and transmitted ray from the same incident point. |
| [32 · Connect rotating vectors to waves and spectra](issues/32-waves.md) | 09, 21 | Build a Fourier sum from a bounded harmonic family and show its rotating vectors, waveform and coefficient magnitudes. |

**Review** — Review the six demonstration briefs as working mathematical constructions. Inspect critical states in both themes and on narrow screens. Decide which numerical limits and visual defaults are acceptable. Record failures before proceeding to presentation and motion.

### C · Explanations, reuse and AI revision

| Ticket | Requires | Demonstrable result |
| --- | --- | --- |
| [11 · Animate quantities and views explicitly](issues/11-motion.md) | 04, 05, 06, 09 | Animate plane height, a moving tangent or a camera orbit. A trace appears only when requested in new source. |
| [12 · Verify offline SVG and GIF against samples](issues/12-formats.md) | 08, 09, 11 | Export the same changing figure as still, directly interactive, script-free animated SVG and GIF. |
| [13 · Make small AI edits safe and predictable](issues/13-edit.md) | 07 | Recover source and relevant settings from one file, make a local change and substitute a named relationship without resending the full SVG. |
| [33 · Animate a mathematical argument in stages](issues/33-construction-motion.md) | 11, 18 | Build a geometric proof in steps with reveals, pauses, a constrained transformation and a final still. |
| [34 · Derive a locus and envelope from moving objects](issues/34-locus.md) | 11, 19, 21 | Roll a circle to trace a cycloid and generate an envelope from a parameterized family of lines. |
| [35 · Author camera paths and section reveals](issues/35-camera.md) | 06, 11 | Move from an oblique view to a face-on section while the construction remains fixed, then move the plane independently. |
| [36 · Compose linked views and magnified details](issues/36-composition.md) | 05, 08, 18 | Place a magnified detail near an intersection while the main figure and a secondary view follow the same parameter. |
| [37 · Choose a legible view for the mathematical intent](issues/37-adaptive.md) | 06, 08, 36 | Choose a starting view that separates a requested section, normal or crossing with a deterministic fallback. |
| [38 · Typeset expressions and measurements on demand](issues/38-notation.md) | 08, 18 | Derive requested symbols, fractions, angles and measurements directly from their mathematical objects. |
| [39 · Carry a visual identity across a publication](issues/39-styles.md) | 07, 13 | Apply one portable style to a chapter of unrelated figures and override just one semantic role. |
| [40 · Make direct interaction usable without a mouse](issues/40-accessible.md) | 04, 08, 11 | Explore a constrained point or plane by keyboard and touch, with meaningful descriptions and a reduced-motion option. |
| [41 · Edit a mathematical object by intent](issues/41-patch.md) | 13, 18 | Let another AI identify an object by role, change one relationship, add a construction and undo the edit. |
| [42 · Return a compact mathematical inspection](issues/42-inspection.md) | 13, 19 | Ask for objects, editable parameters, domains, dependencies and warnings without loading raw SVG paths into the AI context. |
| [43 · Check a drawing against declared invariants](issues/43-assertions.md) | 26, 42 | Attach optional mathematical assertions to a study and report a counterexample when a relation fails. |
| [44 · Diagnose and repair a failed illustration](issues/44-repair.md) | 37, 41, 43 | Provide a focused correction for clipped content, contradictory inputs or an invalid relationship, then recheck the result. |
| [45 · Reuse a construction as an editable definition](issues/45-reuse.md) | 18, 21, 41 | Define a parameterized construction once and reuse it in a different figure with a different scale or orientation. |
| [14 · Migrate spatial mathematics by family](issues/14-spatial-migration.md) | 08, 11, 13 | Re-author spatial studies as editable constructions, including topology, differential geometry and the new surfaces. |
| [15 · Migrate planar mathematics and linked studies](issues/15-planar-migration.md) | 10, 12, 13 | Re-author planar analysis, complex variables, linear algebra, differential equations and numerical studies while preserving compatibility. |
| [16 · Measure generation, interaction and recovery costs](issues/16-efficiency.md) | 12, 13 | Make common illustrations fast to generate, edit and drag on the existing host. |
| [17 · Teach the AI to construct new figures](issues/17-authoring.md) | 10, 13 | Use the packaged skill and local CLI to go from an unfamiliar brief to source, numerical check, export and correction. |
| [46 · Prove capability transfer across domains](issues/46-transfer.md) | 20, 22, 24, 25, 27, 28, 30, 31, 32, 33, 34, 35, 38, 39, 40, 44, 45 | Construct unfamiliar combinations with the same language, measure their costs and remove special cases that have no independent use. |

**Review** — Review the complete demonstrations and six variations as standalone exports. Show a fresh AI editing session, failed assertion and recovery, decoded motion, compatibility ledger and costs. Freeze the candidate only after deciding whether remaining exceptions are acceptable.

### D · Independent qualification and local release

| Ticket | Requires | Demonstrable result |
| --- | --- | --- |
| [47 · Run the frozen independent comparison](issues/47-qualification.md) | 14, 15, 16, 17, 46 | Report core and transfer cohorts separately. Compare the candidate and reference on sealed tasks with identical author instructions and scoring. |
| [48 · Prepare the local release decision](issues/48-candidate.md) | 47 | Deliver the offline package, source, visual evidence, compatibility report and rollback procedure. |

**Review** — Decide whether to adopt the candidate locally or keep 2.0. Review fresh results, failures, limitations, package hashes and rollback together. Publication requires a separate instruction.

## Decisions and continuity

Keep the four reviews above. Continue autonomously across individual tickets. Each review contains runnable files, a change to the original request, a difficult frame, numerical evidence, a failed case and one recommendation. Record the decision, commit, test commands, known gaps and next unblocked ticket. If a prototype invalidates a dependency, revise the ticket and this map together. Escalate only if the product tradeoff changes materially.

## Scope and cost controls

The expensive experiments are inverse manipulation, implicit surfaces and portable camera animation. Prototype each with a small counterexample before broadening it. Keep an explicit branch, a bounded domain and an error budget respectively. If an experiment fails, preserve the working lower-dimensional case and record the missing behavior for review.

Before implementation, record the installed package, smallest static illustration, common interactive section and largest animation separately. Compare the same outputs after each milestone. Target zero added mandatory runtime packages, zero scripts in still and animated exports and zero catalog lookups to construct new geometry. A simple curve must not carry a surface solver. Measure which capabilities actually ship. Investigate size growth over 10% on matched figures alongside latency. A first implementation that misses a target must document its cost and a smaller alternative.

## Acceptance and measurement

- **Correctness.** Use independent equations, limiting cases, invariance under camera changes and rescaled plane coefficients. Distinguish invalid source, a valid empty set and out-of-domain input. Report approximation errors in world and projected units. Reject a release with a known silent mathematical error on supported inputs.
- **Visual quality.** Inspect the exported SVG itself in both themes at 365 and 720 CSS pixels and at print scale. Capture front, rear, edge-on, pole and loop transitions. Track point-to-label offsets, clipping, collisions and wrong-side depth. Inspect outliers by eye. No claim of aesthetic approval from automated tests.
- **Motion and recovery.** Compare sampled observations, native SVG playback and decoded frames at corresponding times. Check offline use as a document and image. Round-trip source, settings and ancestry. Preserve unknown or hand-edited files. No mandatory external widgets.
- **Performance.** Use the [prior measurement protocol](../next/report.md) on matched cases. Run three alternating trials on the same host with 20 warm and five fresh samples per case. Report median and p95, uncompressed and compressed bytes, time to recover and pointer frame intervals. Investigate repeatable regressions over 10%. Record why any tradeoff remains.
- **AI authoring.** Proposed retention of the earlier targets is 34 of 40 complete first attempts, 38 after one correction and median edit-to-source cost below 25% on matched successful edits. Score render, mathematics, behavior and legibility separately. Count omissions as failures. Report unsuccessful edits separately and include guidance, tool traffic and retries in the total cost. Evaluate concise syntax on this task set only. No universal optimality claim.
- **Transfer.** Keep the 40 core tasks comparable. Score the additional 20 sealed tasks combining capabilities in a separate cohort. Proposed targets are 16 complete first attempts, 18 after one correction and 18 successful follow-up edits out of 20. Require at least one successful unfamiliar combination per demonstration family. Missing or invalid parents count as failed edits. No public demonstration qualifies as unseen.
- **Stop rule.** If the sealed trial fails, retain the reference, log the failures and use fresh tasks for the next qualification. An unresolved legacy case stays visibly classified as partial or legacy. No undisclosed capability loss.
