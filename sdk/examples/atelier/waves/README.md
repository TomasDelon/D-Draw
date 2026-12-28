# Waves and light

Open an interactive SVG as its own document on a dark background. Drag the luminous ring, or the velocity arrow in [The sound barrier](sound-barrier.dd). Tab to the handle and use the arrow keys to make adjustments. Hold Shift for finer steps. Press Home to restore the initial control and Space to pause or resume. A reduced-motion preference freezes playback while leaving the geometry editable.

## Experiments

| Study | Change one thing | What to watch |
| --- | --- | --- |
| [Polarization ellipse](polarization.dd) | Move the gold ring along the projected z axis. Drag away from the ring to turn the frame. | The end of the field vector traces an ellipse. At the center this collapses into a line. Past the center the rotation reverses. |
| [The sound barrier](sound-barrier.dd) | Shorten the velocity arrow until the wavefronts pass the source. | The cone widens, the fronts meet at the source, then they spread out ahead of it. |
| [Prism dispersion](glass-spectrum.dd) | Raise the white source. | Violet bends more than red in this glass. Watch the spread of outgoing directions change. |
| [Four slits](four-slits.dd) | Drag the top slit upward. | The bright orders move closer together. Their single-slit envelope stays fixed. |
| [Total internal reflection](critical-angle.dd) | Drag the source left along the glass rim. | The transmitted ray approaches the surface while the reflected ray brightens. The blue tick marks the threshold. |
| [Two coherent sources](twin-ripples.dd) | Move the right source horizontally. Both sources move symmetrically. | New lines of cancellation appear when a half-integer wavelength difference becomes possible. |
| [Malus’s law](analyzer.dd) | Rotate the gold ring around the analyzer. | At 45 degrees the transmitted field keeps about 71 percent of its amplitude. The intensity falls to half. |
| [Two spherical surfaces](spherical-lens.dd) | Move the blue source close to the glass. | Follow the gold pair through the lens. Once the outgoing rays diverge, their dashed extensions meet at a virtual image. |

## Assumptions and observables

- **Polarization.** The transverse components are in quadrature. The signed semiaxis `minor` sets the magnitude and handedness of the second component. The drawing projects an orbitable orthogonal frame. At either extreme the electric field has constant magnitude, even though its projected orbit looks elliptical. The ribbon joins vectors at one instant.
- **Sound.** The viewing frame follows a source moving uniformly through a stationary medium. Each circle is a wavefront centered at a previous emission point. The center trails the source by the Mach number times the radius. Above Mach one the common tangent makes an angle with sine `1/mach`. The construction omits nonlinear shock dynamics. `coneSine` is meaningful when `active` is one.
- **Prism.** The direct path obeys Snell's law on both faces. The example uses an illustrative Cauchy law with wavelength in micrometers. The index ranges from about 1.587 at 700 nm to 1.6625 at 400 nm. The colors identify bands. The moving marks track equal increments of optical path. They do not model pulse propagation in a dispersive medium. `red` and `violet` are clockwise exit angles from the horizontal in radians.
- **Slits.** Assume normal monochromatic illumination and four identical rectangular openings. With phase increment 2u between adjacent apertures, the normalized sum factors into cos(u) cos(2u). The squared product multiplies the single-slit intensity. The gold radial extension measures this normalized intensity from the fixed arc. The dashed curve shows the envelope. The small semicircles at the openings illustrate wavelet emission. The polar plot uses a separate angular scale. `side` measures intensity at 30 degrees.
- **Glass boundary.** The s-polarized beam starts inside a dielectric of index 1.5. Its incidence sine is `incidence`. In air the transmitted sine reaches one when the incident sine reaches 2/3. Above that value `tir` becomes one and the reflected power fraction reaches one. Brightness emphasizes weaker rays. The model omits the evanescent field and reflection phase shifts.
- **Interference.** Two in-phase sources have equal amplitudes everywhere, ignoring spreading. The product form of their sum separates a carrier at the mean path length from an envelope set by the path difference. The moving ellipses have constant path sum. Adjacent lobes reverse the sign of the carrier. Gold dotted hyperbolas mark cancellation. `nodeX`, `nodeY` and `crestY` are measured from the midpoint.
- **Analyzer.** For a linearly polarized plane wave the transmitted field is the orthogonal projection onto the transmission axis of an ideal polarizer. The arrows show peak fields. Bright points follow instantaneous values. The right-hand polar curve gives normalized mean intensity as a function of angle. Its radius is the square of the amplitude ratio. A half turn restores both the projected vector and the intensity, reversing the signed component along the oriented axis.
- **Spherical lens.** A point source emits a fan of rays in air. Each ray intersects two spherical caps of radius 240, with vertex separation 138 and index 2.1. Snell's law is applied to the local normal at each hit. Only the directly transmitted rays are shown. The highlighted pair leaves the source at ±0.255 radians. The label S′ marks the intersection of this pair or its backward extensions. It disappears when the intersection moves outside the drawing. Other rays cross at other places, revealing spherical aberration. The signed reciprocal axial distance from the second contact to the intercept is `vergence` in inverse drawing units. It crosses zero at collimation.

## Query the same drawing

Pass a study's source text to `sdk.compileProgram(source)`. The returned function takes time in seconds and an optional object of named control values. For example, `sdk.compileProgram(source)(0,{axisAngle:Math.PI/4}).intensity` gives 0.5 to rounding precision for the analyzer.

| Study | Input | Range | Comparison |
| --- | --- | --- | --- |
| Polarization ellipse | `ellipticity` | −1 to 1 | At ±1 the transverse magnitude stays constant. |
| The sound barrier | `mach` | 0.3 to 2.46 | At 1, adding `center` and `radius` gives the same location at every time. |
| Prism dispersion | `sourceY` | 290 to 438 | Compare `violet - red` at the two limits. |
| Four slits | `spacing` | 47 to 124 | At 72 the first-order condition holds at 30°. Check `side`. |
| Total internal reflection | `incidenceAngle` | 0.38 to 1.21 radians | Compare `reflectance` at 0.7 and 0.8. |
| Two coherent sources | `spacing` | 80 to 256 | Moving from 150 to 180 opens another pair of nodes. |
| Malus’s law | `axisAngle` | −2π to 2π radians | The same intensity repeats every π. |
| Two spherical surfaces | `sourceX` | 40 to 260 | Compare `virtual` and `vergence` at 57 and 250. |

## Reuse the optical bench

Load `bench` to compute Fresnel power coefficients independently of the drawing. This calculation gives zero p-polarized reflectance at Brewster incidence.

```text
program()
s=sin(atan2(1.5,1))
load(bench)
F=fresnel(s,1,1.5)
observe(reflected,F.Rp)
```

In a scene, pass the previous train's `phaseOut` to its successor. At normal incidence the marks slow down in the second region. Keep each optical segment shorter than sixteen spacings. The following example tracks the transmitted branch.

```text
scene(440,180,2)
load(bench)
P=point(32,90)
Q=point(220,90)
R=point(408,90)
F=fresnel(0,1,1.5)
rect(220,20,196,140,#204660)
A=train(P,Q,1,51,t/duration,#ffdf94,1)
B=train(Q,R,1.5,51,A.phaseOut,#ffdf94,1-F.Rs)
emitter(P,#ffcd77,#fff7dc)
observe(exit,B.phaseOut)
```

For a curved boundary call `sphereStep(P,d,C,r,n1,n2,side)` with unit direction `d`, center `C`, radius `r` and positive indices. The near root uses side −1 for entry. The far root uses side +1 for exit. Check `valid` before using `hit` and `direction`. A miss, a crossing behind the source, or total internal reflection invalidates the transmitted branch. For a finite cap, also check that the hit lies within its aperture.

From the repository root, run `node checks/atelier-waves.cjs`. With Playwright and Chromium installed, append `--browser` to exercise touch, mouse, keyboard and playback at 360 and 720 pixels.
