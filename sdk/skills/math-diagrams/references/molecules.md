# Molecules

Use named element sites and bonds, for example:

```
molecule();N1(0,0);H1(1,0);charge(N1,1);bond(N1,H1)
molecule();X1(0,0);C1(1,0);generic(X1);bond(X1,C1)
molecule();ring(C1,C2,C3,C4,C5,C6);skeletal();O1(2,0);bond(C1,O1)
```

Site names contain an element symbol and optional numeric index. Use `generic(site)` to declare a generic placeholder explicitly. `charge(site,integer)` records formal charge; the resulting spec includes `totalCharge` and `diagnostics`. Explicit hydrogen sites and their bonds are retained. Diagnostics flag bond orders exceeding a small set of common neutral valences and identify elements or charges whose valence is not checked. They are not a complete chemical validity test and do not infer hydrogens.

`ring(...)` places one ring, adding missing single bonds; explicitly authored ring bonds can specify higher order. `skeletal()` suppresses neutral carbon labels. Coordinates are authored in a shared plane; large differences in bond lengths can make labels overlap. Use the optional layout and annotation commands below to extend the same named graph.

`views()` opts into three side-by-side representations of the same graph. Declare `hydrogens(site,count)` for every non-hydrogen atom, including zero; counts are authored, not inferred. For example:

```
molecule();ring(N1,C1,C2,C3,C4,C5);charge(N1,1);bond(N1,C1,2);bond(C2,C3,2);bond(C4,C5,2);hydrogens(N1,1);hydrogens(C1,1);hydrogens(C2,1);hydrogens(C3,1);hydrogens(C4,1);hydrogens(C5,1);views()
```

The interactive SVG links selection of authored atoms and bonds between panels. Static and animated SVG retain the three views without selection. Each declared hydrogen has a bond and a key in the hydrogen view. Clicking it selects its parent atom. Use explicit H sites for independent selection. Coordinates and label placement are schematic and may overlap in crowded molecules. No chemical validity or valence inference is implied by these views.

Use `auto()` for a single connected tree with no authored positions. Use `fuse()` for a regular ring on an existing boundary edge. Supply its two endpoints in order, followed by new atom names. These are schematic layouts. They do not predict conformations. Dense branches can overlap.

```
molecule();auto();bond(C1,C2);bond(C2,C3);bond(C2,O);bond(O,H)
molecule();ring(C1,C2,C3,C4,C5,C6);fuse(C1,C2,C7,C8,C9,C10);skeletal()
molecule();C1(0,0);O(1,0);isotope(C1,13);bond(C1,O,2);skeletal()
```

Mass numbers are authored integers from 1 to 350. Nuclide existence or stability is unchecked. Hydrogen counts contribute to neutral valence diagnostics. Charge and unsupported elements yield explicit uncertainty.

See [Molecular geometry](molecular-geometry.md) for ring bridges, stereochemistry, Lewis and spatial panels, balance checks, periodic cells and kinetics.

In interactive `views()`, click or tap an atom or bond to select it in
all panels. Focus the SVG and use the square bracket keys to visit each
linked site in order. Escape clears the selection. For a spatial panel,
drag or use the arrows to rotate, adding Shift for small keyboard steps.
Home restores the camera while retaining the selected site.
