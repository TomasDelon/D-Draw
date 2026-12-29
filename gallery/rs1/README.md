# RS1 identity and notation studies

Run `node gallery/rs1/test.cjs` and `node gallery/rs1/build.cjs` from the project root. Open `output/rs1/Identidades.html` offline. The HTML embeds the local D Draw scene compiler and MathJax. Each card exposes the resolved drawing source. Its assets come from the network and credentials libraries.

The authoring layer accepts a TeX mapping. In key and signature patterns, @ stands for the principal. In the shared secret pattern, # stands for the other principal. The resolved source is ordinary D Draw and has no placeholder syntax. Input is kept in memory. Long labels have a minimum size and invalid changes retain the last successful set.

These are conceptual diagrams. Verification marks illustrate stated outcomes. The drawings do not validate actual signatures or certificates.
