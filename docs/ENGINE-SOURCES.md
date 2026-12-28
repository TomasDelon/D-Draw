# Engine investigation · 28 December 2026

## What we can borrow

[Sculta 0.6.0](https://github.com/wrong-nebula/sculta/tree/933d7e1ba93dbe2df89582625d0ab3ccf46fffb8) is the closest match to the description of AI-assisted solid modeling. Identity is uncertain. Its [author guide](https://github.com/wrong-nebula/sculta/blob/933d7e1ba93dbe2df89582625d0ab3ccf46fffb8/skills/sculta/SKILL.md) and CLI demonstrate a useful feedback loop. Give objects names, compose transformations, repeat operations at specified positions, then return measurable properties with the picture. The perforated plate trial returned dimensions, a volume, a watertightness check and a genus of five for five through holes. Those measurements let an agent reject the wrong solid even when a thumbnail looks plausible.

[Jolteon 0.1.0](https://github.com/wrong-nebula/jolteon/tree/69f0825a118a519257e09b38261cd80d39f4ec34) separates scene description, lights, camera and material response. Its [Wasm entry points](https://github.com/wrong-nebula/jolteon/blob/69f0825a118a519257e09b38261cd80d39f4ec34/crates/jolteon-wasm/src/lib.rs) expose sessions and raster export. Retain the scene, change one property and measure its effect. In a teaching diagram the normal, ray direction and intersection must remain inspectable even when an optional beauty pass adds highlights or shadows.

Both pinned checkouts contain MIT license files ([Sculta](https://github.com/wrong-nebula/sculta/blob/933d7e1ba93dbe2df89582625d0ab3ccf46fffb8/LICENSE), [Jolteon](https://github.com/wrong-nebula/jolteon/blob/69f0825a118a519257e09b38261cd80d39f4ec34/LICENSE)). The [older Sculta tag](https://github.com/wrong-nebula/sculta/blob/v0.5.1/LICENSE) differs. Pin exact revisions and review dependencies and notices before redistribution. Neither tool is bundled with D Draw. Upstream comparisons with Blender use different models, workloads or hardware. We did not reproduce a Blender speed ratio.

## Physical references

The [shallow water equations](https://www.clawpack.org/riemann_book/html/Shallow_water.html) give characteristic speeds u ± √(gH). The trial linearizes about rest, uses one horizontal dimension, adds uniform tank acceleration and phenomenological drag, and enforces zero wall flux. The mean elevation should stay constant. The fundamental closed-tank period is 2L/√(gH).

[Specular transmission](https://www.pbr-book.org/4ed/Reflection_Models/Specular_Reflection_and_Transmission) provides the refraction relation. The test assumes a flat incoming wavefront in air and a water index of 1.333. The normal comes from neighboring surface samples. Floor brightness is a smoothed hit histogram with artistic contrast. It omits reflection, absorption, multiple scattering, dispersion and wave interference. The section exaggerates vertical distances by 3.025 for legibility. Read angles in model space only. Use equal scales before teaching angle measurement.

See [the measurements and decision](ENGINE-TRIAL.md).
