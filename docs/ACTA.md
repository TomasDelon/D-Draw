# ACTA · compiler and illustration evidence

The complete local atlas has 733 source entries. The scientific selection has
68, including 24 new studies. These are counts of programs, not a count of
approved illustrations. All 24 are ordinary programs under
[examples/worlds](../sdk/examples/worlds/). The compiler does not look up a
gallery title or use a saved rendering to resolve any of them.

## 01–08 · experimental rendering

The slowest experiment was the black hole. Suppressing filters alone still
left a 50 ms median and an 83.3 ms p95. Hiding the drawing brought the median
to 16.7 ms. Forcing compositing on filtered groups made it worse. The shipped
experiment opts stable groups into temporary paint reuse and narrows moving
solar filters. Its normal vector group remains available on input changes.
See [cache](../sdk/scene-cache.cjs) and [paint checks](../checks/cache-paint.cjs).

| Experiment | Earlier median / p95, ms | Second run | New median / p95, ms | Second run |
|---|---:|---:|---:|---:|
| Black hole | 66.7 / 150 | 66.7 / 149.9 | 16.7 / 16.8 | 16.7 / 16.8 |
| Sun | 33.4 / 50.1 | 49.9 / 66.7 | 16.7 / 33.3 | 16.7 / 16.8 |
| Earth | 50 / 50.1 | 50 / 66.7 | 16.7 / 16.8 | 16.7 / 16.8 |

Run `node checks/astronomy-speed.cjs normal normal` on an otherwise idle
host. Compare the earlier scenes at a07bd36 using the same harness. Each
number summarizes 36 requestAnimationFrame intervals after six warm-up ticks
in offline Chromium at 640 × 500. These short autoplay samples exclude load
time and do not measure drag latency or guarantee the same rate on a phone.
The opt-in raster layer can differ slightly from native SVG. In the first
pixel comparison the mean absolute errors were below 0.6 on a 0–255 scale.
Zoom and resize can invalidate the layer. Above four million pixels it falls
back to the vector group. No detail setting changes on pointer-down.

The [previous Rust/Wasm experiment](ENGINE-TRIAL.md) concerned water updates.
That result does not predict speedups for SVG paint. WebGPU and WebGL remain
unmeasured alternatives here. The three astronomy illustrations remain
experimental. The method follows the measurement loop in
[Poteto's hillclimb playbook](https://github.com/cursor/plugins/blob/main/pstack/skills/poteto-mode/playbooks/hillclimb.md).

## 09–20 · language

Use [programs](../sdk/skills/math-diagrams/references/programs.md) for scalars,
points, lists, scans, functions, optional arguments and external observations.
The SI module checks integer powers of mass, length, time and current at
compile time. Use explicit conversion before drawing. The linear2 module is
for planar calculations. This is not a general symbolic tensor system.
The new derive block resolves named expressions in dependency order. A cycle
is an error. Bounded controls and explicit recurrences remain the tools for
constraints and dynamics. Arbitrary simultaneous nonlinear equations are
outside this block. Only use cache on stable decorative groups.

## 21–32 · physics and advanced mathematics

The six new mechanics studies cover contact, orbital motion, gravitational
interaction, heat, waves and an idealized capacitor. The figure-eight uses
equal masses, velocity Verlet with 1,024 steps per period and initial data
from [Chenciner and Montgomery, figure 1](https://perso.imcce.fr/alain-chenciner/huit.pdf#page=1).
The test bounds return error at 0.00005 in model coordinates. A one-dimensional
impulse and a finite-difference stencil are reusable operations. Neither
solves arbitrary multi-contact assemblies. Existing studies cover viscous
channels, buoyancy, diffraction, fields, particles and mechanisms. General
joint, elastic rope, pressure and deformable-body solvers remain open.

The nine methods programs cover singular values, PCA, Markov evolution,
conditional probability, Cauchy tails, constrained optimization, descent,
complex residues and Fourier projections. Earlier programs cover Lipschitz
bounds, nonuniform convergence, topology, covariance and regression.
Illustrations of a particular sequence or finite-dimensional projection do
not establish a theorem about all functions or spaces.

## 33–45 · computer science

Nine new sources show merge comparisons, a pointer read, recursive calls,
a local tree rotation, binary carry on tape, a regular language, a full
adder, a packet exchange and a wait cycle. Earlier sources cover heap order,
selection and weighted routes. The machine language supports additional
stack, clock and counter studies. The new rotation illustrates a local AVL
operation. The regex and automaton are authored together. General AVL
insertion, regex conversion, processor emulation and concurrent scheduling
are not implemented by these examples.

## 46–55 · verification

* Run `node checks/acta.cjs` for 24 × 3 portable revision round trips and
  independent identities. Run `node checks/worlds.cjs --formats` for all 68.
* Run `node gallery/full.cjs --worlds` then `node checks/worlds.cjs --browser`
  for responsive layout and five offline code edits. Run
  `node checks/acta-gestures.cjs` for seven real drags at 365 and 720 pixels.
* For a split build run `node gallery/batch.cjs 0` through part 3 against the
  same checkout, then `node gallery/batch.cjs join`. Rebuild all parts after
  compiler changes. Run `node checks/acta-audit.cjs --strict` on those parts.
* The two-width check parsed all 733 inert posters. It measured text or
  MathJax groups on 319. It identified nine exact foreground overprints of
  active input symbols. It counts these separately when both glyph trees
  and coordinates match. No remaining label pair exceeded 22% overlap and
  no measured box extended beyond the frame by more than one pixel.
  Outlined labels without identifiable groups, tiny type, depth, pedagogical
  relevance and other animation frames need separate assessment.
* The new drag regression checks a return from both bounds without releasing
  the mouse. The old incremental update lost 50 px on the return to x=185.
  SDK recovery is pinned to the original interactive segment manifest.

## 56–65 · authoring efficiency

Use `ddraw assets --find impulse` for an ingredient or `ddraw find merge` for
a study. Keep constraints, witnesses and outcomes distinct. The
[authoring guide](../sdk/skills/math-diagrams/references/worlds.md) records
the checks for mechanics, mathematics and algorithms.

Run `node checks/acta-trial.cjs` on the saved first attempts. Terra Low
passed three tasks and Luna Low passed two. Both solved oscillator and prefix
sum queries. Luna's segment omitted a handle terminator. This is a sample of
three tasks with no retries, not a model ranking or a timed comparison.

Run `node checks/acta-metrics.cjs` with js-tiktoken available to the test
process. Under o200k_base, three paired programs using the library cost
28, 24 and 26 source tokens versus 58, 40 and 49 when expanded. Their numeric
outputs agree. The manually written interactive SVG fixture used 327 tokens
versus 111 for the accepted segment source. Run `node checks/acta-segment.cjs`
for both drags. This latter comparison was not blind. It checks endpoint
motion only. Typography, accessibility and artifact byte sizes differ.
None of these counts includes reasoning, tool output or authoring time.

For a local regression threshold run
`node checks/astronomy-speed.cjs normal normal --budget` on an idle 60 Hz
host. Each normal run must stay at or below 20 ms median and 34 ms p95.
Use `native` to disable the cache while keeping the current artwork. This
isolates reuse from changes in filter area. The historical comparison above
also includes the filter changes.

### Follow-up under variable host load

The first configuration later missed the threshold on the Sun twice at
33.3 / 66.6 ms. The revised source translates five separately textured
prominences, each holding nine filaments, and rebuilds those textures when
the authored heat parameter changes. It approximates the rise as motion of
each bundle. The final pixel check measured 0.53 for that scene.

With the same six-tick warm-up the Sun then measured 16.7 / 33.4 twice.
One Earth run still had a 149.9 ms p95, falling to 16.8 on repetition.
Use `node checks/astronomy-speed.cjs normal normal --steady --budget` to
separate cache preparation from sustained playback. That distinct test
passed twice per scene at a 16.7 ms median and p95 of 16.7–33.4 ms.
Time from page insertion to observed cache readiness ranged from 578 to
1,773 ms. The native vectors are already visible during preparation.
Startup stalls remain a limitation. Keep both tests when comparing changes.
