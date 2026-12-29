# RS1 identity and notation studies

Run `node gallery/rs1/test.cjs` and `node gallery/rs1/build.cjs` from the project root. Open `output/rs1/Identidades.html` offline. The HTML embeds the local D Draw scene compiler and MathJax. Each card exposes the resolved drawing source. Its assets come from the network and credentials libraries.

The authoring layer accepts a TeX mapping. In key and signature patterns, @ stands for the principal. In the shared secret pattern, # stands for the other principal. The resolved source is ordinary D Draw and has no placeholder syntax. Input is kept in memory. Long labels have a minimum size and invalid changes retain the last successful set.

These are conceptual diagrams. Verification marks illustrate stated outcomes. The drawings do not validate actual signatures or certificates.

## Network atlas

Run the following from the project root.

- `node gallery/rs1/build.cjs` builds the offline gallery in `output/rs1/Atlas-RS1.html` and the separate identity study.
- `node gallery/rs1/export.cjs` writes default-notation .dd files and a manifest in `output/rs1/sources`. Repeated identity studies link to the same file.
- `node gallery/rs1/verify.cjs` compiles the cases and checks representative quantities against independent expectations.
- `node gallery/rs1/check.cjs` runs offline Chromium checks using the SDK Playwright installation. Append `--sheets` to capture an overview.

The gallery authoring code maps finite cases to D Draw source. Each source compiles on its own with this checkout's network and credentials libraries. Gallery navigation, searches, changing notation and switching cases belong to the HTML host. The exported source contains one selected case. Native handles for distance, queue load, prefix length and date work independently in interactive SVG. Sequences illustrate selected events and omit unrelated fields and transitions.

The M/M/1 example uses a deterministic stream of exponential interarrival and service intervals. It shows the first 45 time units and the time-weighted occupancy over 6000 units. The last histogram cell groups all occupancies of seven or more. The finite queue uses a separate slotted model with service before arrivals. Neither study measures a real network.
