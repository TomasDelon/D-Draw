# Where Rust helps D Draw

Keep the editable language, JavaScript orchestration and SVG output. Evaluate Rust behind a narrow numeric interface when a measured user interaction misses budget. Keep expensive raster lighting optional. [Sources and physical assumptions](ENGINE-SOURCES.md) identify exact revisions.

## One controlled comparison

We ran identical 128-cell shallow-water updates in Chromium 149 on Linux ARM64. Each batch advances 30,000 fixed steps of 1/240 s with sinusoidal forcing. Both implementations reuse Float64 buffers. Rust is called once per step through Wasm. Each fresh browser discarded one warm-up pair and alternated order over seven timed pairs. Timings include forcing and loop overhead. No drawing or startup is included.

| Session | JS median ms | Rust/Wasm median ms | Maximum final absolute state difference |
|---|---:|---:|---:|
| 1 | 43.0 | 19.1 | 0 |
| 2 | 42.9 | 19.2 | 0 |
| 3 | 42.9 | 19.0 | 0 |

At four steps per 60 Hz frame the estimated saving is **0.0032 ms**. The kernel alone is about 2.2 times faster. The browser drew the JS demonstration with a median and p95 interval of 16.7 ms in one 120-interval run. An earlier concurrent-build run reached 33.4 ms p95. Draw submission took roughly 0.5 ms per iteration in batches of 20, excluding deferred painting. These are headless measurements on a shared host, not a guarantee of display latency. The kernel adds 3,299 gzip bytes and an observed 1.3 ms instantiation in the first session.

The unforced fundamental mode measured 3.9021 s from the first zero crossing versus 3.9103 s predicted. Mean height drift stayed below 7e-18 m over ten seconds in three runs. Increasing drag from 0.42 to 3.5 per second reduced the two-second quadratic energy proxy from 0.110 to 0.015. This model cannot predict breaking waves, splashes or material viscosity. Short waves in the demo illustrate refraction qualitatively outside the long-wave regime.

The browser test dragged the tank, changed damping, applied an impulse and paused. It checked Snell's law on 25 sampled rays. A single frame was serialized as ordinary D Draw paths and a water fill. The SDK recovered the exact source and artifact. This snapshot omits canvas gradients and the hit-density floor, and contains no live solver. The HTML experiment runs directly in JS and Canvas.

## Different jobs, different timings

Five native runs per job, median wall time including startup and file writes. Release builds with a locked dependency graph. No GPU measurements.

| Job | ms |
|---|---:|
| Sculta solid, strict check, GLB, drawing SVG and PNG | 14.37 |
| Jolteon CPU realtime import and render of that GLB, 320 × 240 | 35.28 |
| Jolteon CPU realtime glass scene, 128 × 128 | 25.33 |
| Same scene, path tracing at four samples per pixel | 292.49 |

The GLB preserved the five visible holes. The preview does not certify material equivalence or units. A separate 320 × 320 glass render with eight samples still showed visible grain. A PNG alone cannot expose drag targets or math labels.

| Browser module | gzip bytes | First instantiate ms | First evaluation ms | Subsequent median ms |
|---|---:|---:|---:|---:|
| Sculta plate | 1,896,768 | 13.7 | 94.3 | 8.5 |
| Jolteon glass realtime | 403,771 | 4.0 | 106.3 | 50.7 |

First session, bytes already in memory, one fresh evaluation and three repeat evaluations per session. SVG, GLB and PNG exports added 20.5, 28.2 and 30.3 ms respectively for Sculta. Jolteon PNG added 3.8 ms. Jolteon ran permissively because a strict probe failed a repeated evaluation. Successful rendering does not imply a quality check passed. The ABI harness is short-lived and does not measure prolonged memory growth. Rust and Wasm do not by themselves remove main-thread stalls.

For context, 30 warm Node SDK static SVG calls measured 2.51 ms median for the frozen hydro-optical paths and 5.42 ms for the existing animated tank's poster. Different images and runtimes make these unsuitable for a speed ratio. With o200k_base the frozen geometry cost 3,576 tokens, versus 550 for the simpler original tank program, 103 for the Sculta plate and 237 for Jolteon's glass scene. These are source lengths, not agent costs. The original tank has no optical pass. The result argues against asking an agent to type sampled coordinates.

## Proposed experiment before adoption

1. Preserve named inputs and derive typed arrays of positions, velocities, normals and fluxes. Keep scene styling, math, pick targets and source recovery in D Draw. Expose field sampling, intersection and material operations that apply to other scenes. Avoid a special command for this tank.
2. Run the same normal and refraction code on a prism and a moving lens. Compare physical coordinates and retain selectable vector overlays. Test wall clipping, total internal reflection and conservation before presenting quantitative optics.
3. Test a two-dimensional grid at several resolutions with physical viscosity, a diffusion reference solution and a stability bound. Compare JS and Wasm in a worker including transfers. Adopt the alternative only if it improves end-to-end high-percentile interaction latency enough to justify delivery cost. Preserve deterministic static snapshots without downloads.
4. Evaluate optional GLB import for engineering assets and offline light baking. Require parity of units, object identity, projection, revision recovery and label alignment. Keep the existing default package independent of both external tools.

## Reproduction

The disposable local branch research/lighting-prototype at 00a67ef3983b758ac9db11448b1d6b5b1e13fbda contains the experiments and raw logs. From the repository root with the SDK's Playwright browser installed, place the pinned checkouts in output/engine/sculta and output/engine/jolteon. Use Rust 1.100.1 with the wasm32-unknown-unknown target and Node 24. Run in an empty experiment directory before generating results.

```sh
mkdir -p output/engine/prototype
git archive research/lighting-prototype:experiments/light-prototype | tar -x -C output/engine/prototype
cd output/engine
for name in sculta jolteon
do
  (cd "$name" && cargo build --release --locked -p "$name-cli" && cargo build --release --locked --target wasm32-unknown-unknown -p "$name-wasm")
done
rustc --target wasm32-unknown-unknown --crate-type cdylib -C opt-level=3 -C strip=symbols prototype/waves.rs -o wave.wasm
node prototype/native.cjs
node prototype/measure.cjs
node prototype/physics.cjs
node prototype/snapshot.cjs
node prototype/frames.cjs
```

Open Light.html locally. Water.dd and Water.svg contain the snapshot. No production runtime was changed.
