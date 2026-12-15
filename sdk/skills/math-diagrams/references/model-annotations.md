# Model annotations

Declare named points first, for example `A=dot(0,0); B=dot(3,4); C=dot(3,0)`. Annotations use named single-point objects and update when those points move. Select an annotation with `show` to draw it.

- `segment(A,B)` draws a straight segment; `vector(A,B)` draws an arrow from A to B.
- `measure(A,B)` draws a dimension line and captions the distance. `brace(A,B)` draws a brace along the same side of the directed segment.
- `angle(A,B,C)` draws the smaller angle at B and captions it in degrees. Its numerical value is in radians.
- `markEqual(A,B)` adds a tick at the midpoint. `markParallel(A,B)` adds a double chevron along the segment. Apply matching marks to the relevant segments.
- `projectXY(A)` joins A to its projection onto the XY plane.

Measurements and marks scale with their defining segments. Measurement and angle captions round for display; their numerical values retain full precision. Angle arms and the segments used for measurements, braces, marks and vectors must have distinct endpoints. A plain segment may have coincident endpoints.
