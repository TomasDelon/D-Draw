# Physical scenes and solids

Start with the quantity the reader can change. Draw the body that they can move. Keep calculations and sample arrays in the program, and name only the quantities needed for the argument. Open the editable files in examples/scenes for complete programs.

## Inertial motion

```text
program(6)
x=input(0,-2,2)
u=follow(x,6,.35)
observe(displacement,x-u)
```

In a scene, use drag in place of input. The first argument must be a named scalar control. The angular frequency is in (0,100] rad/s and the damping ratio in [.01,1]. For a fixed target x, the response obeys u'' + 2ζωu' + ω²(u−x) = 0. Querying the program assumes a single change from the original target at time zero. An interactive export continues from its current position and velocity, holding the latest target over each frame interval capped at 100 ms. Home clears momentum. Reduced motion snaps to the target. An untouched still or movie has no mouse history. Planar scalar handles only. For authored forces and other equations use load(integrate) and flow4.

In inertial-tank.dd the tank follows the pointer and the signed lag excites a single free-surface mode. Its amplitude is bounded for drawing. This is a reduced model. Use follow for another spring or instrument needle by changing the target, frequency and ratio.

## Water

- load(waves) defines waveNumber(order,length), frequency(k,depth), decay(k,viscosity,t) and standingMode(position,k,amplitude,phase) with height and slope. Use SI units, positive lengths and depths, nonnegative viscosity and small slopes. The angular frequency uses finite-depth gravity-wave dispersion. Decay is the weak damping approximation exp(−2νk²t). It excludes wall friction. In damped-basin.dd each cycle starts a fresh disturbance at zero elevation. The two liquids share the same initial speed.
- In ripple-light.dd refracted power controls an overlapping footprint on the bed. The surface slope controls the exit position. Draw no incident lines in a natural water scene. The floor is a qualitative light cue, not calibrated radiance.

```text
model()
box(-1,1,-1,1,-.2,.2,24)
B=basin(.04*cos(pi*x),1,.25,.001,.35)
M=heightScale(B,4)
show(M.shaded)
```

basin(initialElevation,wetMask,depth,kinematicViscosity,time) samples x and y in metres. A positive mask is water. Other cells are impermeable. The initial velocity is zero. Use depth in m, viscosity in m²/s and time in s. Use a constant mask of 1 for an unobstructed rectangle. A positive vertical display factor exaggerates the surface. Read physical values from B before scaling. breakwater.dd uses a factor of six.

The linear shallow-water solver uses staggered velocities, conservative fluxes, explicit horizontal diffusion and zero velocity outside the active face set. The mask is resolved at cell centres. Initial elevation is limited to one quarter of depth. It rejects large waves, too many steps and empty domains. Resolve narrow gaps with several cells. No breaking waves, mixing or moving coastlines. B.samples contains x, y, elevation, hydrostatic gauge pressure in Pa at the bed and two velocity components. The solver assumes 1000 kg/m³ and gravity of 9.81 m/s². Volume is in m³ and perturbation energy in joules. The surface interpolates cell heights to corners. A camera orbit changes the view of a snapshot.

## Light

```text
program()
load(bench,optical)
a=input(.6,-1.5,1.5)
r=interfaceRay(a,1,1.52)
observe(reflected,r.R)
observe(transmitted,r.T)
```

Angles use radians from the propagation normal with absolute incidence below π/2. Use positive indices. The signed angle is relative to that normal. The existing Fresnel asset supplies the polarized coefficients. At total reflection suppress the transmitted path. Never extrapolate the limiting angle as a real ray. Use transmit(power,attenuation,distance) for Beer attenuation at nonnegative distance, diffuse(normal,incidence) for cosine illumination, and cauchy(A,B,wavelength) with positive wavelength in units matching B. The prism uses illustrative dispersion coefficients in micrometres. castShadow(source,edge,receiverY) returns hit on a horizontal receiver. Keep the receiver beyond the edge along the ray and avoid a horizontal ray. Use two extremities of an extended source to identify the penumbra.

## Solids

```text
model()
P=sites(-2,-1,2,-1,2,1,-2,1)
O=dot(0,0)
H=circle(O,.6)
M=extrudeProfile(.5,P,H)
show(M.shaded)
```

Use extrudeProfile(depth,outline,...loops) for planar through holes. Each contour closes automatically. Nested noncrossing contours toggle between solid and void irrespective of winding. Use simple separate loops in ordinary drawing units with at most 1024 vertices in total. The volume uses sampled polygon area. The isolated shaded view projects the cap as one even-odd path. Wall sorting remains approximate for overlapping concavities. This is an illustration mesh, not a certified fabrication file.

For Boolean combinations of fields use roundedBox(width,height,depth,radius) centred at the origin and placeField(field,dx,dy,dz,degrees) to rotate about z and then translate. Sample after applying union, overlap or difference. Keep the feature sizes larger than the sampling grid. Use extrudeProfile when a hole survives through the whole depth.

## Visual continuity

Use examples/atelier/waves/glass-spectrum.dd as the dispersion reference. Keep the beam continuous at both interfaces and attach wavelength labels to the emerging rays. For a free surface, load(channel) and use channel(xs,ys,left,right,rim,bed) with a single ordered waterline spanning the vessel. Keep the side walls distinct from the liquid and omit vertical reflection stripes.

In model drawings, material(Sea,blue,1,1,shaded,satin) and material(Alloy,ink,1,1,shaded,metal) opt into a continuous reflection across the projected object. Use plain shading when a gradient could be mistaken for measured data.
