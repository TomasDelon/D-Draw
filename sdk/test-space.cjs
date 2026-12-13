const assert=require('node:assert/strict');
const {sampleDrawing,createRevision,shareRevision,recoverRevision}=require('./index.cjs');
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' vs '+b);
const cut='space();S=sphere(3);H=plane(1,1,1,1);cut(S,H).radius';
const q=sampleDrawing(cut,0).observations;
near(q.radius,Math.sqrt(26/3));near(q.center[0],1/3);
for(let i=0;i<=100;i++){
 const a=sampleDrawing(cut,i/100).observations;
 near(a.radius**2+a.offset**2,9);
 near(a.center.reduce((a,b)=>a+b),a.offset*Math.sqrt(3));
}
const scene='space();O=(0,0,0);A=(1,1,1);B=(1,-1,0);H=plane(0,0,1,0);F=foot(A,H);N=cross(A,B);vector(O,N);segment(A,F)';
assert.deepEqual(sampleDrawing(scene,0).observations.points.F,[1,1,0]);
assert.deepEqual(sampleDrawing(scene,0).observations.points.N,[1,1,-2]);
const line=sampleDrawing('space();H=plane(0,0,1,0);K=plane(1,0,0,1);meet(H,K)',0).observations.line;
near(line.origin[0],1);near(line.origin[2],0);near(Math.abs(line.direction[1]),1);
for(const s of [cut,scene,'space();cube(2)','space();pyramid(2,3)','space();helix(1,2,2)','space();surface(saddle,1)']){
 for(const format of ['static-svg','interactive-svg','animated-svg']){
  const r=createRevision(s,{format});
  assert.deepEqual(recoverRevision(shareRevision(r.manifest,r.artifact)),r);
  assert.doesNotMatch(r.artifact,/NaN|undefined|Infinity/);
  assert.equal(r.artifact.includes('<script'),format==='interactive-svg');
  assert.equal(r.artifact.includes('<animate'),format==='animated-svg');
 }
}
for(const s of ['H=plane(0,0,0,1)','cube(-1)','S=sphere(2);H=plane(1,0,0,3);cut(S,H)','H=plane(1,1,1,0);meet(H,H)','P=(1,2,3);P=(1,1,1)','vector(A,B)','surface(eval,2)','helix(1,2,999)'])
 assert.throws(()=>sampleDrawing('space();'+s,0),s);
const moving='space();S=sphere(3);H=plane(0,0,1,3);P=(1,2,3);F=foot(P,H);M=mid(P,F);Q=plane(1,0,0,0);G=foot(M,Q);cut(S,H);segment(P,F);names(F,M,G)';
for(const [phase,z] of [[0,3],[.25,0],[.5,-3],[1,3]]){
 const {observations,svg}=sampleDrawing(moving,phase);
 near(observations.points.F[2],z);
 near(observations.points.M[2],(3+z)/2);
 near(observations.points.G[2],(3+z)/2);
 near(observations.points.G[0],0);
 near(Math.hypot(...observations.points.F.map((x,i)=>x-observations.points.P[i])),3-z);
 near(observations.radius,Math.sqrt(9-z*z));
 if(phase===.5)assert.notEqual(svg,sampleDrawing(moving,0).svg);
}
const view='space();A=(1,0,1);names(A);view(0,0,1)';
const viewed=sampleDrawing(view,0).svg;
assert.match(viewed,/<circle[^>]+cx="220" cy="85.24769"/);
assert.notEqual(viewed,sampleDrawing(view.replace('0,0,1','90,0,1'),0).svg);
assert.throws(()=>sampleDrawing(view.replace('0,0,1','0,91,1'),0),/elevation/);
const cubeCut='space();C=cube(4);H=plane(0,0,1,1);cut(C,H,-1,1);view(180,0)';
for(const [phase,h] of [[0,1],[.25,0],[.5,-1],[1,1]]){
 const q=sampleDrawing(cubeCut,phase).observations;
 near(q.offset,h);
 near(q.area,16);
 assert.equal(q.vertices.length,4);
 for(const [x,y,z] of q.vertices){
  near(Math.abs(x),2);near(Math.abs(y),2);near(z,h);
 }
}
assert.throws(()=>sampleDrawing(cubeCut.replace('0,0,1,1','1,0,1,1'),0),/horizontal/);
assert.throws(()=>sampleDrawing(cubeCut.replace(',-1,1',',-3,1'),0),/bounds/);
const pyramidCut='space();C=pyramid(4,4);H=plane(0,0,1,1);cut(C,H).fill;view(35,25)';
for(const camera of ['35,25','145,40']){
 const q=sampleDrawing(pyramidCut.replace('35,25',camera),0).observations;
 near(q.area,9);
 for(const [x,y,z] of q.vertices){
  near(Math.abs(x),1.5);near(Math.abs(y),1.5);near(z,1);
 }
}
const crossing='space();A=(-2,0,-1);B=(2,0,1);H=plane(0,0,1,2);X=meet(A,B,H);slide(H,-2,2);line(A,B);segment(A,B,X);names(X)';
for(const [phase,h] of [[0,2],[.25,0],[.5,-2]]){
 const q=sampleDrawing(crossing,phase);
 near(q.observations.offset,h);
 near(q.observations.points.X[0],2*h);
 near(q.observations.points.X[2],h);
 assert.match(q.svg,new RegExp('<polyline[^>]+opacity="'+Number(h===0)+'"'));
}
assert.throws(()=>sampleDrawing(crossing.replace('2,0,1','2,0,-1'),0),/parallel/);
const depth='space();S=sphere(5);H=plane(2,-1,2,0);P=(1,3,-2);F=foot(P,H);cut(S,H).depth;segment(P,F);names(F)';
for(let i=0;i<=48;i++){
 const {observations:q,svg}=sampleDrawing(depth,i/48);
 const n=[2/3,-1/3,2/3];
 const d=n.reduce((sum,v,j)=>sum+v*q.points.P[j],0);
 for(let j=0;j<3;j++)near(q.points.F[j],q.points.P[j]+(q.offset-d)*n[j]);
 near(q.radius**2+q.offset**2,25);
 if(!i)assert.match(svg,/<polyline[^>]+stroke-dasharray="5 4"[^>]+opacity="0.65"/);
}
const animated=createRevision(moving,{format:'animated-svg'});
assert.match(animated.artifact.match(/<text[^>]+>F[\s\S]*?<\/text>/)?.[0]||'',/<animate attributeName="y"/);
for(const format of ['static-svg','interactive-svg','animated-svg']){
 const revision=createRevision(moving,{format});
 assert.deepEqual(recoverRevision(shareRevision(revision.manifest,revision.artifact)),revision);
}
for(const op of ['X=cross(P,F)','line(P,F)','tetra(P,F,G,R)','meet(H,Q)'])
 assert.throws(()=>sampleDrawing(moving.replace('plane(0,0,1,3)','plane(0,0,1,0)')+';R=(0,0,1);'+op,0),/moving/);
const tiny=sampleDrawing('space();A=(0.0000000000001,0,0)',0);
assert.doesNotMatch(tiny.svg,/NaN|Infinity/);
assert.match(sampleDrawing('space();pyramid(2,3).fill',0).svg,/polygon stroke="none"/);
assert.match(sampleDrawing(cut+'.fill',0).svg,/fill-opacity="0.28"/);
console.log('PASS spatial geometry, moving dependencies, section bounds, camera, recovery and script-free playback');
