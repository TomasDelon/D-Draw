# Choose an authoring route

Start with the relation that must survive the edit. Keep the source. Run `node generate-cli.cjs help` in the extracted package for the CLI vocabulary. Use one of these public examples, then open a detailed reference only if needed.

| Intent | Source | Details |
|---|---|---|
| Constrained planar construction | `A=(0,0);B=(4,0);P=slide(A,B,.5);segment(A,B)` | [Planar syntax](drawings.md) |
| Plot and approximant | `model();F=plot(sin(x),-2,2);T=taylor(F,0,3);show(F,T)` | [Series and limits](series.md) |
| Linked motion | `u=drag(1,-2,2);F=plot(x^2,-3,3);P=at(F,u);show(F,P);handle(P)` | [Models](model.md) |
| Surface or space curve | `curve3(cos(t),sin(t),t/4,0,6*pi).tube(.05)` | [Equations](equations.md) |
| Moving section | `cut(sphere(2),0).linked` | [Sections](sections.md) |
| Automaton | `graph();layer(A);initial(A);final(A);A->A("x");run("xx");table()` | [Execution](graph.md) |
| Chemistry | `molecule();auto();bond(C1,C2);bond(C2,O);bond(O,H)` | [Chemical limits](molecules.md) |
| Mechanical diagrams | `model();B=beam(5,2,2);V=shear(B);M=bending(B);show(B);panel(V);panel(M)` | [Mechanics](mechanics.md) |
| Shared network result | `model();A=dot(0,0);B=dot(2,0);Z=circuit(source(A,B,9),resistor(A,B,1000));show(Z)` | [Connected models](connected.md) |

Use the SDK's sampleDrawing for observation data and createRevision for an editable export. Modules such as mesh-analysis.cjs and ode.cjs also have JavaScript APIs. A module export name alone does not establish a source command. Legacy study IDs and fixed proof recipes are compatibility routes. Prefer editable equations and relationships for new illustrations. A standalone graph or molecule has its own scope. Use model objects when a solver must feed another mark.

## Canonical subset for model sources

```
program     = "model()" separator [ driver separator ] declarations display
driver      = lowerName "=" "parameter(" start "," low "," high ")"
declarations = { upperName "=" operation "(" arguments ")" separator }
display     = "show(" names ")" { separator "panel(" names ")" }
separator   = ";" | newline
```

This subset leaves out optional motion, material and annotation statements. A name starts with an ASCII letter followed by letters, digits or underscores. Use uppercase initials for unique objects and a lowercase initial for one independent parameter. Keep x, y, z, pi and e reserved. Names are case sensitive. Declare dependencies first. Expression variables such as x in plot or t in trajectory are local to the operation. Units and gate names are operation-specific. The compact drag spelling in the example includes the model header implicitly.

Use decimals or scientific form `1.5*10^(-3)`. The model arithmetic parser rejects `1.5e-3`. Write multiplication explicitly. Use ASCII powers. Exponentiation associates right. Thus `2^3^2` means 512, `-2^2` means −4, and `(-2)^2` means 4. Multiply and divide before adding or subtracting. Angles in trigonometric expressions use radians. Camera commands in degrees are documented separately. These rules describe model source, and the other routes above have distinct grammars.
