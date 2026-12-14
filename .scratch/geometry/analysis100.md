# Analysis and physics recheck: 061–070

Reproduce from repository root with Node:

```sh
node sdk/test-lab.cjs
node sdk/test-lab-level.cjs
node --test sdk/test-lab-physics.cjs sdk/test-lab-locus.cjs sdk/test-lab-local.cjs
node sdk/test-lab-map.cjs
```

All passed on 2026-12-14. These are targeted checks, not a complete qualification of all ten roadmap items.

- **061, 062, 064:** Existing expression factor tracking detects sign changes hidden by powers and products. An expanded denominator `x*x-.0246*x+.00015129` was still missed: its zero at .0123 lies between samples and retains its sign. The new bounded segment probe detects this example in plots, regions and flow. Regressions check two plot branches and a hole, two region intervals and independent signed and unsigned areas, and a stopped forward flow. A positive-denominator near miss checks against a spurious stop. Region quadrature excludes the sample interval containing the hole; its area is approximately .199609375 versus the exact .2. This probe cannot certify arbitrary oscillatory or very narrow zeros, and floating-point tolerance can cause false positives or misses. Flow tests the straight segments between RK stages; it is not a proof of trajectory barrier avoidance.
- **063:** Existing `test-lab-level.cjs` exercises uncertain contour cells, topology changes and refinement budget. A separate probe `implicit((x-.013)^2+(y-.017)^2-.000001,0,1)` reports one unresolved cell and `topologyUncertain: true`. Sampling cannot guarantee detection of every smaller or more complicated hidden component.
- **065:** `test-lab.cjs` checks sine Taylor coefficients at zero and the cubic derivative at .5. A fuller movable-center, multiple-order analytic sweep remains open.
- **066:** `test-lab-map.cjs` checks principal square-root and logarithm branches, continuation winding and inverse dragging. The targeted run does not independently verify every replay and exported frame.
- **067:** `test-lab-locus.cjs` verifies rolling position, radius and cusp spacing for two radii. It does not expose or independently verify velocity or angular-speed scaling; that remains open.
- **068:** `test-lab-physics.cjs` checks conservative energy drift and damped energy decrease. The renderer marks nonclosing pendulum trajectories as finite playback; this run did not independently inspect turning-point energy and script-free playback at the seam.
- **069:** The optics test checks reflection, Snell's law, critical incidence, total internal reflection and reversed media.
- **070:** The wave tests check independent partial sums and coefficients, staged gains, a closed harmonic loop, beat cancellation and open-loop reporting. They do not independently inspect the actual final exported still for both wave families.

No roadmap checkboxes were changed. No commit was made.
