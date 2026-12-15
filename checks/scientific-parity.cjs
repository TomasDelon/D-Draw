#!/usr/bin/env node
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');

const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8').trim();
const source = name => read('checks/parity-sources/' + name + '.dd');
const example = name => read('sdk/examples/studies/' + name + '.dd');
const tau = 2 * Math.PI;
const {sin, cos, hypot, sqrt, PI} = Math;
const dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0);
const minus = (a, b) => a.map((v, i) => v - b[i]);
const norm = v => v.map(x => x / hypot(...v));

function near(actual, expected, tolerance = 1e-8) {
  assert.ok(Number.isFinite(actual) && Math.abs(actual - expected) <= tolerance,
    `Expected ${expected} ± ${tolerance}, got ${actual}`);
}

function vector(actual, expected, tolerance) {
  assert.equal(actual.length, expected.length);
  actual.forEach((v, i) => near(v, expected[i], tolerance));
}

const migrations = new Map();
function entry(id, status, reason, cases, verify, animated = true) {
  assert.ok(!migrations.has(id), id);
  migrations.set(id, {status, reason, cases, verify, animated});
}

entry('trefoil', 'verified', 'An editable shaded tube preserves closure and the three top-view crossing pairs.', [
  [1,.2], [.6,.12]
].map(([r,width]) => [
  source('trefoil').replace('r=1', `r=${r}`).replace('); show(C)', `).tube(${width}).view(0,90); show(C)`), [r,width]
]), (observe, input, [r,width], parameterization) => {
  const [model] = observe(0).geometry.objects;
  near(model.tubeRadius,width);
  const curve = parameterization(model);
  vector(curve(0),curve(tau));
  for (let k=0;k<3;k++) {
    const t=PI/6+k*PI/3;
    const a=curve(t),b=curve(t+PI);
    vector(a.slice(0,2),b.slice(0,2));
    near(hypot(...a.slice(0,2)),2);
    near(a[2]-b[2],2*r*(-1)**k);
  }
});

entry('mobius', 'verified', 'The strip reverses across its seam and its single boundary closes after two turns.', [
  [source('mobius'), 1], [source('mobius').replace('w=1', 'w=.65'), .65]
], (observe, input, width, parameterization) => {
  const [surface, edge] = observe(0).geometry.objects.map(parameterization);
  for (const v of [-width, -.25, 0, .25, width]) vector(surface(0, v), surface(tau, -v));
  for (const t of [0, .75, 4, tau]) {
    vector(edge(t), surface(t, width));
    vector(edge(t + tau), surface(t, -width));
  }
  near(hypot(...minus(edge(0), edge(tau))), 2 * width);
  vector(edge(0), edge(2 * tau));
});

entry('torus-cycles', 'verified', 'The held angles produce independent closed meridian and longitude circles.', [
  ['torus(2,.7).u(.85).v(0)', [2, .7, .85]], ['torus(3,.45).u(.4).v(0)', [3, .45, .4]]
], (observe, input, [major, minor, angle], parameterization) => {
  const geometry = observe(0).geometry;
  assert.deepEqual(geometry.lines, [['u', angle], ['v', 0]]);
  const p = parameterization(geometry);
  vector(p(angle, 0), p(angle, tau));
  vector(p(0, 0), p(tau, 0));
  const center = [major * cos(angle), major * sin(angle), 0];
  for (const t of [0, .73, PI, 4.7]) {
    near(hypot(...minus(p(angle, t), center)), minor);
    near(dot(p(angle, t), [-sin(angle), cos(angle), 0]), 0);
    near(hypot(...p(t, 0)), major + minor);
    near(p(t, 0)[2], 0);
  }
});

entry('sphere-geodesic', 'verified', 'The great circle and both original marker parameters lie on the exact sphere. The former 0.8% display offset is omitted.', [
  [1,.65], [2,1.3]
].map(([r,k]) => [
  `r=${r}; k=${k}; S=sphere(r); G=curve3(r*cos(t),r*sin(t)/sqrt(1+k^2),r*k*sin(t)/sqrt(1+k^2)); P=point(G,2*pi-.6);Q=point(G,.85);show(S,G,P,Q)`,[r,k]
]), (observe, input, [radius,k], parameterization) => {
  const [,curve,p,q]=observe(0).geometry.objects;
  const circle=parameterization(curve);
  vector(p.position,circle(-.6));
  vector(q.position,circle(.85));
  vector(circle(0),circle(tau));
  vector(circle(0),[radius,0,0]);
  for (const t of [.2,PI/2,PI,4.7]) {
    const p=circle(t);
    near(hypot(...p),radius);
    near(dot(p,[0,-k,1]),0);
  }
});

entry('frenet', 'verified', 'Helix position, all three frame vectors and curvature agree at two phases and pitches.', [
  ['frenet(cos(t),sin(t),.28*t,-pi,pi,.38)', .28],
  ['frenet(cos(t),sin(t),.55*t,-pi,pi,.8)', .55]
], (observe, input, pitch) => {
  for (const phase of [0, .31]) {
    const a = observe(phase), t = a.parameter;
    vector(a.point, [cos(t), sin(t), pitch*t]);
    vector(a.tangent, norm([-sin(t), cos(t), pitch]), 1e-6);
    vector(a.normal, [-cos(t), -sin(t), 0], 1e-6);
    vector(a.binormal, norm([pitch*sin(t), -pitch*cos(t), 1]), 1e-6);
    near(a.curvature, 1/(1+pitch**2), 1e-6);
  }
});

entry('tangent-plane', 'verified', 'Gradient, partials and unit normal follow the selected point on the paraboloid.', [
  ['tangentPlane((x^2+y^2)/2,-2,2,-2,2,.7,-.3,45,2)', [.7,-.3]],
  ['tangentPlane((x^2+y^2)/2,-2,2,-2,2,-.4,1.1,45,2)', [-.4,1.1]]
], (observe, input, [x,y]) => {
  const a = observe(0);
  vector(a.point, [x, y, (x*x+y*y)/2]);
  vector(a.partialU, [1,0,x], 1e-6);
  vector(a.partialV, [0,1,y], 1e-6);
  vector(a.normal, norm([-x,-y,1]), 1e-6);
});

entry('sphere-section', 'verified', 'The editable horizontal cut yields the expected radius and area across two heights.', [
  ['cut(sphere(1),.38).radius', .38], ['cut(sphere(1),-.6).radius', -.6]
], (observe, input, h) => {
  const a = observe(0);
  near(a.height,h);
  near(a.radius,sqrt(1-h*h));
  near(a.area,PI*(1-h*h));
});

entry('torus-slice', 'verified', 'The surface and linked slice preserve both radial components and annular area.', [
  ['cut(torus(1,.36),.1).linked', .1], ['cut(torus(1,.36),-.22).linked', -.22]
], (observe, input, height) => {
  const a = observe(0), d = sqrt(.36**2-height**2);
  near(a.height,height);
  vector(a.radii,[1-d,1+d]);
  near(a.area,4*PI*d);
  const moved = observe(.25);
  assert.notEqual(moved.height, a.height);
  vector(moved.center, [0,0,moved.height]);
});

entry('orthogonal-projection', 'verified', 'The plane, two labeled spanning segments, projected point and perpendicular segment agree for two plane orientations.', [
  [2,1,2], [1,-2,2]
].map(([a,b,c]) => [
  `space();H=plane(${a},${b},${c},0);O=(0,0,0);A=(${b},${-a},0);B=(${c},0,${-a});P=(1,3,-2);F=foot(P,H);segment(O,A);segment(O,B);segment(P,F);names(A,B,P,F)`, [a,b,c]
]), (observe, input, normal) => {
  const {O,A,B,P,F} = observe(0).points;
  vector(O,[0,0,0]); vector(P,[1,3,-2]);
  near(dot(normal,A),0); near(dot(normal,B),0);
  assert.ok(hypot(...[A[1]*B[2]-A[2]*B[1],A[2]*B[0]-A[0]*B[2],A[0]*B[1]-A[1]*B[0]]) > 0);
  near(dot(normal,F),0);
  vector(minus(F,P),normal.map(n => -n*dot(P,normal)/dot(normal,normal)));
}, false);

entry('roots-unity', 'verified', 'The unit circle, indexed roots, axes and closed polygon agree for both orders.', [6,9].map(n => {
  const ids=Array.from({length:n},(_,i)=>'Z'+i);
  return [['O=(0,0).hide','Z0=(1,0)',...ids.slice(1).map((id,i)=>id+'=vertex(O,Z0,'+n+','+(i+1)+')'),
    'circle(O,1).muted','polygon('+ids+')',...ids.map((id,i)=>'symbol('+id+',z_'+i+')'),'axes()'].join(';'),n];
}), (observe,input,n,_,sdk) => {
  const {points}=observe(0);
  const {svg}=sdk.sampleDrawing(input,0);
  assert.equal((svg.match(/>z<\/text>/g)||[]).length,n);
  assert.match(svg,/<polygon /);
  for(let k=0;k<n;k++){
    vector(points['Z'+k],[cos(tau*k/n),sin(tau*k/n)]);
    assert.ok(svg.includes('>'+k+'</text>'));
  }
},false);

entry('projection-line', 'verified', 'An editable line moves the perpendicular foot, attached right-angle marker and distance.', [
  [source('projection-line'),1.4], [source('projection-line').replace('2,1.4','2,-.4'),-.4]
], (observe, input, target) => {
  for (const [phase, y] of [[0,0],[.5,target],[1,0]]) {
    const {points:{A,B,P,H},quantities} = observe(phase);
    vector(A,[0,0]);
    vector(B,[2,y]);
    vector(H,B.map(v => v*dot(P,B)/dot(B,B)));
    near(dot(minus(P,H),B),0);
    near(quantities['quantity-0'],hypot(...minus(H,P)));
  }
}, false);

entry('triangle', 'verified', 'Both legs drive the base dimension, polygonal height brace, right angle, lengths and area.', [
  [source('triangle'), [4.6,1.3]],
  [source('triangle').replace('4.6,0','2.2,0').replace('0,1.3','0,2.8'), [2.2,2.8]]
], (observe, input, target) => {
  for (const [phase,[b,h]] of [[0,[3.4,2.15]],[.5,target],[1,[3.4,2.15]]]) {
    const {points:{A,B,C},quantities} = observe(phase);
    vector(A,[0,0]); vector(B,[b,0]); vector(C,[b,h]);
    const {D,E,M,N,Q}=observe(phase).points;
    vector(D,[0,-.55]);vector(E,[b,-.55]);vector(M,[b+.48,h/2]);vector(N,[b+.24,0]);vector(Q,[b+.24,h]);
    vector(Object.values(quantities),[b,h,hypot(b,h),90,b*h/2],1e-7);
  }
}, false);

entry('fourier','verified','Odd harmonics share axes with the four disconnected square-wave branches and indexed sum.',[3,5].map(n=>{
 const terms=Array.from({length:n},(_,i)=>'sin('+(2*i+1)+'*x)/'+(2*i+1));
 const reference=['-3.4','-pi','0','pi','3.4'].flatMap((x,i,edges)=>{
  if(i===4)return [];
  const y=i%2?-1:1;
  return ['L'+i+'=('+x+','+y+').hide','R'+i+'=('+edges[i+1]+','+y+').hide','segment(L'+i+',R'+i+').dash.tertiary'];
 });
 return [['plot(4/pi*('+terms.join('+')+'),-3.4,3.4)',...reference,'S=(2.7,1).hide','note(S,S_'+(2*n-1)+',above)','axes()'].join(';'),n];
}), (observe,input,n,_,sdk)=>{
 const {points}=observe(0);
 for(let i=0;i<4;i++){
  const [x,y]=points['L'+i],[u,v]=points['R'+i];
  near(y,v); near(y,Math.sign(sin((x+u)/2)));
 }
 for(const [x,y] of sdk.expandDrawing(input).spec.traces[0].samples)
  near(y,Array.from({length:n},(_,i)=>sin((2*i+1)*x)/(2*i+1)).reduce((a,b)=>a+b)*4/PI);
},false);

entry('newton','verified','The initial point, tangent, next intercept, root and indexed iteration labels share the same x coordinate parameter.',[2,1.8].map(x=>[
 'param(k,'+x+');f(x)=x^2-2;plot(f(x),0,2.58);plot(f(k)+2*k*(x-k),1.05,2.65).tertiary;'+
 'P=(k,f(k));A=(k,0).hide;B=(k-f(k)/(2*k),0).tertiary;C=(sqrt(2),0).hide;segment(P,A).dash;note(A,x_0,below);symbol(B,x_1,below);note(C,√2,left);axes()',x
]),(observe,input,x,_,sdk)=>{
 const {A,B,P,C}=observe(0).points;
 vector(P,[x,x*x-2]);vector(A,[x,0]);vector(B,[(x+2/x)/2,0]);vector(C,[sqrt(2),0]);
 for(const [u,v] of sdk.expandDrawing(input).spec.traces[1].samples)near(v,2*x*(u-B[0]));
},false);

entry('diffraction', 'verified', 'The continuous sinc function retains the central maximum and zero slopes at both selected minima.', [1,2].map(n => [
  `fn(sinc(x)^2,-10,10).tangent(${n*PI})`,n
]), (observe,input,n,_,sdk) => {
  const a = observe(0);
  near(a.x,n*PI);
  near(a.y,0);
  near(a.slope,0,1e-6);
  assert.equal(a.branches,1);
  assert.equal(a.holes.length,0);
  const peak=sdk.sampleDrawing(input.replace(String(n*PI),'0'),0).observations;
  near(peak.y,1);
  near(peak.slope,0,1e-7);
});

entry('beats', 'verified', 'The displacement agrees with the sum of both cosine terms. The direct amplitude form draws both signed envelopes.', [4,5].map(w => [
  `oscillation(cos(${w-3}*t/2),${w+3}*t/2,15)`,w
]), (observe,input,w) => {
  for (const phase of [.05,.2,.5]) {
    const a = observe(phase), t = 15*phase;
    near(a.time,t);
    near(a.value,cos((w-3)*t/2)*cos((w+3)*t/2));
    vector(a.bounds,[cos((w-3)*t/2),-cos((w-3)*t/2)]);
  }
});

function equation(id, status, reason, cases, oracle) {
  entry(id, status, reason, cases, (observe,input,expected,parameterization) =>
    oracle(parameterization(observe(0).geometry), expected));
}

entry('paraboloid', 'verified', 'Three editable normal segments attach to the quadratic mesh and follow the analytic normal.', [.5,1].map(k => [
  `k=${k}; L=.38; S=surface(k*(x^2+y^2),-1.6,1.6); f=.7; g=.8; A=point(S,f,0); B=point(S,0,g); C=point(S,-f,-g); N=chord(A,point(f-2*k*f*L,0,k*f^2+L)); M=chord(B,point(0,g-2*k*g*L,k*g^2+L)); O=chord(C,point(-f+2*k*f*L,-g+2*k*g*L,k*(f^2+g^2)+L)); show(S,N,M,O)`, k
]), (observe,input,k,parameterization) => {
  const [surface,...normals]=observe(0).geometry.objects;
  const p=parameterization(surface);
  for (const [i,[x,y]] of [[.7,0],[0,.8],[-.7,-.8]].entries()) {
    const [start,end]=normals[i].points;
    vector(start,[x,y,k*(x*x+y*y)]);
    vector(start,p(x,y));
    const direction=minus(end,start);
    near(direction[2],.38);
    near(dot(direction,[1,0,2*k*x]),0);
    near(dot(direction,[0,1,2*k*y]),0);
  }
});

equation('saddle', 'verified', 'Two axial profiles have opposite quadratic signs.', [
  [example('saddle-surface'), .5], ['surface(x^2-y^2,-1.7,1.7)',1]
], (p,k) => {
  vector(p(.7,0),[.7,0,.49*k]);
  vector(p(0,-.7),[0,-.7,-.49*k]);
});

equation('sphere-grid', 'verified', 'Latitude rings and meridians lie on the authored sphere at both radii.', [
  ['sphere(1).u(pi/4).v(.4)',1], ['sphere(1.7).u(pi/4).v(.4)',1.7]
], (p,r) => {
  for (const [u,v] of [[PI/4,0],[PI/4,PI/2],[0,.4],[PI,.4]]) {
    near(hypot(...p(u,v)),r);
    near(p(u,v)[2],r*sin(v));
  }
  vector(p(0,.4),p(tau,.4));
});

equation('cone', 'verified', 'Generatrices are straight and the horizontal rings scale linearly with height.', [
  ['surface(v*cos(u),v*sin(u),v,0,2*pi,0,2)',1],
  ['surface(.7*v*cos(u),.7*v*sin(u),v,0,2*pi,0,2)',.7]
], (p,k) => {
  vector(p(.8,0),[0,0,0]);
  vector(p(.8,2),p(.8,1).map(v => 2*v));
  near(hypot(...p(.8,2).slice(0,2)),2*k);
});

entry('helix', 'verified', 'Radius, pitch and the editable axial segment agree at two pitches.', [1,2].map(p => [
  `p=${p}; a=-1.25; b=a+5*p/2; C=curve3(cos(t),sin(t),a+p*t/(2*pi),0,5*pi); Z=chord(point(0,0,a-.2),point(0,0,b+.2)); show(C,Z)`,p
]), (observe,input,pitch,parameterization) => {
  const [curve,axis]=observe(0).geometry.objects;
  const p=parameterization(curve);
  near(hypot(...p(.5).slice(0,2)),1);
  vector(minus(p(.5+tau),p(.5)),[0,0,pitch]);
  vector(axis.points[0],[0,0,-1.45]);
  vector(axis.points[1],[0,0,-1.05+2.5*pitch]);
});

entry('lissajous', 'verified', 'An editable shaded tube follows the three oscillations and closes.', [
  [.4,.035], [.8,.025]
].map(([shift,width]) => [
  `curve3(sin(3*t+${shift}),sin(4*t),sin(5*t+.9)).tube(${width}).view(0,90)`, [shift,width]
]), (observe,input,[shift,width],parameterization) => {
  const [model]=observe(0).geometry.objects;
  near(model.tubeRadius,width);
  const p=parameterization(model);
  vector(p(0),p(tau));
  vector(p(.13),[sin(.39+shift),sin(.52),sin(1.55)]);
  const t=(PI-shift)/3;
  const a=p(t),b=p(t+PI);
  vector(a.slice(0,2),b.slice(0,2));
  near(a[2]-b[2],2*sin(5*t+.9));
});

entry('torus-knot','verified','A named torus and curve share radii. Two and three full windings close on the torus.', [ .7,.45 ].map(r => [
  `r=${r}; S=torus(2,r); K=curve3((2+r*cos(3*t))*cos(2*t),(2+r*cos(3*t))*sin(2*t),r*sin(3*t)); show(S,K)`,r
]), (observe,input,r,parameterization) => {
  const [,p] = observe(0).geometry.objects.map(parameterization);
  vector(p(0),p(tau));
  let last;
  const wind = [0,0];
  for (let k=0;k<=60;k++) {
    const [x,y,z] = p(k*tau/60);
    near(hypot(hypot(x,y)-2,z),r);
    const angles = [Math.atan2(y,x), Math.atan2(z,hypot(x,y)-2)];
    if (last) angles.forEach((v,i) => {const d=v-last[i]; wind[i]+=Math.atan2(sin(d),cos(d));});
    last=angles;
  }
  vector(wind,[2*tau,3*tau]);
});

equation('catenoid', 'verified', 'The marked waist and cosh profile agree at two waist radii.', [
  [example('catenoid'),1],
  ['surface(1.3*cosh(v/1.3)*cos(u),1.3*cosh(v/1.3)*sin(u),v,0,2*pi,-1.2,1.2).v(0)',1.3]
], (p,r) => {
  near(hypot(...p(.4,0).slice(0,2)),r);
  near(hypot(...p(.4,.8).slice(0,2)),r*Math.cosh(.8/r));
  near(p(.4,.8)[2],.8);
});

entry('sphere-slice','verified','A shared rim point follows height and an independent planar bearing in both projections.',
 [[.8,1.12],[1.4,2.1]].map(([u,phi])=>['cut(sphere(1),'+cos(phi)+').linked.marker('+(u*180/Math.PI)+')',[u,phi]]),
 (observe,input,[u,phi],_,sdk)=>{
  near(observe(0).height,cos(phi));
  const svg=sdk.sampleDrawing(input,0).svg;
  const m=svg.match(/data-longitude="flat" cx="([^"]+)" cy="([^"]+)"/);
  vector([+m[1],+m[2]],[548+120*sin(phi)*cos(u),180-120*sin(phi)*sin(u)]);
 },true);

entry('helicoid','verified','The linked line section follows height with direction πh and constant half-length.', [
  ['cut(helicoid(2,2,1),.28).linked',.28], ['cut(helicoid(2,2,1),-.42).linked',-.42]
], (observe,input,height) => {
  near(observe(0).height,height);
  for (const phase of [0,.25]) {
    const {height:h,endpoints:[a,b]} = observe(phase);
    for (const p of [a,b]) {
      near(p[2],h);
      near(hypot(...p.slice(0,2)),2);
      near(dot(p,[-sin(PI*h),cos(PI*h),0]),0);
    }
    vector(minus(a,[0,0,h]),minus([0,0,h],b));
  }
});

entry('complex-square','verified','The linked domain and image tracers agree throughout a winding, including the mapped grid probe.', [
  [example('cycle-maplab-square')+'.details()',1],
  ['complexMap(square,1.3,.8,1,pi,principal).details()',1.3]
], (observe,input,r) => {
  for (const phase of [0,.13,.43]) {
    const a=observe(phase), [x,y]=a.input;
    near(hypot(x,y),r);
    vector(a.image,[x*x-y*y,2*x*y]);
    a.gridProbe.forEach((v,i) => vector(v,[1-(i-1)**2,2*(i-1)]));
  }
});

for (const [id,a,b,c,d,reason] of [
  ['matrix',1,1,0,1,'The shear and transformed basis match the displayed matrix.'],
  ['eigenvectors',2,0,0,.5,'The displayed matrix, named basis vectors and both eigenvalues agree.']
]) {
  entry(id,'verified',reason, [[a,b,c,d],[a+.3,b,c,d-.1]].map(m => [
    `math(.5,.105,"A=[[${m[0]},${m[1]}],[${m[2]},${m[3]===.5?"1/2":m[3]}]]");linearMap(${m},.5,-.4).details()`,m
  ]),(observe,input,[aa,bb,cc,dd],_,sdk) => {
    const svg=sdk.sampleDrawing(input,0).svg;
    assert.match(svg,/data-math-note/);
    assert.ok(svg.includes('e₁')&&svg.includes('e₂'));
    const s=observe(0);
    vector(s.columns[0],[aa,cc]); vector(s.columns[1],[bb,dd]);
    vector(s.image,[.5*aa-.4*bb,.5*cc-.4*dd]);
    near(s.signedArea,aa*dd-bb*cc);
    if (id==='eigenvectors') for (const [i,value] of [aa,dd].entries()) {
      near(s.eigenlines.lines[i].value,value);
      near(Math.abs(s.eigenlines.lines[i].direction[i]),1);
    }
  },false);
}

entry('tangent','verified','The point and tangent slope agree with the quadratic derivative at two authored inputs.', [1,.6].map(x => [
  `fn(x^2,-4,4).tangent(${x}).symbols()`,x
]), (observe,input,x) => {
  const a=observe(0);
  near(a.x,x); near(a.y,x*x); near(a.slope,2*x,2e-6);
});

entry('taylor','verified','Sine and both indexed approximations appear simultaneously, including the dashed cubic.', [1,.75].map(k=>[
  'param(k,'+k+');plot(k*sin(x),-3.25,3.25);plot(k*(x-x^3/6),-2.9,2.9).dash.tertiary;plot(k*(x-x^3/6+x^5/120),-3.15,3.15).secondary;'+
  'S=(-2,1.55).hide.primary;C=(-.5,1.55).hide.tertiary;Q=(1,1.55).hide.secondary;note(S,sin,above);note(C,T_3,above);note(Q,T_5,above);axes()',k
]), (observe,input,k,_,sdk)=>{
 const curves=sdk.expandDrawing(input).spec.traces;
 assert.equal(curves.length,3);
 assert.equal(curves[1].dashed,true);
 curves.forEach((c,j)=>c.samples.forEach(([x,y])=>near(y,k*[sin(x),x-x**3/6,x-x**3/6+x**5/120][j])));
 const svg=sdk.sampleDrawing(input,0).svg;
 for(const label of ['sin','3','5'])assert.ok(svg.includes('>'+label+'</text>'));
},false);

entry('integral','verified','The linked fill and moving bound follow the exact cubic antiderivative shown above the plot.', [1,.7].map(b => [
  `math(.25,.095,"∫_0^b x^2 dx = {b^3}/3");region(between,x^2,0,0,${b},0,1.5,2,1.25).details()`,b
]), (observe,input,b) => {
  near(observe(0).b,b);
  for (const phase of [0,.25,.5]) {
    const a=observe(phase);
    near(a.signedArea,a.b**3/3,3e-6);
  }
});

entry('phase-portrait','verified','All three energy contours share a tangent field with the equilibrium marked.',[1,.8].map(k=>[
 'field(y,-x,-4,4,-2,2,9,5);O=(0,0);'+[.9,1.6,2.3].map(r=>'circle(O,'+r*k+')').join(';')+';E=(2.5,1.5).hide;note(E,E);axes()',k
]),(observe,input,k,_,sdk)=>{
 const spec=sdk.expandDrawing(input).spec;
 vector(spec.shapes.map(s=>s.radius),[.9*k,1.6*k,2.3*k]);
 assert.equal(spec.traces.length,44);
 for(const {samples:[[x,y],[u,v]]} of spec.traces)near((u-x)*(x+u)+(v-y)*(y+v),0);
},false);

entry('damped-flow','verified','Two analytic orbits and the field share a varying underdamped coefficient.',[.18,.27].map(c=>{
 const w='sqrt(1-t^2)',f='sin('+w+'*u)/'+w,g='cos('+w+'*u)';
 const paths=[[1.45,0],[-.65,.75]].map(([x,y])=>'path(exp(-t*u)*('+x+'*'+g+'+('+y+'+t*'+x+')*'+f+'),exp(-t*u)*('+y+'*'+g+'-('+x+'+t*'+y+')*'+f+'),0,0,13)');
 return ['sweep3('+c+',.65,4);A=(1.45,0,0);B=(-.65,.75,0);mark(A);mark(B);field(y,-x-2*t*y,-2,2,-1.4,1.4,14,10);'+paths.join(';'),c]
}),observe=>{
 for(const phase of [0,.25,.5]){
  const {layers,t:c}=observe(phase);
  layers.slice(1).forEach((samples,j)=>{
   const [x,y]=j?[-.65,.75]:[1.45,0],w=sqrt(1-c*c);
   samples.forEach((p,i)=>{
    const t=13*i/(samples.length-1),a=Math.exp(-c*t)*cos(w*t),b=Math.exp(-c*t)*sin(w*t)/w;
    vector(p,[a*x+b*(y+c*x),a*y-b*(x+c*y),0]);
   });
  });
 }
},true);

entry('cassini','verified','Two moving level sets with labeled foci plus an exact rational parametrization at contact. Implicit sampling alone can flag the crossing as uncertain.', [
  ['implicit(((x-1)^2+y^2)*((x+1)^2+y^2),.75,2,1.25,pin(-1,0,F₁),pin(1,0,F₂)).details()',[2,1]],
  ['implicit(((x-1)^2+y^2)*((x+1)^2+y^2),1.25,2,.75,pin(-1,0,F₁),pin(1,0,F₂)).details()',[1,2]],
  ['plot(sqrt(2)*cos(t)/(1+sin(t)^2),sqrt(2)*cos(t)*sin(t)/(1+sin(t)^2),0,2*pi);A=(-1,0);B=(1,0);symbol(A,F_1);symbol(B,F_2)',null]
],(observe,input,counts,_,sdk)=>{
  if(!counts){
    const pts=sdk.expandDrawing(input).spec.traces[0].samples;
    pts.forEach(([x,y])=>near(((x-1)**2+y*y)*((x+1)**2+y*y),1));
    vector(pts[64],[0,0]);vector(pts[192],[0,0]);
    assert.ok(pts[63][1]*pts[63][0]>0&&pts[191][1]*pts[191][0]<0);
    return;
  }
  for(const [i,phase] of [0,.5].entries()){
    const a=observe(phase);
    assert.equal(a.closedComponents,counts[i]);
    a.samples.forEach(([x,y])=>near(((x-1)**2+y*y)*((x+1)**2+y*y),a.level,1e-6));
  }
  near(observe(.25).level,1);
  assert.ok(observe(.25).topologyUncertain);
});

entry('studio-lens','verified','Disk overlap, contact and paired boundary points agree through separation.', [1,1.2].map(r => [
  `region(lens,${r},0,${2.5*r},intersections)`,r
]), (observe,input,r) => {
  near(observe(0).area,PI*r*r);
  for (const phase of [.2,.4,.5]) {
    const a=observe(phase), d=a.separation;
    const theta=Math.acos(Math.min(1,d/(2*r)));
    near(a.area,r*r*(2*theta-sin(2*theta)));
    assert.equal(a.intersections.length,d>2*r?0:d===2*r?1:2);
    for(const [x,y] of a.intersections)for(const sign of [-1,1])near(hypot(x+sign*d/2,y),r);
    assert.equal(a.contact,d<2*r?'overlap':d===2*r?'tangent':'disjoint');
  }
});

equation('viviani', 'verified', 'The figure eight lies on both the sphere and tangent cylinder and meets itself where the cylinder is tangent to the sphere.',
  [1,1.4].map(r => [`curve3(${r}*(1+cos(t))/2,${r}*sin(t)/2,${r}*sin(t/2),0,4*pi)`,r]),
  (p,r) => {
    vector(p(0),p(tau));
    vector(p(0),p(2*tau));
    assert.ok(p(PI)[2]>0 && p(3*PI)[2]<0);
    for (const t of [.43,1.4,PI,5.1,7.3,10.6]) {
      const [x,y,z]=p(t);
      near(hypot(x,y,z),r);
      near(hypot(x-r/2,y),r/2);
    }
  });

equation('monkey-saddle', 'verified', 'The degenerate center and three alternating rising and falling directions agree.',
  [1,.6].map(k => [`surface(${k}*(x^3-3*x*y^2),-1.6,1.6)`,k]),
  (p,k) => {
    vector(p(0,0),[0,0,0]);
    for (let i=0;i<6;i++) {
      const t=i*PI/3;
      near(p(.5*cos(t),.5*sin(t))[2],k*(-1)**i/8);
    }
    const epsilon=1e-4;
    near((p(epsilon,0)[2]-p(-epsilon,0)[2])/(2*epsilon),0,2e-8);
    near((p(epsilon,0)[2]+p(-epsilon,0)[2])/epsilon**2,0);
  });

equation('spherical-spiral','verified','The spiral starts and ends at opposite poles and keeps its authored angular winding on the sphere.',
  [5,3].map(n => [`curve3(sin(t)*cos(${2*n}*t),sin(t)*sin(${2*n}*t),cos(t),0,pi)`,n]),
  (p,n) => {
    vector(p(0),[0,0,1]); vector(p(PI),[0,0,-1]);
    let previous, winding=0;
    for (let i=1;i<200;i++) {
      const [x,y,z]=p(i*PI/200);
      near(hypot(x,y,z),1);
      const angle=Math.atan2(y,x);
      if (previous!==undefined) winding+=Math.atan2(sin(angle-previous),cos(angle-previous));
      previous=angle;
    }
    near(winding,n*tau*198/200);
  });

equation('cone-spiral','verified','Radius and height grow linearly while the curve winds on the cone.',
  [4,3].map(n => [`curve3(t*cos(${2*n}*pi*t),t*sin(${2*n}*pi*t),t,0,1)`,n]),
  (p,n) => {
    vector(p(0),[0,0,0]); vector(p(1),[1,0,1]);
    for (const t of [.12,.4,.73]) {
      const [x,y,z]=p(t);
      near(hypot(x,y),t); near(z,t);
      near(dot([x,y],[-sin(n*tau*t),cos(n*tau*t)]),0);
    }
  });

entry('cycloid','verified','The rolling center, contact, tracer and circumference agree through two complete arches.',
  [1,.7].map(r => [`locus(cycloid,${r},2)`,r]), (observe,input,r) => {
    for(const phase of [0,.125,.25,.5,.75,1]){
      const {center,contact,tracer}=observe(phase), angle=2*tau*phase;
      vector(center,[r*angle,r]);
      vector(contact,[r*angle,0]);
      vector(tracer,[r*(angle-sin(angle)),r*(1-cos(angle))]);
      near(hypot(...minus(tracer,center)),r);
    }
  });

entry('rose','verified','The signed radial trace and planar point agree, including negative radii and crossings of the origin.',
  [3,4].map(n=>[`polar(cos(${n}*t)).symbols()`,n]),(observe,input,n)=>{
    for(const t of [0,PI/(2*n),PI/n,PI,1.3*PI,tau]){
      const a=observe(t/tau),r=cos(n*t);
      near(a.radius,r);
      vector(a.point,[r*cos(t),r*sin(t)]);
    }
  });

entry('damped-wave','verified','Exponential decay, displacement and both signed envelopes agree throughout the original interval.',
  [6,4].map(d=>[`oscillation(exp(-t/${d}),3*t,15)`,d]),(observe,input,d)=>{
    for(const t of [0,PI/6,PI/3,6,9,15]){
      const a=observe(t/15),r=Math.exp(-t/d);
      near(a.value,r*cos(3*t));vector(a.bounds,[r,-r]);
    }
  });

entry('normal-area','verified','Central Gaussian probability and symmetric endpoints match tabulated one- and two-deviation intervals.',
  [['gaussian(0,1,1).details()',.6826894921370859],['gaussian(0,1,2).details()',.9544997361036416]],(observe,input,p)=>{
    near(observe(0).probability,0);
    near(observe(1).probability,p);
    const k=p<.9?1:2;
    vector(observe(1).interval,[-k,k]);
  });

entry('normal','verified','Density, formula, scale, peak guide and numbered axis share the standard deviation.',
  [1,2].map(s=>[`math(.77,.12,"φ(x)={1}/{${s===1?'':s}√(2π)}e^{−{x^2}/{${2*s*s}}}");gaussian(0,${s}).ticks().details()`,s]),(observe,input,s,_,sdk)=>{
    const svg=sdk.sampleDrawing(input,0).svg;
    assert.ok(svg.includes('data-math-note')&&svg.includes('>−'+3*s+'</text>'));
    near(observe(.5).density,1/(s*sqrt(tau)));
    near(observe(.625).density,Math.exp(-.5)/(s*sqrt(tau)));
    near(observe(.375).density,observe(.625).density);
  });

entry('derivative','verified','A shared symbolic derivative drives the moving tangent and the linked ordinate, including zero slope.',
  [2,3].map(d=>[`derivative((x^3-3*x)/${d},-2.2,2.2).details()`,d]),(observe,input,d)=>{
    for(const t of [0,.25,.5,.75,1]){
      const x=4.4*t-2.2,p=observe(t);
      near(p.x,x);near(p.value,(x*x*x-3*x)/d);near(p.slope,(3*x*x-3)/d);
    }
  });

entry('critical-points','verified','Two labeled extrema on the cubic agree with the analytic roots of the derivative and their classifications.',
  [1,.8].map(r=>[`derivative(x^3-${3*r*r}*x,-2.08,2.08).extrema().details()`,r]),(observe,input,r)=>{
    const [max,min]=observe(0).extrema;
    assert.equal(max.kind,'maximum');assert.equal(min.kind,'minimum');
    near(max.x,-r);near(min.x,r);near(max.value,2*r**3);near(min.value,-2*r**3);
  });

entry('cylindrical-helix','verified','Surface and overlap order sampled at two scales and both materials by spatial-depth150.',
  [1,1.4].map(r=>[`r=${r}; S=surface(r*cos(u),r*sin(u),v,0,2*pi,-1.25,1.25).translucent; C=curve3(r*cos(t),r*sin(t),t/(2*pi)-1.25,0,5*pi); show(S,C)`,r]),
  (observe,input,r,parameterization)=>{
    const [surface,curve]=observe(0).geometry.objects.map(parameterization);
    for(const t of [0,.7,PI,5*PI]) {
      const p=curve(t);
      vector(p,surface(t,t/tau-1.25));
      near(hypot(p[0],p[1]),r);
    }
    vector(minus(curve(tau),curve(0)),[0,0,1]);
  });

entry('hyperboloid','verified','Surface and overlap order sampled at two scales and both materials by spatial-depth150.',
  [1,1.4].map(r=>[`r=${r}; S=surface(r*cosh(v)*cos(u),r*cosh(v)*sin(u),r*sinh(v),0,2*pi,-1.1,1.1).translucent; A=curve3(r,r*t,r*t,-1.3,1.3); B=curve3(r,-r*t,r*t,-1.3,1.3); show(S,A,B)`,r]),
  (observe,input,r,parameterization)=>{
    const [surface,a,b]=observe(0).geometry.objects.map(parameterization);
    vector(a(0),b(0)); vector(a(0),surface(0,0));
    for(const t of [-1.3,-.4,0,.8,1.3]) for(const curve of [a,b]) {
      const [x,y,z]=curve(t);
      near(x*x+y*y-z*z,r*r);
      vector(curve(t),curve(0).map((v,i)=>v+t*(curve(1)[i]-v)));
    }
    for(const [u,v] of [[.2,-.8],[2,.7]]) {
      const [x,y,z]=surface(u,v); near(x*x+y*y-z*z,r*r);
    }
  });

equation('klein','verified','Surface and overlap order sampled at two scales and both materials by spatial-depth150.',
  [1,1.3].map(s=>[`surface(${s}*(2.2+cos(u/2)*sin(v)-sin(u/2)*sin(2*v))*cos(u),${s}*(2.2+cos(u/2)*sin(v)-sin(u/2)*sin(2*v))*sin(u),${s}*(sin(u/2)*sin(v)+cos(u/2)*sin(2*v)),0,2*pi,0,2*pi).translucent`,s]),
  (p,s)=>{
    for(const v of [0,.4,1.8,PI,4.2]) vector(p(0,v),p(tau,-v));
    for(const u of [.2,2,5]) vector(p(u,0),p(u,PI));
    near(hypot(...p(0,0)),2.2*s);
  });

entry('triangulated-sphere','verified','A 16 by 8 triangular sphere has 224 nondegenerate faces at both radii. checks/topology150.cjs checks edge pairing and Euler characteristic.',
  [1,1.4].map(r=>[`r=${r}; S=sphere(r).mesh(16,8).triangles.wireframe; show(S)`,r]),
  (observe,input,r,parameterization)=>{
    const [surface]=observe(0).geometry.objects;
    assert.deepEqual(surface.mesh,[16,8]);assert.equal(surface.triangles,true);
    const p=parameterization(surface);
    for(let i=0;i<=16;i++)for(let j=0;j<=8;j++)near(hypot(...p(i*PI/8,j*PI/8-PI/2)),r);
  });

require('./parity-data150.cjs')({entry,near,vector});
require('./parity-graphs150.cjs')({entry,assert});
require('./parity-analysis150.cjs')({entry,assert,near,vector});

function requireSvg(svg) {
  assert.match(svg, /<svg\b/);
  assert.match(svg, /<\/svg>\s*$/);
  assert.doesNotMatch(svg.split('<script')[0], /\b(?:NaN|Infinity)\b/);
}

function animationSvg(sdk,input) {
  const svg = sdk.generateDiagram(input,{format:'animated-svg'}).svg;
  requireSvg(svg);
  assert.match(svg,/<animate(?:Transform)?\b/);
  assert.doesNotMatch(svg,/<script\b/);
}

async function main() {
  const historicalModules = /^(?:studies|originals|original-scenes)\.cjs$/;
  // Install before requiring the SDK. Treat even a caught access as a test failure.
  const load = Module._load;
  const attempts = [];
  Module._load = function (request, ...args) {
    if (historicalModules.test(path.basename(request))) {
      attempts.push(request);
      throw new Error('Example lookup disabled: '+request);
    }
    return load.call(this,request,...args);
  };
  const failed = [];
  const {parameterization} = await import('../engine/src/equations.js');
  const sdk = require(process.env.DDRAW_SDK ?? '../sdk');
  try {
    for (const [id,row] of migrations) {
      if (!row.cases.length) continue;
      try {
        for (const [input,expected] of row.cases) {
          const samples = new Map();
          const observe = phase => {
            if (!samples.has(phase)) {
              const frame = sdk.sampleDrawing(input,phase);
              requireSvg(frame.svg);
              samples.set(phase,frame.observations);
            }
            return samples.get(phase);
          };
          row.verify(observe,input,expected,parameterization,sdk);
          if (id === 'orthogonal-projection') {
            const svg = sdk.sampleDrawing(input,0).svg;
            assert.equal([...svg.matchAll(/<polyline\b/g)].length,3);
            for (const name of ['A','B','P','F']) assert.match(svg,new RegExp(`>${name}</text>`));
          }
        }
        const [[input],[edited]] = row.cases;
        const poster = sdk.generateDiagram(input,{format:'static-svg'}).svg;
        const editedPoster = sdk.generateDiagram(edited,{format:'static-svg'}).svg;
        requireSvg(poster);
        requireSvg(editedPoster);
        if (poster === editedPoster) {
          assert.notDeepEqual(sdk.sampleDrawing(input,.5).observations,
            sdk.sampleDrawing(edited,.5).observations,'The edit must change a sampled state');
        }
        const names = {triangle:['A','B','C'], 'projection-line':['A','B','H','P']}[id];
        if (names) {
          for (const phase of [0,.5,1]) {
            const {svg} = sdk.sampleDrawing(input,phase);
            const rendered = [...svg.matchAll(/<text\b[^>]*>([A-Z])<\/text>/g)].map(match=>match[1]);
            assert.deepEqual(rendered.sort(),names);
          }
          // The SDK requires omitting numerical readouts for script-free playback.
          const geometryOnly = input.split('\n').filter(line => !/^(?:distance|angle|area)\(/.test(line)).join('\n');
          animationSvg(sdk,geometryOnly);
        }
        const revision = sdk.createRevision(input,{format:/(?:^|;)(?:graph|data)\(\)/.test(input)?'static-svg':'interactive-svg'});
        requireSvg(revision.artifact);
        const recovered = sdk.recoverRevision(sdk.shareRevision(revision.manifest,revision.artifact));
        assert.equal(recovered.manifest.source.input,input);
        if (row.animated) animationSvg(sdk,input);
      } catch (error) {
        failed.push(id+' direct: '+error.message);
      }
    }
    assert.deepEqual(attempts,[]);
    assert.deepEqual(Object.keys(require.cache).filter(file => historicalModules.test(path.basename(file))),[]);
  } finally {
    Module._load = load;
  }

  const originals = read('.scratch/restoration/inventory.md').split('\n').flatMap(line => {
    const row = /^\| ([^|]+?) \| `([^\x60]+)` \| (2D|3D) \|/.exec(line);
    return row ? [{title:row[1],id:row[2],view:row[3],origin:'Original'}] : [];
  });
  assert.equal(originals.length,59);
  const {catalog} = require('../sdk/original-scenes.cjs');
  const additions = Object.values(catalog).filter(item => item.extra).map(item => ({
    title:item.title,id:item.id,view:item.type==='spatial'?'3D':'2D',origin:'Addition'
  }));
  assert.equal(additions.length,10);
  const inventory = [...originals,...additions];
  assert.equal(new Set(inventory.map(row => row.id)).size,inventory.length);
  assert.deepEqual([...migrations.keys()].sort(),inventory.map(row => row.id).sort());
  assert.deepEqual(Object.keys(catalog).sort(),inventory.map(row => row.id).sort());

  const {draw} = await import('../catalog.mjs');
  const {originals: studies} = require('../sdk/studies.cjs');
  for (const row of inventory) {
    try {
      if (row.origin==='Original') requireSvg(draw(row.id));
      const study = studies.find(item => item.key==='gallery-'+row.id);
      assert.ok(study);
      // The preferred sphere-section study already points to a cut. Exercise its gallery alias too.
      requireSvg(sdk.generateDiagram(`gallery(${row.id})`,{format:'static-svg'}).svg);
      if (study.group==='Archive') assert.equal(require('../sdk/studies.cjs').bestStudy(study.title)?.key===study.key,false);
    } catch (error) {
      failed.push(row.id+' compatibility: '+error.message);
    }
  }

  const fixtures = require('./fixtures/geometry-2e57dce.json');
  for (const manifest of fixtures) {
    const revision = sdk.rebuildRevision(manifest);
    const recovered = sdk.recoverRevision(sdk.shareRevision(manifest,revision.artifact));
    assert.equal(recovered.manifest.revisionId,manifest.revisionId);
  }
  for (const id of ['trefoil','triangle','fourier','regression','parity']) {
    const revision = sdk.createRevision(`gallery(${id})`,{format:'interactive-svg'});
    assert.equal(sdk.recoverRevision(sdk.shareRevision(revision.manifest,revision.artifact))
      .manifest.revisionId,revision.manifest.revisionId);
  }

  console.log('| Origin | ID | View | Study | Status | Evidence and remaining gap |');
  console.log('|---|---|---|---|---|---|');
  for (const row of inventory) {
    const {status,reason} = migrations.get(row.id);
    console.log(`| ${row.origin} | ${row.id} | ${row.view} | ${row.title} | ${status} | ${reason} |`);
  }
  assert.equal(failed.length,0,failed.join('\n'));
  const sources=Object.fromEntries(inventory.map(({id})=>[id,migrations.get(id).cases.map(([input])=>input)]));
  const filename='examples/verification/scientific150.json';
  if(process.env.DDRAW_EXPORT)fs.writeFileSync(path.join(root,'sdk',filename),JSON.stringify(sources,null,2)+'\n');
  if(process.env.DDRAW_SDK)assert.deepEqual(JSON.parse(fs.readFileSync(path.join(process.env.DDRAW_SDK,filename),'utf8')),sources);
  const counts = inventory.reduce((totals,{id}) => {
    totals[migrations.get(id).status]++;
    return totals;
  },{verified:0,partial:0,legacy:0});
  console.error(`PASS ${originals.length} originals + ${additions.length} additions. ${JSON.stringify(counts)}. ${fixtures.length} pinned old revisions.`);
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
