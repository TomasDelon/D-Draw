const assert = require('node:assert/strict');
const sdk = require(process.env.DDRAW_SDK||'./index.cjs');

const tube = 'curve3(0,0,t,-1,1).tube(.25).view(0,0)';
const render = (source,format='static-svg') => sdk.generateDiagram(source,{format}).svg;
const faces = svg => [...svg.split('<script')[0].matchAll(/<path d="([^"]+)"[^>]*data-material="shaded"[^>]*>/g)]
  .map(match=>[...match[1].matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)].map(([,x,y])=>[+x,+y]));

function straightTube(){
 const polygons = faces(render(tube));
 assert.ok(polygons.length > 100,'A tube renders a shaded surface');
 const [xs,ys] = [0,1].map(axis=>polygons.flat().map(point=>point[axis]));
 const extent = values=>Math.max(...values)-Math.min(...values);
 assert.ok(Math.abs(extent(ys)/extent(xs)-4)<.005,'Tube diameter is twice its world-space radius');

 const revision = sdk.createRevision(tube,{format:'interactive-svg'});
 const recovered = sdk.recoverRevision(sdk.shareRevision(revision.manifest,revision.artifact));
 assert.equal(recovered.manifest.source.input,tube);
 assert.equal(recovered.artifact,revision.artifact);

 assert.throws(()=>render('curve3(0,0,t).tube(0)'),/positive tube radius/);
 assert.throws(()=>render('sphere(1).tube(.2)'),/unsupported or duplicate modifier tube/i);
 assert.throws(()=>render('curve3(0,0,0).tube(.2)'),/regular curve/);
}

const tau=2*Math.PI;
const {sin,cos,hypot,PI}=Math;
const near=(actual,expected,tolerance=1e-8)=>assert.ok(Math.abs(actual-expected)<tolerance,`${actual} ≠ ${expected}`);
const vector=(actual,expected)=>expected.forEach((value,i)=>near(actual[i],value));
const trefoil=(r,width)=>`R=2; r=${r}; W=${width}; C=curve3((R+r*cos(3*t))*cos(2*t),(R+r*cos(3*t))*sin(2*t),r*sin(3*t)).tube(W).view(0,90); show(C)`;
const lissajous=(shift,width)=>`curve3(sin(3*t+${shift}),sin(4*t),sin(5*t+.9)).tube(${width}).view(0,90)`;
const paraboloid=k=>`k=${k}; L=.38; S=surface(k*(x^2+y^2),-1.6,1.6); f=.7; g=.8; A=point(S,f,0); B=point(S,0,g); C=point(S,-f,-g); N=chord(A,point(f-2*k*f*L,0,k*f^2+L)); M=chord(B,point(0,g-2*k*g*L,k*g^2+L)); O=chord(C,point(-f+2*k*f*L,-g+2*k*g*L,k*(f^2+g^2)+L)); show(S,N,M,O)`;
const helix=p=>`p=${p}; a=-1.25; b=a+5*p/2; C=curve3(cos(t),sin(t),a+p*t/(2*pi),0,5*pi); Z=chord(point(0,0,a-.2),point(0,0,b+.2)); show(C,Z)`;
const trace=(source,t)=>sdk.sampleDrawing(source,t/tau).observations.points[0];
const difference=(a,b)=>a.map((value,i)=>value-b[i]);

function covers(polygon,[x,y]){
 let inside=false;
 for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
  const [a,b]=polygon[i], [c,d]=polygon[j];
  if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)inside=!inside;
 }
 return inside;
}

function crossing(source,a,b,zA,zB,second=0){
 for(const sign of [1,-1]){
  const view=source.replace(/\.view\((\d+),90\)/,`.view($1,${sign*90})`);
  const point=trace(view,a);
  assert.ok(hypot(...difference(point,sdk.sampleDrawing(view,b/tau).observations.points[second]))<.10,'Curve traces cross in the projection');
  const directions=[a,b].map((t,index)=>{
   const at=u=>sdk.sampleDrawing(view,u/tau).observations.points[index?second:0];
   return difference(at(t+.03),at(t-.03));
  });
  const polygons=faces(render(view));
  const probe=[point[0]+.13,point[1]+.09];
  const covering=polygons.filter(polygon=>covers(polygon,probe));
  assert.ok(covering.length>=2,'Both branches cover the crossing probe');
  // Opposite edges of a face run along the tube. Compare their average
  // direction with the independently sampled tangents of the two branches.
  const branches=covering.map(face=>{
   const along=face[0].map((x,i)=>face[1][i]-x+face[2][i]-face[3][i]);
   const alignment=directions.map(dir=>Math.abs(dir[0]*along[0]+dir[1]*along[1])/hypot(...dir));
   return alignment[0]>alignment[1]?0:1;
  });
  assert.ok(branches.includes(0)&&branches.includes(1),'Both branch directions appear at the crossing probe');
  assert.equal(branches.at(-1),sign*(zA-zB)>0?0:1,`Wrong front branch at ${a}, ${b}, view ${sign}`);
 }
}

async function families(){
 straightTube();
 // The two orthogonal unit circles meet the other disk once each.
 // At x=1/2 their projected crossings have opposite depth differences.
 for(const angle of [0,37]){
  const link='A=curve3(cos(t),sin(t)/sqrt(2),sin(t)/sqrt(2)).tube(.09).view(0,90);B=curve3(1+cos(t),sin(t)/sqrt(2),-sin(t)/sqrt(2)).tube(.09);show(A,B)';
  for(const sign of [1,-1]){
   const z=sign*Math.sqrt(3/8);
   crossing(link.replace('.view(0,90)', '.view('+angle+',90)'),(3-2*sign)*PI/3,(3-sign)*PI/3,z,-z,1);
  }
 }
 const {parameterization}=await import('../engine/src/equations.js');
 const observe=input=>sdk.sampleDrawing(input,0).observations.geometry.objects;
 function exports(input,edited){
  const poster=render(input);
  assert.match(poster,/^<svg\b[\s\S]*<\/svg>$/);
  assert.doesNotMatch(poster,/NaN|Infinity|<script/);
  assert.notEqual(poster,render(edited));
  const animated=render(input,'animated-svg');
  assert.match(animated,/<animateTransform\b/);
  assert.doesNotMatch(animated,/<script/);
  const revision=sdk.createRevision(input,{format:'interactive-svg'});
  assert.equal(sdk.recoverRevision(sdk.shareRevision(revision.manifest,revision.artifact)).artifact,revision.artifact);
 }
 for(const [r,width] of [[1,.2],[.6,.12]]){
  const input=trefoil(r,width);
  const curve=parameterization(observe(input)[0]);
  vector(curve(0),curve(tau));
  for(let k=0;k<3;k++){
   const t=PI/6+k*PI/3;
   const a=curve(t),b=curve(t+PI);
   vector(a.slice(0,2),b.slice(0,2));
   near(hypot(...a.slice(0,2)),2);
   near(a[2]-b[2],2*r*(-1)**k);
   crossing(input,t,t+PI,a[2],b[2]);
  }
 }
 exports(trefoil(1,.2),trefoil(.6,.12));
 for(const [shift,width] of [[.4,.035],[.8,.025]]){
  const input=lissajous(shift,width);
  const curve=parameterization(observe(input)[0]);
  vector(curve(0),curve(tau));
  vector(curve(.13),[sin(.39+shift),sin(.52),sin(1.55)]);
  const t=(PI-shift)/3;
  const a=curve(t),b=curve(t+PI);
  vector(a.slice(0,2),b.slice(0,2));
  near(a[2]-b[2],2*sin(5*t+.9));
  crossing(input,t,t+PI,a[2],b[2]);
 }
 exports(lissajous(.4,.035),lissajous(.8,.025));
 for(const k of [.5,1]){
  const [surface,...normals]=observe(paraboloid(k));
  const position=parameterization(surface);
  for(const [normal,[x,y]] of normals.map((normal,i)=>[normal,[[.7,0],[0,.8],[-.7,-.8]][i]])){
   const [start,end]=normal.points;
   vector(start,[x,y,k*(x*x+y*y)]);
   vector(start,position(x,y));
   const [dx,dy,dz]=difference(end,start);
   near(dz,.38);
   near(dx+2*k*x*dz,0);
   near(dy+2*k*y*dz,0);
  }
  assert.ok((render(paraboloid(k)).match(/stroke-width="2.6"/g)??[]).length>=3);
 }
 exports(paraboloid(.5),paraboloid(1));
 for(const pitch of [1,2]){
  const [model,axis]=observe(helix(pitch));
  const curve=parameterization(model);
  near(hypot(...curve(.5).slice(0,2)),1);
  vector(difference(curve(.5+tau),curve(.5)),[0,0,pitch]);
  vector(axis.points[0],[0,0,-1.45]);
  vector(axis.points[1],[0,0,-1.05+2.5*pitch]);
 }
 exports(helix(1),helix(2));
}
module.exports=families;
if(require.main===module)families().catch(error=>{console.error(error);process.exitCode=1;});
