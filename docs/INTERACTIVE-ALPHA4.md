# Interactive SVG research alpha.4

Research candidate based on alpha.3 commit `7b5b249`. This branch specializes changing numerical labels in trusted custom recipes, without changing scene mathematics, the existing static renderer or the general dynamic MathJax mode.

## Design

`numberTemplate(parts, formats)` joins literal TeX with explicitly formatted ASCII decimal strings. The recipe returns ordinary TeX labels as before. The declaration constrains only the label format, not the underlying continuous parameter.

For each declared numeric slot the compiler enumerates layout classes, not all numerical values: sign, integer and fractional digit counts, and maximum height and depth from the exact normal MathJax digit metrics. It checks equal glyph widths and the absence of additional per-digit font properties. The compiler typesets representative formulas with the existing MathJax engine, checks that temporary slot markers leave the unmarked original XML and metrics unchanged, and stores deduplicated vector skeletons and exact digit glyphs. The browser selects a skeleton and inserts those glyphs. It does not interpret general TeX or approximate typography.

Numeric mode is opt-in. Unsupported font variants, scoped math IDs, excessive layout classes, and structural mismatches reject compilation. Auto mode reports a compile-time fallback to the full renderer. An undeclared label encountered only at runtime fails explicitly: the lightweight artifact does not carry a hidden full renderer. Use dynamic mode for arbitrary formula changes or if the author cannot guarantee the complete label domain. Exact agreement is established by the tested layouts and values, not by a general proof for all TeX commands.

## Size and performance

Measured standalone SVG document bytes on Atlas, Linux, December 11, 2026, comparing the same source recipe in numeric and dynamic mode with identical starting parameters, theme and timeline. KB is decimal.

| Recipe | Full MathJax SVG | Numeric SVG | Reduction |
| --- | ---: | ---: | ---: |
| Triangle area | 898301 | 56897 | 93.7% |
| Signed integral | 908257 | 68261 | 92.5% |
| Inclined plane | 918089 | 81077 | 91.2% |
| RC circuit | 933977 | 100025 | 89.3% |

Three fixtures are below 100000 bytes; the RC fixture exceeds that strict target by 25 bytes. The mean per-fixture reduction is about 91.6%. Warm API update timing was mixed (roughly 1.1–6 ms medians across the two engines), so no universal rendering-speed improvement is claimed. These are local browser results, not paint timings, FPS, native ChatGPT execution or end-to-end chat latency.

## Verification

- 160/160 automated regression tests and nine original mathematical example checks.
- Full original cross-browser acceptance matrix: 16/16 Chromium, 16/16 Firefox.
- New paired-player check: 28 state comparisons per browser, including non-slider parameter values and timeline seeks. Every comparison checks exact equality of snapshot, live vector artwork and static SVG export. No external HTTP requests or browser errors.
- Chromium 149.0.7827.55; Firefox 151.0; Node 22.22.1.
- WebKit remains unverified because of the Atlas system-library blockers recorded in alpha.3. Native ChatGPT execution remains a separate research task.

See [numeric-browser results](alpha4-evidence/numeric-browser.json) for exact sizes and local warm timings. Reproduce using:

```sh
npm ci --ignore-scripts
npm run verify
PLAYWRIGHT_MODULE=/path/to/playwright node checks/interactive-matrix.mjs chromium firefox
PLAYWRIGHT_MODULE=/path/to/playwright node checks/numeric-browser.mjs chromium firefox
```

## Next priority

Independent AI authoring benchmarks on unseen diagrams, plus ergonomic feedback on numeric template declarations. Preserve the dynamic fallback and expand supported label patterns only when exact equality can be validated.
