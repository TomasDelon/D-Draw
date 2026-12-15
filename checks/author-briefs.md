# Independent edits of dependent points

Use a separate source per brief. Each starts with exactly
`A=(0,0);B=(8,0);C=drag(2,5,-4,12,1,7);`.
Draw a segment from A to the target, then revise the source to also
draw a segment from B to the same target. Keep the target invisible.
It must follow the draggable vertex throughout the motion.

1. Target halfway between C and the midpoint of A and B.
2. Target three quarters of the way from C to A.
3. Target at the perpendicular projection of C on the line AB.
4. Target obtained by turning C counterclockwise by 90 degrees about B.
5. Target at the centroid of the triangle with vertices A, B and C.
6. Target two units to the right of the midpoint of B and C, and one unit below it.

Allowed grammar for this exercise follows. Coordinates and angles are
numbers in mathematical units and degrees. Semicolons separate statements.

- `segment(P,Q)` draws a segment.
- `mid(P,Q)`, `mix(P,Q,fraction)`, `foot(P,Q,R)` (project P onto QR),
  `centroid(P,Q,R)`, `rotate(P,degrees,Q)` (about Q), `shift(P,dx,dy)`
  return point expressions. Expressions can nest.

For the inline arm, put expressions directly inside segment commands.
For the named arm, assign each final target to `T=expression.hide` and
reuse T in the segments. No further declarations or modifiers.

Return an ordered JSON array with six objects. Each contains first and
edit strings with the complete original and revised drawings.
