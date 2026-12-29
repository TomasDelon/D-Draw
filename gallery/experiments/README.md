# Mechanical studies

Run `node gallery/experiments/build.cjs` from the repository root to write the standalone SVG files and offline gallery to `output/experiments`. The HTML embeds compiled SVG documents and the exact D Draw source. It contains no motion model. Run `node gallery/experiments/check.cjs` after building for numerical and offline Chromium checks.

- **Movable pulley**. Move the free end. An inextensible massless rope supports a quasistatic load on two vertical strands. Both tension arrows start at tangency.
- **Manometer**. Move the left surface. Equal bores preserve the level sum. The height is an absolute difference and pressure difference is signed. Hydrostatic equilibrium excludes transients.
- **Balance**. Slide the right load. Its mass changes to preserve zero torque about the pivot of a massless beam. Marker area scales with mass. Only load weights are drawn.
- **Spring**. Drag the lower end or the graph point. The upward vector is the restoring force on the attachment. The ordinate shows its magnitude. Stiffness is 50 N/m. This example prescribes displacement and omits inertia.
