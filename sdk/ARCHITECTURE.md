# How a figure is built

`generation.cjs` resolves the output format, theme and design profile before choosing an authoring route. For a request in direct mode, it can return an authoring context without loading the compiler. For a submitted SVG, the validator checks its manifest, parses the document with Python, then checks its JavaScript syntax in Node. The original SVG string is returned unchanged.

## Compiled route

1. `compiler.cjs` resolves an ID from the catalog or validates a mathematical specification. `profiles.cjs` classifies changes as applicable, irrelevant or unsupported.
2. `source/recipe-index.json` identifies the code needed for a registered study. After editing a recipe, run `npm run build:index` with the development dependencies installed. TypeScript parses the source during this step. The shipped compiler reads the index.
3. `portable.cjs` builds the initial artwork and selects the required runtime. `native-build.cjs` prunes the original factory dependencies. The four original topics keep their geometry, hit testing and MathJax outlines. The other studies share the retained drawing code in `source/study-core.js`.
4. `source/svg-host.js` provides the shared controls, state snapshots and exports. `source/original-adapter.js` connects the original backends to that interface. The compiler can also emit a script-free poster, an inline ES module or an HTML page.

## Where the boundaries are

The math specification contains domains, constructions and semantic roles. The profile supplies presentation and interaction defaults. This separation allows a new palette or typography scale to be applied to the same parameters. Direct SVG authors decide how to implement a profile change and should keep their drawing source.

Each compiled document owns its state. The inline adapter isolates IDs and styles per instance. Only run reviewed executable content. A static poster is the fallback when the host cannot start a live diagram.

The older HTML collection API is retained for existing callers. Use `generateDiagram` for new integrations. See [the test report](RELEASE.md) for the supported editing surface and [the engine notes](ENGINE.md) for compatibility details.
