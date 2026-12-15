# Kinematics

Expressions use the existing real expression language and the variable `t`.

```text
model()
P=trajectory(cos(t),sin(t),0,6.28,200)
Q=position(P,1)
V=velocity(P,1)
A=acceleration(P,1)
show(P,Q,V,A)
```

`trajectory(x,y,start,end,samples)` samples a parametric path into a flat line. The interval must increase and samples must be an integer from 2 through 4096. `position(path,t)` returns a point; `velocity(path,t)` and `acceleration(path,t)` return arrows from the position with their components in `vector`. Time must lie in the declared interval. Derivatives use finite differences with a step of one ten-thousandth of the interval; endpoint derivatives use one-sided samples. Accuracy depends on scale and smoothness, and discontinuities or rapid oscillations can give misleading results. Nonfinite sampled values fail; finite sampling cannot detect every singularity.

```text
model()
P=rolling(2,3,1)
show(P)
```

`rolling(radius,speed,time)` gives the point initially at the ground contact of a circle rolling to the right without slipping. Radius must be positive; speed is signed. The result also records `center`, instantaneous `contact`, and angular displacement `angle` in radians. The ground is the x-axis.

Use `spring(mass,damping,stiffness,initialPosition,initialVelocity)` for the unforced oscillator. Use `displacement` to select a sample and expose position, velocity and acceleration. Mass and stiffness must be positive. Damping and time must be nonnegative. The solution uses the underdamped, critically damped or overdamped formula. Extreme inputs may exceed floating point range.

```text
u=drag(1,0,10)
S=spring(1,.2,1,2,0)
P=displacement(S,u)
show(P)
handle(P)
```

See [Motion and forces](motion-forces.md) for projected forces, coupled oscillators, two-body motion, flow and linked readings.

Use `displacement(S,start,end,steps)` for the time graph of a spring S.
The interval includes both ends. Use 2–4096 steps and nonnegative increasing
times. Samples use the same analytic solution as `displacement(S,t)`.
For direct manipulation, bind damping to a point on the curve at a fixed
positive time where the height varies monotonically with damping.

Use `waypoint(n,x0,y0,x1,y1,...)` to select a planar position at an
integer step, indexed from zero. Supply at most 257 pairs. Make the handle
the last visible point in its panel so strokes cannot intercept its hit area.
Use a direct spatial parameter for continuous motion.

`S=phasePath(f,g,x0,y0,v0,w0,T,N)` integrates two coupled second-order
equations x''=f and y''=g by fixed-step RK4. Expressions use x,y,v,w,t,
with v=x' and w=y'. Choose 2–2048 steps and positive duration.
`P=statePoint(S,a,sin(x),-cos(x))` projects the linearly interpolated
state at time a onto a plane. Check invariants and repeat with finer steps
before interpreting trajectories. Long chaotic trajectories are sensitive
to numerical error.
