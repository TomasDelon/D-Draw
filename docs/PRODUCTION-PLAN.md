# D Draw release plan

An illustration is a source program plus explicit render settings. An approved
reference is evidence, never a build input. Distinct filenames or colors do not
establish distinct teaching goals. Publication and aesthetic approval are
separate decisions.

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
- [ ] Extend the reference matrix to all approved mechanisms, optical studies,
  atom clouds, automata and analyses. Capture initial, boundary, reversal and
  reset poses at phone, tablet and desktop widths. Save side-by-side crops for
  every failure. Require an explicit rationale for antialiasing tolerances.
- [ ] Check shadows and lighting independently of geometry. Verify gradient
  coordinates, compositing order, nested masks and motion under transforms.
- [ ] Require direct manipulation with hidden pointer targets. Check keyboard
  focus, touch, pinch and background reset. Measure label jumps through a full
  cycle separately from temporary collisions while dragging.
- [ ] Check projected depth at intersections during movement and after release.
  Verify stable materials through a complete orbit without lowering resolution.

### 3. Compiler and authoring

- [ ] Consolidate the plain-text and TeX label paths. Support the same outlines
  in still, animated, interactive and editable exports. Test multi-line labels,
  baseline alignment, dynamic numbers, missing glyphs and bounded fallback.
- [ ] Replace the remaining fixed lessons listed in COMPILER-EXCEPTIONS.md with
  generic geometry, transformations and timelines. Keep old revision recovery.
- [ ] Unify named anchors, style inheritance, clipping and measurement units across
  scene, graph, model and schematic inputs. Transfer one force between a joint
  and a vector field. Transfer one measurement between a curve and a circuit.
- [ ] Record source ranges and actionable diagnostics for failed edits, malformed
  formulas, over-budget scenes and invalid domains. Verify fixes by recompiling.
- [ ] Add reusable assets only after two unrelated examples need the same missing
  capability. Document the smallest source, parameters, defaults and limits.
- [ ] Benchmark first-attempt authoring, one local edit and source recovery on
  unseen prompts. Measure tokens, corrections, compile time and mathematical
  correctness separately. Keep the evaluation prompts out of the compiler.

### 4. Scientific checks

- [ ] Mechanics and fluids. Check contact velocity, application points, energy
  dissipation, preserved volume, viscosity response and boundary conditions.
- [ ] Analysis and probability. Test open endpoints, removable holes, branch
  tracking, area and probability normalization against independent calculations.
- [ ] Automata and systems. Verify consumed symbols, epsilon closures, memory
  updates, timing and reject states. Distinguish traces from general execution.
- [ ] Chemistry and engineering. Check atom identity, charge and valence warnings,
  connected networks, constraints, equilibrium and units before visual scoring.
- [ ] Regrade the 69 original scientific studies in SCIENTIFIC-PARITY-150.md.
  Record missing results per study, including overlays and occlusion.

### 5. Release gates

- [ ] Profile cold and warm compilation, drag and orbit latency, memory after
  repeated gallery navigation and compressed delivery size. Compare on the same
  hardware and settings. Preserve visible detail under load.
- [x] Validate the install archive outside the checkout. Compile from a source
  file and stdin, export all three SVG formats, then recover and edit offline
  in Studio. The candidate check verifies the new parent ID and changed DFA
  decision after reopening each revision. This was exercised on Linux.
- [ ] Verify non-SVG formats with the optional conversion tools in isolation.
  Run `node scripts/build-release.cjs --candidate` and
  `node checks/release-install.cjs --candidate` for the isolated local package.
  Run `node sdk/test-stdin.cjs` for byte equivalence in the three SVG modes.
- [ ] Run browser and package checks on supported operating systems. Verify
  page deep links, source download, editor, responsive layout and offline use.
- [ ] Review license inventory, public files, rollback package, release notes
  and migration guidance. Record exact package hashes and test commands.
- [ ] Publish only an authorized release. Verify the live URL and a clean install
  of the published version before announcing availability.

## Rules for independent work

Keep the first failing example. Fix the smallest shared operation that explains
it. Recompile prior sources, compare the affected pictures and run a transfer
case before proceeding. A new picture gets an iteration ID. A repair keeps the
old ID and belongs in the revision report. Never substitute a similar study for
the requested one without stating the difference.
