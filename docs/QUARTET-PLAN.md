# Four interactive studies · compiler implementation plan

**Status** — implemented for visual review. See the [verification record](#verification-record). The references live in [quartet.mjs](../gallery/prototypes/quartet.mjs). The earlier [saddle field](../gallery/prototypes/field.mjs) is a transfer case, outside the count of four.

## Decisions

Keep the equations, sampling choices, first pose, mathematical labels and narrative in editable D Draw. Keep artwork in source assets. Use existing numerical methods and projection code. Treat each proposed extension below as a hypothesis to disprove by composition first. Do not add a new drawing family, pass host callbacks to the SVG, import the reference SVG as an asset, bake its coordinates into a fixture or hide a complete experiment behind a named operation.

For each missing behavior, record the shortest working source, the failed or costly edit, the existing operation it overlaps, and two unrelated uses. Apply these tests in order.

1. Can an ordinary expression, path, transform, sample column or scheduled value do it? Use that expression.
2. Is an arrangement repeated? Write a local definition. Promote it to an optional source asset only when another drawing reuses the same semantics. A wrapper with the same arguments and no new invariant earns no place in the catalog.
3. Is the value already computed but inaccessible? Expose the result through the existing interface. Prefer extending a path, field or material over introducing a second solver or renderer.
4. Would deletion force multiple callers to duplicate numerical safeguards, data indexing, depth handling or incremental recomputation? Only then consider a native operation. Demonstrate two independent transfers, including a changed input, before retaining it. For a speed-only change, produce measurements first.
5. Reject a feature if its behavior is tied to a subject, if it merely abbreviates two ordinary operations, or if it weakens recovery or hides an approximation. Include rejected proposals in the design record.

## Evidence from this checkout

Run `node checks/quartet-feasibility.cjs` from the repository root. This is a feasibility probe, not an end-to-end rendering test.

- [solve](../sdk/model.cjs) already calls the [bounded integrator](../sdk/ode.cjs). At 8,000 output steps over [0,80] the two half steps match the prototype's step size 0.005. For initial x of 1 and 1.001, all 8,001 samples per path matched an independent transcription of the reference algorithm in the same Node environment. This checks schedule compatibility, not long-term accuracy of a chaotic solution. Changing arithmetic order can cause divergence.
- [hyperbolicArc](../sdk/model-spaces.cjs) supports interior vertices and diameters. The probe checks the orthogonality identity and straight case. Ideal endpoints on the unit circle are rejected. The decorative ideal subdivision needs a separate limiting construction or a source description, not a relaxation of all point validation.
- A [scene](../sdk/scene.cjs) expresses the specular direction and next circle intersection with arithmetic. 144 samples passed normal reversal, preserved tangential component and second contact. The probe does not construct an envelope. The [existing line-family envelope](../sdk/lab-locus.cjs) is worth testing for reuse, including how it treats singularities and finite ray extent.
- [wave](../sdk/pde.cjs) produces a fixed-time square-domain mesh. It does not impose a circular boundary. A direct Bessel call in a height expression was rejected. The circular mode is a separable analytical solution. No general PDE solver is needed for this illustration.
- [Shaded surfaces](../sdk/model-optics.cjs) already use normals and a directional light. The [facet painter](../sdk/model-facet-paint.cjs) already accepts field colors. [Scene light](../sdk/scene.cjs) tints an authored receiver by distance. The halo asset is a gradient. These have different meanings. Avoid implementing light transport or another shading engine for this milestone.

## Rendering and physics inventory

| Reference | What determines the geometry | What produces the appearance | Keep in editable source |
| --- | --- | --- | --- |
| Lorenz | Two solutions at the same physical time | Height sets hue. Camera depth controls opacity. Two short tails have bright endpoints. The background is one path. | Equations, initial values, palette, time window, two equilibria, camera, fade at replay |
| Circular mirror | Normal reflection and intersection with a finite ray segment | Sparse incident paths and many translucent reflected rays. The gold locus is the envelope, not a simulated irradiance map. | Mirror boundary, source, ray family, angle sweep, highlighted bounce and labels |
| Poincaré disk | Orthogonal arcs or diameters, angles of endpoint tangents | Flat strokes, tinted interior and a faint finite subdivision | Three vertices, domain, edges, angle marks and optional background |
| Circular membrane | Fixed-rim mode J₂(j₂₂r) sin(2θ) cos(ωt) on the unit disk | Signed height sets hue. Two-sided diffuse shading uses the deformed normal. Nodal lines belong to the surface. | Domain, mode order, radial index, phase, amplitude, nodes, mesh density and light direction |

## Implementation order

### 0. Freeze contracts and measure

Record hashes, source, camera, controls, clocks, fixed poses and sampled rasters before implementation. Record the input-to-frame time distribution and output sizes of each prototype on the same host as the candidate. Keep reference generation and tests outside production. Preserve existing fire, salt and water replay tests. Check whether each construction can live entirely in model or scene before crossing that seam.

### 1. Lorenz and time-indexed paths

Start with the existing source below. Run the two solutions once and retain their original time coordinates.

```text
model()
A=solve(10*(y-x),x*(28-z)-y,x*y-8*z/3,1,1,1,0,80,8000)
B=solve(10*(y-x),x*(28-z)-y,x*y-8*z/3,1.001,1,1,0,80,8000)
show(A,B)
```

The two-path source above compiled and recovered byte-for-byte in the current SDK. The baseline artifacts were 220,365 bytes static and 777,332 bytes interactive before portable metadata. These sizes exclude the moving tails and the reference styling.

Test the current path selectors and motion system against interpolation by time, moving tails, synchronized playback and direct seek. A length reveal is not a time lookup. If needed, allow slicing an existing sampled path over its original parameter. A head is the last sample of the slice. Do not introduce separate solver, head, trail, or attractor commands. Prefer existing materials with scalar-driven color and alpha. Keep camera depth distinct from model height.

On orbit, reuse the integration and update the projection. On playback with a fixed camera, reuse the projected background. Retain the prototype's fades instead of pretending the path closes. Verify ordered crossing depth as well as color. Test the same time operation on an oscillator and nonuniform motion along a parabola. Transfer field-driven appearance to a temperature curve and an orbiting helix.

### 2. Circular mirror and conditional curves

Build the reflected direction in source as r = d − 2(d·n)n with a unit normal. Construct the mirror contact B(u), reflected segment endpoint and the envelope B + s r, where s = −det(B′,r)/det(r′,r). Start with analytical derivatives in the source. Check whether the existing derivative and line-envelope code can expose the same result before sharing a kernel. Use signed parameters. Show only points on the actual reflected segment. Split the stroke at singularities and excluded samples. The centered source has a point caustic. Treat zero-length rays and grazing contact explicitly.

Try existing masks, branches and trace operations first. If a valid-sample mask cannot prevent invalid joins, extend the shared contour builder. Transfer to a removable hole and a clipped parametric curve. For direct source motion, check the existing planar model controls before extending scene interaction. Test a noncircular mirror and a translating source. Do not add a caustic command or a special mirror simulator.

### 3. Poincaré disk and path composition

Reuse hyperbolicArc three times. Test whether named points, existing disk constraints and model marks are sufficient. Keep the bounded interior distinct from ideal endpoints. Close the region from the same three edges used for its outline. Derive angles from one-sided tangents with consistent orientation. Test near diameters, both vertex orders, nearly coincident points, near-boundary vertices and degeneracy. Suppress undefined angles. Keep label offsets continuous. Build the faint background as bounded source data or a finite construction using existing repeated operations. No triangle or tiling preset.

If directed edges cannot form a closed region, expose concatenation or reversal on the existing path representation. Verify it on a circular sector and a lens. If endpoint tangents are missing, test the same tangent access on a Bézier curve and a polynomial. Use the approved saddle-field study to verify two-coordinate dragging across all four quadrants and on both axes.

### 4. Circular membrane and lighting

First try a bounded recurrence for the radial profile, bracketed roots and a sampled parametric disk in source. Evaluate the radial profile once per radius. Check convergence against independent zeros near 5.13562230 and 8.41724414. If the language cannot safely express the recurrence, compare a general bounded reduction with a numerical special-function library. Require accuracy and cost evidence. Do not add a membrane operation. Additional mathematical transfers include radial diffraction and a cylindrical standing wave.

Cache fixed connectivity, parameter coordinates, boundary indices and spatial mode values. Update heights and normals when the phase changes. Orbit changes projection and visibility only, plus shading for camera-relative lighting. Use the existing spatial renderer and bind edges to their supporting faces. The prototype uses mean-depth sorting and can misorder grazing overlaps. Test visibility independently, including views from below. Never intentionally reproduce a proven occlusion defect. Transfer time deformation to a traveling sheet and a twisting ribbon. Test lighting on a saddle and a folded surface.

### 5. Integration and review

- Prefer one owner per capability. When the best renderer cannot consume an existing result, pass only the necessary typed values such as coordinates, indices, time and validity. Do not build a parallel scene graph up front. Share internal math before proposing new public syntax.
- Measure cold compilation, size, steady playback, drag and orbit separately. Compare the same camera path at the same resolution across repeated runs. Report median and p95. Profile before optimizing, preserve mesh detail during gestures and keep work proportional to changed inputs.
- Require direct .dd source, CLI and offline Studio agreement, portable recovery, deterministic static samples and tested interaction. Check script-free animation separately and report any unsupported or excessive export rather than silently dropping geometry.
- Compare matched poses in both desktop and narrow views. Require exact matches for unchanged deterministic drawing paths. For chaotic integration, shading and tessellation, additionally report numerical error, silhouette, visible-edge and timing differences. Review intentional departures explicitly. Keep local MathJax marks and omit UI overlays.
- Update the authoring skill with the shortest verified composition, a second application and a failure example. Only after the sources pass the mathematical and transfer checks, test independent authoring and a follow-up edit. Keep the four studies outside published collections until reviewed.

## Verification record

The public inputs are [Lorenz](../sdk/examples/scenes/lorenz.dd), [mirror](../sdk/examples/scenes/caustic.dd), [disk](../sdk/examples/scenes/disk.dd) and [membrane](../sdk/examples/scenes/membrane.dd). See [authoring guidance](../sdk/skills/math-diagrams/references/scenes.md#measured-paths-and-projected-layers). The compiler never reads the prototype directory. The review page stays outside the published collection.

- Time interpolation and clipping operate directly on samples from the existing integrator. A fixed camera reuses the background. The independent RK4 comparison checks arithmetic agreement for this schedule. Chaotic trajectories remain sensitive to numerical choices.
- The envelope is constructed in source from the two-dimensional determinant and a validity column. A false entry lifts the pen. The finite sweep uses 361 samples versus 1,201 in the prototype. The moving source remains inside the mirror.
- The disk uses ordinary SVG elliptical arcs and a bounded recursive source definition for the ideal subdivision. Endpoint tangents and angle bisectors are constructed in source. The model family still rejects ideal endpoints. The scene avoids this limitation by using explicit arc geometry.
- A 24-term series with two authored radial zeros supplies the membrane heights at compile time. The runtime projects a rectangular parametric grid with a single varying height factor, sorts faces and their wires, and applies diffuse lighting. The projection and shading adapter is specific to scene layers. It does not import the model renderer into interactive scenes. General intersecting meshes, hidden-line removal across layers and physical light transport remain outside this adapter.
- The default SDK checks include the new transfer suite for oscillation, acceleration, height fields, helix and particle color, clipped paths, sectors and lenses. Independent authors have yet to test the extended syntax.

Run from the root with the project's Node and browser environment.

```sh
node checks/quartet-feasibility.cjs
node sdk/test-scene-space.cjs
node checks/scene-build.cjs --quartet
node sdk/scripts/studio-build.cjs
node checks/scene-runtime.cjs --quartet
node checks/quartet-browser.cjs
node checks/quartet-match.cjs
node checks/quartet-speed.cjs
node checks/scene-match.cjs
(cd sdk && npm test)
```

All twelve artifacts recovered their source and matched offline Studio. Interactive CLI outputs matched the underlying SDK artifacts. Chromium tested drag, zoom, fit, Home, playback where applicable, script-free seek and the source toggle. The 16 raster comparisons use 360 and 720 pixels and times 0 and 0.75 seconds. The disk is stationary until dragged. At worst 0.128% of pixels differed by more than 24 in any RGB channel. The largest mean absolute maximum-channel deviation was 0.166 on a 255 scale. All 64 prior fire, salts and water comparisons stayed pixel-identical.

The benchmark dispatches synthetic input and advances the clock on each sample in headless Chromium. It measures JavaScript and DOM updates, excluding final painting and compositing. Timings on this shared host vary. One repeat after the SDK suite finished gave these results in milliseconds, with 10 warmups and 50 measured updates per study.

| Study | Interactive bytes | Reference drag median / p95 | Compiled drag median / p95 | Compiled playback median / p95 |
| --- | ---: | ---: | ---: | ---: |
| Lorenz | 1093543 | 12 / 20.2 | 5.7 / 13 | 0.1 / 0.2 |
| Mirror | 769861 | 2 / 3.5 | 4.3 / 6 | 0 / 0.1 |
| Disk | 60252 | 0.3 / 2.8 | 0.2 / 0.5 | stationary |
| Membrane | 584252 | 144.9 / 282.8 | 42.9 / 97.4 | 31.8 / 94.6 |

The membrane misses a 60 Hz frame budget at full detail. Its script-free export shares repeated poses and palette entries, reducing the file from 11.36 MB to 5.00 MB. It uses 32 frames per period. The script-free trajectory caps at 900 frames. Both use the existing 6 MiB maximum for large portable animations. Interactive exports retain full geometry throughout a gesture. A faster mesh painter and independent authoring remain follow-up work.
