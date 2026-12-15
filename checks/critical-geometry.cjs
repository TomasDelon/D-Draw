const sdk=require(process.env.DDRAW_SDK||'../sdk'),assert=require('node:assert/strict')
const sample=(s,t=0)=>sdk.sampleDrawing(s,t)
for(const radius of [1,2.5]){
 for(const h of [0,4]){
  const o=sample('sliceCylinder('+radius+',0,4,'+h+')').observations
  assert.equal(o.type,'disk')
  assert.ok(Math.abs(o.area-Math.PI*radius**2)<1e-10)
 }
 for(const h of [-radius-.01,-radius,radius,radius+.01]){
  const o=sample('cut(sphere('+radius+'),'+h+').linked.range(-3,3)').observations
  assert.equal(o.type,Math.abs(h)===radius?'point':'empty')
 }
 for(const f of [-1,-.8,0,.8,1]){
  const o=sample('cut(torus(4,'+radius+'),'+radius*f+').linked').observations
  const delta=radius*Math.sqrt(1-f*f)
  assert.equal(o.radii.length,delta===0?1:2)
  assert.ok(Math.abs(o.radii[0]-4+delta)<1e-9)
  assert.ok(Math.abs(o.radii.at(-1)-4-delta)<1e-9)
 }
}
console.log('Caps, empty sections, sphere contact and inner/outer torus rings passed at two scales')
for(const theme of ['light','dark']){
 const frame=sdk.compileSampler('implicit(x*y,.2,1.5,-.2)',{theme})
 for(let i=0;i<=24;i++){
  const {svg,observations:o}=frame(i/24)
  const paths=Array.from(svg.matchAll(/<path d="([^"]+)"[^>]*stroke-width="2.3"/g),m=>m[1])
  const saddle=Math.abs(o.level)<1e-10
  assert.equal(paths.length,saddle?4:2)
  const arms=new Set()
  for(const path of paths){
   const points=path.slice(1).split('L').map(p=>p.split(' ').map(Number)).map(([x,y])=>[x-360,165-y])
   if(saddle){
    assert.ok(points.some(([x,y])=>Math.hypot(x,y)<.01))
    const [x,y]=points.find(([x,y])=>Math.hypot(x,y)>120)
    arms.add(Math.sign(x)+','+Math.sign(y))
    assert.ok(points.every(([u,v])=>x===0?u===0:v===0))
   }else{
    const [x,y]=points[0]
    assert.equal(Math.sign(x*y),Math.sign(o.level))
    assert.ok(points.every(([u,v])=>x*u>0&&y*v>0),'A branch crosses the axis')
    arms.add(Math.sign(x))
   }
  }
  assert.equal(arms.size,paths.length)
 }
}
console.log('50 rendered saddle levels passed in both themes with no cross-quadrant bridges')
for(const turns of [2,3]){
 const n=360,sides=12,r=.1
 const knots=Array.from({length:n},(_,i)=>{
  const t=i*2*Math.PI/n,d=2+Math.cos((turns+1)*t)
  return [d*Math.cos(turns*t),d*Math.sin(turns*t),Math.sin((turns+1)*t)]
 })
 const faces=sdk.pathSurface.sweep([...knots,knots[0]],r,sides)
 assert.equal(faces.length,n*sides)
 const sub=(a,b)=>a.map((v,j)=>v-b[j])
 for(let i=0;i<n;i++)for(let j=0;j<sides;j++){
  const [a,b,c,d]=faces[i*sides+j],k=(i+1)%n
  assert.deepEqual(d,faces[k*sides+j][0])
  assert.deepEqual(c,faces[k*sides+j][1])
  const p=sub(a,knots[i]),q=sub(d,knots[k])
  assert.ok(Math.abs(Math.hypot(...p)-r)<1e-10)
  assert.ok(Math.hypot(...sub(p,q))<.15*r,'frame discontinuity on segment '+i)
 }
}
console.log('All 8640 swept faces preserve radius and local frame continuity including the closing seam')
for(const angle of [90,-90]){
 const src='A=dot(-2,0,-1);B=dot(2,0,-1);P=plane(0,0,1,0,3);L=segment(A,B);show(P.faint,A,B,L);orbitCamera(0,360,'+angle+')'
 const svg=sdk.createRevision(src,{format:'static-svg'}).artifact
 for(const id of ['A','B']){
  const point=svg.match(new RegExp('<circle data-object="'+id+'"[^>]*>'))[0]
  assert.equal(point.match(/data-depth="(\w+)"/)[1],angle===90?'rear':'front')
  assert.equal(+point.match(/opacity="([\d.]+)"/)[1],angle===90?.36:1)
 }
}
console.log('Point classification and opacity reversed with the camera')
