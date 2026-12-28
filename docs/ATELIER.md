# From one physical question to an editable handout

This guide uses the development checkout. The linked 1.3.1 release predates these commands. Run from the repository root with Node.js 20 or newer. After a local installation the short command is `ddraw`.

## Start with one change

```sh
node sdk/ddraw.cjs find "péndulo"
node sdk/ddraw.cjs start lab-double-pendulum earth.dd
node sdk/ddraw.cjs start lab-double-pendulum mars.dd --variant
node sdk/ddraw.cjs sheet gravity.html earth.dd mars.dd
node sdk/ddraw.cjs run earth.dd --time 2.4 a=2.1
node sdk/ddraw.cjs table earth.dd --samples 41 --csv > earth.csv
```

Move the dashed release point in each drawing. The blue and amber systems differ in their first angle by 0.005 radians. The comparison between the two files changes gravity. Both draw from the same recurrence used for the numerical query. Browser frame timing does not determine the integration step. See [the model assumptions](../sdk/examples/atelier/dynamics/README.md) before interpreting a late separation.

## Explain a machine from its own execution

```sh
node sdk/ddraw.cjs start lab-penultimate-letter states.dd --word bab
node sdk/ddraw.cjs start lab-branching-run prefixes.dd --word bab
node sdk/ddraw.cjs compare states.dd prefixes.dd
node sdk/ddraw.cjs table prefixes.dd --sweep j --csv
node sdk/ddraw.cjs sheet branches.html states.dd prefixes.dd
```

The state graph and the unrolled paths accept the same language. The first screen shows possible current states. The second shows which earlier guess survived. Choose each column and compare it with the table. The acceptance of the full word does not change just because the reader selects a prefix.

Try a contrast. Compare `lab-binary-parity` with `lab-binary-remainders`. The finite-state product search returns a shortest distinguishing word. It has a work bound. It does not decide equivalence for arbitrary pushdown, counter, tape or timed programs.

## Authoring standards

1. Decide what the reader will predict before drawing. Identify the two quantities or states they need to compare.
2. Keep the physical law or transition relation in a single source. Make a change to the input that would falsify a fixed trace. Test both outcomes and a boundary.
3. Draw a force at its point of application and a dimension between projected endpoints. Use MathJax for symbols and keep a continuous label anchor. Use a direct handle or a selectable configuration. Keep explanatory questions behind the code button.
4. Compose functions and assets from [the library](../sdk/examples/assets/) before proposing a new primitive. Check a second, unrelated use. For example, [weight on a tangent](../sdk/examples/atelier/mechanics/pendulum-forces.dd) and [components in a rotating basis](../sdk/examples/atelier/mathematics/orthogonal-split.dd) use the same perpendicular construction.
5. Put domain limits in the source. Use `expect` for a constant precondition, `observe` for measurable claims and `check` for sampled regressions. See [programs](../sdk/skills/math-diagrams/references/programs.md), [graph execution](../sdk/skills/math-diagrams/references/graph.md) and [handouts](../sdk/SHEETS.md).

## Rebuild and verify

```sh
node gallery/author-index.cjs --check
node sdk/scripts/studio-build.cjs
node gallery/full.cjs
node gallery/check-full.cjs
node gallery/check-editor.cjs output/gallery/D-Draw.html
node gallery/check-gestures.cjs output/gallery/D-Draw.html
node gallery/check-variations.cjs
node checks/atelier-sheet.cjs
node checks/atelier-delivery.cjs --browser
node checks/atelier-variants.cjs
node checks/atelier-dynamics.cjs
node checks/atelier-wire-orbit.cjs --browser
node sdk/test-package.cjs
```

Browser checks require the SDK development tools and Playwright engines. The generator produces Spanish `output/gallery/D-Draw.html`, English `output/gallery/D-Draw-Gallery.html` and a site directory. Use `--selection` or `--new` on the generator for a smaller proof. A change to a scene library requires regeneration with `node sdk/scripts/scene-library.mjs`.

The atlas keeps every prior entry accessible. Selection orders the studies editorially. In each new source panel the proposed experiment is one reversible edit. Applying a local change compiles in a worker. An error keeps the previous successful image and marks the draft. Save the source before closing the tab. No remote service or continuous recompilation is involved.
