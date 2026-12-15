# Networks and physical drawings

Start with the relationship the reader should see. Use short identifiers and one statement per line or separate statements with semicolons. Save a source as a .dd file. See examples/verification/networks.json for eight complete sources.

## Routes and automata

```text
graph();layer(A);layer(B,C);layer(D);A--B("4");A--C("1");C->B("1");B->D("2");C->D("8");shortest(A,D)
```

The highlighted walk costs 4. Weights are nonnegative decimal labels, defaulting to 1. Arrows are one-way. Parallel edges need distinct names. Ties use declaration order. The sample exposes walk.vertices, walk.edges and walk.cost. Unreachable destinations raise an error.

```text
graph();layout(compact);layer(E);layer(O);initial(E);final(E);E->E("0");O->O("0");E->O("1");O->E("1");run("101")
```

Each character consumes one directed transition. This word ends at E and is accepted. Change it to "10" to end at O. A run requires a unique next state per symbol and state. A missing transition on the chosen input raises an error. Empty input is allowed. Use up to 64 symbols. Read walk.accepted and active in the observations. See [graph layout](graph.md).

## Molecular structures

```text
molecule();C(0,0);O(0,1);H1(-.866,-.5);H2(.866,-.5);bond(C,O,2);bond(C,H1);bond(C,H2)
molecule();ring(N,C2,C3,C4,C5,C6);skeletal();bond(N,C2,2);bond(C3,C4,2);bond(C5,C6,2)
```

Each line is a separate drawing. An atom name uses a capital letter, an optional lowercase letter and an optional index. The index distinguishes sites of the same element. Use bond orders 1, 2 or 3. One regular ring with 3 to 12 sites has unit radius and starts on the positive x-axis. Adjacent bonds default to single. Skeletal mode hides carbon symbols. The author supplies the chemistry, including any explicit hydrogens. The renderer does not infer valence, stereochemistry, formal charge or molecular shape.

## DC resistor networks

```text
circuit();A(0,2);B(3,2);C(3,1);D(3,0);E(0,0);source(A,E,9);wire(A,B);resistor(B,C,1000);resistor(C,D,2000);wire(D,E);values();probe(C)
```

The source voltage is the first terminal potential minus the second. Use ideal voltage sources in volts, wires and positive resistances in ohms. The second terminal of the first voltage source defaults to zero. Use `ground(B)` to change the reference, or to define it for current-only excitation. `current(A,B,.002)` delivers 2 mA from A to B. The total count of non-reference bus voltages and voltage source currents cannot exceed 32. The sample reports voltage by site and signed component currents in amperes from the first site to the second. Wires merge nodes. No individual wire current is inferred. This example gives 6 V at C. Set the lower resistance to 1000 for 4.5 V. Use values() to show inputs and probe(C) for a computed voltage. Crossings connect only at shared named junctions. Up to five parallel components can share two terminals if there is sufficient routing space.

## Structural statics

```text
truss();A(0,0);B(6,0);C(3,4);pin(A);roller(B);bar(A,C);bar(B,C);bar(A,B);load(C,0,-8);values()
```

Use a planar, statically determinate, pin-jointed truss with up to 16 joints. A pin restrains both axes. A roller restrains vertical motion. Loads are joint forces in consistent units with y upward. The two supports each react upward with 4. The sloping bars carry −5 and the base carries +3. Positive force denotes tension. Use values() for signed forces. Read members and reactions from the sample. This idealized equilibrium model omits bending, buckling, deflection, material limits and safety factors.

## Force addition and moments

```text
t=drag(1,-2,2);O=dot(0,0);A=dot(3,0);B=dot(t,2);F=vector(O,A);G=vector(O,B);R=resultant(O,F,G);P=tip(R);H=segment(A,P);K=segment(B,P);handle(B);show(F,G,R.focus,B,H.auxiliary,K.auxiliary)
```

Drag B. The sample reports objects.R.sum and objects.R.moment, the sum of the cross products of each lever arm about O with its vector. Opposite forces can have a nonzero moment even when the resultant arrow disappears. The end point remains available through tip(R).

## Playback and checks

For runs and routes the static SVG shows the conclusion. For circuits, molecules and trusses it shows the whole drawing. Animated SVG cycles through steps or highlights connections in declaration order. This highlights structure and does not simulate physical time. Interactive SVG accepts arrow keys, Space and Home. Click a component to highlight it. Use wheel zoom and double-click the background to fit. Force models use their own geometric controls.

Inspect calculations with `sdk.sampleDrawing(source,1).observations`. Use the source and domain checks alongside a visual inspection. Both linear solvers reject singular or poorly conditioned systems. These educational examples do not validate real designs.

Two straight wires crossing between their terminals keep separate electrical nodes. The earlier wire has a small gap at the crossing. For a junction, split both wires at one shared named site. The gap calculation covers interior intersections of straight wire runs. Avoid overlapping collinear segments and crossings through component symbols.

## Routed schematic wires

`circuit();A(-2,0);B(2,0);C(0,-2);D(0,2);wire(A,B,via(-2,1),via(2,1));wire(C,D);source(A,C,9);resistor(B,D,1000)`

In the standalone circuit language, place up to twelve bends between two named terminals. A bend is a drawing coordinate. Only A and B join the same net. At crossings, the earlier wire has a gap. Split a wire at a named terminal to make a connection. With explicit bends, passing through a third terminal and overlapping collinear wires are rejected. Keep routes clear of component symbols. Source polarity follows endpoint order at any orientation. The long plate is toward the first terminal.
