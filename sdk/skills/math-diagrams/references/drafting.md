# Engineering drawings

Start with `model()`. Lengths are in drawing units. Angles are in radians except geographic coordinates. Declare objects before use. The examples below are complete input strings.

## Geometry, measurements and reuse

```text
model();A=dot(0,0);B=dot(4,0);L=segment(A,B);D=dimension(A,B,-.6,mm,.02);show(L,D)
```

`dimension(A,B,offset,unit[,uncertainty])` constructs two witness lines, inward tips and a measurement. The sign of the offset chooses a side. Choose m, cm, mm, µm, km, in or ft. Coordinates and uncertainty use the declared unit. This command does no unit conversion or statistical inference. `leader(target,end,symbol)` points from the end back to the target.

`F=localFrame(origin,angle[,scale])` defines a common planar transform. Apply `inFrame(object,F)` separately to each member. Points, paths and faces move together. Dimension text remains upright and preserves the original units. Share a transformed corner as the next frame origin for an attached group.

```text
model();S=artwork(M0 0 L.2 0 Q.2 .2 0 .2 Z);G=lattice(1,0,.4,.8,2);T=tile(S,G,25);show(T)
```

Copy local SVG path data into `artwork`. Use explicit absolute M, L, Q, C and Z commands with decimal coordinates up to ±1000000. Maximum 128 commands. Curves use 32 samples per segment. No markup, resources, transforms or script are accepted. Observations identify artwork as local-path. Place and style instances with `place`, `material` and `use`. `tile(shape,set,limit)` takes a planar point set or lattice and checks the declared limit before expansion. Maximum 128 instances and 50000 vertices. See [outlines](outlines.md).

## Views and fields

```text
model();A=dot(0,0);B=dot(4,0);C=dot(2,2);R=contourPath(A,to(B),to(C),close());S=prism(R,1);L=sectionMesh(S,0,0,1,.5);G=ortho(L,xy);P=outline(G);H=regionOf(P);material(Cut,teal,1,.9,hatch);use(H,Cut);show(S);panel(H,G)
```

Use a simple closed contour with 3–1024 vertices for a prism. Prefer convex bases for sections. `ortho(S,xz)` projects all edges onto two distinct ordered axes, removing exact duplicates and collapsed segments. It includes hidden edges. `outline(G)` joins one closed unbranched edge loop using exact endpoint equality. `offsetMesh(S,P,d)` translates a surface along the unit normal of plane P. Recompute the section after displacement for a cut on a displaced body.

```text
model();M=patch(u,v,u*v,-1,1,-1,1,2,2);T=facetValues(M,MPa,Run17,0,10,1,4,7,9);show(T);orbitCamera(0,360,25)
```

Supply unit, provenance ID, fixed minimum and maximum, then one value per face in mesh order. Patch faces advance in u first. The blue–teal–yellow ramp is linear between four stops. Read `fieldData` for raw values, unit, source and range. The input supplies simulation results. D Draw performs no stress solve. Use up to 512 fixed faces. Use camera motion for animation. Styles, labels and changing values on calibrated layers are rejected to protect the scale.

```text
model();h=parameter(.25,-.6,.6);F=solid(x^2+y^2+z^2-1);P=plane(0,0,1,h,1.3);S=fieldSlice(F,P,40);C=levels(S,0);K=onSlice(S,C);L=profileAt(S,0);show(P,K);panel(C);panel(L)
```

The slice samples the plane's local axes on 2–64 subdivisions per side. The contour operator interpolates edge crossings. Fine features and ambiguous cells may be missed. Profiles interpolate neighboring rows. `transect(A,B,X,Y,...)` samples 2–12 ordered height graphs along a planar segment. `stratum(T,k)` is a flat distance-height section. `cutWall(T,k)` places it in space. Omit k to show all layers. Number layers from 1. Order is checked at 129 stations only.

`mercator(path)` interprets consecutive longitude and latitude pairs in degrees on a unit sphere. Supply samples less than 180° apart. Seams split at ±180°. Poles are excluded. `mapScale(P)` marks the local scale factor and `graticule(30)` draws meridians and parallels to ±80°.

## Typed connections

```text
model();A=dot(-4,-1);B=dot(-2,1);C=dot(2,-1);D=dot(4,1);X=controlVolume(A,B);Y=controlVolume(C,D);P=port(X,right,.5,material,out);Q=port(Y,left,.5,material,in);I=linkPorts(P,Q,5);M=budget(Y,material,0,1,I);show(X,Y,I)
```

Choose left, right, top or bottom, a side fraction in [0,1], a type and in or out. Material rates are kg/s and energy rates are W. Connect an output to a matching input. The rate budget sums only the listed links, then adds a nonnegative internal source and subtracts a nonnegative sink. The example accumulates 4 kg/s. Use consistent instantaneous rates and include all relevant transfers, including work or heat for energy. No missing terms are inferred. Inspect `M.accumulation` through the sample's objects.

Control and execution links take no rate and use dashes. A data link takes input and output shapes, e.g. `S=shape(3,4);T=reshape(S,2,6);L=linkPorts(P,Q,S,T)` for data ports P and Q. Shapes are descriptors of up to six positive integer dimensions. Reshaping preserves element count. Route around other equipment by positioning the volumes and ports.
