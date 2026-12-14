# Six demonstrations for D Draw

These are development challenges. They are public to implementers and excluded from qualification. Each starts with one compelling mathematical question. Use the same editable source for its still, interactive and animated versions. A second author must complete the variation without adding a renderer, naming a preset or redrawing the figure. The examples describe desired behavior, not currently supported syntax.

## 1. What changes when the plane moves?

Cut an inclined sphere. Let the reader drag the plane, orbit underneath and see a true-scale section beside the spatial view. Mark the perpendicular foot only when requested. Select the rim to drive the permitted inverse change of height, preserving the chosen branch.

**Test** — At radius 5 and distance 3 the section radius is 4. At distance 5 the section becomes a point. Going beyond the sphere leaves no section. An edge-on view cannot change that answer.

**Variation** — Replace the sphere with a ring torus and make the plane horizontal. Two circles merge into one and then disappear. Keep the plane, linked view and timeline.

## 2. Which way is steepest?

Place a movable point on a saddle. Through it draw a tangent plane, the direction of steepest ascent, a level curve and a vertical slice in a chosen direction. Turning the direction changes the slope shown in the section. A reader drags geometry directly. Keep the initial still sparse by showing the extra guides only in the relevant step.

**Test** — For z = (x² − y²)/2 at (1,1), the gradient is (1,−1). Along the unit direction parallel to (1,1) the slope is zero. At the origin the gradient vanishes and a unique steepest direction is undefined.

**Variation** — Change to a smooth wave surface, keep the construction and move to a boundary. Report the valid domain and compare slopes to an independent numerical check.

## 3. Where does a transformation lose information?

Map a unit circle, basis and oriented unit square through a changing linear transformation. Compare domain and image at equal scale. Pull a basis vector through the other. At collapse show a segment. Preserve the correspondence between a selected input and output.

**Test** — For diagonal entries 1 and t the signed area is t. The inverse ceases to be unique at zero. A drag of the output must not invent an arbitrary input.

**Variation** — Replace the linear map with complex squaring. Two opposite points share an image. Show both preimages where appropriate and a declared branch when tracing an inverse. Never assume a globally unique inverse.

## 4. How do physical motion and phase space agree?

Release an ideal pendulum from a dragged initial angle. Show the bob, its phase trajectory and an optional energy indication. Seeking to a time, replaying or exporting a frame must give the same physical state.

**Test** — State the units, gravity, length and approximation. Compare small-angle periods at lengths L and 4L. The period ratio approaches 2. Report energy drift over several periods and the change after halving the integration step.

**Variation** — Add damping. The trajectory spirals inward and total mechanical energy cannot increase beyond the reported numerical tolerance.

## 5. When does transmission disappear?

Move the incident ray toward a critical angle. The normal, reflected ray, transmitted ray and requested angle arcs follow the incident point. The still must make sense without visible controls. In animation, pause around the critical event.

**Test** — With indices 1.5 and 1 the critical angle is arcsin(2/3) from the normal. Check just below, at and above it. At equality the limiting ray grazes the interface. Above it there is no propagating transmitted ray in this model.

**Variation** — Reverse the media. Check the absence of that critical transition and reuse the same geometric constraints.

## 6. How does a curve emerge from rotating vectors?

Start with one rotating vector. Introduce odd harmonics in stages, link the endpoint projection to a time trace, then reveal the coefficient magnitudes. Use color consistently across all three views. The final still shows the relationship without playback.

**Test** — Compare the projected endpoint with an independent sum at several times, including between animation keys. Verify the coefficient sequence and continuity of the loop. Preserve overshoot near a jump.

**Variation** — Replace the harmonic family with two nearby frequencies to show beats. Change one frequency in a single edit and check the new beat rate. If the loop cannot close at the requested duration, report that explicitly.

## Shared evidence

For every original and variation retain the source, revision change, representative SVGs, decoded GIF samples, browser checks, numerical oracle and largest observed errors. Test one narrow and one wide layout. Record matching features on both themes and show the worst visible frame. A missing capability remains open. A hand-drawn substitute cannot close the ticket.
