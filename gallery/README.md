# Scientific atlas

Run `node gallery/build.cjs` from the D Draw root. Open `output/gallery/D-Draw.html` in a recent browser with gzip DecompressionStream support. Everything needed at viewing time is in the file. The smaller Preview.html opens on two mathematical definitions and includes four further examples in the section picker.

The top strip explains the dark profile. The section menu filters by discipline or by individual collection. Search matches source as well as titles. The two icons at the upper right enlarge a study or reveal its source. The copy button appears while reading code. The atlas unloads distant frames to bound playback overhead. Returning to a study after it unloads restores the initial pose.

## Authoring

For a compact drawing add a group, title and D Draw source to disciplines.json. The build also consumes the SDK study list, direct replacements for historical figures, and the domain and network examples. It drops exact duplicate sources and skips the estuary example. It uses the requested mode where available and falls back to a still when an interactive export is unsupported. Each tile identifies the mode actually built.

Physical systems and Definitions are executable JavaScript experiments. Physics source runs in Node and prints the SVG. Definition source evaluates to the SVG string. These twelve studies explore reusable motion and quantifier behavior before deciding what belongs in the language. The compiler has no dependency on this atlas. It does not interpret prose.

For the definitions, move the handles marked ∀ with the pointer or arrow keys. The locked quantity is one valid witness for the displayed function. An existential quantifier alone does not imply uniqueness. In uniform continuity δ depends on ε alone and both x and y remain independently movable. The segment shows bounded examples of the definitions. Sampling the drawing cannot prove a universal claim.

## Checks

Run `node --test gallery/test-*.cjs sdk/test-neutral-automata.cjs` for motion, inequalities, regeneration and state styling. Run `node gallery/check.cjs` after building with the SDK's Playwright Chromium installed. It exercises a subset of the atlas offline, including narrow layouts, drag, keyboard, filters and source switching. It does not certify every illustration's composition.
