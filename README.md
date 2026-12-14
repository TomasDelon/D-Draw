# D Draw (formerly Math Diagrams)

D Draw keeps the existing package and command names during the beta. From `sdk/`, run `node generate-cli.cjs capabilities --brief` to discover recipe IDs and supported families. Omit `--brief` for the full contracts.

**[Portable SDK 1.3 development](sdk/README.md)** · [AI authoring skill](sdk/skills/math-diagrams/SKILL.md) · [Browser tests and limits](sdk/RELEASE.md)

## Using D Draw

Try `cut(sphere(5),plane(2,1,2,9)).linked.inverse` in Studio for an [inclined section with a directly editable rim](sdk/skills/math-diagrams/references/linked-sections.md).

**D Draw Studio scientific authoring candidate** supports [compact scientific drawings](sdk/skills/math-diagrams/references/drawings.md), [spatial constructions](sdk/skills/math-diagrams/references/space.md) and [ten horizontal sections](sdk/skills/math-diagrams/references/sections.md). From the repository's SDK directory run `npm run build:studio`, then open `output/studio/index.html` locally. The single HTML file includes the compiler and 267 studies. No server is needed. See the [Studio walkthrough](STUDIO.md). From the repository root, build a complete example collection with `node scripts/studio-examples.cjs output/my-studio --gif`. Omit `--gif` if FFmpeg is unavailable.

```sh
node generate-cli.cjs studies altitude > demo.dd
node generate-cli.cjs draw demo.dd example.svg interactive
node generate-cli.cjs edit example.svg loop.svg mode animated
node generate-cli.cjs source loop.svg
```

Open an interactive SVG as a document. In image mode it shows the initial poster. Animated SVG plays without JavaScript in viewers that support SVG animation. Studio can reopen its own editable exports. Keep the matching SDK build for CLI revisions and keep the .dd file for long-term authoring. Changes made by dragging are temporary.


- **Agent with files** — follow the [local skill](sdk/skills/math-diagrams/SKILL.md). Run `node sdk/generate-cli.cjs revision-create vector figure.svg figure.json` from the repository root with unused output names. Keep the JSON for edits. This route needs only Node 20+ for registered recipes.
- **Browser** — open the compiled SVG as a document, or embed it with [mountDiagram](sdk/host.mjs). An image tag displays the static poster. Compile in Node and reuse the artifact offline.
- **MCP-only client** — point its stdio launcher at `node` with the absolute path to `server.mjs` as its argument. Call `render_interactive` with `{"id":"vector"}` and optionally `"theme":"dark"`. The tool schema lists the registered IDs. Save the returned SVG resource as a document. The resource is marked for the user, but clients may still forward the entire SVG to the model. This adapter returns no revision manifest. The existing `render_diagram` uses a separate static catalog.

## Short inputs

From the checkout use Node 20+ and a [compact JSON description](sdk/skills/math-diagrams/references/compact.md). The root CLI writes to `output/` by default, replacing files of the same name. Change the destination with `--out directory`. Use `--dark` for the dark palette.

```sh
node cli.mjs sdk/examples/vector-short.json
node cli.mjs sdk/examples/parabola-short.json
node cli.mjs sdk/examples/section-short.json
node cli.mjs sdk/examples/oscillator.json --gif
node cli.mjs examples/scientific/dense.json
node cli.mjs examples/scientific/parity.json
```

The first four inputs also work as interactive SDK revisions. GIF export requires FFmpeg with librsvg. The portable [graph syntax](sdk/skills/math-diagrams/references/graph.md) needs only Node. The earlier JSON graph renderer uses the checkout and Python 3. The MCP tool `render_interactive` retains its registered IDs. For new work, request `get_study` with `{"best":"altitude"}`. Pass the returned source to `draw_study` with `format` set to `values` for a numerical check or `static`, `interactive` or `animated` for an editable SVG. No paths or arbitrary programs are accepted. SVG resources carry source and settings. Some clients include the entire resource in model context.

## Earlier examples

Start in `sdk/` to create a single interactive SVG, use a design profile, or build the offline gallery with `npm run gallery`. The material below documents earlier work.

For a custom static graph, run `node cli.mjs examples/scientific/mediation.json` from the repository root (Node 20+ and Python 3). Edit the JSON to change the topology. See [scientific connectivity](docs/SCIENTIFIC-CONNECTIVITY.md). The root JavaScript library provides the graph API and routes static SVGs through the SDK direct validator. Run `node checks/scientific-connectivity.mjs` and open `output/scientific-connectivity/connectivity.html` to inspect all 13 models offline.

## Research history

[Alpha.10 visual refinement](docs/INTERACTIVE-ALPHA10.md) · [Alpha.9 visual polish](docs/INTERACTIVE-ALPHA9.md) · [Alpha.8 exploration gallery](docs/INTERACTIVE-ALPHA8.md)

[Interactive SVG alpha.7](docs/INTERACTIVE-ALPHA7.md) · [Interactive HTML examples](docs/alpha7-evidence/interactive-examples.html) · [Selective compilation](docs/SELECTIVE-RECIPES.md) · [Alpha.6 results](docs/INTERACTIVE-ALPHA6.md) · [Object interactions](docs/OBJECT-INTERACTIONS.md) · [Alpha.5 results](docs/INTERACTIVE-ALPHA5.md) · [Interactive SVG research alpha](docs/INTERACTIVE-SVG.md) · [Alpha.4 results](docs/INTERACTIVE-ALPHA4.md) · [Alpha.3 results](docs/INTERACTIVE-ALPHA3.md) · [AI authoring guide](docs/AI-AUTHORING.md) · [Custom recipe authoring](docs/CUSTOM-RECIPES.md) · [Handles](docs/HANDLES.md) · [Timelines](docs/TIMELINES.md)

[Roadmap](ROADMAP.md) · [First sprint](docs/FIRST-SPRINT.md) · [24 subject work packages](docs/COVERAGE.md) · [Verification](docs/BASELINE.md)

Small, composable JavaScript functions for educational figures in SVG. The same figure can be used in a flashcard, an exercise, a course or a local rendering tool. The renderer includes MathJax for formula labels and supports light and dark themes.

![Area between two curves, a two-state chain and a cylinder section](docs/examples.png)

**Current baseline · v0.4.0**  
93 catalog entries and nine standalone example scripts. The catalog and examples overlap in subject matter. The scripts can be used independently of the catalog.

## Run locally

Use Node 20+ with npm. FFmpeg with librsvg is required for PNG and media tests. The current MP4 export uses libx264.

```sh
npm ci --ignore-scripts
npm run verify
node cli.mjs examples/cylinder.mjs
node cli.mjs examples/area.mjs --light --svg-only
node cli.mjs --info DirectedGraph
```

The build generates Math-Diagrams.mjs and Math-Diagrams.html in the project root. Open the HTML file locally to explore the catalog. A prebuilt module needs no npm dependencies at runtime. The CLI writes to output/ and executes trusted local JavaScript. Keep untrusted card content as data.

## Compose

```js
import { Plot2D, palette2D } from './Math-Diagrams.mjs'

const f = x => x ** 2
const h = x => 2 * x

export default Plot2D({ title: 'Bounded area', x: [-1, 3], y: [-1, 5] }, g => [
  g.between(h, f, [0, 2]),
  g.curve(f),
  g.curve(h, undefined, palette2D.orange),
  g.mark([0, 0]),
  g.mark([2, 4])
])
```

See the [short authoring guide](QUICKSTART.md) and [nine recipes](examples). To render all examples with both themes, run `node checks/verify.mjs --export`. Use the generated module's `animate(frame, options)` function for local GIF or MP4 output. The existing CLI exports static images. The optional local stdio server starts with `npm run mcp` and operates on registered catalog entries.

## Repository map

- `engine/src/` contains scene nodes, math typesetting, sampling, projection and the 3D mesh model.
- `components/` provides the public building blocks. `catalog.mjs` registers examples.
- `gallery/` contains the offline viewer. `media.mjs` and `raster.mjs` handle Node exports.
- `tests/` contains 108 regression tests. `checks/` validates the example mathematics.
- `vendor/` includes MathJax 3.2.2, its [notice](vendor/NOTICE.md) and [license](vendor/MathJax-LICENSE.txt). Those terms describe the third-party material. The SDK has its own [third-party notices](sdk/THIRD-PARTY-NOTICES.md), included in the offline distribution. Public source visibility is not an open-source license for the original project.

This public source baseline excludes private course decks, user data, local settings and session transcripts. The npm package remains private to prevent accidental registry publication.

For the Scientific Authoring 1.0 candidate, see the [verification report](.scratch/scientific/report.md). To include a decoded and checked GIF for every study, use `node scripts/studio-examples.cjs output/all-studies --all-gifs` with local FFmpeg, librsvg and ffprobe. Use a fresh destination.
