# Milestone B review update

The acceptance criterion is a camera that can be used without editing the model, plus predictable behavior when the user grabs geometry. Baseline 4cb9a20. Local review remains open.

## Decisions

1. Give interactive experiments and 3D drawings a shared SVG camera. Wheel zoom preserves the location under the cursor. Alt-drag, middle-drag and two-finger gestures move the viewport. Orbit stays in the renderer that owns the 3D projection. A plane or a point takes priority over background orbit. Shift-drag overrides that selection where it can be ambiguous.
2. Keep the existing planar editor's zoom and undo model. It was listening on an inner SVG with blank areas that sent wheel events to its parent. A transparent first rectangle now catches those events. A separate regression uses a real mouse wheel over empty space.
3. Allow the tip of a vector sum to select a nearby phase using the forward model. This is a bounded local search. At crossings or with high frequencies the waveform is the more precise time control. No global inverse is implied.
4. Keep source authoring separate from view state. A gesture changes live mathematical state or camera state. Saving the changed authoring source still requires an explicit source edit.

The [language research](interaction-language.md) gives the next experiment. Before introducing syntax, record which argument each handle writes, which quantities stay fixed, and what happens at singularities. Test that an unchanged drag keeps the original state and that an accepted drag projects back to the requested geometry within tolerance. The same apparent circle can refer to either hemisphere. A radius alone cannot recover that missing sign. The compact and named forms should share that rule. A general constraint solver and a new grammar are deferred pending evidence from user trials.

## Reproduction

Run from the root with Playwright available in the SDK. Build Studio with `node sdk/scripts/studio-build.cjs`. Set `D=output/interaction` and `P=$D/consumer/package` after extracting the SDK there. Preserve the previous B output separately.

```sh
node checks/experiment-edits.cjs "$P" "$D"
node checks/experiment-pages.cjs "$P" "$D"
node checks/experiments.cjs "$P" "$D"
node checks/navigation-catalog.cjs "$P" "$D"
node checks/navigation-targets.cjs "$P"
node checks/navigation-browser.cjs "$P"
node checks/experiment-motion.cjs "$P"
```

The catalog check exercises both themes for all 32 B figures, isolates neighboring inline SVGs and opens 12 prior manifests in Studio. The target checks cover the signed sphere inverse after pan and zoom, point movement on a helix and saddle, phasor manipulation, touch pinch and release, and disabled zoom. The camera check uses 365 and 720 pixel widths. The older spatial scene check exercises 69 original studies. The editor suite covers 600 portable round trips. The 64 stills, 64 autonomous animations and 12 reused GIFs match the prior B files byte for byte.

## Limits

Browser evidence is from offline Chromium. Touch input was simulated. The catalog check verifies zoom and reset, not every possible manipulation. The new experiments still have family-specific hit tests. In particular the local point picker depends on the rendered point marker. Replace that dependency with a declared handle when testing the language proposal. The older linked surface adapter relies on the bundled preset factory and should be retested after any regeneration. No participant study or formal optimality claim is included.
