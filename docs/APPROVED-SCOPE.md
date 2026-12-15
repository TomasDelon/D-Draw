# D Draw approved scope

See [verification evidence and remaining limits](VERIFICATION-150.md). The checks cover the stated fixtures and operating ranges.


The [original 001–100](NEXT-100.md) remain in scope. This continuation separates later commitments from the original audit. Numbers identify work, not execution order. Start with the failed Low authoring example and original 3D references. Reuse verified implementations. Treat comparisons and audits as evidence, never as substitutes for fixing the findings.

## Language and mathematical composition
- [x] 101. Standardize ASCII x^2 in source. Test precedence, negative exponents and typeset output.
- [x] 102. Define named functions of one and two variables. Reuse them in plots, surfaces and derived expressions.
- [x] 103. Compose intersections, projections and loci as inputs to subsequent constructions. Check dependency updates.
- [x] 104. Construct an exterior square on any directed segment. Verify the three-square example after reversal and drag.
- [x] 105. Support named parameters shared between multiple objects, views and animation tracks.
- [x] 106. Expose derivatives, tangent lines, roots and extrema with explicit domains and singularities.
- [x] 107. Expose integrals and area between curves. Separate signed values, magnitude and gaps.
- [x] 108. Distinguish exact, approximate, unresolved and undefined results. Verify fallback error reporting.

## Constraints and direct manipulation
- [x] 109. Compose axis, line, ray, segment, arc and general curve restrictions.
- [x] 110. Support inside, outside, half-plane and distance bounds. Exercise simultaneous constraints.
- [x] 111. Distinguish free, constrained and derived points. Preserve freedom unless a mathematical or authored restriction applies.
- [x] 112. Handle impossible constraints and multiple solutions without teleporting between branches.
- [x] 113. Enable inverse edits for uniquely solvable constructions and explicit policies for ambiguous ones.
- [x] 114. Verify midpoint translation preserves segment length and orientation under the declared policy.
- [x] 115. Clip finite constructions correctly and repair each of the ten retired failures in the candidate report.
- [x] 116. Keep external controls out of the default artwork. Support direct touch, keyboard and pointer manipulation.

## Visual identity and automatic composition
- [x] 117. Preserve the current mathematical palette and typography in both themes against original references.
- [x] 118. Create reusable style variables, inheritance and object overrides with deterministic precedence.
- [x] 119. Expose interior fills, opacity, stroke weight, dash patterns and line endings independently.
- [x] 120. Add rounded joins and optional rounded outlines while preserving mathematical corners and hit targets.
- [x] 121. Support linear and radial gradients. Separate illustrative shading from quantitative color scales.
- [x] 122. Provide wire, glass, opaque and shaded materials. Choose by purpose with explicit overrides.
- [x] 123. Support mathematical typesetting for expressions, fractions, powers and indices without white label borders.
- [x] 124. Choose framing and camera from geometry, motion range and projected legibility.
- [x] 125. Optimize label clearance and hierarchy across motion. Preserve designer overrides and sparse axes.

## Spatial mathematics and rendering
- [x] 126. Unify explicit, implicit and parametric surface inputs with editable parameter domains.
- [x] 127. Build parametric spatial curves, tubes and swept surfaces with stable frames.
- [x] 128. Generate structured, triangulated and adaptive meshes with shared boundaries and seam checks.
- [x] 129. Bridge compatible curves with ruled surfaces and verify boundary correspondence.
- [x] 130. Intersect surfaces and planes with multiple components, tangencies and empty states.
- [x] 131. Support orthographic and perspective cameras including near-plane clipping.
- [x] 132. Check depth ordering for opaque surfaces, transparent layers, hidden lines and arbitrary tube crossings.
- [x] 133. Add configurable lighting and normals while keeping wire and technical modes legible.
- [x] 134. Construct gradients, curvature and tangent frames from shared expressions.
- [x] 135. Render spatial vector fields and streamlines with domain and singularity safeguards.
- [x] 136. Synchronize multiple projections, cross-sections and moving dependencies from one scene.
- [x] 137. Restore the original topology studies directly from mathematical source without gallery lookup.
- [x] 138. Benchmark accelerated rendering against SVG at equal detail. Adopt only with measured benefit and portable fallback.

## Motion and teaching
- [x] 139. Compose reveal, pause, trace, rigid motion and parameter transitions on a shared timeline.
- [x] 140. Support parallel tracks, easing, seeking, one-way motion, looping and final holds.
- [x] 141. Animate mathematical parameters while preserving constraints and discontinuities at every sample.
- [x] 142. Synchronize a geometric construction, equation and linked representation through staged explanations.
- [x] 143. Keep lesson selection in AI skills and editable sources. Preserve previous proof artifacts through compatibility handling.
- [x] 144. Demonstrate the same general operations in an area proof and a secant limit with defined endpoint behavior.

## Qualification and distribution
- [x] 145. Resolve the 21 partial and 18 legacy entries from the 69-entry audit with direct editable equivalents and independent checks.
- [x] 146. Run Terra Low and Luna Low against the same frozen offline materials, fresh briefs and equivalent tool access.
- [x] 147. Separate authoring mistakes, environment failures and compiler defects. Retain all attempts and grade edits independently.
- [x] 148. Benchmark interaction, compilation, recovery, artifact size and memory on complex scenes. Report misses against the 60 fps goal.
- [x] 149. Verify static, interactive, animated and GIF fidelity, offline playback, embeds, recovery and migration on the final package.
- [x] 150. Verify reusable installation in a second project and publish a local evidence ledger with residual risks and rollback instructions.

## Completion rule

For each item link the implementation, a reproducible check, observed results and limitations. Keep partially verified requirements open. Recheck affected evidence after changes. Use Matt Pocock’s research, prototype, test-driven development and review skills. Keep the offline compiler independent of AI services. Live editing, MCP, a custom orchestrator and non-scientific expansion remain deferred. TypeScript migration and acceleration are engineering options subject to evidence.

## Earlier evidence for directed sides and ruled surfaces

- 104. Run `node sdk/test-squares.cjs` for reversal, orientation and 25 samples of the area identity. Run `node checks/side-geometry.cjs` for real Chromium drags at 365 and 720 pixels. The directed edge chooses the side. The compiler does not infer a polygon interior.
- 115, initial check. `node sdk/test-nearest.cjs` checks finite projection at both ends and in the interior, plus recovery in three formats. This addresses the GC04 operation. The subsequent replacements are listed in the verification report.
- 129. `node sdk/test-ruled.cjs` checks interpolated coordinates and rejects mismatched domains. The browser check above verifies rotation. Both boundary curves must have matching parameter intervals. There is no automatic reparameterization.
- Both the directed-square example and ruled surface recovered from static, interactive and animated exports of the extracted package. Four previous interactive revisions rebuilt exactly, including a tube whose emitter is retained for compatibility.
- The Luna Low follow-up placed all three squares correctly but attached the slider to an unused point. The revision changed a fixed vertex. The original attempt retains its behavioral failure in the record for 146–147.
