# Source baseline · 0.4.0

The first [public source tag](https://github.com/TomasDelon/math-diagrams/tree/v0.4.0) reproduces the portable module of the earlier offline package. The tag points to commit `1f24f823ffdd7dbcf6c15430ca135af325768212`.

## What was verified

| Check | Result |
| --- | --- |
| Original package | All 200 manifest entries matched |
| Public source selection | 72 transferred files plus a verified MathJax bundle and an npm lockfile |
| Portable module | The reference and clean rebuild have identical bytes |
| Node regression suite | 108 passed, including 68 reference SVG hashes |
| Recipe checks | Nine mathematical examples passed |
| Original offline report | Tested locally at 1320, 390 and 330 px, light and dark, with SVG, PNG, JavaScript and JSON downloads |
| Host integrations | Future work. Browser results do not establish a live chat or Anki integration |

## Reproduce

The source build used Node 22.22.1, npm 9.2.0, TypeScript 6.0.3, the bundled MathJax 3.2.2 and FFmpeg 8.0.1 with librsvg. The second build also passed on Node 24.24.0. Generated files stay out of version control.

```sh
npm ci --ignore-scripts
npm run verify
sha256sum Math-Diagrams.mjs
```

| SHA-256 target | Digest |
| --- | --- |
| Reference portable module | `0b8eaa04c80575fa64036e1d241bdf9eddd87f987bb6ba1f0f31fbf28aa315a1` |
| Rebuilt portable module | `0b8eaa04c80575fa64036e1d241bdf9eddd87f987bb6ba1f0f31fbf28aa315a1` |
| Vendored math typesetter | `ef4875592f65ea44139cf6b401e41924a2529ac9b1689e60e6e265cf48170227` |
| Initial source transfer before copying | `7d4b1eb40d16c1a75778ff16a52ebc24b4ec5a185d7b54b916c0e00cd83c540d` |
| Initial source transfer after copying | `7d4b1eb40d16c1a75778ff16a52ebc24b4ec5a185d7b54b916c0e00cd83c540d` |

The temporary source archive used to seed the original checkout remains in its local Git directory at `.git/baseline.zip`. The repository contains the reviewed individual files. The transfer digest describes that specific archive. GitHub creates its own ZIPs independently.

## Authoring comparison

Three prompts were repeated with different agents after changing the helpers and the guide. The median time to first image fell from 31.6 to 17.3 seconds. Total first-draft source tokens across the three tasks fell from 1,332 to 656 using o200k_base. Total model consumption was unavailable. The first PNG render including module import took a median of 879 and 893 ms, respectively. Measure the time to author separately from the time to render.

These were small samples with one author per prompt and version. The paired tasks informed the improvements. The six additional tasks covered unfamiliar uses. Future runs should use the independent test protocol in the [roadmap](../ROADMAP.md).
