const assert=require('node:assert/strict')
const sdk=require(process.env.DDRAW_SDK||'./index.cjs')
const sample=(body,t=0)=>sdk.sampleDrawing('model();'+body,t).observations.objects
const near=(x,y,tol=1e-8)=>assert.ok(Math.abs(x-y)<tol,x+' != '+y)
const vec=(x,y)=>{assert.equal(x.length,y.length);x.forEach((v,i)=>near(v,y[i]))}
const sum=(a,b)=>a.map((v,i)=>v+b[i])
const forces='O=dot(0,0);A=dot(-1,0);B=dot(1,0);C=dot(-1,2);D=dot(1,-2);F=vector(A,C);G=vector(B,D);R=resultant(O,F,G);M=torque(R);L=segment(A,B);H=segment(C,D);X=component(F,H);Y=remainder(F,H);'
const isolated=sample(forces+'show(L,F,G,M)')
const scene=sample(forces+'show(L,H,F,G,X,Y,M)')
for(const key of ['F','G'])assert.deepEqual(scene[key].lines,isolated[key].lines)
vec(scene.R.sum,[0,0,0]);vec(scene.R.moment,[0,0,-4]);vec(scene.M.lines[0][1],[0,0,-4])
vec(sum(scene.X.force,scene.Y.force),[0,2,0])
near(scene.X.force[0]*2-4*scene.X.force[1],-8)
near(scene.Y.force[0]*2-4*scene.Y.force[1],0)
vec(scene.X.lines[0][1],scene.Y.lines[0][0])
assert.throws(()=>sample('A=dot(0,0);B=dot(1,1);F=vector(A,B);C=component(F,A);show(C)'),/axis/)
console.log('Force anchors, components and couples passed')
for(const v of [-3,0,3])for(const t of [0,.5,1.2,3]){
 const W=sample('W=rolling(1.5,'+v+','+t+');show(W)').W
 vec(W.contactVelocity,[0,0]);vec(W.contact,[v*t,0])
 near(Math.hypot(W.points[0][0]-W.center[0],W.points[0][1]-W.center[1]),1.5)
 near(W.points[0][0],v*t-1.5*Math.sin(v*t/1.5))
}
for(const t of [0,1.4,2,4]){
 const D=sample('D=discCollision(-2,0,1,0,2,.5,2,.4,-1,0,1,.5,'+t+');show(D)').D
 const isolated=sample('D=discCollision(-2,0,1,0,2,.5,2,.4,-1,0,1,.5,'+t+');A=disc(D,1);B=disc(D,2);show(A,B)')
 for(const [i,body] of [isolated.A,isolated.B].entries()){
  assert.equal(body.lines.length,1)
  vec(body.points[0],[...D.centers[i],0])
  for(const [x,y] of body.lines[0])near(Math.hypot(x-D.centers[i][0],y-D.centers[i][1]),.5)
 }
 const [u,v]=D.velocities
 vec(sum(u.map(x=>2*x),v),[1,0])
 near(2*Math.hypot(...u)**2+Math.hypot(...v)**2,3)
 if(t<1.5)assert.equal(D.collisionTime,null)
 else {near(D.collisionTime,(4-Math.sqrt(.84))/2);assert.ok(u[1]<0&&v[1]>0)}
}
const pair=(c,k,x,y,t)=>'S=spring(1,'+c+',1,'+x+',0);P=coupled(S,'+k+','+y+',0,'+t+');show(P)'
for(const t of [0,.25,1,Math.PI,4]){
 const even=sample(pair(0,1,1,1,t)).P
 const odd=sample(pair(0,1,1,-1,t)).P
 vec(even.positions,[Math.cos(t),Math.cos(t)])
 vec(odd.positions,[Math.cos(Math.sqrt(3)*t),-Math.cos(Math.sqrt(3)*t)])
 near(odd.energy,3)
 for(const c of [0,1,2,3]){
  const uncoupled=sample(pair(c,0,1,0,t)).P
  const ref=sample('S=spring(1,'+c+',1,1,0);Q=displacement(S,'+t+');show(Q)').Q
  vec(uncoupled.positions,[ref.position,0]);vec(uncoupled.velocities,[ref.velocity,0])
 }
}
assert.throws(()=>sample(pair(0,-1,0,0,1)),/coupling/)
assert.ok(sample(pair(.5,2,1,-1,1)).P.energy<5)
console.log('Rolling, oblique collision and coupled vibration passed')
const binary=t=>'B=binary(2,.6,3,5,'+t+');show(B)'
const areas=[0,0,0,0]
let last
for(let i=0;i<=512;i++){
 const B=sample(binary(i*2*Math.PI/512)).B
 near(B.period,2*Math.PI)
 const [p,q]=B.points
 vec(sum(p.map(x=>3*x),q.map(x=>5*x)),[0,0,0])
 const [x,y]=q.map((v,j)=>v-p[j])
 near(((x+1.2)/2)**2+(y/1.6)**2,1)
 if(last)areas[Math.floor((i-1)/128)]+=(last[0]*y-last[1]*x)/2
 last=[x,y]
}
for(const area of areas)near(area,.8*Math.PI,.0004)
assert.throws(()=>sample('B=binary(2,1,1,1,0);show(B)'),/eccentricity/)
console.log('Two-body barycentre, period and four independently integrated swept areas passed',areas)
const volume=q=>'A=dot(-2,-1);B=dot(2,1);V=controlVolume(A,B);P=ports(V,.25,left,.5,-5,right,.75,2,top,.5,'+q+');show(V,P)'
for(const q of [-1,0,1,3,5]){
 const {V,P}=sample(volume(q))
 near(V.area,8);near(P.accumulation,3-q)
 near(P.inlet-P.outlet,P.accumulation)
 assert.deepEqual(P.lines[0],[[-2.625,0,0],[-1.375,0,0]])
 assert.deepEqual(P.lines[1],[[1.75,.5,0],[2.25,.5,0]])
 assert.equal(P.lines.length,q===0?2:3)
}
assert.throws(()=>sample(volume(2).replace('left,.5','left,2')),/fraction/)
const traces='A=flowTrace(1,t,0,0,0,2,stream,32);B=flowTrace(1,t,0,0,0,2,path,32);C=flowTrace(1,t,0,0,0,2,streak,32);show(A,B,C)'
const {A,B,C}=sample(traces)
for(const [id,obj] of Object.entries({A,B,C})){
 assert.equal(obj.lines[0].length,33)
 for(const [x,y] of obj.lines[0])near(y,id==='A'?2*x:id==='B'?x*x/2:2*x-x*x/2)
}
const steady=sample(traces.replaceAll(',t,',',x,'))
for(const obj of Object.values(steady))for(const [x,y] of obj.lines[0])near(y,x*x/2)
assert.throws(()=>sample('A=flowTrace(1,1/(x-.25),0,0,0,1,path,12);show(A)'),/step/)
console.log('Flow accounting, steady and time-varying particle traces passed')
const linked='u=parameter(1,0,2);T=trajectory(t,t^2,0,2,128);P=position(T,u);Y=ordinate(P,u,y,2);show(T,P);handle(P);panel(Y)'
for(const phase of [0,.125,.25,.375,.5,.75,1]){
 const {P,Y}=sample(linked,phase),x=2*(1-Math.abs(1-2*phase))
 vec(P.points[0],[x,x*x,0]);vec(Y.points[0],[x,x*x,0])
 assert.equal(Y.caption.text,(x*x).toFixed(2))
}
assert.throws(()=>sample(linked.replace('u,y,2','u,w,2')),/coordinate/)
console.log('Shared trajectory and response panel passed')
const examples={
 components:forces+'show(F,X,Y)',
 couple:forces+'show(L,F,G,M)',
 rolling:'u=time(0,6.28318530718,6);W=rolling(1,1,u);A=dot(-1,0);B=dot(2*pi+1,0);G=segment(A,B);show(G,W)',
 collision:'u=time(0,3,6);D=discCollision(-2,0,1,0,2,.5,2,.4,-1,0,1,.5,u);A=disc(D,1);B=disc(D,2);show(A,B)',
 springs:'u=time(0,12,8);'+pair(.08,.4,1,0,'u').replace('show(P)','A=dot(0,-.2);B=dot(0,1.2);L=segment(A,B);show(L,P)'),
 binary:'u=time(0,6.28318530718,8);'+binary('u')+';cycle()',
 volume:'u=time(-1,5,6);'+volume('u'),
 trajectories:traces,
 linked
}
for(const [id,body] of Object.entries(examples)){
 const source='model();'+body
 for(const format of ['static-svg','interactive-svg',...(body.includes('u=')?['animated-svg']:[])]){
  const revision=sdk.createRevision(source,{format,theme:'dark'})
  assert.ok(!/NaN|Infinity/.test(revision.artifact.split('<script')[0]),id)
  if(format==='animated-svg')assert.ok(!revision.artifact.includes('<script')&&revision.artifact.includes('<animate'),id)
  const shared=sdk.shareRevision(revision.manifest,revision.artifact)
  assert.ok(sdk.recoverRevision(shared).artifact===revision.artifact,id)
 }
}
console.log('Nine editable mechanics examples passed portable round trips')
module.exports=examples
const units='u=parameter(500,0,2000);T=quantity(u,ms);R=quantity(150,cm);V=quantity(10.8,kmph);W=rolling(R,V,T);show(W)'
for(let i=0;i<=24;i++){
 const phase=i/48,W=sample(units,phase).W
 vec(W.center,[12*phase,1.5]);near(W.angle,8*phase)
}
assert.throws(()=>sample(units.replace('kmph','kg')),/speed/)
assert.throws(()=>sample(units.replace('ms','m')),/time/)
assert.throws(()=>sample(units.replace('cm','N')),/length/)
console.log('SI conversions and incompatible mechanical quantities passed')
// The same rigid bar can be shown separately from its support. Verify the
// actual SVG shafts meet both moving joints even when the viewport refits.
for(const dx of [-2,0,1.5]){
 const model='model();'+forces.replace('A=dot(-1,0)','A=dot('+(-1+dx)+',0)').replace('B=dot(1,0)','B=dot('+(1+dx)+',0)')+'E=dot(5,-1);K=segment(B,E);'
 for(const extra of ['',',K']){
  const svg=sdk.createRevision(model+'show(L,F,G'+extra+')',{format:'static-svg'}).artifact
  const shafts=[...svg.matchAll(/<path fill="none" [^>]* d="([^"]+)"/g)]
  const path=id=>{
   const d=shafts['LFG'.indexOf(id)][1]
   return [...d.matchAll(/[ML](-?[.0-9]+) (-?[.0-9]+)/g)].map(m=>[+m[1],+m[2]])
  }
  assert.deepEqual(path('L'),[path('F')[0],path('G')[0]])
  assert.equal(shafts.length,extra?4:3)
 }
}
const spatial=sample('A=dot(0,0,1);B=dot(3,4,5);C=dot(0,0,3);F=vector(A,B);H=segment(A,C);X=component(F,H);Y=remainder(F,H);show(F,X,Y)')
vec(spatial.X.force,[0,0,4]);vec(spatial.Y.force,[3,4,0])
console.log('Rendered force attachment during isolation and 3D projections passed')
