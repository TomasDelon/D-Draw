const topics = new Map([
  ['model', ['Named objects', 'model',
    'Declare objects in order. Use graph for surfaces, plot for functions, warp for nonlinear maps. One parameter drives linked views. Use audit-drawing on source. For solvePoint, labels, swatch, animate and paintOrder see references/foundation.md.',
    "draw 'model();a=parameter(1,-1.5,1.5);F=plot(x^2,-2,2);P=at(F,a);T=tangent(F,P);handle(P);show(F,T,P);panel(dot(a,2*a))' linked.svg interactive",
    "draw 'S=sphere(2);P=plane(z=h);h=drag(-2,2);C=intersect(S,P);show(S.glass,P.faint,C.highlight)' intersection.svg interactive"]],
  ['drafting', ['Sections, dimensions, ports', 'drafting',
    'Use model() for local frames, cut planes, scalar fields and typed ports. Measure named endpoints before scaling a drawing.',
    "draw 'model();A=dot(0,0);B=dot(4,0);L=segment(A,B);D=dimension(A,B,-.6,mm,.02);show(L,D)' length.svg static",
    "draw 'model();F=solid(x^2+y^2+z^2-1);P=plane(0,0,1,.4);S=fieldSlice(F,P,32);C=levels(S,0);L=profileAt(S,0);show(C);panel(L)' profile.svg static"]],
  ['networks', ['Graphs, automata, molecules, circuits and trusses','networks',
    'Name sites with coordinates. Force resultants use model vectors. Graphs use layers and quoted transitions.',
    'draw \'graph();layer(A);layer(B);A--B("3");shortest(A,B)\' path.svg animated',
    "draw 'molecule();O1(-1,0);C(0,0);O2(1,0);bond(O1,C,2);bond(C,O2,2)' molecule.svg static",
    "draw 'truss();A(0,0);B(6,0);C(3,4);pin(A);roller(B);bar(A,C);bar(B,C);bar(A,B);load(C,0,-8)' bridge.svg interactive"]],
  ['geometry', ['Constructions', 'drawings',
    'square(A,B) lies right of A→B. Reverse for left. regular(O,P,7,2) draws a star. names().joint checks combined drags. Use segment(C,mid(A,B)) for an unmarked endpoint. M=median(C,A,B) and H=altitude(C,A,B) draw guides and name their endpoints.',
    "draw 'A=(0,0);B=(6,0);C=(2,4);triangle(A,B,C);H=altitude(C,A,B).dash;median(C,A,B);names()' geometry.svg static",
    "draw 'A=(-3,0);B=(3,0);C=(1,4);triangle(A,B,C);I=incenter(A,B,C);circle(I,foot(I,A,B))' incircle.svg static",
    "draw 'O=(0,0);P=drag(5,1,-6,6,-6,6);circle(O,2);T=contact(P,O,2,1);U=contact(P,O,2,-1);segment(P,T);segment(P,U)' tangents.svg interactive"]],
  ['constraints', ['Sliders, arcs, intersections', 'constraints',
    'nearest(P,A,B) clamps to segment AB. foot(P,A,B) uses its infinite line. slide(A,B,start,min,max) follows moving endpoints. move(P,.7) targets 70% of AB. Use onSegment to check bounds.',
    "draw 'A=(0,0);B=drag(4,0);P=slide(A,B,.4,.2,.8);segment(A,B);move(B,3,1);move(P,.7)' slider.svg interactive"]],
  ['style', ['Paint, gradients and rounded corners','composition',
    'Declare styles before the drawing. A style can inherit and override properties. Use scale(value,min,max,blue,gold) for measured values.',
    "draw 'style(soft,fill=linear(blue,gold),opacity=.24);paint(primary,soft);A=(0,0);B=(4,0);C=(0,3);triangle(A,B,C).rounded' rounded.svg static"]],
  ['sweep', ['Moving 3D cuts','solid-sections',
    'Use t in three coordinates. A marked point follows its locus. Append .details() for measurements.',
    "draw 'sweep3(0,2*pi,4);H=(0,0,t/2);P=(cos(t),sin(t),t/2);segment(H,P);mark(P);trace(P)' sweep.svg animated",
    "draw 'sliceCylinder(2,0,4,2,-1,5).details()' cylinder.svg interactive"]],
  ['space', ['3D projections', 'space',
    'Start with space(). The plane(a,b,c,d) equation is ax+by+cz=d.',
    "draw 'space();H=plane(0,0,1,1);P=(1,2,3);F=foot(P,H);slide(H,-2,2);segment(P,F);names(P,F)' projection.svg interactive"]],
  ['surfaces', ['Surfaces and tubes', 'equations',
    'Use explicit multiplication and ^ for powers. Append .tube(radius) to curve3(...).',
    "draw 'surface(sin(x)*cos(y),-pi,pi)' surface.svg interactive",
    "draw 'curve3(cos(t),sin(t),t/5,0,4*pi).tube(.08)' tube.svg interactive"]],
  ['sections', ['Plane cuts and linked views', 'linked-sections',
    'The plane coefficients mean ax+by+cz=d. Add .linked to show the section in its own plane.',
    "draw 'cut(sphere(5),plane(2,1,2,9)).linked' section.svg interactive",
    "check section.svg '[{\"onPlane\":[\"rim\",\"normal\",\"height\"]}]'"]],
  ['functions', ['Function plots, tangents and Taylor polynomials', 'analysis',
    'Use fn(expression,xmin,xmax). Write 2*x and x^3.',
    "draw 'fn(sin(x),-4,4).tangent(0).taylor(3)' function.svg interactive"]],
  ['regions', ['Region fills, implicit curves and level sets', 'lab-level',
    'implicit(f,level,bound) plots f(x,y)=level in a square with half-width bound.',
    "draw 'implicit(x^2+y^2,1,1.5)' contour.svg interactive",
    "draw 'region(annulus,1.6,.45,1.25)' region.svg interactive"]],
  ['maps', ['Linear and complex transformations', 'lab-map',
    'Read matrix entries in row order. Expressions in t use phase from 0 to 1.',
    "draw 'linearMap(1,.8,0,1,.55,-.65)' map.svg interactive"]],
  ['mechanics', ['Forces and flow', 'motion-forces',
    'Use a time driver for motion. Name the forces before computing a resultant.',
    "draw 'model();u=time(0,6.28318530718,8);B=binary(2,.6,3,5,u);show(B);cycle()' orbit.svg animated",
    "draw 'model();A=flowTrace(1,t,0,0,0,2,path,32);B=flowTrace(1,t,0,0,0,2,streak,32);show(A,B)' flow.svg static"]],
  ['light', ['Optics and states', 'fields-light',
    'Use refraction for layers, thinLens for paraxial images, electric for planar fields. Phase, spin and sky projections share model syntax.',
    "draw 'model();R=refraction(45,1.5,1,1.6,2,1);I=interfaces(R);K=directionMarks(R);show(I,R,K)' path.svg static",
    "draw 'model();S=spinor(1,0,0,1);T=pauli(S,x);G=globe(1);show(G,S,T)' state.svg interactive"]],
  ['physics', ['Fields and waves', 'lab-physics',
    'For optics(n1,n2,angle,sweep), both angles are in degrees from the normal.',
    "draw 'optics(1.5,1,25,60)' optics.svg interactive",
    "draw 'optics(1,1,25,60,1,mirror)' mirror.svg interactive",
    "draw 'waves(1,1,odd(5)).details()' harmonics.svg animated"]],
  ['proofs', ['Geometric proof animations', 'lessons',
    'Compose a lesson with ordinary geometry. Here two congruent triangles form a parallelogram.',
    "draw 'A=(0,0);B=(4,0);C=(1,2);U=(7,2).hide;V=(5,2).hide;P=slide(U,V,0);Q=shift(P,-4,0);R=shift(P,-1,-2);triangle(A,B,C).fill;triangle(P,Q,R).secondary.fill;move(P,1);once();view(-1,8,-1,3)' proof.svg animated"]],
  ['motion', ['Motion, frame export and GIF', 'drawings',
    'time(seconds) sets playback duration. frame takes a normalized phase. GIF export needs FFmpeg with librsvg.',
    "draw 'O=(0,0);P=on(O,2,0);vector(O,P);spin(P);time(4)' orbit.svg animated"]],
  ['verify', ['Check positions, orientation and motion', 'geometry',
    'local(A,B,x,y) uses AB and its left normal as axes. Test a known phase as well as a preserved quantity.',
    "draw 'A=(0,0);B=on(A,4,0);C=local(A,B,1,.5);triangle(A,B,C);spin(B)' turn.svg animated",
    `check turn.svg '[{"at":["C",0.25,[-2,4]]},{"signedArea":[["A","B","C"],4]}]'`]],
  ['edits', ['Recover and edit source', 'intent',
    'Use inspect --details to find numeric paths. Patch one argument with set-input or coupled values with set-inputs.',
    "draw 'cut(sphere(5),3).linked' original.svg interactive",
    'inspect original.svg --details',
    "patch original.svg revised.svg '{\"op\":\"set-input\",\"target\":\"cut\",\"path\":[0,0],\"value\":6}'",
    'source revised.svg',
    'inspect revised.svg cutting-plane',
    "patch revised.svg moved.svg '{\"op\":\"replace-plane\",\"target\":\"cutting-plane\",\"coefficients\":[2,1,2,-9]}'"]]
]);

function topicHelp(args) {
  if (args.length > 1) throw Error('Usage: help [topic]');
  const [name] = args;
  if (!args.length) {
    return [
      'node generate-cli.cjs help <topic>',
      ...Array.from(topics, ([topic, [summary]]) => `  ${topic}  ${summary}`)
    ].join('\n');
  }

  const topic = topics.get(name);
  if (!topic) throw Error(`Unknown help topic "${name}". Run help to list topics.`);
  const [summary, guide, hint, ...commands] = topic;
  return [
    summary,
    hint,
    'From the SDK directory, use fresh output filenames.',
    ...commands.map(command => `  node generate-cli.cjs ${command}`),
    `Syntax guide skills/math-diagrams/references/${guide}.md`
  ].join('\n');
}

module.exports = { topicHelp };
