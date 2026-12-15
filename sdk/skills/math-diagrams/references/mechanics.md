# Loads, bending and plane stress

```text
model()
u=parameter(3,1,7)
B=beam(8,0,6,u,7)
V=shear(B)
M=bending(B)
show(B)
panel(V)
panel(M)
```

A simply supported span carries a linearly varying downward load per length and an optional downward point force at an interior position. Negative values reverse the load. The upper diagram scales the load envelope independently of the span. Its longer vertical stroke locates the point force. Sample B for total distributed load, its first moment about the left support, centroid and both upward reactions. A zero total gives a null centroid even when the first moment is nonzero. V and M use exact equilibrium expressions sampled on both sides of the force. The shear jump equals the force. Positive bending puts the lower face in tension. All inputs must use consistent units.

```text
model()
S=mohr(3,-3,4)
show(S)
```

Supply xx, yy and xy components of a symmetric planar stress tensor. The two dots encode perpendicular faces with opposite signed shear. The horizontal diameter gives the principal stresses. Sample S for the principal pair and the counterclockwise physical angle in radians to the larger principal direction. Isotropic stress yields a single dot and no preferred direction.
