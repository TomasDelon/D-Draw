# Finite solid sections

`require('./solid-sections.cjs')` provides standalone numeric helpers. They return model geometry; they do not create an orbitable drawing, controls, labels, or a rendered face.

`boxPlaneSection([min,max], [a,b,c,d])` intersects an axis-aligned box with `ax+by+cz=d`. Each corner is a three-number array and each minimum must be strictly less than its maximum. The returned array contains unique boundary vertices in cyclic order for a polygon, two points for an edge, one point for a corner, or no points for an empty section. Plane normals must be nonzero. Near-contact vertices are coalesced with a scale-relative tolerance.

`cylinderHorizontalSection(radius, zMin, zMax, height)` intersects an upright cylinder centered on the z axis with `z=height`. It returns `{center, radius, area}` for a disk, including either cap, or `null` outside the caps. Radius must be positive and cap heights must increase. This helper covers horizontal planes only.

Editable examples for the retired speed criteria GC12 and GC17 are in `checks/solid-sections.cjs`. For GC12 change `radius` from 2 to 3 while keeping caps at 0 and 4; heights outside the caps are empty. For GC17 change the box upper z bound from 2 to 3, then vary the plane offset.

## Direct drawings

`sliceBox(2,2,2,1,1,1,3)` cuts the box from the origin to (2,2,2) by x+y+z=3. The last four inputs are a,b,c,d in ax+by+cz=d. Change the third argument to 3 to raise the top.

`sliceCylinder(2,0,4,2)` cuts an upright radius-2 cylinder between heights 0 and 4 at z=2. The cut is horizontal.

Drag the gold plane or its center to change the offset. Drag the background to rotate. Home restores the start. The right view preserves distances in the section plane. An empty section leaves that view blank. The animated sweep includes 15% beyond each limit. Use a starting offset within that interval. Disk outlines use 96 chords.
