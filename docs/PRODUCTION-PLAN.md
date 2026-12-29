# D Draw release plan

An illustration is a source program plus explicit render settings. An approved
reference is evidence, never a build input. Distinct filenames or colors do not
establish distinct teaching goals. Publication and aesthetic approval are
separate decisions.

See the [recovered-03 verification report](GALLERY-03.md) for the current gallery, checks and rollback instructions.

## Run order and evidence

Run from the root after installing the SDK development dependencies and browser.
A failed check reopens its step. Do not mark an entire group complete from one
example. Store browser evidence with the revision and the tested dimensions.

### 1. Inventory and source fidelity

- [x] Compile each published program in compiled mode. Verify the offline and
  hosted SVG payloads including US interval variants against fresh SDK results.
  Run `node gallery/full.cjs` then `node checks/atlas-integrity.cjs`.
- [x] Block gallery lookups, raw HTML and injected drawing code in the public
  build. Keep the handwritten prototypes separate from the public atlas.
- [x] Remove the gallery-only label painter. Compare the migrated interactive
  posters against a saved pre-migration gallery with
  `node checks/atlas-parity.cjs PATH_TO_PREVIOUS_HTML`.
- [x] Prevent the smaller study build from overwriting the full collection.
- [x] Link related variants from the source panel. Keep the previous iteration
  intact when only existing programs change.
- [x] Resolve the remaining shared-title groups in output/gallery/integrity.json
  by inspecting their two sources and poses. Name the distinction in the source
  panel. Keep a second card only for a different question, operation or edge case.
  Preserve old links through aliases if entries merge.
  Run `node gallery/check-variants.cjs` and `node gallery/check-full.cjs`.
  The first review grouped 26 views and retained all 758 source links.
- [x] Inventory archived studies outside the public index, including original
  HTML-only molecular polarization studies. Record the approval version, linked
  D Draw program, missing visual effects and interaction differences per source.
  [39 selected references](APPROVED-SOURCES.md) record candidates and gaps.
  This inventory does not imply visual equivalence.

### 2. Visual preservation

- [x] Compare fire, salts and four water studies against original raster frames
  using `node checks/scene-match.cjs`. Zero changed pixels at the tested poses.
- [x] Extend the reference matrix to all approved mechanisms, optical studies,
  atom clouds, automata and analyses. Capture initial, boundary, reversal and
  reset poses at phone, tablet and desktop widths. Save side-by-side crops for
  every failure. Require an explicit rationale for antialiasing tolerances.
  Run checks/approval-matrix.cjs and checks/approval-deltas.cjs. Forward-only
  animations advance twice and the static poster remains still. The reset
  check compares each implementation with itself. See GALLERY-03.md.
- [x] Check shadows and lighting independently of geometry. Verify gradient
  coordinates, compositing order, nested masks and motion under transforms.
- [x] Require direct manipulation with hidden pointer targets. Check keyboard
  focus, touch, pinch and background reset. Measure label jumps through a full
  cycle separately from temporary collisions while dragging.
- [x] Check projected depth at intersections during movement and after release.
  Verify stable materials through a complete orbit without lowering resolution.

### 3. Compiler and authoring

The [composition helper](COMPOSE-DD.md) provides the common authoring path
for snapshots. Run `node checks/source-composition.cjs` against the checkout
and the extracted package. Existing family renderers remain separate for
revision compatibility. Cross-program imports are sampled at authoring time.

- [x] Consolidate the plain-text and TeX label paths. Support the same outlines
  in still, animated, interactive and editable exports. Test multi-line labels,
  baseline alignment, dynamic numbers, missing glyphs and bounded fallback.
- [x] Replace the remaining fixed lessons listed in COMPILER-EXCEPTIONS.md with
  generic geometry, transformations and timelines. Keep old revision recovery.
- [x] Unify named anchors, style inheritance, clipping and measurement units across
  scene, graph, model and schematic inputs. Transfer one force between a joint
  and a vector field. Transfer one measurement between a curve and a circuit.
- [x] Record source ranges and actionable diagnostics for failed edits, malformed
  formulas, over-budget scenes and invalid domains. Verify fixes by recompiling.
  The current checks cover scene ordinals, nesting, unknown names, invalid
  TeX, iteration limits and domain errors. Rejected numeric patches report
  candidate ranges including repeated calls. Stale hashes require inspection
  of the current revision. Other edit operations may lack a numeric field.
- [x] Add reusable assets only after two unrelated examples need the same missing
  capability. Document the smallest source, parameters, defaults and limits.
  Run `node checks/asset-transfer.cjs` to check documentation and usage.
  No new library entries were needed in recovered-03. See the extraction
  rule and two reuse examples in COMPOSE-DD.md.
- [x] Benchmark first-attempt authoring, one local edit and source recovery on
  unseen prompts. Measure tokens, corrections, compile time and mathematical
  correctness separately. Keep the evaluation prompts out of the compiler.

### 4. Scientific checks

- [x] Mechanics and fluids. Check contact velocity, application points, energy
  dissipation, preserved volume, viscosity response and boundary conditions.
- [x] Analysis and probability. Test open endpoints, removable holes, branch
  tracking, area and probability normalization against independent calculations.
- [x] Automata and systems. Verify consumed symbols, epsilon closures, memory
  updates, timing and reject states. Distinguish traces from general execution.
- [x] Chemistry and engineering. Check atom identity, charge and valence warnings,
  connected networks, constraints, equilibrium and units before visual scoring.
- [x] Regrade the 69 original scientific studies in SCIENTIFIC-PARITY-150.md.
  Record missing results per study, including overlays and occlusion.

### 5. Release gates

- [x] Profile cold and warm compilation, drag and orbit latency, memory after
  repeated gallery navigation and compressed delivery size. Compare on the same
  hardware and settings. Preserve visible detail under load.
- [x] Validate the install archive outside the checkout. Compile from a source
  file and stdin, export all three SVG formats, then recover and edit offline
  in Studio. The candidate check verifies the new parent ID and changed DFA
  decision after reopening each revision. This was exercised on Linux.
- [x] Verify GIF and MP4 with FFmpeg in an isolated install.
  Run `node scripts/build-release.cjs --candidate` and
  `node checks/release-install.cjs --candidate` for the isolated local package.
  Run `node sdk/test-stdin.cjs` for byte equivalence in the three SVG modes.
- [x] Run browser and package checks on supported operating systems. Verify
  page deep links, source download, editor, responsive layout and offline use.
- [x] Review license inventory, public files, rollback package, release notes
  and migration guidance. Record exact package hashes and test commands.
- [x] Publish only an authorized release. Verify the live URL and a clean install
  of the published version before announcing availability.

## Rules for independent work

Keep the first failing example. Fix the smallest shared operation that explains
it. Recompile prior sources, compare the affected pictures and run a transfer
case before proceeding. A new picture gets an iteration ID. A repair keeps the
old ID and belongs in the revision report. Never substitute a similar study for
the requested one without stating the difference.

## Gallery deployment — recovered-02

This deployment updates the public gallery and Studio independently of the
versioned npm and GitHub release artifacts. Do not overwrite an existing
release with a development candidate bearing the same package version.

1. With the local SDK dependencies and browsers installed, run the SDK checks
   in `.github/workflows/math-diagrams-sdk.yml`. Run `node gallery/full.cjs`,
   `node checks/atlas-integrity.cjs`, `node gallery/check-full.cjs`,
   `node checks/atlas-editor.cjs`, `node checks/latest.cjs` and
   `node checks/atlas-speed.cjs` from the repository root.
2. Run `node gallery/rs1/build.cjs`, `node gallery/rs1/export.cjs`,
   `python3 gallery/rs1/archive.py` and `node gallery/rs1/verify.cjs`.
3. Build and verify the isolated candidate as above. With FFmpeg available,
   run `sh checks/release-video.sh output/candidate/v1.3.1/d-draw-1.3.1.tgz`.
   It extracts the tarball to a temporary directory, compiles a two-second
   animation, then decodes all 24 frames in each format.
4. Commit the tested sources. Run `git fetch origin gh-pages`, then
   `python3 scripts/stage-pages.py`. Pass the printed directory to
   `sh scripts/pages-tree.sh DIRECTORY` on Linux. The script verifies the
   manifest and prints a commit ID without pushing or changing the checkout.
   It retains the previous index's hashed assets for readers with cached pages.
5. Inspect `git diff --stat origin/gh-pages COMMIT`. Push the authorized commit
   to gh-pages without force. Match the Pages build ID and compare the live
   index, latest gallery, Studio, RS1 and ZIPs to the local SHA256SUMS.
   For a rollback, restore the previous Pages tree as a new commit on top
   of the deployed commit. Keep the failed deployment available for diagnosis.

### Recorded scope

- Both localizations and the hosted gallery matched 778 programs and 782
  compiled payloads. Four alternative interval forms share their source
  drawing's identity. No duplicate artwork or titles were found.
- The 18 additions round-trip in three SVG formats. Run
  `node checks/recovered-02.cjs` for the mathematical probes and
  `node checks/response-orbit.cjs` for the five spatial structures.
  The four [response fields](../gallery/polarization/README.md) are reduced
  approximations. The [archive inventory](APPROVED-SOURCES.md) identifies
  the remaining visual comparisons.
- `node checks/scientific-parity.cjs` reproduced the
  [69-row ledger](SCIENTIFIC-PARITY-150.md) and three pinned revisions.
  `node checks/scene-match.cjs` matched 64 reference poses exactly.
  `node checks/label-motion.cjs` sampled 129 live and 1,544 playback poses.
- On the Linux test host the first visible SVG appeared at 423 ms in the
  simulated local gallery at 1440 × 940. The peak was six mounted frames.
  This measures one local run and excludes real Internet latency.
- Extract the offline ZIP and install its local tarball using the README.
  Run `node checks/offline-gallery.cjs EXTRACTED_DIRECTORY` from the repository
  root. The installed package reproduced all 782 SVGs byte for byte. The
  tarball has no runtime npm dependencies. GIF and MP4 require additional
  tools and are outside the standalone SVG guarantee.

### Runtime reproducibility

The published gallery, installed-package comparison and Linux byte-equivalence
job use Node 24.24.0. With Node 22.23.5 the scale in spiral-path at index 3
evaluates to 1.2250430000000003. Chromium 149 and Node 24.24.0 give 1.225043.
The rendered positions look alike but the serialized coordinates have different
hashes. The strict comparison stays enabled. Windows and macOS continue to
exercise the CLI, core and browser composition with Node 22. Cross-runtime
byte identity on other versions is not guaranteed.
