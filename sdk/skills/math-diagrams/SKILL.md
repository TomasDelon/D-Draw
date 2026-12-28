---
name: math-diagrams
description: Create, edit or verify scientific SVGs, interactive geometry, animations and GIFs with D Draw.
---

Start with `ddraw find <topic>` for up to three editable examples. If the geometry matches, use `ddraw start <id> out.dd` and change only what matters. For a new curve try `f(x)=x^2;P=at(f,drag(.5));show(f,tangent(f,P),P.focus);labels(P)`. See [controls and limits](references/model.md). Test the extremes and a changed input before accepting the drawing.

Use [programs](references/programs.md) to derive a sequence, simulation or measurement independently of drawing. Try `ddraw help scenes` for mechanical parts, fields and analysis. Try `ddraw help machines` for executable automata. A changed input must change the actual trace. Export observed data with `ddraw table file.dd --csv`. Use `ddraw sheet lesson.html first.dd second.dd` to compare two files offline.

For inertia, viscosity, refractive materials, penumbra and solids with holes, read [physical scenes](references/physical-scenes.md).

For illustrated objects, particles, light, time-indexed trajectories and projected meshes, read [scene composition](references/scenes.md). Run `node generate-cli.cjs assets` for signatures and attachment points. Keep the experiment in the drawing source.

For revisions, [inspect authored inputs](references/intent.md#editing-literal-inputs) before patching. Change coupled bounds together. Check the resulting geometry or trace and verify undo.

For computed sequences and inverse problems, see [derived values and finite states](references/composition.md#derived-values-and-finite-states). When a reader changes the input, derive the result from that input. A waypoint trace is appropriate only for a fixed sequence. Test an edited dataset and a missing result. A boundary alone does not communicate area. Fill the exact region with the same samples as its outline.

For D Draw gallery work, deliver editable D Draw source first. Never substitute JavaScript, raw SVG, HTML, or a gallery lookup for a construction. Keep host controls outside the figure. If the language cannot express a relationship, write a failing example and extend a reusable operation before publishing it.

For algorithms, [derive displayed state from editable inputs](references/composition.md#editable-state-and-selections). A changed weight must change the edge decision when appropriate. Replaying a fixed sequence of highlighted edges fails that test. Use a fixed layout only where its scope is explicit.

Before scaling an authoring task, check one example from each new family. State which quantity is free, which quantities follow and what must remain true at an extreme. Prefer dragging the actual object. Use discrete steps for discrete choices. Use a slider only for a meaningful independent parameter with no natural geometric handle. Inspect the compiled still and operate the actual handle. Check that the source shown in the gallery regenerates the artifact.

Identify the relationship a reader should recognize without the title. Compose ordinary geometry, expressions and labels first. Keep teaching decisions in editable source. Vary one input and check the visible consequence. A passing fixture alone does not qualify as a study.

Omit legends, explanatory captions and numerical readouts unless explicitly requested. Keep the local symbols that identify the construction. Hide the title and ask which point moves, what is being measured and which objects are compared. Name those objects directly. Place angles inside the matching arcs, vector symbols by the tips, and dimensions along their spans. Repeat the same symbol on linked axes. Omit a label when its object ceases to exist. Reserve bare geometry for a shape studied on its own or a conventional notation such as skeletal bonds.

Use `tag(P,vec_F,dx,dy)` for a fixed offset, `names(A,B,C)` for planar vertices and `.symbols()` for optics, pendulum, area between curves and linked torus or helicoid sections. In optics identify both media, the normal and the incident, reflected and transmitted angles. In standing waves distinguish nodes from antinodes and measure a full wavelength between points in phase.

Keep labels continuous during motion. Use a fixed offset from the object or a continuously rotating local frame. If placement must change, interpolate the offset. Never switch sides abruptly to avoid a temporary overlap. Check both directions across symmetry axes and reversals.

For mechanics, use the planar drawing primitives in [force and measurement conventions](references/force-diagrams.md) before drawing. After review, turn each correction into a reusable rule and a check. Keep unapproved drafts outside the selected gallery.

For definition drawings, place inputs on the horizontal axis and their images on the curve. Label the corresponding output on the vertical axis with f(x), f(y) or u_n. Use \ell for limits. Typeset these and both interval ends with MathJax. Omit quantifier prefixes. Keep endpoint labels close to their brackets on the same row as the center. Prevent overlap in the initial view and between fixed labels. Allow temporary overlap during dragging so labels stay anchored. Keep computed witnesses locked and drag cues hidden at rest.

From the SDK with Node 20+, run `node generate-cli.cjs help`, then `help <topic>` using that CLI. Read only the relevant guide section if needed. [Nine tested starting points and model grammar](references/start.md). [Other routes](references/routes.md).

Use `help networks` for [automata, routes, molecules, circuits, trusses and force vectors](references/networks.md).
For [linked reactions and voltages](references/connected.md), [graph executions](references/graph.md), [molecules](references/molecules.md), [kinematics](references/kinematics.md), [dynamic systems](references/response.md), [logic](references/logic.md) or [triangulations](references/complexes.md), open only the relevant reference.
See [conics, inversion and 4D](references/coordinates.md), [outlines and insets](references/outlines.md) for graphics, [bases and probability](references/model-algebra.md) for linear maps and discrete steps.
For moving tangents, constrained points, mesh intersections and one-way loops use [model examples](references/foundation.md). Run `audit-drawing source.dd` before delivery.
For named functions, styles, constraints, scheduled motion and exterior squares see [composition](references/composition.md). Use the slider itself in every dependent shape.
List the required relationships, motion and edits. Use equal scales and sparse symbols. Add numbers and grids on request.
Copy the runnable examples in `help geometry` for incircles and tangent pairs or `help physics` for odd harmonics. Use `help constraints` for sliders. Prefer names().joint when several points move. For a reflecting mirror use optics(1,1,30,60,1,mirror). Check the sampled slope whenever a tangent is requested.

Choose static, interactive or animated. Keep source and JSON. Verify each pair with `revision-verify figure.json figure.svg` before reporting success or failure. Use fresh filenames. Recover files without executing them. Preserve manual edits.

Use `help verify` to test a known position and an invariant. Check moving geometry independently of the camera. Inspect labels, narrow views and drag limits. Repeat after edits. Report omissions and unverified claims. For errors use `review source.dd`. For GIF use `gif source.dd out.gif`.

For a moving spatial point, face, arm, finite section or angle inset see [solid sections and parameter sweeps](references/solid-sections.md). For source-based explanations see [lessons](references/lessons.md).

Default to looping animated SVG. Open lab trajectories play forward and back. Use `.once()` after the lab expression or `.once` after a section motion only when a final hold is requested.

Use `help model` for named surfaces, Boolean solids, differential equations, complex maps, sampled geometry and matrix sequences. See [models](references/model.md).

See [mechanics](references/mechanics.md) for aligned distributed load, shear and bending views or plane stress.
See [fields and spacetime](references/physical.md) for wire fields, induction, polarization, thermal models and Lorentz boosts.
For Taylor approximation, convergence and contour orientation see [series](references/series.md).
Use [two independent controls](references/independent.md) for a planar arm with separately draggable angle and length.

For paired transformations, carry the same highlight from inputs to their images. Use a grid when its deformation is the subject. Check many-to-one behavior, singularities and domain boundaries. In complex squaring both opposite points and their horizontal chords share an image.

At a physical threshold, keep each branch attached to its own geometry. Check both sides and the exact boundary. In refraction, reflection persists below and above the critical angle. Let transmission approach grazing incidence and disappear without reusing its arrow for reflection.

For molecular views, preserve the 3D bond geometry. Project atom silhouettes and bond junctions with the same camera. Draw near bonds over the central atom and far bonds behind it. Keep opaque surfaces opaque. Inspect foreshortening, eclipses and depth changes over a full orbit.

Default to continuous, softly fading mist for electron clouds. Avoid visible particles, additive glow and hard boundaries. Offer isosurfaces with a documented threshold for precise lobe shapes. Check each style separately from the solid geometry at normal scale and under zoom. Preserve depth order across signs and distinguish a density change from total density.

For linked views, compute both from the same state and preserve their comparison scale. A constant sum can appear as two changing lengths on a fixed bar. For a changing cross-section, keep the cut independent of the camera and test each change in vertex count.

For arrays and trees, [derive the marks from the list](references/composition.md#repeating-marks-for-an-editable-list). Change its length in a public rendering test. Include repeated keys and preserve item identities when they matter. Check singleton, missing-child and unsuccessful-search cases before reusing a layout.

For mechanics, analysis, algorithms, orbiting clouds, field meshes or wave packets, see [scientific studies](references/worlds.md).

For contact, rods, slack cables, springs and pressure, use [constrained motion](references/simulation.md).

For AVL trees, processor instructions, shared memory and scheduling, see [execution histories](references/execution.md).
