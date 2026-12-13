# Spatial figures

Start the file with `space()` and a semicolon or newline. Use decimal numbers and earlier names. Examples

```text
space();S=sphere(3);H=plane(1,1,1,1);cut(S,H).radius
space();O=(0,0,0);A=(1,1,0);B=(1,-1,0);C=cross(A,B);vector(O,A);vector(O,B);vector(O,C).secondary;names(A,B,C)
space();H=plane(0,0,1,0);K=plane(1,0,0,1);meet(H,K)
```

- `plane(a,b,c,d)` means ax + by + cz = d. The signed offset is d divided by the normal length. Use `F=foot(A,H)` to project onto plane H. `meet(H,K)` draws the intersection line. `cut(S,H)` moves H along its normal through an origin-centered sphere. Append `.radius` only if requested. A plane driving a section cannot also define a fixed foot or intersection line. Use `H=plane(1,0,0,0).hide` to show the great circle without the patch.
- Points use `P=(x,y,z)`, `M=mid(A,B)` or `C=cross(A,B)` for position vectors. Use `segment(A,B)`, `vector(A,B)`, `line(A,B)`, `face(A,B,C).fill`. Named objects accept `style`, `hide`, `show`. Points accept `names` and `label`.
- `cube(2)` is centered at the origin. `pyramid(2,3).fill` has a square base in z=0 and an apex at z=3. `tetra(A,B,C,D)` takes four spatial vertices. Back edges on these convex solids use dashes. This does not resolve occlusion between separate objects.
- `helix(1,2,2)` uses radius, pitch per revolution and 1 to 8 full turns centered on z=0. `surface(saddle,1)` shows z=x²−y² on [−1,1]². Use bowl for z=x²+y². These are bounded wireframes. Use `cut(cone(3),-1)` without `space()` for the older horizontal cuts.
- Drag to orbit, wheel to zoom, Home to reset. Drag the cutting plane along the projected normal or use up and down. Shift-drag orbits over a plane. Animation moves the section through the sphere or revolves the camera when there is no section. `time(5)` sets seconds. The animation uses sampled projected geometry and no scripts. For exact values use `sample`. The output is orthographic. Coordinates are bounded to ±100, with up to 64 commands and 740 explicit or sampled vertices.
