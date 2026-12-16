# Four interactive studies · compiler implementation plan

**Status** — design for review. The references live in [quartet.mjs](../gallery/prototypes/quartet.mjs). No new compiler operation has been approved or implemented by this review. The earlier [saddle field](../gallery/prototypes/field.mjs) is a transfer case, outside the count of four.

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

## First decision after review

Proceed with the Lorenz time-slice experiment and the baseline checks. The go/no-go question is whether a single existing solution can drive a moving point and a trailing path under camera rotation without re-integrating or changing recorded time. The answer determines the smallest necessary implementation.
