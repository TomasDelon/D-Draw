# D Draw SDK 1.3.1

Compile a short drawing program into a standalone SVG with Node.js 20 or later.

```sh
npm install --global https://github.com/TomasDelon/D-Draw/releases/download/v1.3.1/d-draw-1.3.1.tgz
ddraw draw "torus(2,.7)" donut.svg interactive
```

Open `donut.svg` directly in a browser and drag to rotate. Run `ddraw help` for more examples. The examples below use the equivalent source checkout command from the SDK directory.


Start with [spatial equations](skills/math-diagrams/references/equations.md). Try `torus(2,.7).u(0).v(0)` or `surface(sin(x)*cos(y),-pi,pi)`.

Open `output/studio/gallery.html` after building Studio to browse the [mathematical gallery](skills/math-diagrams/references/gallery.md) offline.

Try `cut(sphere(5),plane(2,1,2,9)).linked.inverse` in Studio for an [inclined section with a directly editable rim](skills/math-diagrams/references/linked-sections.md).

**D Draw Studio** supports [compact scientific drawings](skills/math-diagrams/references/drawings.md), [spatial constructions](skills/math-diagrams/references/space.md) and [ten horizontal sections](skills/math-diagrams/references/sections.md). From the repository's SDK directory run `npm run build:studio`, then open `output/studio/index.html` locally. The single HTML file includes the compiler and 297 studies. No server is needed. Use [graphs](skills/math-diagrams/references/graph.md) for automata and connectivity, [data](skills/math-diagrams/references/data.md) for measurements and [spatial figures](skills/math-diagrams/references/space.md) for moving projections. The CLI defaults to static output for graphs, data and panel comparisons. Try `node generate-cli.cjs studies --best "moving section"` for one complete source and its recommended mode.

```sh
node generate-cli.cjs studies altitude > demo.dd
node generate-cli.cjs draw demo.dd example.svg interactive
node generate-cli.cjs edit example.svg loop.svg mode animated
node generate-cli.cjs source loop.svg
```

Try `cut(sphere(1),z=.38)` in Studio with the dark theme for a [translucent sphere and moving section](skills/math-diagrams/references/sections.md#sphere-and-plane).

Open an interactive SVG as a document. In image mode it shows the initial poster. Animated SVG plays without JavaScript in viewers that support SVG animation. Studio can reopen its own editable exports. Keep the matching SDK build for CLI revisions and keep the .dd file for long-term authoring. Changes made by dragging are temporary.

The [1.2 validation guide](VALIDATION-1.2.md) covers migration, the test matrix, authoring trials and offline packaging.

Create a single mathematical illustration that can run offline. Give the compiler a JSON specification and a separate design profile, or draw an SVG directly with the same profile. The resulting illustration can run in any viewer that supports its SVG scripting and DOM features. An image viewer shows the initial drawing.

For editable output, [create a revision](REVISIONS.md). You can reuse [construction components](COMPONENTS.md), assemble [hybrid SVGs](HYBRID.md) and [update dependent geometry](INCREMENTAL.md). The development package keeps the 1.2 catalog and existing direct route.

## Development commands

Use this checkout for [numeric programs, CSV and invariant checks](skills/math-diagrams/references/programs.md), [automaton execution](skills/math-diagrams/references/graph.md) and [standalone teaching sheets](SHEETS.md). The published 1.3.1 package predates these features.

```sh
node ddraw.cjs start lab-double-pendulum earth.dd
node ddraw.cjs start lab-double-pendulum mars.dd --variant
node ddraw.cjs sheet gravity.html earth.dd mars.dd
```

## First figure

From the `sdk` directory, use Node.js 20 or later. The compiler has no runtime npm dependencies.

```sh
node generate-cli.cjs generate examples/projection.json projection.svg
node generate-cli.cjs generate examples/projection.json technical.svg examples/settings-technical.json
```

Open the two SVG files as documents in a browser. Drag the vector tip or rotate the line. The dashed residual stays perpendicular in both designs. The two commands read the same mathematical specification.

For the offline collection, run `npm run gallery` from a source checkout with Python 3 available. Open `output/gallery/Math-Diagrams.html`, click the title to choose an example, and use the download icon for its original standalone SVG. The collection includes 42 examples and 120 files. The four directly authored examples use their own light designs. The ten configurable examples include three profiles in both themes. The other 28 offer both themes. Every compiled illustration in that collection supports in-place theme changes without resetting its mathematical state, viewport or undo/redo history. Directly authored illustrations keep their own theme behavior.

## Install in another project

Run `npm pack --ignore-scripts` from this directory. In your application, run `npm install /path/to/math-diagrams-single-1.3.1.tgz`. You can also install the release tarball directly from GitHub without the global flag. It includes the CLI, profile schema, standalone examples, authoring skill and host adapters. Use a checkout for the test suites and gallery builder.

```js
const {generateDiagram} = require('math-diagrams-single')
const {writeFileSync} = require('node:fs')
const result = generateDiagram('triangle', {
  mode: 'compiled',
  profile: {palette: {light: {primary: '#28679b'}}}
})
writeFileSync('triangle.svg', result.svg)
```

Use `generateBatch` for independent figures. It runs sequentially by default and preserves input order in parallel mode.

## Choose how to draw

- **Compiled.** Select one of 28 registered illustrations or describe a curve study, orthogonal projection, geometric construction or sphere section. Save the specification to change the design later without asking an author to redraw it.
- **Direct.** Read the resolved profile, then author a complete SVG with your own geometry and interactions. Structural checks require Python 3 and Node. They preserve the submitted SVG bytes. Review the script before running it.
- **Hybrid.** Add independent script-free insets to one compiled base with a version 1 composition. Insets keep their initial appearance. This route uses Python 3.
- **Automatic routing.** If the requested family or setting is unsupported, the API returns `needs-direct-authoring`. An author still has to create the SVG. The CLI uses exit code 3 for this result. Fix invalid input before retrying.

## Guides

- [AI authoring skill](skills/math-diagrams/SKILL.md), [dual-mode API](DUAL-MODE.md) and [configuration](CONFIGURATION.md)
- [Curves](AUTHORING.md), [construction graphs and sphere sections](CONSTRUCTIONS.md) and [original artwork](ENGINE.md)
- [Portable integration](PORTABILITY.md), [inline modules](INLINE-INTEGRATION.md) and [validation](VALIDATION.md)
- [Architecture](ARCHITECTURE.md) and [release checks and limitations](RELEASE.md)

## Reproduce the functional beta

From a source checkout run `node scripts/section-gallery.cjs` in the SDK directory. Open `output/section-gallery/index.html` offline. The gallery embeds the actual portable exports and includes two traditional JSON edits. For validation run `node test-cut.cjs`, `node test-cut-browser.cjs` with Chromium installed, and `node test-package.cjs` for a clean offline consumer. The optional measurement script `node scripts/measure-sections.cjs` uses js-tiktoken from a separate development environment. The installed package needs no runtime npm dependencies.

### Reduced motion

When opened as a document, an animated SVG uses the static export for
viewers who prefer reduced motion. The poster is an embedded SVG and
requires no JavaScript. Switching the preference restores normal playback.
The underlying SVG animation clock may continue while hidden.

For HTML image embeds, use the page's media preferences. A bare `<img>`
can animate even when the enclosing page requests reduced motion.

```js
const {motionPicture} = require('./index.cjs')
const html = motionPicture('O=(0,0);P=on(O,3,0);segment(O,P);spin(P)', {
  alt: 'A radius rotates around O.'
})
```

This returns a standalone HTML `<picture>` fragment with embedded SVG
sources. The still is the fallback. The host must allow data images.
For interactive keyboard controls, open an interactive SVG as a document.

### Accessible descriptions

Prefix a drawing with `describe("Title","Relationship","Controls");`.
Only the title is required. Each string accepts up to 512 characters.
Keep the relationship meaningful when printed and put gesture instructions
in the third string. Controls are omitted from still and animated exports.

```text
describe("Parity","E accepts an even number of ones.","Use left and right arrows to step through the word.");
graph();layer(E);layer(O);initial(E);final(E);
E->E("0");E->O("1");O->O("0");O->E("1");run("101");table()
```

With a described DFA or NFA, the interactive SVG announces the current
step, active states, next symbol and final acceptance. The compiler takes
these from execution. The author supplies the explanatory text. Other
families retain their own live semantics. For an HTML image, supply alt
text separately because the host can hide the SVG accessibility tree.
