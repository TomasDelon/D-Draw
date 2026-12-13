# Scientific capability specification: implementation edition

2026-12-13. The scientific work began on dev/scientific-expansion at the common base be7942a (portable SDK 1.2.0). The integrated checkout pairs these capabilities with the 1.3 development SDK.

This is a concise implementation edition of the longer specification delivered in the development conversation. It preserves the agreed architectural decisions and does not replace the source reference collection.

## Scope
Scientific drawings, static and interactive. Exclude document layouts, proofs, callouts, interfaces and presentation formatting. MathDocs and MathDraw are sources of scientific knowledge and test cases, not a visual design or renderer to import. Preserve the existing Math Diagrams profile, typography, geometry and interaction behavior. Scientifically encoded color is permitted when required by the data.

## Evidence and boundaries
MathDocs manifest: 16 volumes, 1,533 pages; drawing catalog: 80 foundations, 140 components and 450 planned recipes in 24 visual families. Counts are coverage references, not verified implemented features. Portable SDK: 28 registered recipes, four general compiled families (curve, projection, construction, sphere-section). Root JavaScript library: Figure2D, Plot2D, Scene3D, DirectedGraph, MathJax labels, surface and spatial composition. The scientific branch adds experimental GraphFigure compositions over DirectedGraph: circle/rounded-box nodes, original circular Bézier routing, isolated arrowhead refinement, reciprocal edges, explicit bends, and deterministic right/up/down layers. Thirteen representative compositions use one theme-aware SVG each; a shared CSS-variable palette switches light/dark presentation without regenerating the drawings. This is a trusted JavaScript drawing API, not a new portable compiled kind or an interactive graph runtime. The root library and portable SDK are distinct authoring surfaces. The SDK owns editable source, revisions, host, packaging and selective compilation.

## Knowledge routing
Mathematics (geometry, algebra, analysis, discrete structures, probability, topology, dynamics); physics (mechanics, fluids, waves, electromagnetism, optics, thermodynamics, quantum, relativity); chemistry (molecular structure, bonding, reactions, kinetics, equilibria); computer science (automata, algorithms, hardware, systems, networks, graphics); AI and data (networks, optimization, learning, dataflows); engineering (circuits, signals, structures, control, robotics, CAD); natural sciences as later extension. These are retrieval categories, not runtime packages.

## Shared capabilities
1. Planar geometry and regions.
2. Curves, plots and sampled data.
3. Fields and continuous evolution.
4. Connectivity and layout.
5. Grids, matrices and temporal events.
6. Spatial geometry and meshes.

Scientific computation and semantic glyphs are cross-cutting. Reuse existing primitives. Do not design a second DSL, renderer, theme, player or general-purpose simulation framework. Promote a helper only if it serves at least two genuinely different compositions, shares a correctness constraint, or demonstrates a measured authoring benefit.

## Authoring
Prefer exact existing compiled data specifications. For new compositions, use trusted JavaScript and existing scene functions. Validate static SVG submissions with prepareDirect/acceptDirect using the resolved SDK profile. Do not claim that direct validation proves visual or mathematical correctness. Shared live state must use the infrastructure contract; do not make a competing runtime. Add a general compiled family only after concrete evidence of need.

Keep one skill entry point, with selectively loaded domain and capability references, short signatures, deterministic defaults, runnable examples and independent invariants. No huge catalog or one renderer per topic.

## Implementation order
A. Connectivity: DFA, weighted 3-4-2 neural network, divisor-12 Hasse diagram. Verify language recognition, dimensions and weights, and exact covering relations. Then test a follow-up edit. Static in both themes first; do not equate this with interactive support.
B. Grids and events: packet exchange, scheduler timeline, attention matrix.
C. Fields and physical geometry: electrostatic dipole, ideal Venturi, thin-lens rays.
D. Spatial geometry and chemistry: molecular Lewis/VSEPR pair, mesh section, topology.
E. Broader scientific models, driven by measured reuse and authoring failure cases.

## Qualification
Require executable sources, independent scientific checks, finite geometry, deterministic output, explicit assumptions, light/dark visual checks, readable compact artwork and script-free SVG. Where interaction exists, test the actual browser and unchanged unrelated geometry. Report structural, scientific, visual, interactive and human approval independently. Measure artifact bytes, cold/warm generation, code or authoring tokens (distinguish them), revisions, and applicable p95 frame time. Test unfamiliar compositions using only public skills; do not claim independent AI autonomy from deterministic fixture tests.

Continue in the local integration checkout. Preserve both original branches and the pending scientific diff. Treat MathDocs and MathDraw as read-only references. Keep work local.
