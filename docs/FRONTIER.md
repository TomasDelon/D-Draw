# Spatial drawings

Open Frontier.html locally for ten interactive drawings. Drag the background to rotate. Use the wheel to zoom, double-click empty space to fit and press Home to reset. Expand an example to see its source or download the SVG. Open an interactive SVG as its own document to enable scripting.

- **Section** has a movable plane. Drag its center from pole to pole.
- **Cylinder** shows the two closed curves where a sphere meets an offset cylindrical wall.
- **Ribbon** carries a moving orthonormal frame. Drag the point or use the arrow keys to see its normal reverse over a complete circuit.
- **Vortex** follows a rotational field on a paraboloid.
- **Sheets** shows the two sheets of the imaginary part of a square root.
- **Contact** lets you drag a point in two surface coordinates. The tangent plane and normal follow it.
- **Knot** sweeps a tube along a torus knot.
- **Oblique** uses two parallel planes to produce two tilted circles.
- **Cutaway** removes a cylindrical bore from a sphere and clips the remaining solid. The clipped boundary is open.
- **Transport** moves a tangent vector along the equator. Drag the point to change the arc length.

The drawings folder contains .dd source, interactive SVG, static SVG and script-free looping SVG for each example. All 30 SVGs embed the editable source and can be reopened in Studio. Script-free shaded animations share a color palette and preserve the original facet order and coordinates. These animations have a 6 MiB recovery limit. Other drawings retain the 2 MiB limit. The SDK archive contains the command-line compiler and authoring references.

## Reproduction from a checkout

Run node sdk/test-frontier.cjs, build Studio with node sdk/scripts/studio-build.cjs and pack the SDK into output/frontier/build with npm pack from sdk. Run node checks/frontier.cjs and node checks/frontier-exports.cjs, then python3 checks/frontier-package.py. DDRAW_SDK can point at an extracted package. The browser checks require Playwright and Chromium.

The frame benchmark records JavaScript callback cost for 30 pointer movements per scene. It excludes browser painting and hardware display latency. Screenshots, sampled bounds and mathematical checks cannot certify every camera angle. Shading uses a directional light per facet. At crossings, average facet depth and sampled mesh visibility can disagree with an exact continuous surface. A projected control can become ambiguous when viewed along its motion axis.


## Regression checks

Run `node checks/shaded-orbit.cjs` with DDRAW_REFERENCE pointing at the extracted previous SDK. It compares five full-detail views per scene and times 45 orbit callbacks per renderer. Run `node checks/frontier-history.cjs` with DDRAW_FRONTIER_REFERENCE pointing at that same package to test the previous 30 manifests, Studio import of the previous interactive drawings, and shaded playback pixels. Keep the reference package separate from the new build.

For stationary glass spheres, highlights use the projected sphere and silhouette to separate hidden and visible segments. Segments with both endpoints on the shell are treated as sampled surface arcs. Views mixing other glass meshes with spheres use mesh visibility. Motion between samples and interpenetrating translucent surfaces can still show approximation errors.
