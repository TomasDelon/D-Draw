# D Draw from geometry

See the [delivery plan, review points and tickets](../.scratch/geometry/plan.md) and [mathematical authoring specification](../.scratch/geometry/spec.md).

A figure starts with mathematical objects, domains and relationships. Examples are editable source files. A catalog entry can demonstrate the language, but removing the catalog must leave the figure working. Keep the existing CLI, Studio, SVG revision format and geometry engine.

## Decisions

1. Parse bounded arithmetic and geometry into data. Reject arbitrary JavaScript, invalid domains and nonfinite samples. Preserve the exact source for edits.
2. Solve positions in world coordinates. A section or a highlighted parameter line uses the same surface as the drawing. Only independent degrees of freedom can move.
3. Infer the view, framing, material, stroke hierarchy and interaction from geometry and output mode. Explicit source settings override inferred choices. Respect the host theme. Omit visible text, equations, grids, legends and UI unless the illustration requires them. Use the original mathematical palette and typography.
4. Project through one camera. Use the same geometry for static output, direct manipulation and motion sampling. The SVG owns its interaction. Studio is an optional editor. Keep the original readers for old documents.
5. Measure results through the public drawing, sampling and revision interfaces. Browser checks cover actual interaction, clipping and animation. They cannot establish aesthetic acceptance on their own.

## Expanded ambition

Use the [current work order](../.scratch/geometry/plan.md) for scheduling. The [six scientific challenges](../.scratch/geometry/challenges.md) combine geometry, analysis, transformations, dynamics, optics and waves. The [design experiments](../.scratch/geometry/design.md) define how to test proposed language features before committing to them. The original delivery themes below remain the baseline.

## Original delivery themes

- **Spatial expressions.** Draw surfaces and space curves from equations. Test a new equation, changes of domain, torus cycles, material inference, below-plane orbit, script-free motion and offline revision. The compiler must work without the study catalog.
- **Constructions.** Unify horizontal and oblique sections with the spatial model. Start with sphere, torus and helicoid. Derive intersections and linked planar views from one parameter. Test tangency, empty sections, two components and crossing the equator. Drag on geometry, constrain the result, preserve the camera.
- **Analysis.** Reuse the arithmetic language for functions, tangents, approximations, complex maps and vector fields. Infer equal scale when geometry requires it. Split discontinuities. Lay out optional typeset symbols against projected geometry and interpolate positions during motion.
- **Motion.** Represent explicit changing parameters and camera paths. Compare SVG and GIF samples with the solver at endpoints and intermediate times. Budget bytes, frame time and projection error. Distinguish a tracing point from a moving object.
- **Migration.** Replace each study source as its mathematical behavior becomes expressible. Compare against original artwork in both themes and during interaction. Keep unconverted studies in the compatibility collection. Do not silently reinterpret embedded source.
- **Qualification.** Give Sol and Terra unseen requests and edits without example IDs. Measure first-pass mathematical correctness, source length, successful revisions, render time and size against the current baseline. Inspect representative exports at phone and desktop sizes. Require evidence before claiming language optimality or release readiness.

Keep big decisions open until evidence exists, especially discontinuity handling, general implicit surfaces and portable camera motion. No additional orchestration, renderer rewrite or mandatory external controls.
