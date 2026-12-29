# Gallery iteration recovered-03

The deployment uses source commit `78d8ee12a0a5d081f31421870c0273b2a74c5433`.
The [latest page](https://tomasdelon.github.io/D-Draw/latest.html) has 14 new
source IDs. [The atlas](https://tomasdelon.github.io/D-Draw/) retains the 778
previous IDs. Existing links still work. Related views appear in the source
panel. No new syntax or package version is required to open old revisions.

## What changed

- In analysis, a single tolerance now works at both ends of the square-root
  domain. The corner example compares the change with the input distance.
  The quadratic secant remains defined at coincident inputs.
- The flight diagram distinguishes tangent velocity from downward gravity.
  The crank drives a slider with a fixed rod length. Harmonic phase and
  the two normal modes use the same clock as their time plots.
- In optics, the lens distinguishes a real image, a virtual image and an
  object at the focus. The interference profile and the bands use the
  same path difference. The bands approximate the continuous field.
- In geometry, the new programs show two angles on the same arc, a shear
  with fixed altitude, complex squaring, a cube cut and both straight
  generators through a point on a saddle. Orbit and construction controls
  work independently.
- Repairs keep the original IDs for sequence convergence, punctured limit,
  pointwise continuity, normal mass, binomial mean, the four-bar linkage,
  ellipse distances, methane and the four molecular polarization studies.
  The portable mist prioritizes legibility of bonds and atom identity over
  volumetric occlusion. See the [rendering note](../gallery/polarization/README.md).

The compiler now identifies unclosed scene blocks, bad TeX commands, invalid
control ranges and excessive repetition in the original source. See
[diagnostic locations](../sdk/DRAWING-GRAMMAR.md#scene-locations). Valid
sources retain their existing syntax.

## Reproduce the checks

Use Node 24.24.0 and the SDK development tools. See the
[deployment procedure](PRODUCTION-PLAN.md#gallery-deployment--recovered-02).
Run the following checks from the repository root.

| Command under node | Evidence |
| --- | --- |
| checks/atlas-integrity.cjs | 792 programs, 797 distinct SVG payloads including five alternative interval conventions |
| checks/latest.cjs | All 14 new programs and their source panels on both entry points |
| checks/recovered-03.cjs | 42 recovered revisions and numerical checks including limits, ray signs, velocities and cube section vertices |
| checks/recovered-gestures.cjs | 17 drag and Home checks at each of 365, 720 and 1024 px plus independent camera motion in both spatial studies |
| checks/response-orbit.cjs | Orbit, atom colors and field reversal at 375 and 820 px |
| checks/lighting-regression.cjs | 32 pixel probes of gradients, two nested masks, overpainting and a moving shadow. Interior color tolerance is two 8-bit levels for rounding and dithering. Alpha must match exactly. |
| checks/scene-match.cjs | 64 exact reference frames for six flame and water studies |
| checks/viewport-audit.cjs | Pinch, keyboard, bounded zoom, double click, unchanged detail during manipulation |
| checks/label-motion.cjs | 129 live and 1,544 playback poses plus 32 static ink checks |
| checks/depth-pixels.cjs | 64 independent depth samples |
| checks/connected-visual.cjs | 121 offline frames and 242 layout checks |

The optional `node checks/approval-matrix.cjs path/to/Approved.html` compares
the pinned local archive with the compiled atlas. It writes four paired
screens per reference and size to `output/gallery/comparison-final`.
Run `node checks/approval-deltas.cjs` next. All 468 paired captures at 365,
720 and 1024 px completed without page errors. In each implementation the 38
moving studies changed on both steps. The emission poster stayed fixed.
All 117 pairs returned to their own initial pixels after reload. The check
parks the mouse outside the controls before loading to avoid transient hover
effects. It allows zero RGB differences on reload because the same browser
and rendering settings are used. The screenshots are retained for diagnosis.

Pointer and keyboard tests travel toward one limit and back. Forward-only
playback uses two successive groups of 60 callbacks instead. This measures
a visible response. It cannot certify identical physical parameters,
matching silhouettes or aesthetic approval between implementations.

## Scientific checks

The SDK cases below run with `node sdk/test-NAME.cjs`. They verify the
specified models and sampled cases. Their scope excludes general physical
validation and chemical inference.

- **Mechanics and fluids** — mechanics checks contact speed and moments,
  simulation checks decay of spring energy, physical checks conserved volume,
  separation by a wall and greater damping with viscosity. The independent
  `checks/worlds.cjs` check verifies wall speed and inverse viscosity scaling.
- **Analysis and probability** — lab-level, lab-map and lab-physics exercise
  gaps, areas, branches and singularities. The recovered-02 and recovered-03
  checks exercise strict bands, probability sums and coincident endpoints.
- **Automata** — graph-execution, graph-guarded, graph-trace and automata exercise closures,
  transitions, clocks, counters, rejection and stack updates. A displayed
  example trace is evidence for its input word only.
- **Engineering and chemistry** — connected, networks, mechanics,
  model-constraints, molecule and molecular-geometry test signed currents,
  loads, equilibrium, invalid systems, atom identity and valence warnings.
  The acta suite exercises dimensional arithmetic and invalid conversions. Universal dimensional type
  checking is outside this build.

The installed package also passed `checks/asset-transfer.cjs`. All 32 entries
have descriptions, usage guidance and at least two consumers when RS1 and
the isolated experiments are included. For example, the spoon geometry
locates a lever arm, the phasors multiply two rotations and the SI library
converts resistance and voltage to current. No new asset was needed.

## Authoring

The frozen [original trial](AUTHOR-TRIAL.md) used six unseen briefs per
author with no feedback. A replay against the isolated gallery package
passed all 24 originals and edits, including source recovery. Both authors
completed eight interactive tasks. This is a repeatability check, not a
second independent sample.

Set DDRAW_SDK to the absolute installed math-diagrams-single directory and
make the optional js-tiktoken measurement dependency available on NODE_PATH.

```sh
node checks/transfer-grade.cjs checks/author-results/transfer.json output/gallery/terra
node checks/transfer-grade.cjs checks/author-results/luna.json output/gallery/luna
node checks/transfer-cost.cjs
```

With o200k_base, the six initial programs took 200 source tokens for Terra
and 206 for Luna. The six full replacements took 200 and 206 respectively.
These counts exclude model reasoning, guides and tool traffic. Across 24
inputs the median of five revision creation times per input ranged from
0.66 to 8.61 ms on the shared Linux host.

## Performance

`node checks/gallery-profile.cjs output/gallery/site PREVIOUS_SITE_DIRECTORY`
runs 24 rounds of four searches in Chromium. It measures the Linux process
tree's proportional set size (PSS), including browser caches. Collection is
forced only in this test, before the first round and after the idle reading.

| One local run | Previous | Current |
| --- | ---: | ---: |
| Gzipped index bytes | 234298 | 241839 |
| First visible SVG in ms | 385 | 414 |
| Mounted frames after each round | 6 | 6 |
| Idle PSS in MiB | 551 | 601 |
| PSS after collection in MiB | 294 | 293 |
| Documents after collection | 7 | 7 |
| JavaScript heap after collection in MiB | 8.04 | 8.10 |

The first lens build took 169.42 ms including initialization. Its median
over ten replays was 3.96 ms. With the compiler already loaded, the cube
took 8.10 ms on first use and 3.93 ms on replay. The most expensive repeat
was the interference field at 61.87 ms. These are compiler measurements,
separate from the cost of interacting with already compiled drawings.

Memory increases during repeated navigation. The current heap started at
6.63 MiB. The result bounds this experiment only. A second local run with
`checks/atlas-speed.cjs` measured first display at 398 ms and a scrolling
frame interval p95 of 54 ms. These timings do not establish smooth scrolling
on every device. In `checks/orbit-detail.cjs`, 60 updates of the dense depth
case preserved the prior paths with a p95 callback cost of 11 ms compared
with 11.9 ms previously. Callback times exclude presentation latency.
The mixed-material drag probes in `checks/mixed-orbit.cjs` measured dispatch
p95 of 33.8 ms at 365 px and 32.4 ms at 800 px. `checks/mesh-orbit.cjs`
retained 6,145 curve points and 16 faces throughout the gesture, release
and 24 camera positions. `sdk/test-orbit.cjs` checks material identity at
45-degree increments through a full revolution.

## Distribution and rollback

Use the [offline package](https://tomasdelon.github.io/D-Draw/offline.zip)
for the exact compiler. The previously versioned release stays intact.
The public manifest includes only the gallery, Studio, RS1, the offline
archive, compiler and compiled payloads. The ZIP includes the MIT license,
third-party notices and the MathJax license. Rebuilding the ZIP can change
timestamps. The hashes below identify this particular deployment.

- Offline ZIP SHA-256 `c914289feafd2b60c6550d45f7a07cc629db8017651b9e6687cd8942396fc4a2`
- Bundled tarball SHA-256 `9aed08a589d70a588f8795a3c8d417d14d644dc7fd16684929469265d3c5be2f`

The clean installation reproduced all 797 payloads byte for byte. The CLI
accepted both files and piped input. Studio preserved ancestry through edits
in three SVG modes. FFmpeg decoded 24 frames each in the GIF and MP4 probes.

After deployment use `sh scripts/check-pages.sh STAGE_DIRECTORY PAGES_COMMIT`.
It checks every manifest entry in both the staging directory and an archive
of the Pages commit. Allow temporary space for the tar file and its extracted
contents. It then compares the remote manifest, HTML, archives, compiler and new drawing
payloads byte for byte. If the deployment must be withdrawn, restore the
verified previous Pages tree at `66b22894396592d79f9c44caa8b6a83b689bd35c`
in a new commit on top of gh-pages, retaining the current hashed assets for
cached pages. Never rewrite public history.

## Public verification

[CI for the deployed compiler](https://github.com/TomasDelon/D-Draw/actions/runs/52534359708)
passed on Linux, Windows and macOS Intel. The Linux job ran the full compiler
and packaging checks. The other jobs ran the portability subset. The
[Pages build](https://github.com/TomasDelon/D-Draw/commit/0154277676b7ed54dfa3f49d1a8227e4743d9545)
retains the previous index's hashed assets. All 805 files in the release
manifest matched their committed contents. Removing or altering a drawing in
a temporary test repository caused the check to fail before any HTTP request.
All 38 live file comparisons
passed. A fresh download of the public ZIP reproduced all 797 payloads
after an isolated offline installation. The public browser test exercised
deep links, search, responsive layout and source download.

Run `STUDIO_BROWSER=firefox node checks/latest.cjs` and repeat with
`chromium` and `webkit`. The two local entry points showed all 14 programs
and their source panels in all three engines. WebKit under Linux rejects
file navigation in Playwright offline mode, so the test intercepts and
fails any attempted HTTP or HTTPS request instead.
