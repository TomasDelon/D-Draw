# Ð-Draw

Write a short drawing program and turn it into a static, interactive or animated SVG. Use Ð-Draw for geometry, graphs, automata, physics and 3D surfaces.

[Home](https://tomasdelon.github.io/D-Draw/) · [Quick start](https://tomasdelon.github.io/D-Draw/#quick-start) · [Language reference](https://tomasdelon.github.io/D-Draw/#reference) · [Playground](https://tomasdelon.github.io/D-Draw/#playground) · [Gallery](https://tomasdelon.github.io/D-Draw/#gallery) · [Latest drawings](https://tomasdelon.github.io/D-Draw/latest.html) · [Network atlas](https://tomasdelon.github.io/D-Draw/rs1/) · [Studio](https://tomasdelon.github.io/D-Draw/studio.html) · [Offline ZIP](https://tomasdelon.github.io/D-Draw/offline.zip) · [MIT license](LICENSE)

[Download RS1 sources](https://tomasdelon.github.io/D-Draw/rs1/sources.zip) · [Check file hashes](https://tomasdelon.github.io/D-Draw/SHA256SUMS) · [Versioned releases](https://github.com/TomasDelon/D-Draw/releases)

<a href="https://tomasdelon.github.io/D-Draw/#scene-lorenz"><img width="49%" src="docs/preview/lorenz.png" alt="Two nearby trajectories on the Lorenz attractor"></a>
<a href="https://tomasdelon.github.io/D-Draw/#scene-membrane"><img width="49%" src="docs/preview/membrane.png" alt="Oscillation modes of a circular membrane"></a>
<a href="https://tomasdelon.github.io/D-Draw/#scene-press"><img width="49%" src="docs/preview/press.gif" alt="Hydraulic press with coupled pistons"></a>
<a href="https://tomasdelon.github.io/D-Draw/#scene-salts"><img width="49%" src="docs/preview/salts.png" alt="Flame test with lithium chloride"></a>
<a href="https://tomasdelon.github.io/D-Draw/#scene-disk"><img width="49%" src="docs/preview/disk.png" alt="A hyperbolic triangle in the Poincaré disk"></a>
<a href="https://tomasdelon.github.io/D-Draw/#scene-caustic"><img width="49%" src="docs/preview/caustic.png" alt="Light reflected by a circular mirror"></a>

Choose a preview to open its drawing. Hover or focus a drawing and select `</>` to read its source in the same square. The button stays visible on touchscreens. Use the picture icon or Escape to return to the drawing. Select **Edit** to try an idea in place, or open the program in the Playground.

## Learn in the browser

Try the [moving triangle](https://tomasdelon.github.io/D-Draw/#quick-start). Drag C past the end of the base and watch H. Open the example in the Playground, change the starting position and press Ctrl+Enter or Cmd+Enter. Save the source as a `.dd` file or export an SVG. The compiler runs in a local browser worker. It never uploads your code.

The palette button controls the interface and the drawings. Choose Atlas, Cobalt, Iris or Ember and edit the nine colors in light or dark mode. [Palette-aware scenes](sdk/skills/math-diagrams/references/scenes.md) use `P=palette()` to reference colors such as `P.primary` while keeping authored material colors fixed. Save your changes to a file before reloading the page. Only the settings persist automatically.

Run `node gallery/full.cjs` after installing the SDK development dependencies. Open `output/gallery/D-Draw-Website.html` in English or `output/gallery/D-Draw-Web.html` in Spanish. Both self-contained files include the examples, the browser compiler and [Inter](https://github.com/rsms/inter) under the [SIL Open Font License](gallery/site/fonts/Inter-LICENSE.txt). The static site in `output/gallery/site/` fetches drawings as they enter the viewport.

Lead developer [Tomás Delon](https://github.com/TomasDelon).

## Formal languages

[Open the TL gallery](https://tomasdelon.github.io/D-Draw/tl.html) · [Browse 50 topics and 62 editable sources](docs/TL.md)

Try [two parses of one expression](https://tomasdelon.github.io/D-Draw/tl.html#tl-grammar-ambiguity).
Change the word to `n + n + n` to see why fixing operator precedence alone
does not determine associativity.

```text
graph()
rule(E,"E + E","E * E","n")
compareTrees("n + n * n",1,2)
```

Compile from a checkout with `node sdk/generate-cli.cjs draw sdk/examples/tl/grammar/ambiguity.dd trees.svg interactive`.
Use [the graph guide](sdk/skills/math-diagrams/references/graph.md#formal-language-transformations)
to inspect the intermediate program or apply a transformation to your own input.

## Development checkout

[Compiler changes, benchmarks and validation limits](docs/ACTA.md)

Build the [76 scientific studies](sdk/skills/math-diagrams/references/worlds.md) with `node gallery/full.cjs --worlds` and open `output/atelier/Worlds.html`. Try `node sdk/generate-cli.cjs start world-spiral-galaxy stars.dd` to edit an example.

[Make a lesson from two files](docs/ATELIER.md) · [Run a calculation and export CSV](sdk/skills/math-diagrams/references/programs.md) · [Create an offline handout](sdk/SHEETS.md)

Use the section menu to separate teaching diagrams from technical exercises. Try [constrained motion](sdk/skills/math-diagrams/references/simulation.md) or [tracing a program](sdk/skills/math-diagrams/references/execution.md).

The atlas includes 50 editable studies and a reversible experiment for each. Open the code panel to try the change or edit the source. Run `node gallery/full.cjs` to build the complete gallery. The versioned 1.3.1 package predates these additions. Use the linked Studio or the current checkout for recent programs.

### Latest drawings

Open `output/gallery/Novedades.html` or select **Latest** in the full atlas.
The workshop remains separate. Only newly introduced drawing IDs count.
To compile this subset alone run `node gallery/full.cjs --latest`.

For a new batch, run `node gallery/iteration.cjs BASE_COMMIT NAME` with
the pre-batch commit hash and a unique name, then rebuild the full atlas.
Each build writes both the current shortcut and `D-Draw-NAME.html`.
The manifest is tracked in `gallery/latest.json` so rebuilding the same
sources preserves the selection even without Git history.

## Try it in your browser

1. Download **D-Draw-Studio.html** above and open the saved file in your browser. It works offline. If your browser shows the HTML source, save the file first.
2. Choose a study or paste `torus(2,.7)` into the source editor.
3. Choose **Interactive** and drag the surface to rotate it.
4. Click **Save editable SVG**. Use **Open file** in Studio to edit it again.

Open interactive SVGs directly in a browser tab. An image embed such as `<img>` shows the poster and disables interaction.

## Install the command line

Install [Node.js](https://nodejs.org/) 24.24.0 to reproduce the current gallery byte for byte. The CLI accepts Node 20 or later. A different JavaScript engine can round a power differently and change a revision hash even if the image looks identical. Keep the original SVG and compiler version when exchanging revisions.

To install the versioned release, run these commands in a terminal.

```sh
npm install --global https://github.com/TomasDelon/D-Draw/releases/download/v1.3.1/d-draw-1.3.1.tgz
ddraw --version
ddraw draw "torus(2,.7)" donut.svg interactive
```

The first argument after `draw` accepts either inline source or a UTF-8 `.dd` file. For example, download [lorenz.dd](https://raw.githubusercontent.com/TomasDelon/D-Draw/main/sdk/examples/scenes/lorenz.dd) as `lorenz.dd`, then run the following command from its folder.

```sh
ddraw draw lorenz.dd lorenz.svg interactive
```

To compile a program from standard input, use `-` as the source. For example, run `cat lorenz.dd | ddraw draw - orbit.svg interactive`. The matching JSON file retains the editable program. Use `ddraw revision-share orbit.json orbit.svg editable.svg` to embed the source for Studio.

Quote paths with spaces, as in `ddraw draw "my drawings/lorenz.dd" orbit.svg interactive`. The output modes are `static`, `interactive` and `animated`.

Open `donut.svg` in your browser. Keep the adjacent `donut.json` revision file. Use a fresh filename for each export.

For an offline install, download the **.tgz** file from the release and run `npm install --global ./d-draw-1.3.1.tgz` in the download folder. The compiler has no runtime npm dependencies.

### Use the same compiler as the live gallery

The [offline ZIP](https://tomasdelon.github.io/D-Draw/offline.zip) includes the exact compiler build for the current drawings, including newer operations such as `links3`. Extract it and run these commands from the extracted directory. The local install keeps your global release unchanged.

```sh
npm install --offline --ignore-scripts --no-save ./d-draw-gallery.tgz
npx --no-install ddraw draw example.dd example.svg interactive
```

Save the source from a gallery card as `example.dd` before the second command. For reproducibility, keep the ZIP and its [SHA-256 checksum](https://tomasdelon.github.io/D-Draw/SHA256SUMS). This snapshot can share a version number with a release while containing later changes.

## Make your own drawing

Save this as `triangle.dd`. Drag point C and watch H follow the perpendicular from C to the base.

```text
A=(-3,-1).below
B=(3,-1).below
C=drag(-1,2,-2,2,1,3)
H=foot(C,A,B).below.secondary
polygon(A,B,C).fill
segment(C,H).secondary.dash
right(A,H,C).secondary
names(A,B,C,H)
```

```sh
ddraw draw triangle.dd triangle.svg interactive
ddraw draw triangle.dd print.svg static
ddraw source triangle.svg
```

For animation, start with a study that defines motion.

```sh
ddraw studies altitude > altitude.dd
ddraw draw altitude.dd motion.svg animated
```

Run `ddraw help` to explore topics or `ddraw help surfaces` for examples. The original `math-diagrams` command still works.

## Learn more

- [Studio walkthrough](STUDIO.md) and [drawing language](sdk/skills/math-diagrams/references/drawings.md)
- [3D equations](sdk/skills/math-diagrams/references/equations.md), [automata](sdk/skills/math-diagrams/references/graph.md) and [scenes](sdk/skills/math-diagrams/references/scenes.md)
- [JavaScript SDK](sdk/README.md), [AI authoring skill](sdk/skills/math-diagrams/SKILL.md) and [repository reference](REFERENCE.md)

## Run from source

From the repository root, try `node sdk/ddraw.cjs draw "torus(2,.7)" donut.svg interactive`. To build Studio and the installer, run the following commands.

```sh
npm ci --prefix sdk
npm run release:build
```

Find the HTML, installer and SHA-256 checksums in `output/release/v1.3.1/`. The build tests a temporary offline install and all three SVG modes. With Playwright Chromium installed, run `node checks/release-install.cjs` to check the downloaded editor and verify file hashes. Optional video and raster exports have [additional requirements](sdk/PORTABILITY.md).

## License

D Draw is available under the [MIT License](LICENSE). Bundled MathJax retains its [Apache 2.0 license](sdk/MathJax-LICENSE.txt). See the [third-party notices](sdk/THIRD-PARTY-NOTICES.md).
