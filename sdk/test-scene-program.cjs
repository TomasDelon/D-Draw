'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const sdk=require('./index.cjs')
const falling=`program(5)
g=input(9.8,0,20)
height(u)=100-g*u^2/2
observe(h,height(t))
observe(v,-g*t)`
test('the same bounded function produces values with or without a surface',()=>{
 const run=sdk.compileProgram(falling)
 assert.deepEqual(run(2),{h:80.4,v:-19.6})
 assert.deepEqual(run(2,{g:10}),{h:80,v:-20})
 assert.deepEqual(run(0),{h:100,v:0})
 assert.deepEqual(run(2),{h:80.4,v:-19.6})
 const drawing=falling.replace('program(5)','scene(300,220,5)').replace('input(','drag(')+'\ncircle(110,200-height(t),5,#ffcc88)'
 assert.deepEqual(sdk.compileSampler(drawing)(.4).observations.signals,run(2))
 assert.deepEqual(sdk.compileProgram(drawing)(2,{g:4}),{h:92,v:-8})
 assert.match(sdk.sampleDrawing(drawing,.4).svg,/cy="119.6"/)
})
test('scan exposes the initial row, advances simultaneously and returns named columns',()=>{
 const source=`program()
S=scan(i,9)
 a=state(0,b)
 b=state(1,a+b)
 p=a*b
end()
observe(values,S.a)
observe(result,last(S.p))
observe(count,size(S.a))`
 const run=sdk.compileProgram(source)
 assert.deepEqual(run(),{values:[0,1,1,2,3,5,8,13,21],result:714,count:9})
 assert.deepEqual(sdk.compileProgram(source.replace('i,9','i,1'))(),{values:[0],result:0,count:1})
})
test('a changing input drives an exact planar rotation and interpolated positions',()=>{
 const body=`a=drag(2,1,5)
 R=scan(i,5)
  x=state(a,-y)
  y=state(0,x)
  r=hypot(x,y)
 end()
 X=at(R.x,t)
 Y=at(R.y,t)
 observe(x,X)
 observe(y,Y)
 observe(norm,last(R.r))
 circle(50+X,50+Y,2,#adbeef)`
 const src='scene(100,100,4)\n'+body
 const sample=sdk.compileSampler(src),run=sdk.compileProgram(src)
 for(const time of [0,.5,1.3,2,3.8,4,0]){
  const pose=run(time)
  assert.deepEqual(pose,sample(time/4).observations.signals)
  assert.equal(pose.norm,2)
  assert.equal(run(time,{a:3}).norm,3)
 }
 assert.deepEqual(run(.5),{x:1,y:1,norm:2})
 assert.deepEqual(run(1),{x:0,y:2,norm:2})
 assert.deepEqual(run(4),run(0))
 for(const format of ['static-svg','interactive-svg','animated-svg']){
  const r=sdk.createRevision(src,{format})
  assert.equal(sdk.rebuildRevision(r.manifest).artifact,r.artifact)
 }
})
test('a transferable file is usable as both a headless calculation and an illustration',()=>{
 const library='energy(m,v)=m*v^2/2\nasset(bead,P,r)\n circle(P.x,P.y,r,#9fdff1)\nend()'
 const root='scene(200,100,2);v=drag(4,0,10);P=point(12+v*t,50);bead(P,6);observe(E,energy(3,v))'
 const combined=sdk.composeScene(root,[library])
 assert.equal(sdk.compileProgram(combined)(0,{v:3}).E,13.5)
 assert.match(sdk.sampleDrawing(combined,.5).svg,/cx="16"/)
 assert.equal(sdk.compileProgram(sdk.composeScene('program();observe(y,energy(4,8))',[library]))().y,128)
 assert.throws(()=>sdk.composeScene(root,[library,library]),/name|duplicate/)
 assert.throws(()=>sdk.composeScene(root,['circle(0,0,10,#ffffff)']),/declarations/)
})
test('invalid programs fail before arbitrary output or unbounded execution',()=>{
 const run=sdk.compileProgram(falling)
 assert.throws(()=>run(6),/Time/)
 assert.throws(()=>run(0,{g:-1}),/must be in/)
 assert.throws(()=>run(1,{unused:0}),/Unknown input/)
 for(const source of [
  'scene(1,1,1);circle(0,0,1,#ffffff)',
  'use(a)', 'f(x)=f(x);observe(y,f(1))','f(x,x)=x;observe(y,f(1,2))',
  'cos(a)=a;observe(v,cos(1))','observe(c,1);observe(c,2)',
  'S=scan(i,4097);x=state(0,x+1);end();observe(a,S.x)',
  'S=scan(i,100);x=state(0,z);end();observe(x,S.x)',
  'S=scan(i,2);x=state(0,x+1);x=2;end();observe(a,S.x)',
  'observe(m,1);circle(0,0,3,#ffffff)'])assert.throws(()=>sdk.compileProgram('program();'+source),source)
})
test('point arithmetic, reusable labels and path anchors lower to the original SVG',()=>{
 const compact=String.raw`scene(420,320,4)
 A=point(80,120)
 B=point(260,240)
 lerp(P,Q,s)=P+s*(Q-P)
 asset(callout,P,Q,text)
  M=lerp(P,Q,.5)
  path(none,#8faebf,2,1,M(P),Q(M,Q))
  circle(M,4,#ffffcc)
  tex(text,M+point(0,-18),22,#eeeeee)
 end()
 C=callout(A,B,"\vec{v}_{1}")`
 const explicit=String.raw`scene(420,320,4)
 path(none,#8faebf,2,1,M(80,120),Q(170,180,260,240))
 circle(170,180,4,#ffffcc)
 tex("\vec{v}_{1}",170,162,22,#eeeeee)`
 const sample=sdk.sampleDrawing(compact,.5)
 assert.deepEqual(sample.observations.anchors['C.M'],[170,180])
 assert.equal(sample.svg,sdk.sampleDrawing(explicit,.5).svg)
 assert.throws(()=>sdk.compileSampler(compact.replace('circle(M,4,#ffffcc)','circle(M,4,text)')),/paint|scalar/)
})

test('the vector library is language source, reusable for numeric and visual programs',()=>{
 const scene=`scene(300,300,4)
 load(vectors)
 r=drag(85,30,110)
 q=pi/32
 S=scan(i,65)
  P=state(point(r,0),rotate(P,q))
  H=P+point(150,150)
  radius=norm(P)
 end()
 path(none,#90ddef,2,1,trace(S.H))
 circle(at(S.H,16*t),7,#ffcc77)
 observe(dx,at(S.P,16*t).x)
 observe(dy,at(S.P,16*t).y)
 observe(area,cross(item(S.P,0),item(S.P,16)))
 observe(lastRadius,last(S.radius))`
 const run=sdk.compileProgram(scene)
 for(const i of [0,1.5,2,3,4,.5]){
  const {dx,dy,area,lastRadius}=run(i,{r:100})
  assert.ok(Math.abs(dx-100*Math.cos(i*Math.PI/2))<1e-6)
  assert.ok(Math.abs(dy-100*Math.sin(i*Math.PI/2))<1e-6)
  assert.ok(Math.abs(area-10000)<1e-5)
  assert.ok(Math.abs(lastRadius-100)<1e-6)
 }
 assert.match(sdk.sampleDrawing(scene,.25).svg,/<path d="M 235 150 L /)
 const numeric='program();load(vectors);V=reflect(point(2,-3),point(0,4));observe(v,V);observe(k,dot(V,point(1,1)))'
 assert.deepEqual(sdk.compileProgram(numeric)(),{v:[2,3],k:5})
 assert.throws(()=>sdk.compileProgram('program();T=scan(i,2);P=state(point(1,2),1);end();observe(x,1)'),/type/)
 assert.throws(()=>sdk.compileProgram('program();load(vectors);observe(x,unit(point(0,0)))'),/constant/)
})

test('a recurrence stays compact when a dynamic input drives thousands of steps',()=>{
 const scene=`scene(400,200,4)
 a=drag(2,1,3)
 T=scan(i,4096)
  x=state(0,x+a/4095)
  y=state(0,y+x/4095)
  s=x+y
 end()
 observe(y,last(T.y))
 circle(40+at(T.s,t*4095/4)*30,100,5,#abcdef)`
 const q=sdk.compileProgram(scene)
 for(const a of [1,2.4,3,1])assert.ok(Math.abs(q(.1,{a}).y-a*4094/(2*4095))<1e-10)
 const artifact=sdk.generateDiagram(scene,{format:'interactive-svg'}).svg
 assert.ok(Buffer.byteLength(artifact)<25000,'The instruction stream must not contain 4096 copies of the loop')
 const animated=sdk.generateDiagram(scene,{format:'animated-svg'}).svg
 assert.match(animated,/attributeName="cx"/)
})
test('a timed scan can consume an earlier column, previous input and its own index',()=>{
 const run=sdk.compileProgram(`program(5)
 a=input(2,0,6)
 X=scan(i,6)
  u=state(a,u+t)
 end()
 Y=scan(j,6)
  value=state(0,value+at(X.u,j))
  total=value+a
 end()
 observe(answer,Y.total)`)
 for(const t of [0,2.3,1,4,0])for(const a of [1,5,0]){
  const expected=Array.from({length:6},(_,j)=>(j+1)*a+j*(j-1)/2*t)
  run(t,{a}).answer.forEach((v,i)=>assert.ok(Math.abs(v-expected[i])<1e-10))
 }
})
test('comparisons feed the same recurrence used by a search diagram',()=>{
 const program=`program()
 A=list(1,3,7,9,13,16,19,21)
 target=input(9,0,24)
 T=scan(i,5)
  l=state(0,select(low,m+1,l))
  r=state(size(A),select(low,r,m))
  m=floor((l+r)/2)
  low=(l<r)*(at(A,m)<target)
 end()
 observe(index,last(T.l))
 observe(done,last(T.l)==last(T.r))
 observe(different,target!=7)
 observe(positive,target>0)
 observe(start,target<=1)
 observe(end,target>=21)`
 const q=sdk.compileProgram(program)
 for(let target=0;target<=24;target++){
  const index=[1,3,7,9,13,16,19,21].filter(x=>x<target).length
  assert.deepEqual(q(0,{target}),{index,done:1,different:+(target!==7),positive:+(target>0),start:+(target<=1),end:+(target>=21)})
 }
})
test('numeric and changing symbolic labels are MathJax outlines with stable anchors',()=>{
 const src=String.raw`scene(260,100,4)
 x=drag(2,0,6)
 A=point(45,50)
 tex(2,A,26,#ffffff)
 texCase(floor(t)%3,A+point(72,0),24,#ffffff,"<","=",">")
 texCase(x>2,point(207,50),26,#ffffff,"q_1","\Sigma^*")
 `
 for(const format of ['static-svg','animated-svg','interactive-svg']){
  const {artifact,manifest}=sdk.createRevision(src,{format})
  assert.match(artifact,/data-mml-node="math"/)
  assert.doesNotMatch(artifact,/<text\b|<foreignObject/)
  assert.equal(artifact,sdk.rebuildRevision(manifest).artifact)
 }
 assert.notEqual(sdk.sampleDrawing(src,0).svg,sdk.sampleDrawing(src,.25).svg)
 assert.throws(()=>sdk.compileSampler(src.replace('"<"','"\\badmath"')),/TeX/)
})
test('failed queries leave no stale inputs and constant and timed scans share cumulative measures',()=>{
 const run=sdk.compileProgram('scene(100,100,1);a=drag(0,-1,1);camera(0,0,1,0,0,0);b=1/a;observe(x,b)')
 assert.deepEqual(run(0,{a:1}),{x:1})
 for(let i=0;i<2;i++)assert.throws(()=>run(0,{a:0}),/Invalid/)
 assert.deepEqual(run(0,{a:-.5}),{x:-2})
 for(const first of ['0','t']){
  const input='program();M=measure(list(1,2));T=scan(i,3);x=state('+first+',x+1);y=locate(M,i/2);end();observe(y,T.y)'
  assert.deepEqual(sdk.compileProgram(input)(),{y:[0,1.25,2]})
 }
})
test('library functions cannot pollute the names of a component and shared sums stay small',()=>{
 const src='scene(220,220,1);load(rig);r=pinion(point(100,100),20,6,0,#ffffff,#111111)'
 const combined=sdk.composeScene(src,['radius(d)=d/2\nangle(d)=2*d'])
 const sample=sdk.sampleDrawing(combined,.5)
 assert.deepEqual(sample.svg,sdk.sampleDrawing(src,.5).svg)
 assert.ok(Object.values(sample.observations.anchors).every(p=>p.every(Number.isFinite)))
 const repeated='scene(100,100,1);S=scan(i,950);x=state(t,x+1);end();T=samples(j,950);z=sum(S.x)+j;end();circle(last(T.z),1,1,#000000)'
 assert.ok(sdk.generateDiagram(repeated,{format:'interactive-svg'}).svg.length<120000)
})
test('precision, local names and expansion bounds do not depend on unrelated definitions',()=>{
 const source='scene(100,100,1);group(0,0,0,1000000,1);path(none,#123456,.000002,1,M(0,.000025),L(t*.00004,.000025));end()'
 assert.equal(sdk.sampleDrawing(source,1).svg,sdk.sampleDrawing(sdk.composeScene(source,['f(u)=2*u']),1).svg)
 assert.throws(()=>sdk.composeScene(source,['asset(circle,x,y,r,c);end()']),/Reserved/)
 const choice=sdk.compileProgram('program();b=input(0,0,1);P=select(b,point(1,1),point(.01,.01));observe(x,P.x==.01)')
 assert.equal(choice().x,1)
 const scan='S=scan(i,4096);x=state(0,x+1);y=x;end();',samples='T=samples(j,2);z=j;end();'
 for(const body of [scan+samples,samples+scan])assert.deepEqual(sdk.compileProgram('program();'+body+'observe(y,last(S.y)+last(T.z))')(),{y:4096})
})
test('query input descriptions match bounds and enforce paired handle geometry',()=>{
 const source=`scene(300,300,4)
 ax=drag(60,0,200)
 ay=drag(100,0,200)
 bx=drag(160,0,200)
 by=drag(100,0,200)
 handle(ax,ay,100,100,100,25)
  circle(ax,ay,4,#ffffff)
 end()
 handle(bx,by,100,100,100,25)
  circle(bx,by,4,#ffffff)
 end()
 observe(d,hypot(ax-bx,ay-by))`
 const run=sdk.compileProgram(source)
 assert.equal(run.seconds,4)
 assert.deepEqual(run.inputs.ax,{initial:60,min:0,max:200,pairedWith:'ay',disk:[100,100,100],gap:25})
 assert.deepEqual(run.outputs,['d'])
 assert.throws(()=>run(0,{ax:1,ay:1}),/disk/)
 assert.throws(()=>run(0,{ax:150}),/distance/)
 assert.deepEqual(run(0,{ax:135}),{d:25})
 assert.deepEqual(run(),{d:100})
})
test('numeric programs evaluate only ancestors of observations and preserve spatial camera setup',()=>{
 const src=`scene(150,90,3)
 camera(0,0,10,0,0,0)
 P=project(t,0,1)
 x=drag(0,0,2)
 circle(t,0,2/x,#ffaaaa)
 observe(x,P.x)
 observe(y,P.y)`
 const q=sdk.compileProgram(src)
 assert.deepEqual(q(1),{x:85,y:35})
 assert.deepEqual(q(2),{x:95,y:35})
 assert.throws(()=>sdk.sampleDrawing(src,0),/Invalid/)
})
test('table lookups by input are strict for item and interpolated for at',()=>{
 const run=sdk.compileProgram('program();i=input(0,0,4);u=list(5,2,7);observe(v,item(u,i))')
 assert.deepEqual(run(0,{i:2}),{v:7})
 assert.throws(()=>run(0,{i:1.5}),/item/)
 assert.throws(()=>run(0,{i:3}),/item/)
 const lookup=sdk.compileProgram('program();i=input(0,0,3);T=scan(j,3);p=state(point(0,1),p+point(3,2));end();observe(v,item(T.p,i))')
 assert.deepEqual(lookup(0,{i:1}),{v:[3,3]})
 assert.throws(()=>lookup(0,{i:3}),/item/)
})
test('invalid resource uses identify the matching operation at compile time',()=>{
 const src='scene(10,10,1);a=clip();circle(1,1,1,#ffffff);end();'
 assert.throws(()=>sdk.compileSampler(src+'group(0,0,0,1,1,a);end()'),/crop/)
 assert.throws(()=>sdk.compileSampler(src.replace('clip','mask')+'crop(a);end()'),/mask/)
 assert.throws(()=>sdk.compileSampler(src+'stroke(round,round,a);end()'),/marker/)
})
test('a map over a dynamic column has a compact path plan and keeps the original polyline',()=>{
 const src=`scene(640,320,2)
 gain=drag(15,1,25)
 wave(x)=gain*sin(x/25+t)
 S=scan(j,513)
  pos=point(45+j,160+wave(j))
 end()
 path(none,#aceace,2,1,trace(S.pos))
 path(none,#cacaff,2,1,M(30,40),reverse(S.pos))
 observe(y,last(S.pos).y)`
 const long=src.replace('scan(','samples(')
 const api=sdk.compileSampler(src),old=sdk.compileSampler(long)
 for(let i=0;i<10;i++){
  const a=api(i/10),b=old(i/10)
  assert.deepEqual(a.observations.signals,b.observations.signals)
  assert.equal(a.svg,b.svg)
 }
 const render=s=>sdk.generateDiagram(s,{theme:'dark',format:'interactive-svg'}).svg
 assert.ok(render(src).length<render(long).length*.45)
 assert.throws(()=>sdk.compileProgram('program();T=scan(i,9);end();observe(a,1)'),/at least one/)
})
test('library integrators accept user functions with captured coefficients and converge under refinement',()=>{
 for(const n of [10,20,40]){
  const source=`program()
   load(integrate)
   w=input(1,.5,2)
   rhs(t,y)=point(y.y,-w*w*y.x)
   acc(t,q,v)=-w*w*q
   U=flow4(rhs,point(1,0),0,1/${n},${n+1})
   V=motion4(acc,1,0,0,1/${n},${n+1})
   observe(s,last(U.values))
   observe(x,last(V.positions))
   observe(v,last(V.velocities))`
  for(const w of [.5,1,2]){
   const {s:[x,v],x:q,v:p}=sdk.compileProgram(source)(0,{w})
   assert.ok(Math.abs(x-q)<1e-14&&Math.abs(v-p)<1e-14)
   assert.ok(Math.hypot(x-Math.cos(w),v+w*Math.sin(w))<.6/n**4)
  }
 }
})
test('query and picture agree exactly at a power comparison, regardless of declaration order',()=>{
 const body='a=drag(1.2,1,2);b=1.2^3;observe(flag,step(a^3,b));circle(0,0,1,#000000)'
 for(const src of [body,'f(x)=x;'+body,body+';f(x)=x',body+';X=point(0,0)+point(0,1)']){
  const source='scene(100,100,1);'+src
  assert.equal(sdk.compileSampler(source)(0).observations.signals.flag,1)
  assert.equal(sdk.compileProgram(source)().flag,1)
 }
})
test('numeric scans retain signed values and match scalar trigonometry',()=>{
 const stable=require('./scene-arithmetic.cjs')(require('./scene-values.cjs'))
 for(const op of ['sin','cos'])for(let i=-5000;i<5000;i++){
  const x=i*.32198711125
  assert.equal(stable[op](x),+Math[op](x).toFixed(12))
 }
 const r=sdk.compileProgram('program();v=input(1,0,3);T=scan(i,120);x=state(0,x+1);y=sin(x)+cos(v);z=cos(v)+sin(x);end();observe(a,min(T.y));observe(b,max(T.y));observe(c,sum(T.y)-sum(T.z))')
 const values=Array.from({length:120},(_,i)=>Math.sin(i)+Math.cos(1))
 assert.ok(Math.abs(r().a-Math.min(...values))<1e-10)
 assert.ok(Math.abs(r().b-Math.max(...values))<1e-10)
 assert.equal(r().c,0)
})
test('folded input bounds and signed zero do not depend on prior queries',()=>{
 const s='scene(100,100,1);a=drag(1.728,0,1.2^3);f(x)=x;observe(y,a)'
 assert.equal(sdk.compileProgram(s)().y,1.728)
 const q=sdk.compileProgram('program();a=input(0,-1,1);s=scan(i,2);v=atan2(a,-1);end();observe(y,s.v)')
 assert.ok(q(0,{a:0}).y[0]>3)
 assert.ok(q(0,{a:-0}).y[0]<-3)
 assert.equal(sdk.compileProgram('program();machine(a)=a+1;result=machine(1);observe(v,result)')().v,2)
})
test('a reduction over an enclosing column stays outside the inner recurrence',()=>{
 const s='program(24);A=scan(i,4096);x=i+t;end();B=scan(j,500);z=max(A.x)+j;w=min(list(j,2));end();observe(z,last(B.z));observe(w,last(B.w))'
 const q=sdk.compileProgram(s)
 for(const t of [0,1.5,23,0])assert.deepEqual(q(t),{z:4095+t+499,w:2})
})
test('derive resolves expressions in dependency order and preserves diagnostics',()=>{
 const src='derive();E=mass*speed^2/2;speed=delta.x/2;delta=point(x,0);mass=4;end();observe(result,E)'
 const run=sdk.compileProgram('program();x=input(2,1,6);'+src)
 assert.equal(run(0,{x:6}).result,18)
 assert.equal(run(0,{x:1}).result,.5)
 assert.throws(()=>sdk.compileProgram('program();derive();a=b+1;b=a+1;end();observe(x,a)'),/a -> b -> a/)
 assert.throws(()=>sdk.compileProgram('program();derive();a=2;a=3;end();observe(x,a)'),/Duplicate/)
 assert.throws(()=>sdk.compileProgram('program();derive();a=missing;end();observe(x,a)'),/missing/)
 assert.throws(()=>sdk.compileProgram('program();derive();observe(x,1);end()'),/assignments/)
 assert.throws(()=>sdk.compileProgram('program();U=quantity(1,9007199254740991,0,0,0);A=U^2;observe(x,1)'),/Excessive unit powers/)
})
