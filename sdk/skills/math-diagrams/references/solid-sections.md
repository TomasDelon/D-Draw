# Finite solid sections

`require('./solid-sections.cjs')` provides standalone numeric helpers. They return model geometry; they do not create an orbitable drawing, controls, labels, or a rendered face.

`boxPlaneSection([min,max], [a,b,c,d])` intersects an axis-aligned box with `ax+by+cz=d`. Each corner is a three-number array and each minimum must be strictly less than its maximum. The returned array contains unique boundary vertices in cyclic order for a polygon, two points for an edge, one point for a corner, or no points for an empty section. Plane normals must be nonzero. Near-contact vertices are coalesced with a scale-relative tolerance.

`cylinderHorizontalSection(radius, zMin, zMax, height)` intersects an upright cylinder centered on the z axis with `z=height`. It returns `{center, radius, area}` for a disk, including either cap, or `null` outside the caps. Radius must be positive and cap heights must increase. This helper covers horizontal planes only.

Editable examples for the retired speed criteria GC12 and GC17 are in `checks/solid-sections.cjs`. For GC12 change `radius` from 2 to 3 while keeping caps at 0 and 4; heights outside the caps are empty. For GC17 change the box upper z bound from 2 to 3, then vary the plane offset.

## Direct drawings

`sliceBox(2,2,2,1,1,1,3)` cuts the box from the origin to (2,2,2) by x+y+z=3. The last four inputs are a,b,c,d in ax+by+cz=d. Change the third argument to 3 to raise the top.

`sliceCylinder(2,0,4,2)` cuts an upright radius-2 cylinder between heights 0 and 4 at z=2. The cut is horizontal.

Drag the gold plane or its center to change the offset. Drag the background to rotate. Home restores the start. The right view preserves distances in the section plane. An empty section leaves that view blank. The animated sweep includes 15% beyond each limit. Use a starting offset within that interval. Disk outlines use 96 chords.

For exact limits append two arguments before the closing parenthesis. Use `sliceCylinder(2,0,4,2,-1,5).details()` for a height and area study, or `sliceBox(2,2,2,1,1,1,3,-.5,6.5).details()` for a vertex count. Offsets refer to d in the original equation. The caps are included.

## Motion from a shared parameter

```text
sweep3(0,2*pi,4)
O=(0,0,0)
H=(0,0,3*t/(2*pi))
P=(2*cos(t),2*sin(t),3*t/(2*pi))
segment(O,H)
segment(H,P)
trace(P)
mark(P)
```

The parameter t moves uniformly between the first two arguments and holds the last state. Duration is 1–30 whole seconds. A marked moving point can be dragged along its projected locus. Choose a view without overlapping branches for inverse dragging. Space plays or pauses and Home resets. Drag the background to rotate. Static output uses the initial state.

Define up to 24 named coordinate triples, then up to 24 commands. Use `segment(A,B)`, `vector(A,B)`, `face(A,B,C,D)`, `mark(P)`, `trace(P)`, `heading(A,B)` or `angle(A,B,C)`. Append `.details()` for angle values in degrees. Heading is measured in the xy plane. The angle inset uses true arm lengths up to a common scale. Faces are translucent and painted in declaration order. The framing and trace use 145 samples. Choose continuous finite coordinates over the full interval. Split singular intervals before authoring.

Use earlier point components in later coordinates. For example, `P=(t,t^2,0);H=(P.x,0,0);segment(P,H);mark(P);trace(P)` inside `sweep3(-2,2,4)` keeps the foot directly below the point. Coordinates expand in declaration order. At a crossing of the projected path, several parameter values can fit the same pointer position. Use the arrow keys to advance along a specific branch.

Use `pause(.4,.6)` to hold the parameter from 40% to 60% of the output duration. Motion runs uniformly over the remaining time. Pauses must be ordered and disjoint. A `reveal(.4)` gates subsequent marks by output time, including during a hold. Use one `read(h,sin(t))` for a short live equation. See [the unit circle lesson](lessons.md).
