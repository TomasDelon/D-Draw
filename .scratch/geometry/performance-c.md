# Geometry C performance, issue 16

Preliminary comparison with the original 2.0 reference at `56bc477`, extracted at `output/v2/extracted/sdk`. The candidate is the existing npm consumer extraction at `output/signals/consumer/package`. Both declare SDK version `1.3.0-dev.0`, so use the package paths and artifact hashes to distinguish them. This is the matched performance evidence for the [Geometry plan](plan.md) and [issue 16](issues/16-efficiency.md).

## Reproduce

From the repository root, with the imported host environment:

```bash
source ../.ddraw-import/env.sh
source ../.ddraw-import/browser-libs/env.sh
export CHROMIUM_PATH="$PWD/../.ddraw-import/pw/chromium_headless_shell-1228/chrome-linux/headless_shell"
node checks/geometry-performance.cjs \
  output/v2/extracted/sdk output/signals/consumer/package \
  output/signals/geometry-performance.json
```

Pass a different second directory and output filename for final qualification. The JSON includes sample order, individual measurements, percentiles, input text and artifact hashes. The local data is in `output/signals/geometry-performance.json` and `output/signals/geometry-performance-repeat.json`. The current harness gives each drag its own local SVG URL and was used for the repeat.

## Protocol

The [prior cycle report](../next/report.md) supplies the six workloads. Each arm gets the source from the reference catalog, the same format, and the default light profile. Pair order is reference/candidate, candidate/reference, reference/candidate. Each trial and arm runs five fresh Node processes, then 20 in-process compiles after one untimed compile. Cold timings include process launch and package loading with the host's ordinary filesystem cache. Warm calls use the public revision API without a build session. The script reuses the percentile convention and revision workflow from [cycle performance](../../checks/cycle-performance.cjs) and [recovery](../../checks/recovery-cycle.cjs).

Recovery opens each arm's own portable SVG 20 times per trial after one untimed open. Every open must reproduce the manifest and SVG exactly. Byte counts use UTF-8 and Node's default gzip settings for both normal and shared SVGs. This measures a current-format round trip. It does not time the candidate's legacy compatibility fallbacks.

The [prior drag path](../../checks/drag-cycle.cjs) supplies the viewport, targets and 70 pointer moves. Headless Chromium visits a local SVG in an offline 720 × 540 page. The script checks handle movement and samples animation-frame intervals while the pointer is down. These are host callback intervals. Physical display, input-to-photon and mobile hardware latency are outside the measurement.

## Artifact sizes

Both runs used Linux arm64 (Neoverse-N1), Node 24.24.0 and headless Chromium 149.0.7827.0. The table gives reference → candidate byte counts.

| Study and format | SVG | SVG gzip | Shared SVG | Shared gzip |
| --- | ---: | ---: | ---: | ---: |
| case-07 interactive | 32,038 → 32,230 | 22,597 → 22,662 | 32,586 → 32,778 | 22,989 → 23,058 |
| case-47 animated | 162,607 → 18,385 | 53,733 → 6,012 | 162,999 → 18,777 | 54,232 → 6,448 |
| case-47 interactive | 13,620 → 16,803 | 6,194 → 7,269 | 14,016 → 17,199 | 6,577 → 7,646 |
| case-37 static | 3,105 → 3,105 | 528 → 528 | 3,529 → 3,529 | 869 → 869 |
| altitude interactive | 31,479 → 31,671 | 22,152 → 22,215 | 32,055 → 32,247 | 22,559 → 22,629 |
| case-26 animated | 33,924 → 33,924 | 7,523 → 7,523 | 34,496 → 34,496 | 8,080 → 8,080 |

The interactive case-47 grows by 3,183 bytes (23.4%) raw and 1,075 bytes (17.4%) gzipped. The additional script element accounts for all 3,183 extra raw bytes. The spatial renderer attaches this scoped camera program for wheel zoom, pan, touch pinch and reset. The matched case continues to support direct plane manipulation. A compact camera program shared across spatial renderers is a possible smaller implementation if the final candidate needs to recover this budget. A standalone SVG would still need to carry its own copy.

The animated case-47 loses 88.7% of its raw size and 88.8% of its gzip size. The serializer writes one projected ring and animates its translation and scale. The reference serializes sampled polygon coordinates. The smaller representation reduces the number of coordinate strings emitted and hashed for creation and recovery.

## Timing

Values are milliseconds and show reference → candidate. Each cell gives the median of the six trial medians followed by the median of the six trial p95 values. The JSON retains all individual trials. With five cold samples, nearest-rank p95 is the maximum.

| Study and format | Cold median / p95 | Warm median / p95 | Recovery median / p95 | Drag frame median / p95 |
| --- | --- | --- | --- | --- |
| case-07 interactive | 96.50 → 99.68 / 105.77 → 105.93 | 5.08 → 5.26 / 6.13 → 5.62 | 5.88 → 5.81 / 6.65 → 7.19 | 16.70 → 16.70 / 16.70 → 16.80 |
| case-47 animated | 175.85 → 157.67 / 191.80 → 176.85 | 63.71 → 49.07 / 74.56 → 66.71 | 63.73 → 49.63 / 73.82 → 60.72 | |
| case-47 interactive | 89.14 → 90.55 / 100.14 → 106.64 | 1.70 → 1.86 / 2.14 → 2.18 | 1.86 → 1.97 / 2.24 → 3.41 | 16.70 → 16.70 / 16.70 → 16.80 |
| case-37 static | 80.85 → 83.12 / 84.60 → 85.78 | 0.86 → 0.89 / 1.06 → 1.10 | 1.00 → 1.06 / 1.19 → 1.21 | |
| altitude interactive | 96.06 → 99.19 / 108.13 → 106.99 | 4.81 → 4.87 / 5.67 → 5.63 | 4.94 → 5.12 / 5.58 → 5.42 | 16.70 → 16.70 / 16.75 → 16.70 |
| case-26 animated | 122.15 → 122.04 / 137.29 → 128.39 | 20.34 → 20.48 / 24.14 → 23.67 | 20.36 → 21.35 / 22.19 → 24.44 | |

- **Animated case-47 improved consistently.** Warm median fell in all six trials, by 7–29%, and recovery median fell by 15–53%. The largest recovery gain occurred during concurrent qualification. The five other trials showed gains of 15–23%.
- **Interactive case-47 has the clearest latency risk.** Recovery p95 grew by more than 10% in three trials (+25%, +10.2%, +137%) and fell in the other three (−12%, −10%, −53%). Cold p95 also exceeded 10% in three trials. The added script contributes extra bytes for hashing and output comparison, and the spatial dispatch applies navigation during recompilation. Recovery compares the recorded revision ID and regenerates the embedded document. The same-version inputs here produce their recorded ID on the initial compile, so legacy retries do not account for these measurements. The paired results cannot isolate the cause of the timing spikes.
- **Case-26 also has a recovery-tail signal.** Recovery p95 rose by more than 10% in three trials (+12%, +19%, +16%), against −21%, −1% and +5% in the others. Both normal and shared SVGs matched byte-for-byte, so a larger payload cannot account for this. The candidate adds figure-family dispatch during source expansion. These timings do not isolate that dispatch from other runtime costs or demonstrate that it causes the tail. Warm p95 also exceeded 10% in three trials, with three decreases and lower six-trial summary p95.
- **Other latency changes did not retain direction.** No case had a timing regression above 10% in all three pairs of either run. The same host ran concurrent qualification during the repeat. The two runs contain startup and tail outliers in both arms. Every drag trial had a 16.7 ms median and p95 within 16.7–16.8 ms to one decimal place.

Retain the spatial navigation pending final qualification. Its size cost is reproducible and pays for the added gestures. The repeat identifies interactive case-47 and animated case-26 as timing checks to carry into the final rerun. No SDK optimization was made in this preliminary pass. Exact own-version recovery, deterministic artifact hashes and pointer-driven handle movement passed in all six trials. Accuracy and visual qualification belong to the separate geometry checks.

## Frozen build 04dac7d

The final comparison used the reference and candidate directories in `output/finish`. Two runs each made three paired trials. The table shows the median of trial medians and the median of trial p95 values in milliseconds. Each cell runs from reference to candidate. Byte columns show raw and gzip sizes. Raw samples are in the review archive.

| Workload | Cold median/p95 | Warm median/p95 | Recovery median/p95 | Gesture median/p95 | SVG bytes |
| --- | --- | --- | --- | --- | --- |
| 07 interactive | 94.26/99.40 → 99.46/102.49 | 4.99/5.77 → 5.47/7.21 | 5.67/6.06 → 5.76/6.67 | 16.70/16.70 → 16.70/16.70 | 32038/22597 → 32230/22662 |
| 47 animated | 163.41/173.25 → 155.04/167.93 | 63.85/70.97 → 49.68/51.85 | 63.54/65.76 → 49.01/50.44 | — | 162607/53733 → 18385/6012 |
| 47 interactive | 83.76/85.01 → 89.08/91.52 | 1.68/1.83 → 1.75/2.06 | 1.82/1.94 → 1.89/2.16 | 16.70/16.75 → 16.70/16.75 | 13620/6194 → 16803/7269 |
| 37 static | 77.56/80.67 → 87.65/91.91 | 0.82/1.01 → 0.89/1.01 | 1.02/1.27 → 1.05/1.23 | — | 3105/528 → 3105/528 |
| Altitude interactive | 92.06/94.14 → 97.67/102.37 | 4.88/5.50 → 5.01/5.55 | 5.03/5.27 → 4.92/5.31 | 16.70/16.70 → 16.70/16.75 | 31479/22152 → 31671/22215 |
| 26 animated | 118.10/120.30 → 124.17/130.67 | 20.25/24.25 → 20.49/24.80 | 20.48/22.67 → 20.62/23.49 | — | 33924/7523 → 33924/7523 |

The cold static cube regression exceeded 10% in five of six pairs. A fresh process loaded 44 modules totaling 275,048 bytes for the candidate and 33 totaling 194,858 bytes for the reference. The emitted image was unchanged. Loading overhead is a plausible contributor. The measurements do not isolate a single cause. No frozen package was changed after qualification started. Hosts running repeated local draws can amortize startup by reusing the SDK in one process. These are shared-host measurements. They do not predict frame rates on physical mobile devices.
