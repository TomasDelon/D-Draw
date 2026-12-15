# Analysis 150: roadmap items 061–080

Evidence recorded on 2026-12-15 against this working tree, which already contained uncommitted SDK and engine changes. These are sampled checks, not certification of every input. Commands below run from the repository root after:

```sh
source ../.ddraw-import/env.sh
source ../.ddraw-import/browser-libs/env.sh
export PLAYWRIGHT_BROWSERS_PATH=$PWD/../.ddraw-import/pw
```

| Item | Command and outcome | Limitations and remaining work |
| --- | --- | --- |
| 061 | `node --test --test-name-pattern='hole inside' checks/experiment-limits.cjs` passed: off-node hole and two branches. | Branch count does not directly inspect every rendered stroke; visual/path connectivity remains open. |
| 062 | `node sdk/test-lab-level.cjs` and `node checks/analysis150.cjs` passed: split intervals and independently checked signed 0 and unsigned 1 for a sign-changing hole. | Finite examples only; other undefined intervals and numerical convergence remain open. |
| 063 | `node --test --test-name-pattern='sub-cell' checks/experiment-limits.cjs` passed for a tiny circle and a verified empty contour. | Not a guarantee for all sub-grid components. |
| 064 | `node --test --test-name-pattern='even pole' checks/experiment-limits.cjs` passed; `node sdk/test-lab-physics.cjs` passed nine tests. | Specific fields and step sizes only. |
| 065 | `node checks/science100.cjs` passed 485 center/order combinations against analytic coefficients. | Sin only; coefficients represent derivatives divided by factorial, not independent numerical derivative measurements. |
| 066 | `node sdk/test-lab-map.cjs` passed eight tests including principal branches and continuation drags; `node checks/branches100.cjs` passed exported playback for both signs and functions. | Browser playback uses `output/100/build/package`, which may differ from the current SDK. Full inverse-drag-to-export round trip remains open. |
| 067 | `node checks/science100.cjs` passed finite-difference cycloid velocity comparisons and contact samples. | Two radii and turn counts; not a general proof. |
| 068 | `node checks/science100.cjs` passed turning-point energy and finite freeze markup for three angles. | Does not measure actual playback seam or energy throughout motion. |
| 069 | `node sdk/test-lab-physics.cjs` passed Snell, reflection and critical-boundary tests. | Specific indices and angles; no exhaustive grazing-incidence rendering check. |
| 070 | `node checks/science100.cjs` passed sum and magnitude checks for odd harmonics and a two-frequency beat, including static still equality. | Two examples only; final visual correctness and broader coefficient families remain open. |
| 071 | `node checks/playback100.cjs` passed sampled SVG playback versus independently sampled stills for slide and cut; `node checks/section-playback.cjs` passed Chromium section comparisons. | Limited phases and figures; critical events across all studies remain open. |
| 072 | `node checks/branches100.cjs` passed held endpoints and out-of-order replay for sqrt/log continuation. | Generated package; other nonperiodic animations remain open. |
| 073 | `node checks/embedded100.cjs` passed eight moving-label frames in direct and image SVG at two widths in Chromium, Firefox and WebKit. | Representative artifact only; does not establish synchronization for all annotations. |
| 074 | `node checks/section-playback.cjs` passed and reported Chromium byte counts 162615/18412 and 7062/10328 with errors 0.0011871 and 0.0006873 respectively. | These are that check's two compared representations and error metric, not a general maximum projected-error or compression benchmark; broader measurement remains open. |
| 075 | `node --expose-gc checks/export100-sampling.cjs` passed compile-once parity for planar, spatial and lab examples, two themes and seven phases. | Three studies only. |
| 076 | Same command passed repeated, out-of-order and interleaved profile/theme comparisons. | Limited cases; not exhaustive isolation. |
| 077 | Same command passed 12 GC-separated batches; retained heap ranged 8,832,264–8,860,864 bytes in the last five. | Measures post-GC Node heap, not peak memory or indefinitely long sessions. |
| 078 | `node checks/playback100.cjs` passed decoded timing, selected frame comparisons and seam criterion for slide and cut GIFs. | Two files at 10 fps; seam criterion compares against adjacent changes rather than proving continuity in every animation. |
| 079 | `node sdk/test-revision.cjs` passed revision and rebuild checks. `node checks/offline100.cjs` failed: cannot find `./package` relative to the check file. | The intended portable dark theme, profile/motion preservation and immediate-parent undo test did not run; remains open. |
| 080 | `node sdk/test-engines.mjs --smoke` passed 15/15 each in Chromium, Firefox and WebKit; `node checks/embedded100.cjs` also passed all three. | Smoke coverage is not all offline artifacts. Unsupported viewer features were not comprehensively enumerated; WebKit smoke blocks HTTP routes instead of using Playwright offline mode. |

The full `node checks/experiment-limits.cjs` run failed its historical profile identity fixture with `Rebuild does not reproduce the recorded revision`; the three named behavioral tests above passed independently. This failure is outside the claims made for those individual cases. No production code, roadmap, or commits were changed for this analysis.
