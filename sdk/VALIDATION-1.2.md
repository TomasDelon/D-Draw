# SDK 1.2 validation and migration

## What changes for an application

Install the local tarball in an empty project with Node 20 or later. Check the installed version with `npx --no-install math-diagrams --version`. Applications that use the Python structural validator also need Python 3 on PATH, or the PYTHON environment variable pointing to the interpreter. Compilation has no runtime npm dependencies.

Existing specifications, profile version 1, host message channel and CLI commands remain compatible. Consumers should read JSON by field name and tolerate added fields. The generate command now includes profileCoverage and geometryWarnings when available. For curves, snapshot().observations.secantSlopes[i] holds the slope for a secant at construction index i, including its derivative extension. The endpoints and slopes still use unrounded values. Rebuild SVGs to obtain the new renderer. Previously exported files keep their embedded code. Keep the old tarball and source specifications to roll back.

The public surface consists of the documented exports in package.json and version 1 JSON contracts. Additive fields can ship in minor versions. Breaking changes to those contracts require a major version and a migration guide. Internal selectors and compressed SVG bytes can change. Exported diagrams should be treated as self-contained documents.

## Reproduce on one Linux workstation

Run in the SDK directory with Node, npm, Python and the libraries needed for headless Playwright. Use a virtual environment outside this checkout. These commands install local test dependencies and browser builds for a new development environment.

```sh
npm ci --ignore-scripts
python3 -m pip install -r requirements-test.txt
npx --no-install playwright install chromium firefox webkit
export CHROMIUM_PATH="$(node -p 'require("playwright").chromium.executablePath()')"
npm run test:all
npm run report
npm pack --ignore-scripts --offline
```

Set WEBKIT_PATH or FIREFOX_PATH when an engine needs a local launcher. Use npm run test:core for the short compiler and packaging checks. The complete suite also verifies the generated source index, SVG and HTML hosts, browser interactions, theme transitions, gallery payloads, gesture timing and independent author submissions. Run npm run build:index after changing a selected source function.

The report requires a successful full run. The receipt in output/verified.json records the SHA-256 digest of the SDK inputs and individual output hashes. It excludes generated evidence, build output and dependencies. Any changed inputs, failed run or substituted result require a rerun. Git-free archives use sourceSha256 for identification. Source evidence lives under evidence/ and is omitted from the installable tarball.

## Independent authoring

Four earlier submissions and three new ones run in each browser. The new authors worked independently from the distributed instructions, examples and CLI. They used the same model family. This is a small engineering benchmark. It cannot establish a cross-model success rate, token cost or general time to author. The recorded generateMs measures SDK execution only. Each author recorded the initial issues in NOTES.md. The independent test now verifies the corrected renderer on the frozen inputs.

| Trial | Route | Checks per engine |
| --- | --- | --- |
| Cubic divided difference | Compiled | 83 endpoint pairs including equality and gaps of 1e-12, displayed and geometric slopes, separate point labels |
| Triangle under shear | Compiled | 63 coordinates, projected foot, transformed apex and areas of both rendered triangles |
| Four Bernoulli trials | Direct | 101 probabilities, independent convolution, bar heights, mean position and fixed-precision labels |

All three exercise pointer and keyboard input, undo and redo, narrow script-free display and exported SVG validation. The compiled tests also simulate cancellation with queued pointer samples. The submitted direct SVG is reviewed and hash-locked. A structural check cannot certify the behavior of arbitrary scripts. When authoring a new construction, shape fill takes a semantic color such as primary. An unsupported request needs a separate direct authoring step.

## Release limits

The gallery budget is 8,000,000 bytes. The local pointer-to-DOM p95 gate is 40 ms per engine, covering event handling through the observed handle mutation. Paint and hardware latency are outside this measurement. The three Linux browser engines simulate viewport sizes and touch taps. Only Chromium exercises browser-level touch drag. Physical devices, native Safari and the live ChatGPT host require a separate pass. A script-blocking host should receive the static SVG. The independent SVG Display Engine remains a separate project.

The repository workflow verifies SDK changes pushed to the research branch or main, and pull requests touching the SDK. It has read-only repository access and no deployment step. Keep the package private. The [third-party notices](THIRD-PARTY-NOTICES.md) and complete MathJax license accompany the SDK, gallery distribution and example ZIP. Before a public release, approve the project's own license and any remaining rights questions, test target hosts on the chosen devices, and explicitly approve the tag and publication destination.
