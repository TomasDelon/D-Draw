# Geometry B · Mathematical experiments

Tomás approved A at 1d09cfe. B covers issues 07–10 and 22–32. This is a local review candidate. The [six briefs](challenges.md) and [research](research-b.md) supply the reference cases. No sealed qualification input was used.

## Product choices

Keep a compact expression for one experiment. Continue to support named geometry from A and the older authoring forms. The new `fn` spelling leaves existing `plot(sin,...)` drawings untouched. Use one profile for stroke scale, separate mathematical observations from presentation, and request symbols or details explicitly. The installed skill links to [the short guide](../../sdk/skills/math-diagrams/references/analysis.md). An agent needs only the drawing expression, options and edit. The SDK, CLI and Studio use the same local family dispatch.

The default pages contain the graphics themselves. Drag data in the figure. Space plays and pauses, Home resets and G cycles local geometry guides. The [inverse prototype](issues/27-linear.md) led to preserving the last input at rank loss. Static posters use the initial state except the staged Fourier sum, which shows the complete construction at phase .8. Sampling at phase zero still returns the fundamental.

## Evidence by subject

| Issues | Result | Reproduction |
|---|---|---|
| 07, 09 | Shared stroke scale, one-curve color override, old syntax, two themes, sampled holes, poles, restricted domains, derivatives and local Taylor coefficients | [SDK tests](../../sdk/test-lab.cjs) |
| 08 | Fractions and subscripts attached to a point, segment or rim. Motion measured over slide, tangency and full rotation | [Evidence and limitations](labels-b.md), [Studio parity](../../checks/experiment-symbols.cjs) |
| 22–24 | Lens, signed region and annulus. Circle, saddle, Cassini components and bounded sphere, torus and quartic sections. The two grids use 31 and 63 cells per axis | [Level checks](../../sdk/test-lab-level.cjs) |
| 25–26 | Frenet frame and osculating circle, movable surface point, normal, level and directional section. The saddle at (1,1) has gradient (1,−1). The 45° slope is zero. Rank loss and one-sided domains are explicit | [Local geometry](../../sdk/skills/math-diagrams/references/lab-local.md) |
| 10, 27–28 | Determinant sign, basis drag, rank loss, eigenlines, square preimages and branch continuation. Linear panels use equal scale. Complex square panels preserve equal axis units within each pane and use different magnifications to fit the mapped grid | [Map checks](../../sdk/test-lab-map.cjs) |
| 10, 29–32 | Oscillator and saddle flows, conservative and damped pendulums, critical refraction and reversed media, staged Fourier sum and beats. The small-angle length test gave a period ratio of 1.999997. Halving the integration step reduced the measured conservative drift to 1.43 × 10⁻⁶ J/kg | [Physics measurements](../../sdk/skills/math-diagrams/references/lab-physics.md) |

## Independent reviews

The review range was 1d09cfe...338164e. All seven distinct failures were reproduced before correction. [Regression tests](../../checks/experiment-limits.cjs) pass.

**Specification** — Six findings. The most serious crossed a singularity during integration. Divisor checks now inspect factored products and positive powers. That also separates an off-grid removable hole in plots and region fills. An extremum probe flags a missed sub-cell circle, and a verified isolated contact draws a point in both views. An open complex continuation holds its last sheet. A staged Fourier still shows all terms.

**Standards** — Two findings. Historical custom stroke scales prevented strict recovery. The existing historical layout path now skips the new wrapper. Six archived manifests verify identity. The other finding duplicated the missed sub-cell circle above. One judgment call remains. The standalone arithmetic parser tracks denominator factors and accepts three variables while the older spatial parser preserves existing programs. Shared parser changes need compatibility tests before consolidation.

During integration the browser intercepted Shift-drag for native document panning. Canceling the default pointer action restored orbit at both test widths. The archived experiments were generated after this correction.

## Local verification

From the repository root with the workspace Node, browser and FFmpeg environment active, use an extracted archive directory for SDK below or use the checkout.

```sh
SDK=sdk
node sdk/scripts/studio-build.cjs
node checks/experiment-limits.cjs
node checks/geometry-compatibility.cjs
node checks/experiment-symbols.cjs
node checks/experiments.cjs "$SDK"
node checks/experiment-motion.cjs "$SDK"
node checks/experiment-edits.cjs "$SDK"
node checks/experiment-gif.cjs "$SDK"
node checks/experiment-frames.cjs "$SDK"
node checks/experiment-pages.cjs "$SDK"
(cd sdk && npm test && npm run test:drawings && npm run test:infrastructure && node test-package.cjs && node test-smart-labels-browser.cjs && node test-studio.cjs && node test-studio-playback.cjs)
```

- The unpacked SDK exported 30 new sources and two prior sections, each as three SVG modes in both themes. All 192 parsed as XML and recovered in the SDK. Studio reopened all 96 dark versions. Both themes passed offline Chromium playback checks. The new animated studies used 24 fps. The two A sections retain their analytic timelines.
- Thirteen studies passed direct drag, pause and reset at 365 and 720 pixels. The saddle additionally passed Shift-drag and guide selection. The open square-root continuation held its final sheet at seven seconds.
- All six edits retained their parent and reproduced the corresponding independently compiled variation. These are explicit source replacements, not a blind AI authoring trial.
- Twelve 720-pixel GIFs each decoded to 144 frames. The worst mean absolute RGB channel error among 48 checked frames was 0.63503 out of 255 at frame 72 of the saddle. The reference was independently rasterized from the sampled SVG using librsvg. This checks GIF encoding against the same underlying model. It does not prove pixel equality in every browser.
- Local candidate archive SHA-256 `cd6fb40613497daacca54b4f60dc183967ecb7345ac080fb1063739986881bbe`. Npm archive SHA-256 `7699252c9a16e0453f648bbca4a5687233b8d6b40dbd15b3c55ee3a1006b256a`.

## Remaining limits

Finite sampling cannot certify arbitrary tiny features, singularities or rapidly oscillating expressions. Numerical warnings and unresolved cells remain part of the observations. The implicit surface is a sampled wireframe with horizontal cuts. Crowding and extreme zoom can still defeat label clearance. The supplied animation rate can fall for much larger expressions under the portable size budget. Open continuations require SVG to hold the last state. GIF playback loops. Final independent AI qualification and broader browser and print checks remain ahead.
