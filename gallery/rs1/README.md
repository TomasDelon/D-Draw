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

The gallery authoring code maps finite cases to D Draw source. Each source compiles on its own with this checkout's network and credentials libraries. The HTML host manages browsing, search, notation and preset selection. The 106 migrated topics store the finite alternatives in one source per starting case. Click the artwork or press Enter or Space on its focused action to advance in a standalone interactive SVG. In diagrams with directly selectable regions, click a region to select it. Home restores the starting case. The gallery mirrors changes into the source drawer and downloads. Static exports show the initial case. Native handles for distance, FIFO observation time, message length, send window, queue load, prefix length and date work independently in interactive SVG. Sequences illustrate selected events and omit unrelated fields and transitions.

The M/M/1 example uses a deterministic stream of exponential interarrival and service intervals. It shows the first 45 time units and the time-weighted occupancy over 6000 units. The last histogram cell groups all occupancies of seven or more. The finite queue uses a separate slotted model with service before arrivals. Neither study measures a real network.

The opening selection contains four studies. “Solo nuevas” filters the regular families to the four revised studies. The source drawer downloads the current case with the current notation as D Draw or SVG. A download starts at the authored position of any draggable control. A pointer gesture changes the live SVG instance only.

The two timelines in 011 use equal propagation times, equal rates and zero header cost. See 012–014 for overhead. In 017 each ACK advances a five-slot window and the sender immediately replenishes three outstanding slots. In 034 the segment labels denote arrival order at the receiver. In 036 the output rows are the mask, network address, and host offset in dotted decimal. The diagram does not infer a usable host range. The chain in 088 follows a selected signature to the issuer key. The root is a local trust assumption.

To create the portable source archive after export, run `python3 gallery/rs1/archive.py`. This includes only the programs referenced by the current manifest.

The arrows choose a starting case. In the exported interactive SVG for topic 018, click the arrival rate to recalculate the FIFO. For 043, toggle either gold bit to change the destination and compute the winning prefix. Run `node gallery/rs1/actions-check.cjs` to verify standalone interaction in Chromium, Firefox and WebKit. Run `node gallery/experiments/build.cjs --changes` to compare both with two mechanics examples using the same actions.

Topics 021 and 024 share `frame.dd`. Select a field to see its byte interval. The diagram derives the offsets and lengths from one list of field sizes. The frame length excludes the FCS. The second version also measures the IP datagram and UDP segment without Ethernet padding.

## Portable case checks

- `node gallery/rs1/portable-check.cjs` compiles all 116 multi-case topics under three notations and compares the 283 migrated choices per notation with their single-case observations. It also recovers the first SVG of each migrated topic under the default notation.
- `node gallery/rs1/scenario-pixels.cjs` compares the starting image, each advance and wraparound with the corresponding static reference in offline Chromium at 600 × 340 with reduced motion.
- `node gallery/rs1/actions-check.cjs` exercises selected actions in three browsers.

These alternatives are finite illustrations. In 019 the waiting-time trace and empirical histogram come from seeded simulation during authoring. The D Draw program uses those samples to select a distribution and computes the theoretical probabilities. Changing a rate requires resampling the empirical data. The scenarios do not implement a general network simulator.
