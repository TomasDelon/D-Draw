# Constrained points and intersections

- Give each segment control its own start with `P=slide(A,B,.25)`. The fraction runs from 0 at A to 1 at B. Omit it for the midpoint. A pointer or arrow key moves P along the closed segment. Optional `move(P,x,y)` must target a point on that segment.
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
