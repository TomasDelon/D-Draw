# Spatial equation recovery

`curve3(...).tube(radius)` produces a shaded, constant-radius mesh in world units. The renderer transports the cross sections along the sampled centerline, distributes the residual twist around closed loops and uses the existing spatial surface renderer to sort faces on every camera change. An animated SVG traces the centerline as an overlay. Open ends have no caps. Face-centroid sorting resolved the tested crossings. Arbitrary camera angles, intersecting tube surfaces, and curves undersampled at 240 intervals can still produce visibility artifacts.

The helix axis and the three paraboloid normal samples use existing named points and chords. Each sample starts at an evaluated surface point. Its displacement is proportional to the analytic normal of the authored graph. The chords have no arrowheads or labels. The helix axis follows its authored pitch and extends beyond both vertical endpoints.

## Verification

Run the following from the repository root.

```sh
source ../.ddraw-import/env.sh
node checks/spatial-recovery.cjs
```

The check disables example lookup. It covers static SVG, script-free animation and interactive revision recovery. Nine pre-change SVG artifact digests cover a bare helix, a named torus with a point, and a repeated polygon across all three SVG formats. Offline Chromium exercised keyboard orbit and Home reset on both a bare straight tube and a named Lissajous tube.

| Family | First choice | Edited choice | Evidence |
| --- | --- | --- | --- |
| Trefoil | Lobe radius 1, tube radius .2 | Lobe radius .6, tube radius .12 | Closure, three analytic projected crossings, signed depth difference, and last-painted SVG face at each crossing from both poles |
| Lissajous | x phase .4, tube radius .035 | x phase .8, tube radius .025 | Three oscillations, closure, and last-painted SVG face at the crossing for t = (π − phase)/3 with t + π from both poles |
| Elliptic paraboloid | z = .5(x² + y²) | z = x² + y² | Three surface attachments and perpendicularity to both analytic tangent directions at every attachment |
| Circular helix | Pitch 1 per turn | Pitch 2 per turn | Constant centerline radius, pitch and axis endpoints keyed to the vertical extent |

## Revision compatibility

Named equations embed a renderer in their interactive SVGs. The SDK chooses the new renderer for tubes and the frozen second renderer for older named constructions. The first renderer remains available for unnamed original equations. Selection uses only the parsed scene. Rebuilding with `node sdk/scripts/equations-build.mjs` leaves both frozen renderers untouched.

Run the spatial check alongside the [ledger](parity-c.md). The specified top and bottom crossings were verified. Arbitrary-angle occlusion remains a sampled approximation.
