# Five questions about motion

Each source can be compiled as an interactive drawing or queried with `ddraw run file.dd --time 1`. All dimensional assumptions are local to the example.

- [Orbital areas](kepler-areas.dd). Move the focus horizontally. Equal increments of mean anomaly sweep equal areas. The dots are equally spaced in time, so their distance shows the variation in speed. The eccentric anomaly is computed with Newton iterations.
- [Pressure head](pressure-head.dd). Slide the right pressure tap across the throat. Width is proportional to cross-sectional area at fixed depth. The tubes represent static pressure head in steady, incompressible, inviscid horizontal flow. A real outlet can lose head to friction.
- [Two double pendulums](double-pendulum.dd). Move the release point. Both systems start at rest, with identical masses and lengths and a difference of 0.005 rad in the first angle. The two components of a point hold the angles. The program integrates both with the same fourth-order method at 0.005 s for 6.6 s. Compare a smaller step before interpreting any later separation. The short shared interval limits accumulated numerical drift. The final pose is held briefly for comparison.
- [Infinite well](quantum-well.dd). Move the probe to compare the real and imaginary parts with their squared modulus. The well has unit width. The first two modes carry equal probability. Their phase frequencies have ratio 1 to 4, so the density repeats three times per full wave-function cycle. Only painted path coordinates are rounded for export.
- [Helical motion](charged-helix.dd). Change the axial speed of a positive charge and orbit the camera. The radial speed component is zero and the transverse speed is constant. The field acts perpendicular to the velocity, so the pitch changes without changing the cyclotron radius. Choose a view away from the field axis to measure axial motion.

See `checks/atelier-dynamics.cjs` in the repository for numerical comparisons, including a separate integration of the double pendulum.
