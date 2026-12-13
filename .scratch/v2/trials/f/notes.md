# Spatial authoring trial

All 16 original .dd files compiled on first use. All final SVG and JSON pairs passed revision-verify. Checked sample at phase zero and inspected SVG markup. No browser rendering, gestures, animation playback or fallback testing. Four optional visual revisions use .fix.dd. Original renders for those are in first/.

| Task | First compile | Correction | Checks and caveats |
|---|---|---|---|
|35|Pass|None|Section center (1/3,1/3,1/3), radius ≈2.944, radius segment present.|
|36|Pass|None|Interactive horizontal cut, initial h=-2 and radius √12.|
|37|Pass|Changed diagonal endpoints|First diagonal was foreshortened. Final uses a wider projection. Hidden cube edges dashed.|
|38|Pass|Removed F label on altitude|Foot is (0,0,0), in base interior. No right-angle glyph.|
|39|Pass|None|Line through (1,0,0) in y direction. Default angled orthographic view.|
|40|Pass|None|Interactive helix. Chose pitch 2. Sample has no helix coordinates.|
|41|Pass|Removed F label on normal|Foot is (1,1,0). Unit normal runs from foot to A.|
|42|Pass|Removed labels and colored input arrows blue|Cross product (0,0,-2) in green. First arrow and product project close together. Default names overlapped shafts.|
|43|Pass|None|Interactive cone, initial h=-1 and radius 2.|
|44|Pass|None|Chose R=2, h=0. Initial radius √2. Three animate elements, no script.|
|45|Pass|None|Saddle extent 1, 22 wireframe polylines. Sample returns no vertices.|
|46|Pass|None|Chose radius 2, plane x=0 hidden, section radius 2. Sphere fill opacity 0.055.|
|47|Pass|None|Interactive, center (0,0.6,0.8), radius √3, offset 1.|
|48|Pass|None|Base polygon tinted with opacity 0.17. Sample returns no vertices.|
|49|Pass|None|Arrow from origin to (1,2,2), plane offset zero.|
|50|Pass|None|Initial h=0 and radius 1.5. At phase 0.25 h=-1.5. One animate element, no script.|
