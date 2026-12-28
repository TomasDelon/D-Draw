'use strict'
const test=require('node:test'),assert=require('node:assert/strict'),sdk=require('./index.cjs')
const scene=id=>require('node:fs').readFileSync(__dirname+'/examples/scenes/'+id+'.dd','utf8')
function near(x,y,tol=1e-8){assert.ok(Math.abs(x-y)<tol,x+' vs '+y)}
const start='scene(400,300,2);camera(0,0,10,0,0,0);'
test('time slices and their markers agree for acceleration and oscillation',()=>{
 for(const [ode,expected] of [['1,0,2*x,0,0,0',t=>[t,t*t]],['z,0,-x,0,0,1',t=>[Math.sin(t),Math.cos(t)]]]){
  const sample=sdk.compileSampler(start+'F=solve('+ode+',0,2,200);P=at(F,t);Q=project(P);observe(X,Q.x);observe(Y,Q.y);path(none,#ffffff,2,1,slice(F,t-.12,t))')
  for(const t of [0,.48,1.235,2,.48]){
   const {observations:{signals:{X,Y}},svg}=sample(t/2)
   const [x,z]=expected(t)
   near(X,200+x*10,.0003);near(Y,150-z*10,.0003)
   assert.ok(svg.includes(Math.round(X*100)/100+','+Math.round(Y*100)/100+'"'))
  }
 }
})
test('conditional paths restart after isolated and extended gaps',()=>{
 for(const pred of ['abs(i-2)','step(2,abs(i-2))']){
  const {svg}=sdk.compileSampler('scene(50,50,1);P=samples(i,5);x=i;y=i^2;v='+pred+';end();path(none,#abcdef,1,1,trace(P.x,P.y,P.v))')(0)
  assert.equal(svg.match(/d="([^"]+)"/)[1].split('M').length,3)
 }
})
test('independent height fields preserve mesh resolution and respond to gain',()=>{
 for(const h of ['x*y','x^2+y^2']){
  const src=start+'G=samples(i,9);x=i%3-1;y=floor(i/3)-1;z='+h+';end();U=samples(j,3);s=j;end();mesh(G.x,G.y,G.z,U.s,U.s,t,1,0,0,2,140,80,70,20,40,5,1,2,.5,#ffffff,#cccccc)'
  const sample=sdk.compileSampler(src)
  assert.equal(sample(0).svg.match(/<path/g).length,10)
  assert.notEqual(sample(.5).svg,sample(1).svg)
 }
})
test('geodesic angle defect, diameter limit and circular reflection',()=>{
 const disk=scene('disk')
 const sum=sdk.compileSampler(disk)(0).observations.signals.angleSum
 assert.ok(sum>0&&sum<Math.PI)
 assert.match(sdk.compileSampler(disk.replace('350,74','270,74').replace('335,74','270,74'))(0).svg,/A 0 0 /)
 const sample=sdk.compileSampler(scene('caustic'))
 for(let i=0;i<24;i++){
  const {hitX:x,hitY:y,endX:X,endY:Y}=sample(i/24).observations.signals
  near(Math.hypot(X-360,Y-270),230,1e-6)
  const dx=x-177,dy=y-294,nx=(x-360)/230,ny=(y-270)/230,k=2*(dx*nx+dy*ny)
  near((X-x)*(dy-k*ny)-(Y-y)*(dx-k*nx),0,1e-6)
 }
})
test('flat phase, analytic radial nodes and repeated seeks',()=>{
 const source=scene('membrane')
 const {space}=sdk.expandDrawing(source).spec
 const [{h}]=space.layers
 for(const j of [0,15,26])for(let i=0;i<81;i++)near(h[j*81+i],0)
 near(Math.max(...h),120.65,.3)
 const f=sdk.compileSampler(source)
 near(f(.25).observations.signals.amplitude,0)
 assert.ok(f(0).svg===f(1).svg)
})
test('bad times, oversized slices and recursive definitions fail explicitly',()=>{
 for(const src of ['T=solve(1,1,1,0,0,0,0,0,5)','T=solve(1,1,1,0,0,0,0,2,500);path(none,#ffffff,1,1,slice(T,0,2))','asset(a);a();end();a()','when(t);end()']){
  assert.throws(()=>sdk.compileSampler(start+src)(0))
 }
})
test('a helix and a warming particle use the same height and depth mapping',()=>{
 for(const ode of ['-y,x,1,1,0,0','1,0,2*t,0,0,0']){
  const src=start+'T=solve('+ode+',0,2,100);series(T,0,100,10,2,0,4,50,100,.5,.1,.2,.9,75,60)'
  const {svg}=sdk.compileSampler(src)(0)
  assert.equal(svg.match(/<path/g).length,10)
  assert.ok(new Set(svg.match(/hsl\([^)]+\)/g)).size>3)
 }
})
test('elliptic arcs close a sector or a lens and preserve the selected sweep',()=>{
 for(const commands of ['M(50,50),L(90,50),A(40,40,0,0,1,50,90),Z()','M(10,50),A(50,50,0,0,1,90,50),A(50,50,0,0,1,10,50),Z()']){
  const {svg}=sdk.compileSampler('scene(100,100,1);path(#abcdef,none,0,1,'+commands+')')(0)
  assert.match(svg,/ A [^"]+ Z"/)
 }
})
test('particle columns rotate deterministically and reject inconsistent data',()=>{
 const source=start+'frames(24);G=samples(i,3);x=i+1;y=0;z=0;s=1;w=i/2;end();particles(G.x,G.y,G.z,G.s,G.w,t*pi,2,#ffccee)'
 const sample=sdk.compileSampler(source)
 const first=sample(0).svg
 assert.match(first,/M220 150/)
 assert.doesNotMatch(first,/M210 150/)
 assert.match(sample(.5).svg,/M180 150/)
 assert.equal(sample(0).svg,first)
 for(const [a,b,re] of [['i/2','i',/weights/],['G.s','list(1,2)',/columns|list/],['frames(24)','frames(901)',/frames/]]){
  assert.throws(()=>sdk.compileSampler(source.replace(a,b))(0),re)
 }
})
