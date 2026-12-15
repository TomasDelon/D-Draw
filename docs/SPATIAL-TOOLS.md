# Spatial constructions

Open Frontier.html offline. Drag the background to rotate, use the wheel to zoom, double-click the background to fit and press Home to reset. Hover to find the adjustable points in nine studies. Two spheres has a rotating camera and fixed centers. Expand a caption to see the source and download the interactive SVG.

Studio.html reopens the editable SVGs. Open interactive files as standalone documents. The animated files loop without JavaScript. Model.md describes the operations and assumptions. All examples use the same compiler.

From a checkout, build Studio and unpack the SDK package. Set DDRAW_CASES to the absolute path of sdk/examples/verification/spatial-tools.json, DDRAW_OUT to output/spatial and DDRAW_SDK to the absolute extracted package directory. Run the following checks.

```sh
node sdk/test-spatial-tools.cjs
(cd sdk && npm run test:depth)
node checks/frontier.cjs
node checks/frontier-exports.cjs
DDRAW_README=docs/SPATIAL-TOOLS.md DDRAW_ARCHIVE=D-Draw-Spatial.zip python3 checks/frontier-package.py
```

The public tests cover numerical examples and degeneracies. Browser checks cover sampled views, bounds, orbit, available handles, changes during playback, loop seams and recovery. They cannot establish correctness at every camera angle.

## Depth during interaction

The spatial model splits strokes where they cross a projected surface boundary or pass through a face. A continuous stroke faces the camera. A lighter dashed stroke lies behind a surface. Rear points and arrowheads are dimmed. A point or line on a plane stays visible unless another surface hides it. Wireframe materials leave the space between wires open.

Run `npm run test:depth` from sdk in a checkout with the browser dependencies installed. The tests compare the rendered intervals with independent rays at 96 orientations, exercise glass spheres, overlapping planes and field arrows, and check live orbit, reset and script-free playback. The GitHub workflow also runs the interaction checks in Firefox and WebKit. Run `node checks/depth-history.cjs` with DDRAW_REFERENCE pointing at the previous extracted spatial SDK to check historical artifact recovery.

Depth uses the rendered triangles and analytic stationary glass spheres. Graph-attached samples ignore the supporting grid cell to avoid false occlusion. Up to eight overlapping single-face planes with solid-color fills use split paint order in a staged view without other meshes. Curved mesh silhouettes, more complex translucent overlaps, and features smaller than the sampling or rounding tolerance remain approximate. Text and controls stay accessible above the scene. The checks cover model drawings and selected legacy equation studies. They cannot certify every renderer or camera.
