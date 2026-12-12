# Dual-mode generation

The package exposes `generateDiagram`, `generateBatch`, `prepareDirect`, `acceptDirect`, `validateDirectSVG` and `capabilities`. The original `renderDiagram`, `renderBatch`, `renderCollection`, `renderStatic` and inline/standalone adapters remain available. New clients should use `generateDiagram`; it defaults to `auto` and `interactive-svg`.

## Compiled mode

The author writes a mathematical data specification or selects a suitable catalog ID. The compiler validates the input, resolves its presentation profile, prepares the static geometry and emits one independent SVG. No gallery is bundled. A compiled artifact has `status: 'ready'`, `mode: 'compiled'`, the actual output, its profile hash and byte metrics.

```js
const {generateDiagram} = require('./generation.cjs');
const {writeFileSync} = require('node:fs');
const spec = require('./examples/projection.json');
const profile = require('./examples/profile-technical.json');
const a = generateDiagram(spec, {mode:'compiled', profile});
writeFileSync('projection.svg', a.svg);
```

The versioned data specification accepts `schemaVersion: 1` and one of four kinds, `curve`, `projection`, `construction` and `sphere-section`. See [Constructions](CONSTRUCTIONS.md) for the last two. Curve studies also accept the previous unversioned shape. See `AUTHORING.md` and `examples/projection.json`. The compiler supports polynomial/sine/cosine curves, constrained points, tangent/normal/secant constructions and orthogonal projection with two independently adjustable objects. The new projection uses a fixed equal-scale viewport that contains the full domain. Bounds are checked before compilation.

`format:'static-svg'` emits a script-free poster. `format:'inline-svg'` emits an ES module (`result.module`) with a trusted initializer and static SVG. `format:'html'` emits a minimal inline HTML page with the actual drawing and its title. The original optional headless export adapter supports PNG. Use the same specification to build a different profile or theme. A caller can use the byte-identical single outputs in a collection, but a collection is not required for one diagram.

## Direct mode

Direct mode accepts a complete SVG that the author has produced with the resolved profile. It does not import, initialize or invoke the compiler, and it does not transform the SVG. It can run with only `generation.cjs`, `profiles.cjs`, `direct-validator.py`, Node and Python 3. TypeScript is used only when rebuilding the registered recipe index during development.

1. Call `prepareDirect(options)` and read the complete resolved profile, its hash, theme and requested format.
2. Author the mathematical SVG, using any appropriate geometry and JavaScript. No compiler IR or registered recipe is required. Include literal initial artwork, accurate geometry, local scripts only and keyboard/pointer behavior where appropriate.
3. Submit the artifact and its author-declared manifest. The validator checks XML, a finite positive viewBox, an accessible title, IDs, local references, literal artwork candidates and classic JavaScript syntax. A static submission cannot contain scripts. The accepted SVG string is returned unchanged.
4. Review the authored script and test its mathematical invariants and actual interactions before trusting it in a host.

```js
const {prepareDirect, acceptDirect} = require('./generation.cjs');
const {readFileSync, writeFileSync} = require('node:fs');
const options = {mode:'direct', theme:'light'};
const context = prepareDirect(options);
// An AI agent or human writes authored.svg using context.profile.
const result = acceptDirect({
  kind:'direct-svg', id:'my-construction', svg:readFileSync('authored.svg','utf8'),
  profileHash:context.profileHash, theme:context.theme, format:context.format
}, options);
writeFileSync('construction.svg', result.svg);
```

The profile hash is an author attestation, not a certificate of visual fidelity. The validator is not a sanitizer or execution sandbox. It does not run authored code, prove mathematical correctness, detect every possible external request made by JavaScript, or establish that a target host permits scripts. Run reviewed code in a restricted test environment. Never weaken a host's security policy.

`examples/direct-inversion.cjs` is an independently authored example outside the declarative compiler's supported families. It reads a resolved profile, constructs an SVG for circle inversion, and implements point dragging, keyboard adjustment, zoom, undo and static export. It is an example of direct authorship, not a general natural-language generation service. Direct mode allows new constructions without editing the compiler.

## Auto mode

Use a compiled specification when it can represent the intended mathematics and settings. An unsupported mathematical family or profile capability returns `status:'needs-direct-authoring'`, `mode:'direct'`, the resolved profile, and the reason. The AI then authors and submits a direct SVG. The API does not make an AI call or return a pretend artifact. An invalid known specification or bad configuration is an error, not a signal to bypass validation. Explicit compiled mode never falls back. An explicitly direct submission never passes through the compiler.

## Command-line interface

```sh
node generate-cli.cjs capabilities
node generate-cli.cjs context examples/settings-technical.json
node generate-cli.cjs generate examples/projection.json projection.svg examples/settings-technical.json
node examples/direct-inversion.cjs examples/settings-technical.json inversion.svg
node generate-cli.cjs accept inversion.svg inversion.svg.manifest.json accepted.svg examples/settings-technical.json
```

The `generate` command exits with code 3 and emits a direct-authoring request when auto mode needs an author. It does not write an empty SVG. Code 1 denotes invalid input or a failed build; code 2 denotes incorrect command usage. For a compiled inline module, request `format:'inline-svg'` and use the `.mjs` extension.

## Batches

`await generateBatch(inputs, options)` invokes the same individual generation contract. It defaults to sequential order. Set `parallel:true, concurrency:2` for independent tasks. The pool is bounded to four workers. Results preserve input order, including direct-authoring requests. A batch does not invent direct artifacts or share mathematical state. Generate related specifications sequentially and reuse a common profile. Save the original specification or direct authored source for later regeneration.

## Integration

Interactive SVGs are active documents. A plain image host displays static artwork. Script-capable SVG documents can run their local interaction code. When the host blocks nested documents but allows reviewed JavaScript, use the compiled inline module or minimal HTML output. The compiled adapter mounts trusted code in a separate shadow tree; Shadow DOM isolates styles and IDs, not privileges. A directly authored SVG can implement its own mount contract, using its own root and avoiding global selectors. A direct artifact is not automatically compatible with the compiled initializer or optional message bridge.

See `PORTABILITY.md` and `INLINE-INTEGRATION.md` for the established compiled host APIs. The same product works outside ChatGPT; no service, API key or remote renderer is required.
