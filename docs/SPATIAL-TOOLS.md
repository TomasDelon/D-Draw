# Spatial constructions

Open Frontier.html offline. Drag the background to rotate, use the wheel to zoom, double-click the background to fit and press Home to reset. Hover to find the adjustable points in nine studies. Two spheres has a rotating camera and fixed centers. Expand a caption to see the source and download the interactive SVG.

Studio.html reopens the editable SVGs. Open interactive files as standalone documents. The animated files loop without JavaScript. Model.md describes the operations and assumptions. All examples use the same compiler.

From a checkout, build Studio and unpack the SDK package. Set DDRAW_CASES to the absolute path of sdk/examples/verification/spatial-tools.json, DDRAW_OUT to output/spatial and DDRAW_SDK to the absolute extracted package directory. Run the following checks.

```sh
node sdk/test-spatial-tools.cjs
node checks/frontier.cjs
node checks/frontier-exports.cjs
DDRAW_README=docs/SPATIAL-TOOLS.md DDRAW_ARCHIVE=D-Draw-Spatial.zip python3 checks/frontier-package.py
```

The public tests cover numerical examples and degeneracies. Browser checks cover sampled views, bounds, orbit, available handles, changes during playback, loop seams and recovery. They cannot establish correctness at every camera angle.
