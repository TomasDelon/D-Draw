# Engine tradeoffs for portable models

Research note, 2026-12-15. Recommendation: retain native SVG as the portable reference renderer and the bounded algebra helpers as the default. Investigate GPU rendering and a third-party symbolic engine as optional, measured capabilities, not prerequisites for opening an existing artifact. No performance or library compatibility experiment was run for this note.

## Current baseline

The SDK compiler has no runtime npm dependencies; a compiled illustration is a standalone SVG, interactive when opened as a document, with an initial poster in image mode ([SDK README](../sdk/README.md)). The root library and SDK both matter: the root also produces static SVG and uses a vendored MathJax ([README](../README.md)). The pilot records a clean offline consumer and Chromium checks, but explicitly leaves other browser coverage open ([pilot](DDRAW-PILOT.md)).

The model runtime builds SVG nodes from scene primitives, maintains separate static and dynamic groups, reconciles artwork, and keeps semantic links and targets for interaction ([runtime](../sdk/source/runtime.js), [scene descriptors](../sdk/source/study-core.js), [presentation](../sdk/source/presentation.js)). Its SVG host provides readouts and exports an SVG ([host](../sdk/source/svg-host.js)). This is a useful separation for a second renderer, but an alternate backend must reproduce hit testing, labels, accessibility, state and export behavior; it is not just a replacement draw call.

The local algebra module parses a restricted language and provides unsimplified symbolic derivatives, forward-mode dual numeric derivatives and exact rational arithmetic. It bounds source length, tokens, nesting, derivative size, rational bit width and exponents; unsupported operations and non-finite dual results throw ([implementation](../sdk/algebra.cjs), [contract](../sdk/skills/math-diagrams/references/algebra.md)). Model functions use symbolic derivatives for derivative plots and dual values for slopes ([model functions](../sdk/model-functions.cjs)). This is a bounded helper, not a general CAS. Symbolic formulas retain domain restrictions and are not proofs of differentiability.

## Rendering choices

| Choice | Potential benefit | Cost or limitation for this product |
| --- | --- | --- |
| Native SVG | Vector export, inspectable elements, text and semantic targets are already part of the artifact and runtime. Browser rendering may itself use hardware acceleration; SVG does not imply CPU-only rendering. | Large changing scenes may spend time in geometry generation, DOM reconciliation, layout or paint. No crossover point has been measured here. |
| WebGL canvas in a host | Batched dense points or meshes may reduce per-element DOM work. It could be an optional preview for dense models. | Requires its own picking, text/semantic overlay, resource lifecycle and SVG export path. WebGL contexts can be lost and need recovery ([Khronos specification](https://registry.khronos.org/webgl/specs/latest/1.0/)). A canvas preview alone does not preserve the current standalone SVG/poster contract. |
| Hybrid canvas plus SVG | Keep accessible controls, labels and vector export while accelerating a dense layer. | Two render paths must agree on transforms, depth, clipping and state; compositing and transferring geometry can erase gains. Standalone output still needs a complete SVG representation or a deliberately different artifact contract. |

GPU compute is a separate question from GPU drawing: uploading model state and reading back computed geometry may cost more than computation, and changing numerical precision or ordering can change results. Measure model generation, DOM work and painting separately before choosing either. Hardware availability, browser implementation, drivers and power mode vary; a fallback must remain usable. Do not claim a speedup from API choice alone.

### Proposed rendering experiment

Use existing representative model scenes and a dense surface/point case at three increasing sizes, with identical state, viewport, labels and visual output. Preserve inputs and build an isolated prototype; compare current SVG, optimized SVG if profiling identifies a bottleneck, and WebGL/hybrid. Record node and primitive counts, artifact bytes, cold load, memory, p50/p95 frame time and pointer-to-paint latency during the same scripted drag and orbit, plus geometry generation versus rendering time. Run repeated warm and cold trials on a modest integrated GPU and a software-rendered or GPU-disabled environment, and on Chromium, Firefox and WebKit where available; record versions and hardware. Compare screenshots and coordinates, keyboard/pointer behavior, zoom, export and offline opening, including image-mode poster. Simulate context loss, restore state and test the SVG fallback. A 60 Hz frame budget is 16.7 ms, but report the full distribution and avoid calling a result general based on one device. Only consider an optional backend if it materially improves the actual target workload without breaking the portable contract; set numerical acceptance thresholds before running the trial.

## Symbolic math choices

| Candidate | Relevant evidence | Deployment and integration questions |
| --- | --- | --- |
| Current helpers | Small explicit grammar and limits; exact decimal rationals and dual numbers; current derivative plot integration ([algebra](../sdk/algebra.cjs), [model functions](../sdk/model-functions.cjs)). | Limited functions, no general simplification or solving, and derivative expansion can exceed the output budget. |
| math.js | Runs in Node and browsers and exposes symbolic differentiation, simplification and multiple numeric types ([project](https://github.com/josdejong/mathjs), [algebra documentation](https://github.com/josdejong/mathjs/blob/develop/docs/expressions/algebra.md)). Apache-2.0 ([license](https://github.com/josdejong/mathjs/blob/develop/LICENSE), [notice](https://github.com/josdejong/mathjs/blob/develop/NOTICE)). | Larger language and semantics than the current grammar; selective bundling, exact fractions, expression conversion, size and offline execution need measurement. A published parser security advisory illustrates why pinning, patching and input isolation matter ([advisory](https://github.com/advisories/GHSA-jvff-x2qm-6286)). |
| Nerdamer | JavaScript CAS with differentiation, factoring and solving; project documents full and parser-focused browser bundles ([project](https://github.com/jiggzson/nerdamer)). Version 2 is a rewrite with compatibility changes ([release](https://github.com/jiggzson/nerdamer/releases)). | Test a pinned release, its actual license and dependencies, browser bundle size, maintenance and compatibility rather than assuming old examples apply. |
| Compute Engine | Supports MathJSON, parsing, simplification, numeric evaluation and solving; MIT licensed ([project](https://github.com/cortex-js/compute-engine), [license](https://github.com/cortex-js/compute-engine/blob/main/LICENSE)). | MathJSON/LaTeX conversion, canonicalization, release-specific capabilities and offline bundle cost need evaluation. Its own roadmap lists unresolved symbolic cases ([roadmap](https://github.com/cortex-js/compute-engine/blob/main/ROADMAP.md)); a CAS result is not automatically a proof. |

A dependency can run offline if its exact distribution and transitive dependencies are bundled locally; an npm install or CDN at runtime would violate the existing offline expectation. Check license and notices for the exact shipped version and dependencies. Keep a versioned, bounded input adapter and explicitly reject unsupported output instead of passing arbitrary library expressions into the existing evaluator. Simplification can change apparent domains (for example cancellation at a zero denominator); preserve original domain restrictions. Execution limits and a terminable worker or process are needed for expensive operations: a synchronous timeout on the same thread cannot interrupt a stuck computation. Treat external parsers as untrusted attack surface, not as a security boundary.

### Proposed algebra experiment

Pin candidate versions in an isolated offline fixture and compare against `node sdk/test-algebra.cjs` and representative `sdk/model-functions.cjs` inputs. Include precedence and right-associative powers, decimals and exact fractions, derivatives of products and compositions, singularities such as `x/x` at zero and `sqrt(x)` at zero, unsupported variable exponents, malformed inputs and current size limits. Compare derivative values to dual numbers and independently derived cases away from singularities; check domain and error behavior separately, not string equality alone. Measure cold start, p50/p95 latency, peak memory, worst-case termination, installed and bundled bytes, and generated SVG size with and without the library. Test Node 20 and target browsers offline with network blocked, and verify export/reopen and reproducible builds. Record failures and version/license data. Accept a candidate only for a stated capability gap and only after it preserves the bounded existing contract or exposes a clearly separate opt-in contract; no candidate has yet passed this evaluation.

### Measured decision for DD-080

Keep the native SVG stage. The optional Canvas 2D layer did not justify
shipping a second renderer. Reproduce with `node checks/paint-comparison.cjs`
after installing the existing Playwright browsers. The trial runs offline
with a 640 × 380 translucent saddle, three paths, 24 camera positions and
8, 16 or 32 subdivisions per axis. The two paths alternate in ABBA order
with four warm-up positions per pass. The unmodified static SVG is the
fallback. Five camera positions per mesh and browser matched that fallback
with no RGB channel differing by more than eight levels. An initial run
without explicit image dimensions showed a Firefox discrepancy. Giving
the comparison image the same intrinsic size as the canvas removed it.

Measured at 32 subdivisions, in milliseconds, on this shared Linux host.

| Browser | SVG submission p95 | Canvas submission p95 | SVG frame interval p95 | Canvas frame interval p95 |
| --- | ---: | ---: | ---: | ---: |
| Chromium 149 | 0.1 | 1.2 | 16.8 | 16.7 |
| Firefox 151 | 1 | 6 | 17.14 | 17.12 |
| WebKit 26.5 | 2 | 3 | 18 | 76 |

The comparison isolates paint submission for already projected geometry.
Frame intervals include browser scheduling. Results exclude pointer input,
scene construction and projection. The WebKit tail is a reason to investigate
before adopting Canvas. It is a single host measurement. This experiment
cannot establish GPU performance or rule out a different bottleneck in
intersecting meshes. Revisit WebGL if a specific production scene needs it.
