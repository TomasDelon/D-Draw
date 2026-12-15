# Spatial rendering verification

The comparison used the packaged SDK from `10ee7df` as the reference. In offline Chromium, `checks/shaded-orbit.cjs` drove 45 pointer movements per scene per renderer and captured five positions each. All 15 pairs of screenshots matched exactly. The renderer kept the first shaded path attached throughout each gesture.

| Scene | Previous median, ms | Current median, ms | Previous p95, ms | Current p95, ms |
| --- | ---: | ---: | ---: | ---: |
| Knot | 22.9 | 12.2 | 46.5 | 22.3 |
| Cutaway | 18.3 | 10.7 | 27.3 | 20.1 |
| Sheets | 10.1 | 8.1 | 15.2 | 14.6 |

These numbers time JavaScript animation callbacks in the paired package run. They exclude paint and input latency. Host load matters. In a separate 30-movement run the current cutaway median reached 34.9 ms. Smooth 60 Hz playback remains unproven.

The checkout regression for glass spheres uses a segment projected 0.9 radii from the center. For viewpoints above and below, the hidden span behind the shell must equal twice the projected radius times sqrt(1 − 0.9^2). Two mesh densities passed within 0.011 SVG units.

The package recovered 30 historical revisions byte for byte and matched all 20 sampled playback screenshots across the four shaded animations. The earlier composition suite matched another 39 revisions. All ten new studies reopened in offline Studio in all three modes. Extracting the ZIP, checking SHA256SUMS and using the enclosed SDK reproduced all 30 shared SVGs with their embedded sources.
