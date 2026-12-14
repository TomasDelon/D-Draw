# Independent grade: geometry set 100

**Evidence basis:** No `output/100/blind` directory was present. I graded the Terra and Luna `first.json` / `edit.json` inputs and their generated SVGs, using the frozen SDK as the implementation reference. The grades below distinguish geometry, behavior, labels, and limits. “Not evidenced” means the available first/edit artifact pair cannot establish that criterion; it is not assumed to pass.

## 1. Triangle centroid and medians

| Dimension | Grade | Evidence |
|---|---|---|
| Mathematical correctness | Pass | Both first inputs use A=(-4,0), B=(4,0), C=(1,5), compute `G=centroid(A,B,C)`, and draw medians from each vertex to the opposite side midpoint. The intersection is G=(1/3, 5/3). SVG line endpoints reflect these midpoints. |
| Behavior / edit | Pass | Both edit inputs change C.x from 1 to -2 while retaining the construction. The SVG vertices and median endpoints move accordingly. |
| Labels | Pass | Both request `names()` and SVGs include point labels; G is explicitly constructed. |
| Limits | Not evidenced | The brief asks for a static diagram, which the poster SVG supplies. No extra limits were specified. |

## 2. Rotating regular nonagon and step-two star

| Dimension | Grade | Evidence |
|---|---|---|
| Mathematical correctness | Pass | Both inputs define a regular 9-gon centered at O=(0,0), with P on radius 3 at angle 0, and step 2. SVG has nine vertices and connects in step-two order. |
| Behavior / edit | Pass | Both SVGs animate `points` with an 8-second indefinite cycle. The edit changes the regular polygon step from 2 to 4, changing the star traversal. |
| Labels | Weak | O is drawn as a point, but the inspected SVG excerpt does not establish a clear title or explanatory labels for the polygon/star. |
| Limits | Fail / underspecified | “Rotating once in 8 seconds” is implemented as an 8-second vertex morph. The exported SVG evidence does not establish a rigid rotation of the star about the origin: vertex ordering changes across frames, so it may animate the star's construction rather than rotate the whole star. Confirm actual playback before treating the rotation requirement as met. |

## 3. Sphere cut at z=3 with linked planar view

| Dimension | Grade | Evidence |
|---|---|---|
| Mathematical correctness | Pass | Both first inputs call `cut(sphere(5),3).linked`. The generated interactive SVG is titled “Plane section of a sphere” and has a linked multi-view layout. For radius 5 and z=3, the section circle radius is 4. |
| Behavior / edit | Pass | Both edit inputs set the cut height to -4. The paired SVGs retain the interactive linked cut view, consistent with the new section radius 3. |
| Labels | Pass | Output has a meaningful title and the cut/view UI provides section context. |
| Limits | Not evidenced | Drag and linked-view synchronization are represented by interactive SVG markup, but the available artifact listing does not include a browser interaction trace proving synchronization under user input. |

## 4. Quadratic and tangent

| Dimension | Grade | Evidence |
|---|---|---|
| Mathematical correctness | Pass | Both use `x^2` and tangent at x=2, with point (2,4) and slope 4. The edit requests x=-1, where the point is (-1,1) and slope -2. The plotted curve and tangent change in the SVG. |
| Behavior / edit | Pass | The edit changes the tangent parameter from 2 to -1. |
| Labels | Weak | Axes and graph are present; the SVG title is only “fn”. The inputs do not request names or explanatory equation labels, so the tangent point/line are not clearly identified for a learner. |
| Limits | Mixed | Terra plots over [-3,3] and Luna over [-5,5]; both contain the requested tangent positions. This is a harmless range difference, but no explicit scale/tangent visibility limits are stated. |

## 5. Interactive horizontal mirror reflection

| Dimension | Grade | Evidence |
|---|---|---|
| Mathematical correctness | Pass (Terra) / Not established (Luna) | Terra's `optics(1,1,30,60)` output shows an incident ray, horizontal mirror, normal, and reflected ray. At incidence 30° from the normal, the reflected path is symmetric. Luna instead draws a static construction with `reflect(P,M,N)`, which is geometrically valid reflection but does not establish an interactive optics model. |
| Behavior / edit | Pass (Terra) / Fail (Luna) | Terra's interactive SVG changes the initial angle parameter 30→45 in the edit and the ray geometry changes. Luna's edit changes P's angle 150→120 in a static construction; there is no control evidenced and its initial value is not a clear movable incidence-angle control. |
| Labels | Weak | Terra output shows the optical elements, but the supplied evidence does not establish clear labels for incidence/reflection angles. Luna requests `names()` but the mirror itself is a static construction rather than an explicitly named interactive optical setup. |
| Limits | Fail (Luna) / Not evidenced (Terra) | Luna does not satisfy the requested interactive behavior. Terra's input provides `optics` arguments but no stated angle range or boundary behavior; no limit claims can be verified from first/edit alone. |

## 6. Animated odd Fourier series with spectrum

| Dimension | Grade | Evidence |
|---|---|---|
| Mathematical correctness | Mixed | Both invoke `waves(...,odd(5)).details()` and the animated SVG includes rotating-vector and waveform views plus details. Terra uses `waves(1,0,odd(5))`; Luna uses `waves(1,1,odd(5))`, so the baseline coefficient/phase setup differs. The five-harmonic count is explicit in the input, but exact series values are not readable from the compact SVG excerpt. |
| Behavior / edit | Fail / missing evidence | Terra has a first render but no `6-edit.json` or `6-edit.svg`; Luna likewise. Thus the required edit to seven harmonics is not demonstrated. |
| Labels | Pass | The SVG labels the vector panel “Rotating vectors”; `details()` requests the series/spectrum detail view. |
| Limits | Weak | The rendered SVG carries `data-fps="24"`, documenting the animation frame rate. A spectrum panel is requested, but the available evidence does not establish whether the displayed spectrum correctly contains five odd harmonics or whether the seven-harmonic edit was rendered. |

## Overall

The strongest evidence is for triangle construction, the sphere cut, and tangent edits. The principal gaps are the nonagon's rigid-rotation interpretation, Luna's static mirror construction, and the missing seven-harmonic edit artifacts for both runs. The two Fourier first inputs also disagree on their coefficient/phase argument, which should be resolved before comparing their mathematical fidelity.
