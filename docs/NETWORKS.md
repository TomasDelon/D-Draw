# Connected scientific drawings

Open Networks.html offline. Select a figure title to inspect its editable source and looping SVG. Each example also has a standalone interactive SVG, a static version and an animated version. Open the interactive file directly to use its controls.

## What to try

- In Parity, click a state or press the arrow keys to advance through the word. Space plays or pauses and Home resets. The accepting state has a double circle. The word 10110 contains three ones and ends in O.
- Route follows A, C, B, D at cost 4. In the source, lower the direct A to B weight from 4 to 1 and the best route changes to A, B, D.
- In Forces, drag the marked point. The diagonal is the vector sum. The two dashed segments close the parallelogram.
- In Divider, change the lower resistor from 2000 to 1000 ohms. The probe should change from 6 V to 4.5 V.
- In Truss and Bridge, click a bar to highlight it. In Truss the loads and supports give two compressive forces of magnitude 5 and tension of 3 in the base.
- Ring shows pyridine in skeletal notation. Carbonyl shows formaldehyde with explicit hydrogens. Click a bond to highlight it.

The step animations on molecules, circuits and trusses follow the authored connections. They illustrate structure. The physics model uses a continuously adjustable parameter.

## Design choices

The existing graph layout now accepts walks. Automata consume symbols and routes use nonnegative edge weights. Both reuse the same step playback. The other drawings share named sites, equal-scale projection and connection selection. Molecules retain bond order. Circuits and trusses construct separate systems of linear equations using the existing matrix operations. The force resultant works with existing model geometry and motion.

The scope is educational. Molecules require authored connectivity. Circuits support one ideal source, wires and resistors. Trusses assume determinate, planar pin-jointed structures. The solvers do not verify real-world safety. The [authoring guide](../sdk/skills/math-diagrams/references/networks.md) describes the limits and the available observations.

## Verification

Run the following from the project root with the development dependencies installed.

```sh
node sdk/test-networks.cjs
node sdk/test-topic-help.cjs
node checks/scientific-parity.cjs
node checks/networks.cjs
STUDIO_BROWSER=firefox node checks/networks.cjs
STUDIO_BROWSER=webkit node checks/networks.cjs
```

The browser runner accepts DDRAW_SDK as an absolute path to the unpacked SDK. It recovers and rebuilds all 24 revisions, compares two animation frames, tests zoom and double-click fit, then exercises stepping, selection or dragging as applicable. Chromium and Firefox load local SVG files. WebKit uses the same content as a data URL because offline file navigation failed in this environment. These are dark-theme samples. The checks do not certify every possible layout, physical model or animation frame.
