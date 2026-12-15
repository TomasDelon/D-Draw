# Sections and their planar views

Start with the intersection. Add `.linked` for a true-shape view in the plane. Orbit changes only the left view. The wheel zooms the entire drawing at the pointer. The plus and minus keys scale the spatial view. No UI outside the SVG is needed.

```text
cut(sphere(5),plane(2,1,2,9)).linked.inverse
cut(torus(2,.7),.38).range(-.88,.88).linked
cut(helicoid(2,1.6,2),.36).linked
S=sphere(5);H=plane(2,1,2,9);cut(S,H).linked.radius
```

- A sphere accepts a horizontal height or a plane ax+by+cz=d. The initial signed distance is d divided by the normal length. The section center is the perpendicular foot from the origin. Append `.radius` to show the triangle connecting the origin, the foot and a point on the section. At contact the circle becomes a point.
- A ring torus uses major radius R and tube radius r with R > r > 0. Horizontal cuts yield two circles, one circle at |h| = r and an empty set beyond. A helicoid uses half-width, positive pitch per turn and 1 to 3 whole turns centered about z=0. The horizontal segment rotates by 2πh/pitch. Inclined cuts are supported for spheres only.
- An optional `.range(min,max)` bounds the signed distance. Include the authored position. You can extend past contact to show an empty intersection, within three object radii. By default the limits are the sphere radius, torus tube radius or half the total helicoid height, with both signs. The faint reference circle stays fixed when the gold section disappears.
- Drag the plane directly. Up and Down adjust the signed distance. Drag elsewhere or Shift-drag to orbit, use Left and Right for azimuth or Shift with Up and Down for elevation. Scroll to zoom. Home resets. Use `.view(azimuth,elevation)` in degrees to set the starting view.
- Only `.linked.inverse` on a sphere allows dragging the planar rim. It preserves the last side of the equator. If opened exactly on the equator, move the plane first to choose the side. The current state belongs to the reader. Edit the source to change the initial state.
- Use ordinary decimals or earlier scalar names for arguments. For a plane use four numbers. For a height use a number or z=h. Named cut statements use earlier declarations only. Use [space](space.md) to compose a general 3D foot or midpoint. Use [equations](equations.md) for surface points and rotational families. The original [horizontal cuts](sections.md) remain available.

From the SDK directory use new file names. Draw produces SVG and a matching revision record. Use revision-share to carry both in one file.

```sh
node generate-cli.cjs sample 'cut(sphere(5),plane(2,1,2,9)).linked' 0
node generate-cli.cjs draw 'cut(sphere(5),plane(2,1,2,9)).linked.inverse' sphere.svg interactive
node generate-cli.cjs edit sphere.svg tilted.svg replace '2,1,2,9' '1,2,2,9'
node generate-cli.cjs edit tilted.svg loop.svg mode animated
node generate-cli.cjs revision-share loop.json loop.svg editable.svg
node generate-cli.cjs source editable.svg
```

Animation sweeps the offset over six seconds. The SVG uses sampled interpolation with extra keys near contact. Query sample for analytical geometry at a phase. A closed-form value and the interpolated pixels may differ between keys.

Use `cut(sphere(1),.6).linked.marker(25)` to select a point on the rim. Its initial angle is 25 degrees in the section basis. Drag the point on the flat view or use Shift with Left and Right. Up and Down change height. Home restores both. At tangency all angles locate the same point. The flat panel shows the true section size.
