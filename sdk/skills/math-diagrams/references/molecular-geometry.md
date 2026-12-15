# Rings, configuration and linked views

`bridge(A,B,X,...)` connects nonadjacent atoms of one ring through up to eight new atoms. The layout tries short interior arcs and rejects poor endpoint angles. For complex cages specify individual coordinates and bonds. Separate bridges may cross.

`wedge(A,B)` points toward the viewer at B. `dash(A,B)` recedes at B. Use one mark per existing single bond. `reflect(preserve)` reverses x and depth, swapping wedge and dash to preserve handedness. `reflect(mirror)` reverses x alone. Marks express authored orientation without assigning stereochemical nomenclature.

```text
molecule();ring(C1,C2,C3,C4,C5,C6);bridge(C1,C4,C7);skeletal()
molecule();C(0,0);F(1,1);Cl(-1,-1);Br(1,-1);H(-1,1);bond(C,F);bond(C,Cl);bond(C,Br);bond(C,H);wedge(C,F);dash(C,Br);reflect(preserve)
molecule();O(0,0);H1(-.8,-.6);H2(.8,-.6);bond(O,H1);bond(O,H2);hydrogens(O,0);pairs(O,2);depth(O,.3);views()
```

With `views()`, adding `depth(site,z)` activates a spatial third panel. Undeclared depths are zero. Drag that panel to orbit and press Home to reset. Select any authored atom in any view. Use explicit H sites for spatial hydrogen positions. The middle panel draws authored lone pairs and attached hydrogens. The spatial view shows connectivity at authored positions, with approximate bond depth order. Closely projected atoms can obscure each other.

## Conservation

The SDK function `compareMolecules(before,after)` takes two molecule source strings. Atom IDs map the sides of an equation. It checks element identity, mass annotations, grouped hydrogen counts per site and total charge, and returns changes in bond order. Write transferred hydrogens as explicit sites. This check makes no prediction of reaction feasibility.

Add a third argument `'resonance'` to require identical connectivity and check paired valence electrons for H, B, C, N, O and common halogens. Write `pairs(site,n)` for 0–4 lone pairs. Omitted counts are zero. Radicals are outside this model.

## Crystals and concentration

```text
model();A=dot(1,0,0);B=dot(.25,1,0);C=dot(0,0,1);U=unitCell(A,B,C);O=dot(0,0,0);P=dot(.5,.5,.5);S=basisSites(U,O,P);V=vacancy(S,P);show(U,V);orbitCamera(28,388,22)
```

```text
model();t=parameter(.5,0,4);F=plot(1/3+2/3*exp(-1.5*x),0,4);G=plot(2/3-2/3*exp(-1.5*x),0,4);P=at(F,t);Q=at(G,t);show(F,G,P,Q);label(P,A);label(Q,B);handle(P)
```

Use three independent vectors and up to 64 fractional sites. Each coordinate of 1 aliases 0. The drawing includes all boundary images and `count` counts unique representatives by exact coordinate equality. Removing a site removes its periodic copies. The second example uses normalized first-order kinetics with forward rate 1 and reverse rate 0.5. Drag A to follow both concentrations to equilibrium.
