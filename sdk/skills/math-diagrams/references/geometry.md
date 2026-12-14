# Geometry and motion

Start with a linked sphere. The left view uses the camera. The right view stays in the plane.

```
cut(sphere(5),3).linked.inverse.radius.view(-50,25).orbit(75,65,2).hold(.5).sweep(5,1.5).hold(.5).sweep(-3,2)
```

The animated SVG turns by the given azimuth and elevation increments in degrees, pauses, reaches tangency and moves back through the center. Durations are seconds. A sweep targets a signed perpendicular offset. Add .loop only when the final geometry and camera return to their starting state. The interactive export starts at the authored view. Drag the plane, Shift-drag to orbit or drag the flat rim on the current side of the equator. Home restores the drawing.

```
cut(sphere(5),plane(2,1,2,9)).linked.inverse.detail(3).measure
```

Wheel over the detail to magnify the rim independently. At tangency the detail disappears. Measurements use ≈ for rounded values. Use .view(azimuth,elevation) to override the initial direction.

## Reuse a planar construction

```
def(alt,X,Y,P)
 H=foot(P,X,Y)
 segment(P,H).dash
end()
A=(-3,0);B=(1,0);C=drag(-2,1);D=(1,3)
use(alt,L,A,B,C)
use(alt,R,B,D,C)
segment(A,B);segment(B,D)
move(C,-1,2)
```

The two local feet are L_H and R_H. Change an argument of one use to rebind that instance. Declare definitions before use. Up to eight definitions and sixteen instances can expand to 128 statements. Nested calls are unsupported.

## Sample a claim

```sh
node generate-cli.cjs check 'cut(sphere(5),3).linked.sweep(-3,2)' '[{"onPlane":["rim","normal","height"]},{"distance":["rim","center",0,5]}]' 49
```

The check samples 2–145 phases including the endpoints, with 25 by default. Distance takes two points and inclusive bounds. Other checks include {"perpendicular":["normal","partialU"]} and {"conserved":"energy","tolerance":0.00001}. Use names from the drawing's observations. A failing sample supplies a counterexample. A passing run establishes only the sampled values.
