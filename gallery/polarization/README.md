# Molecular polarization studies

Open the standalone HTML offline. Rotate a molecule with the pointer. The green arrow changes the signed horizontal electric field. Home on the focused arrow sets zero. Wheel zoom is bounded and double-click restores the framing. Because the field is fixed in the screen frame, rotation probes a different direction in the molecular frame.

The four systems are a planar formic acid dimer, caffeine, trans-4-dimethylamino-4′-nitrostilbene and a lithium ion coordinated by 12-crown-4. The dimer is idealized. The other geometries use RDKit embedding and MMFF optimization. Four soft Li–O distance restraints bias the last geometry toward coordination. Dotted contacts indicate the intended hydrogen bonds and coordination. Aromatic connections are drawn with single rods. These are illustrative conformers.

The electronic calculation uses closed-shell RHF/STO-3G in PySCF. For each of three axes, subtract the density matrix at −0.001 atomic units of field from that at +0.001 and halve the difference. Use the resulting three matrices to evaluate the first-order response at fixed nuclei. The display linearly combines those responses. The maximum arrow corresponds to 0.001 atomic units. Blue indicates higher electron number density than at zero field, amber lower. ## Cloud settings

The standalone page defaults to `cloud=mist`. Append `?cloud=surface` to its URL to use the earlier sharp isosurfaces. Both modes use the same calculated response matrices. No extra controls are drawn.

Mist samples the response on a 1/7 Å lattice, including weak changes outside the surface threshold. Each visible sample contributes to a continuous projected density using bilinear weights and three separable filters. The footprint scales with the molecule. Positive and negative contributions accumulate separately. Opacity compresses the magnitude to show diffuse regions without additive glow. The colors indicate sign and relative shape, with no quantitative brightness scale. Overlapping signs can mix in projection.

In surface mode, the translucent boundaries represent changes of +0.000052 and −0.000052 electrons per cubic bohr. Both signs use the same threshold across all four drawings. Lighting conveys shape. A missing surface means the local response falls below the displayed threshold or is occluded.

The response is sampled every 1/12 Å and stored with square-root quantization. During rotation, surface nets reconstruct the two boundaries from interpolated edge crossings. The renderer keeps the frontmost visible fragment of each sign per pixel and composites those two layers in depth order. Atoms and bonds occlude more distant surfaces. This approximation omits deeper layers of the same sign. Features below the grid spacing can be missed. This minimal basis limits polarizability accuracy. There is no molecular dynamics or independent excited-state calculation.

Run from the D Draw root with Python 3.12, numpy 2.5.5, scipy 1.18.1, RDKit 2026.9.3 and PySCF 2.15.1. Node is needed to package the calculated data and the SDK Playwright environment for the browser checks.

```sh
export OMP_NUM_THREADS=2 OPENBLAS_NUM_THREADS=2
python3 gallery/polarization/calculate.py
python3 gallery/polarization/sample.py
node gallery/polarization/build.cjs
node gallery/polarization/check.cjs
```

The output is output/gallery/Polarization.html. The prototype uses Canvas for depth-buffered surface rendering and a MathJax SVG field label. No solver or external assets are needed at viewing time.

Gallery builds use the packed response grids and geometries in `gallery/polarization/data` when no locally generated mist files are present. The four interactive HTML tiles run offline in sandboxed frames. Each source toggle exposes a standalone HTML document including its data.

## Editable gallery sources

Run `python3 gallery/polarization/recover.py` from the repository root to
recreate the four response programs under `sdk/examples/verification/recovered`.
The gallery compiles the checked-in D Draw programs directly. It does not
execute this converter or the prototype when a visitor opens a drawing.

The conversion combines nearby response vectors in 0.64 Å bins and retains
154 high-magnitude samples per molecule. Projected color follows the applied
field. The colored haze is composited over the depth-sorted molecular network.
It cannot resolve volumetric occlusion or reproduce the full response grid.
Use these views for qualitative field reversal, not density measurements.
`node checks/response-orbit.cjs` exercises orbit, field reversal and reset.

## Portable gallery version

Run `python3 gallery/polarization/recover.py` to regenerate the four D Draw
programs from the cached data. The gallery projects 154 signed response bins
into soft radial gradients. It paints bonds and atoms over the mist to keep
site identity readable. This deliberately simplifies depth within the cloud.
It does not reproduce the full volume renderer described above.
