# Direct equation objects and repetitions

Issues 18 and 21 use the existing spatial renderer and editable SDK source. A statement binds a scalar or a drawable object. Dependency resolution supports forward references and reports cyclic, missing and incompatible references at the relevant statement.

```text
R=2; S=torus(R,.7); P=point(S,0,0); Q=point(0,0,0); C=chord(P,Q); show(S,P,Q,C)
N=4; V=repeat(N,point(1,0),2*pi/N); G=polygon(V); P=at(V,1); show(G,P)
N=4; V=repeat(N,point(1,0),2*pi/N); C=chord(at(V,0),at(V,1)); R=repeat(N,C,2*pi/N); show(R)
N=9; V=repeat(N,point(1,0),pi/3,1.18); S=path(V); show(S)
```

From the repository root:

```sh
source ../.ddraw-import/env.sh
node sdk/scripts/equations-build.mjs
node sdk/test-equation-objects.cjs
node sdk/test-equation-objects-patterns.cjs
node sdk/test-equations.cjs
```

- Changing `R` from 2 to 3 moves the constrained point and chord endpoint from x = 2.7 to x = 3.7. The unrelated point stays at the origin. Renaming `S` to `Ring` leaves the static SVG byte-identical.
- Changing the polygon count from 4 to 6 updates the edges and preserves the reference at index 1. The chord test compares each end to the next start, including the wraparound. The spiral test verifies increasing radii and an open path. The limit tests cover bad counts, out-of-range references, duplicate vertices and nested expansion.
- Public SDK revision recovery retained the exact source for the four examples and a standalone repeat. Static, interactive and animated SVG generation and phase sampling completed. A CLI edit from `R=2` to `R=3` recovered the revised source from the interactive SVG. Five representative legacy scenes matched the pre-change renderer byte for byte.

Rotation is about the z axis through the origin. The spiral is a finite polyline through the generated points. Interactive SVG generation and recovery were checked in Node. Browser pointer interaction was outside this verification.
