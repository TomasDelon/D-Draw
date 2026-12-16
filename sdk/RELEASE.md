# D Draw 1.3.1

- Preserve accented characters in the optional Python validator on Windows.
- Recheck earlier revision hashes with their recorded version. Both 1.3.0 and 1.3.0-dev.0 documents remain eligible for byte-verified recovery.

# D Draw 1.3.0

- Open D-Draw-Studio.html locally for the offline compiler and 297 editable studies.
- Install the release tarball for the ddraw command. The math-diagrams command remains available.
- Compile MathJax notation, automata, 3D surfaces, constructions and animated scenes from source.
- Earlier 1.3.0-dev.0 revisions can be reopened when their original bytes can be reproduced. Keep the .dd source for long-term editing.
- D Draw is distributed under MIT. MathJax retains its Apache 2.0 license.

Run `npm run release:build` at the repository root to build and check the release files.

# Math Diagrams 1.3.0-dev.0

This development build adds [revision manifests](REVISIONS.md), [component extraction and binding](COMPONENTS.md), [hybrid SVGs](HYBRID.md) and [selective geometry updates](INCREMENTAL.md). It keeps the existing catalog. Use Node 20 or later and Python 3 for hybrid and direct validation. Run `npm run test:core` for the package and compiler checks. Run `npm run test:all` for the complete browser matrix with the development dependencies installed.

A composition has one interactive base. Its insets are independent static images with fixed colors. A session reuses unchanged compiled parts while it remains open. A fresh revision rebuild checks every output byte against the manifest.

# Math Diagrams 1.2.0

See the [validation and migration guide](VALIDATION-1.2.md) for the local release process and [current results](evidence/v1.2.0.json) in the SDK source archive.

- The study renderer responds to the first movement immediately, combines subsequent pointer samples and cancels pending work on rollback. Curve labels check nearby curves, construction lines and other labels.
- Standalone documents omit compiler-only drawing and unused presentation functions. The offline gallery shares one study runtime, with isolated configuration and state per mount.
- The CLI includes profile coverage and geometry warnings. Curve observations include secant slopes at or near coincidence.
- Three independent submissions exercise calculus, linear algebra and probability. The full test command links its results to a digest of the source tree.
- The SDK and example distribution include [third-party notices](THIRD-PARTY-NOTICES.md) and the original MathJax license. Keep both files with redistributed artifacts containing MathJax-derived material.

## Math Diagrams 1.1.0

The public distribution is the SDK source tree. The installable package can be built locally. No registry publication is required.

## Changes since 1.0.0

- All compiled illustrations now switch themes in place, including the original four renderers and the 24 retained studies. Parameters, viewport and both history stacks survive the change. Static exports use the current theme.
- The offline gallery reuses one initializer per compiled profile across both themes. Both standalone downloads and initial posters are retained.
- Responsive title and menu sizing prevents horizontal overflow at 320 px. Expanded regression coverage checks each available theme at four phone and landscape viewport sizes.

## 1.1.0 release verification

A fresh full regression run (`npm run test:all`, exit code 0) used Node v22.22.1 and Playwright 1.61.1. The complete machine-readable results are in [evidence/v1.1.0.json](evidence/v1.1.0.json). The source commit is recorded there.

| Engine | Engine cases | Gallery variants | Theme transitions | Responsive checks | Theme-specific cases | Pointer-to-DOM p95 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Chromium 149.0.7827.55 | 109/109 | 120 | 116 | 320 | 41 | 3.8 ms |
| Firefox 151.0 | 109/109 | 120 | 116 | 320 | 41 | 5 ms |
| Webkit 26.5 | 109/109 | 120 | 116 | 320 | 41 | 31 ms |

All four independent authoring trials passed in each engine. Offline package installation generated all 28 registered recipes with no runtime npm dependencies. The standalone gallery contains 42 topics and 120 SVG variants; its size is 10,309,356 bytes. Tested viewport sizes: 320x640, 360x800, 390x844 and 844x390. Three downloads per engine were exercised and checked against the manifest; all 120 packaged SVGs were independently checksum-verified. Automated touch taps ran in every engine; native touch drag was exercised only in Chromium. Physical devices and native ChatGPT execution remain outside the scope of this certification.

## Foundation established in 1.0.0

- **The four originals share the portable host.** The triangle, projection, secant and sphere now support profile changes, validated parameter updates, undo, export, cleanup and inline use. Their specialized drawing code preserves the original MathJax lettering and the sphere's depth ordering.
- **The deployed compiler has no npm dependencies.** A prebuilt index selects the required recipe code. The package includes a JSON Schema, a CLI for checking layered profiles, the authoring skill and framework-independent host adapters.
- **Two routes are available to authors.** The compiler uses data-only specifications. An author can also draw an original SVG using the resolved design settings. The structural validator preserves the submitted bytes.
- **The demonstration runs from one HTML file.** It uses inline SVGs, isolated styles and local scripts. It includes 42 examples and 120 standalone files. Downloads reproduce the selected original SVG at its starting state.

## Size and fidelity

For these standalone light SVGs, the same Linux environment ran both alpha.17 and 1.0 with Node 22.22.1 using default compression. Compression results can vary across Node versions.

| Original illustration | Alpha.17 bytes | 1.0 bytes | Reduction |
| --- | ---: | ---: | ---: |
| Triangle | 96,876 | 71,833 | 25.9% |
| Orthogonal projection | 104,159 | 79,868 | 23.3% |
| Secant | 112,830 | 106,183 | 5.9% |
| Sphere | 833,897 | 597,297 | 28.4% |

Eight light and dark poster comparisons passed against the recorded originals, with nonprinting mesh attributes normalized for the sphere. In 34 preset comparisons the underlying geometry matched after styling. The archived full light projection and sphere posters preserve their historical framing, which differs from the live view.

## Browser results

The 1.0 baseline runs used headless Linux browsers. See [the 1.0 baseline results](evidence/v1.json) and the version-specific release evidence in the repository.

| Engine | Cases passed | Load p95 | Pointer event to DOM update p95 | Gallery variants |
| --- | ---: | ---: | ---: | ---: |
| Chromium 149.0.7827.55 | 109/109 | 52.2 ms | 3.4 ms | 120/120 |
| Firefox 151.0 | 109/109 | 123 ms | 5 ms | 120/120 |
| WebKit 26.5 | 109/109 | 177.9 ms | 31 ms | 120/120 |

Each engine exercised 104 standalone compiled SVGs, 379 mathematical states, 350 preset changes, 19 mouse drags and two simulated touch taps. The matrix measured 200 pointer updates per engine. These figures stop at the DOM update. Display latency, physical touchscreens and native app performance require separate measurements. Only Chromium ran the automated touch drag.

Separate gallery checks covered the title menu, small screens, profile and theme switching, the initial poster without JavaScript, and two downloaded file hashes per engine. A separate host test checked four original documents, four inline instances and 32 rejected parameter edits per engine. Tests also cover a page where frames, objects and external requests are blocked.

## AI authoring trials

Two independent authors each produced a JSON specification and a hand-authored SVG. The original submissions were preserved for evaluation. A separate test harness checked 31 projection states, 32 cumulative-probability states, 34 tangent states and 38 complex conjugation states per engine. All four submissions passed. The original notes record what the authors knew at submission time. The independent runs also verified the projection that an author could not compile before the TypeScript dependency was moved to development.

These four tasks establish that both routes worked on the selected examples. More tasks and model families would be needed to estimate a general success rate.

## Reproduce

Run the following commands from the source checkout's `sdk` directory with Node 20+, npm, Python 3 and the system libraries required by Playwright. Use a Python virtual environment for the browser tools.

```sh
npm ci --ignore-scripts
npm run test:core
python3 -m pip install playwright lxml pillow
python3 -m playwright install chromium
npx playwright install chromium firefox webkit
npm run test:all
node scripts/report.cjs
```

On a system with multiple browser installations, set `CHROMIUM_PATH` to the Chromium executable for the Python tests. The Node suites use Playwright's own builds. `test-package.cjs` installs the generated tarball offline in an empty project and checks every registered recipe, the CLI, generated modules and a direct SVG. Generated files go under `output/`.

## Compatibility limits

A host may display SVG while blocking all script execution. Provide the static SVG in that case. The inline route needs trusted application JavaScript. The test results apply to the tested browser engines and permissions. They do not certify a specific chat preview, desktop webview or mobile device.

Twenty-four earlier registered studies retain fixed coordinate layouts, vector construction and readout precision. These studies now support live theme changes but retain their existing mathematical editing capabilities. The four originals preserve fixed glyph outlines and precision. Use a configurable alternative, a data specification or direct SVG for other presentation needs. Structural checks cannot guarantee that arbitrary authored scripts are safe or that the geometry is correct.
