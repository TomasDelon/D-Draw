# Geometry review build

This is a local review build. The prior package remains available. No reserved qualification briefs were opened for this work.

## Interaction

The [gesture audit](gesture-audit.md) ran again against the unpacked SDK. All 32 studies passed at 365 px light and 720 px dark after zoom. Four tests changed marker styling before manipulation. Selection now uses mathematical handles for these markers. Broad hit regions and crowded small labels still warrant review. The checks cover offline Chromium with simulated input.

The [visual audit](critical-views.md) describes the earlier build. Pendulum runs now stop at the final state and show no dot at zero energy. The wave's detailed view includes boundary information. Optics and harmonic explanations remain opt-in. A successful interaction check does not establish visual approval.

## Authoring and playback

- C1 supports targeted edits of a linked sphere and named planar points. Undo needs the immediate parent. Reusable planar definitions have isolated local names. Numerical assertions report sampled counterexamples. See [intent](../../sdk/skills/math-diagrams/references/intent.md) and [geometry](../../sdk/skills/math-diagrams/references/geometry.md).
- C2 covers independent camera and plane steps, two fixed rigid dissections, a cycloid and a line envelope. The animated camera uses discrete SVG frames. The live export is for manual manipulation. The proof pieces may overlap in transit. Arbitrary proof authoring and general symbolic verification remain open.
- C3 adds an optional linked sphere detail, independent wheel magnification, signed measurements and a default oblique view. Camera selection is a sphere-specific rule. Keyboard equivalence, publication presets and general layout checks remain open.
- C4 has a [compatibility ledger](parity-c.md). Preserve legacy access. Prioritize direct mathematical constructions with partial coverage and independently measure performance before freezing a candidate.
- C5 and D remain open. No qualification or adoption claim follows from the public examples.

## Reproduction

Run from the repository with the SDK's development dependencies and Chromium available. Use a fresh output directory.

```sh
(cd sdk && npm run test:geometry && npm run test:drawings && npm run build:studio && node test-studio.cjs)
d=output/geometry-check
mkdir -p "$d"
(cd sdk && npm pack --ignore-scripts --offline --pack-destination "../$d")
tar -xzf "$d"/*.tgz -C "$d"
for check in experiments navigation-catalog geometry-delivery camera-sequence semantic-handles orbit-direction navigation-targets navigation-browser experiment-motion gesture-audit
do
  node "checks/$check.cjs" "$d/package" "$d" || exit 1
done
node checks/scientific-parity.cjs
```

Studio passed 600 offline round trips. The new camera check compares visible paths at 15 playback times across two sequences and checks image playback. The six other studies reopened in all three modes. The magnifier test checks the outer view and height before and after local zoom, then checks keyboard motion and reset. The unpacked SDK rebuilt 32 dark interactive files and six additional static and animated files from the previous orbit build byte-for-byte.

The archive contains 40 sources, 216 SVGs and 17 GIFs. The camera GIF decoded to 156 frames. Four new proof and locus GIFs decoded to 144 frames each. For the 12 earlier experiments, the worst mean absolute channel difference across four sampled frames per GIF was 0.636 or less on a 0–255 scale. This comparison excludes the five new GIFs.

Local archive SHA-256 `82ccdc10e255c6990d170a8bb99b3b0fe0b658f32f0d11f1c7fd827bacd05399`.
