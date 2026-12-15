# Spatial figures

Start the file with `space()` and a semicolon or newline. Use decimal numbers and earlier names. Examples

```text
space();S=sphere(3);H=plane(1,1,1,1);cut(S,H).radius
space();S=sphere(5);H=plane(2,-1,2,0);P=(1,3,-2);F=foot(P,H);cut(S,H).depth;segment(P,F).tertiary;names(P,F);time(6)
space();C=cube(4);H=plane(0,0,1,0);cut(C,H,-1,1).fill;view(160,20)
space();O=(0,0,0);A=(1,1,0);B=(1,-1,0);C=cross(A,B);vector(O,A);vector(O,B);vector(O,C).secondary;names(A,B,C)
space();H=plane(0,0,1,0);K=plane(1,0,0,1);meet(H,K)
space();A=(-2,0,-1);B=(2,0,1);H=plane(0,0,1,0);X=meet(A,B,H);slide(H,-2,2);line(A,B);segment(A,B,X);names(X)
```

- `plane(a,b,c,d)` means ax + by + cz = d. The signed offset is d divided by the normal length. Use `F=foot(A,H)` to project onto plane H. `meet(H,K)` draws the intersection line. `cut(S,H)` moves H along its normal through an origin-centered sphere. Append `.radius` to mark a radius and `.depth` to dash the portion behind the sphere. A foot follows the current plane during playback and drag. Other feet, midpoints, segments, vectors and faces can use moving points. Cross products, infinite lines and tetrahedra require fixed points. Use fixed planes for `meet(H,K)`. Use `H=plane(1,0,0,0).hide` to show the great circle without the patch.
- `cut(C,H)` cuts a centered cube or square pyramid with a horizontal plane. The default bounds span the solid. For every supported solid, `cut(S,H,lo,hi)` narrows the signed offset range. Supply both bounds in increasing order and put the initial plane inside the range. For a cube of side a, use offsets within ±a/2. For a sphere of radius r, use offsets within ±r. A pyramid cut stays between its base and apex. Cube and pyramid samples report the square's vertices and area.
- `slide(H,lo,hi)` moves a plane along its normal without a solid. Use one `slide` or `cut` per scene. `X=meet(A,B,H)` intersects the infinite line through fixed points A and B with the plane, including a sliding plane. The line must cross the plane at a unique point. `segment(A,B,X)` highlights the finite segment only while X lies between its endpoints, including contact.
- Points use `P=(x,y,z)`, `M=mid(A,B)` or `C=cross(A,B)` for position vectors. Use `segment(A,B)`, `vector(A,B)`, `line(A,B)`, `face(A,B,C).fill`. Named objects accept `style`, `hide`, `show`. Points accept `names` and `label`.
- `cube(2)` is centered at the origin. `pyramid(2,3).fill` has a square base in z=0 and an apex at z=3. `tetra(A,B,C,D)` takes four spatial vertices. Back edges on these convex solids use dashes. This does not resolve occlusion between separate objects.
- `helix(1,2,2)` uses radius, pitch per revolution and 1 to 8 full turns centered on z=0. `surface(saddle,1)` shows z=x²−y² on [−1,1]². Use bowl for z=x²+y². These are bounded wireframes. Use `cut(cone(3),-1)` without `space()` for the older horizontal cuts.
- `view(azimuth,elevation[,zoom])` sets the starting orthographic camera in degrees. Azimuth runs from −360° to 360°, elevation from −90° to 90° and zoom from 0.5 to 4. Drag to orbit, wheel to zoom, Home to reset. Drag the cutting plane along the projected normal or use up and down. Shift-drag orbits over a plane. Animation moves the plane through its height range or revolves the camera in a scene with no sliding plane. `time(5)` sets seconds. The animation uses sampled projected geometry and no scripts. For exact values use `sample`. The output is orthographic. Coordinates are bounded to ±100, with up to 64 commands and 740 explicit or sampled vertices.

### Mathematical symbols

Use `symbol(object,expression[,side])` on a named point, line, segment, vector
or section. For example, `symbol(F,z_1,left)` follows the projected position
of `F`. `symbol(C,1/2,above)` on a circular section follows a fixed parameter
on the rim through rotation, including when the section shrinks to a point.
The layout samples the orbit and slide range to choose an offset. An explicit
side constrains that choice. Read the
[planar symbol syntax](drawings.md#mathematical-symbols) for notation examples.

A point can be projected onto a named infinite line with `F=foot(P,L)`, where
`L=line(A,B)`. For a changing line, `adjust(B,dx,dy,dz,lo,hi)` lets B move
along the given direction by a parameter in `[lo,hi]`, which must contain zero.
Drag B along its projected direction (vertically when that direction is nearly
edge-on), or use the up and down arrow keys; Home
resets it and Shift-drag orbits. Playback sweeps the same range. One adjustment,
slide, or cut is allowed per scene. The adjusted point must be an original fixed
point; a changing line must have that point as one endpoint and a fixed point as
the other, and must remain nondegenerate throughout the range. A foot on that
line requires a fixed source point. Midpoints and segments, vectors and faces
may follow the result. Other dependencies on the adjusted point are rejected.
