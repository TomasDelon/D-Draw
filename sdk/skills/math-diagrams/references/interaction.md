# Camera and geometric edits

Open the interactive SVG directly or in Studio. A static SVG, a script-free animation and a GIF have no gesture handlers. An image element can also prevent an interactive SVG from handling gestures.

## Experiments and spatial drawings

Scroll at the feature of interest or pinch with two fingers. The main viewport ranges from 100% to 400% of its opening scale by default. To allow extra room, set `profile.interaction.minZoom` to a number between 0.5 and 1. For example, `{"interaction":{"minZoom":0.75}}` allows a reduction to 75%. Double-click empty background to restore the opening framing while retaining the current construction and rotation. A separate detail inset has its own magnification. Alt-drag or middle-drag to pan. Alt with an arrow key moves the viewport. Press 0 to fit when the object covers the background. Home resets the camera and authored state. In experiments, Space plays or pauses and the arrows step through time. An explicit interaction.zoom setting of false disables zoom.

Drag empty space to orbit a spatial drawing. Shift-drag overrides the plane or point in a section or local geometry study. Dragging a geometric handle should change its mathematical input. A derived point remains dependent unless an inverse is available. The classic planar editor retains its own wheel, pinch and background drag controls. In the classic editor use Escape for reset and 0 to fit. For multi-input discrete models use Left and Right for the first choice, Up and Down for the second and Shift with Up or Down for the third. Keep each choice on its own geometric handle.

| Drawing | Editable input | Constraint |
| --- | --- | --- |
| Frenet frame | Gold point | Curve parameter inside the given interval |
| Tangent plane | Gold point in space or in the domain | Point on the surface within its domain |
| Directional section | Purple handle | Direction through the selected point |
| Spatial level set | Plane or right panel | Horizontal section height |
| Sphere with .linked.inverse | Section rim | Preserve the current side of the equator. Move the plane first when the side is unknown |
| Linear map | Source, basis tips and image when invertible | Inverse drag stops at rank loss |
| Complex square | Source and image | The declared square-root branch chooses the preimage |
| Waves | Gold vector tip or waveform | Nearby phase on the vector locus. Use the waveform for large time changes |
| Pendulum | Bob | Angle at fixed rod length |
| Optics | Incoming ray | Incidence angle determines the other rays |

The older linked sphere, torus and helicoid use left-pane orbit and right-pane parameter adjustment. Shift-drag orbits from either pane. The settings of these views remain local to the live SVG. Edit the source and recompile to persist a change.
