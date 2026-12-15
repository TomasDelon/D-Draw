# Constrained points and intersections

- Give each segment control its own start with `P=slide(A,B,.25)`. The fraction runs from 0 at A to 1 at B. Omit it for the midpoint. A pointer or arrow key moves P along the closed segment. Use `move(P,.75)` to animate toward a fraction of the current segment. A fixed segment also accepts `move(P,x,y)` with a target on the allowed interval.
- Use `P=arc(O,2,150,270,240)` to start at 240° on the arc from 150° through 270°. The fifth argument is optional and defaults to the first endpoint. Angles are measured counterclockwise from the positive x-axis in the declared interval, including both endpoints. `swing(P,-90)` moves from 240° to 150° and back. The signed displacement must keep the entire swing in the interval.
- For a spatial projection, use `space();H=plane(0,0,1,1);P=(1,2,3);F=foot(P,H);M=mid(P,F);slide(H,-2,2);segment(P,F);names(F,M)`. Dragging H and playing its motion both update F and M. The plane moves along its fixed normal. Use segments, vectors and faces to draw with moving spatial points. A cross product, infinite line or tetrahedron requires fixed spatial points.

## Directed secant

```text
O=(0,0);H=(0,0);I=(0,4)
A=slide(H,I,.25);B=shift(A,1,0).hide
circle(O,3);line(A,B)
L=intersectLine(A,B,O,3,-1);R=intersectLine(A,B,O,3,1)
segment(O,L).warning;segment(O,R).tertiary;names(L,R)
```

The signs select the earlier and later roots along the direction from A to B. The signs remain attached to those positions as the line moves into and out of contact. Swapping A and B reverses the direction and swaps which geometric position each sign selects.

At contact both coordinates coincide and the sample reports `tangent` for both names. The labels remain distinct so readers can see which branches meet. Start the slider at `.75` to open directly at tangency. When the line misses the circle, the sample reports `disjoint` and both points are null. A collapsed line reports `degenerate`. Shapes that use a missing root disappear and return when the root becomes available. Conditional roots can be used in shapes. A point definition, readout or trace that uses a conditional root is rejected with a source-line diagnostic.

## A slider on a moving segment

```text
O=(0,0);B=drag(8,-.4,6,9,-1,1);P=slide(O,B,.58,.2,.86)
C=local(O,B,.65,.5);Q=local(O,P,.65,.5)
triangle(O,B,C);triangle(O,P,Q).secondary.fill
move(B,7,1);move(P,.82);time(8);fit()
```

Drag B to transform both triangles while preserving the fraction OP/OB. Drag P independently between 20% and 86%. Q follows P, so PQ stays parallel to BC. Append `lock()` to restrict the two controls to their shared timeline. If the endpoints coincide, the slider collapses to that point and keeps its fraction until they separate. For a moving segment, the parameter for P is PT. Fixed segments keep PX and PY.

Use `{"onSegment":["P","O","B",0.2,0.86]}` with the [check command](geometry.md). It measures world distance from the allowed subsegment. Equal limits test an exact fraction. At coincidence only the common endpoint can pass. Pair this with a known phase to test whether P moved as planned.

## Translating a segment by its midpoint

```text
M=drag(0,0,-3,3,-3,3);A=shift(M,-2,-1);B=shift(M,2,1)
segment(A,B);names(M,A,B);move(M,2,1);view(-6,6,-5,5)
```

Here M is the independent control and the endpoints are fixed offsets from it. Moving M translates the segment without changing its length or direction. This is an explicit construction policy: `M=mid(A,B)` instead defines a derived point and does not make the midpoint draggable or move its endpoints.

## Drag through a dependency

`A=drag(0,0);B=(4,0);M=mid(A,B);drive(M);segment(A,B)` makes M move A while B stays fixed. If both endpoints are free, use `drive(M,A)` or `drive(M,B)` to choose which endpoint moves. For translating both together, use the fixed offsets above. An invertible affine image of a directly controlled point also accepts `drive(Q)`. Inverse drags respect the original control domain.

## Temporary absence

```text
O=(0,0);H=(0,-4);I=(0,4)
A=slide(H,I,.5);B=shift(A,1,0).hide
circle(O,3);line(A,B)
L=intersectLine(A,B,O,3,-1);R=intersectLine(A,B,O,3,1)
M=mid(L,R).optional;F=foot(M,H,I).optional;Q=shift(F,1,0).optional
segment(Q,M);names(M,Q);move(A,0,4);view(-5,5,-5,5)
```

When the line misses the circle, M, F and Q disappear with their segment. They return on the same branches. Apply `.optional` to each dependent midpoint, projection or shift. Numerical readouts and continuous traces require points defined throughout.
