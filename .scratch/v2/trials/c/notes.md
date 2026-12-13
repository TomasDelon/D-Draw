# Spatial authoring trial

12 of 16 first attempts compiled. All final SVG/JSON pairs passed revision-verify and SVG XML parsing. Checked initial section samples, additional animation samples, script presence for interactive files and absence for animations. Browser rendering and pointer behavior untested. All files are static except 36, 40, 43, 47 (interactive) and 44, 50 (animated).

Compact space syntax only documents horizontal sections. For other tasks, I calculated the coordinates and wrote compact 2D constructions. Oblique projections use (x+.53y,z+.39y). Orthographic projections use dot products with (3,2,0)/√13 and (-6,9,13)/√286 rounded to five decimal places. These preserve the indicated geometry in a single view. No native 3D relationships or coordinate readouts are available in these constructions.

| Task | First compile | Correction and caveats |
|---|---|---|
| 35 | Invalid points | Reduced 48 samples to 32. Orthographic plane patch centered at (1,1,1)/3 with section radius √(26/3) marked. Faceted ellipse, no depth sorting. |
| 36 | Yes | Native section. Initial radius √12. Zoom and orbit documented. |
| 37 | Yes | Oblique cube. Three hidden edges dashed, one highlighted diagonal. Front bottom edge traced twice. |
| 38 | Yes | Oblique tetrahedron. Height 3, foot interior, right-angle witness along x. |
| 39 | Yes | Oblique plane patches with intersection highlighted along y. |
| 40 | Invalid points | Reduced 80 segments to 32 and mapped initial vertex. Drag the circular handle to rotate azimuth. Fixed elevation, piecewise linear helix with pitch 2. Handle on control circle can separate from projected first vertex. |
| 41 | Yes | Oblique. Normal at origin, foot at (1,1,0). |
| 42 | Yes | Orthographic, W=(0,0,-2). Angle appears foreshortened. |
| 43 | Yes | Native cone. Initial radius 2. |
| 44 | Yes | Native paraboloid, assumed R=2, h=0. Initial radius √2. Script-free SVG animation. |
| 45 | Invalid points | Reduced 9×9 mesh to 6×6. Orthographic coarse straight chords. |
| 46 | Invalid points | Reduced 48 samples to 32. Tinted disk with projected vertical circle y=0. Both halves solid. |
| 47 | Yes, partial only | Native horizontal sphere section in rotated coordinates with local z′=.6y+.8z. Correct offset, radius √3 and orbit. Cannot encode or show the requested normal in the original frame. |
| 48 | Yes | Oblique pyramid. Base tinted. |
| 49 | Yes | Orthographic plane spanned by (2,-1,0) and (2,4,-5), arrow to (1,2,2). |
| 50 | Yes | Native cylinder. Radius 1.5, starts at h=0. SVG animateTransform without script. |
