# Alpha.14 architecture decision and implementation status

Single diagram first. A batch or collection is orchestration, not the unit of authoring.

```
registered ID or validated data-only curve spec
                ↓
  resolve + validate + conservative bounds
                ↓
  select recipe family / precompute static curve
                ↓
  select needed presentation code and native factories
                ↓
  render one independent artifact
                ↓
  HTML | native interactive SVG (4) | static SVG/PNG adapter
```

**Implemented:** lazy catalog-family selection and trusted AST pruning; no unrelated recipes in a single output; exact recovered native factory pool shared only for a collection; no hidden full-resolution native posters in HTML; one compressed HTML script; lazy native decode; independent sequential batch plus bounded reusable parallel workers; a data-only declarative curve-study surface; conservative ranges; retained static curve and axes; exact original native vector rendering and full-resolution static export; preserved continuous dragging, sequential captions, fixed labels, semantic focus and complete light/dark page background.

**What is shared:** all HTML outputs use the same presentation contract and common gallery/study host. The 24 inline studies and new declarative studies share the retained study renderer. The four exact native recipes retain their original SVG scene engine through an adapter, isolated mathematical state, and precompiled MathJax vector paths. A collection shares native factory source bytes without sharing mutable module instances. Normal individual builds no longer patch generated HTML files.

**Measured locally:** alpha.13 reference 558,227 bytes; alpha.14 complete 28-diagram collection 195,552 bytes (65.0% reduction). Native factory source pool 743,339 → 424,128 uncompressed bytes (83 factory occurrences → 33 unique factories). The 24 inline registered single HTMLs are 25,953–27,585 bytes; four native single HTMLs are 85,609–98,001 bytes. New curve-study examples are 31,605 and 31,897 bytes. These are decimal bytes/KB and actual generated artifacts, not estimates. The larger native SVG outputs retain their static posters; file-size targets apply to HTML in this sprint.

**Verification:** ten compiler contract groups; 56 standalone light/dark/mobile renders; 224 preset renders in a shared collection; 56 initial artwork comparisons against alpha.13 (native exact SVG XML, inline mathematical SVG excluding private presentation metadata); custom tangent/normal normalized dot product ≈ 3.15e-17 with static nodes retained across 30 drag samples; exact stable secant limit at coincidence; sphere retained native shell, mesh and static face nodes across 30 distinct heights, with a measured median frame gap 16.7 ms and max 16.8 ms in one local run; native camera-pole fallback; one caption node through rapid reversals, correct static export. No page errors or external HTTP requests in these tests. Local Chromium 144, offline HTML content injection because direct local-file/data navigation is restricted by the test environment. Static SVG/PNG export path exercised. Measurements are not universal FPS guarantees or ChatGPT-native SVG execution claims.

**Remaining convergence:** the recovered native factories are editable JavaScript generated from the prior ESM build, not a completed port of all alpha.11–13 changes back into the original alpha.10 ESM engine. The original repository sources must remain intact while that port is reviewed. The canonical rendering adapter is implemented for individual outputs, but the two mathematical renderers have not been replaced by one universal scene graph. The declarative DSL covers curve studies only; additional geometry, linear algebra and 3D families need typed primitives and independent numerical tests. The generic dependency optimizer is conservative rather than a proof that every unused function has been eliminated. Native standalone SVG document navigation and Safari/WebKit remain unverified in this environment. No claim is made about live SVG support in ChatGPT.
