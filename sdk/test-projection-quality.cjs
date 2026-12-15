const assert=require('node:assert/strict')
const test=require('node:test')
const sdk=require('./index.cjs')
const {Field,Spiral}=require('./examples/verification/composition.json')
const paths=(source,phase,key)=>Array.from(sdk.sampleDrawing(source,phase).svg.matchAll(/<path ([^>]+)>/g),m=>m[1]).filter(x=>x.includes(key)).map(x=>x.match(/ d="([^"]+)"/)[1])
const coords=s=>s.match(/-?[\d.]+/g).map(Number)
test('field heads occupy at most a third of their projected arrow',()=>{
 const [shaft,...heads]=paths(Field,0,'data-object="A"')
 const lines=shaft.split('M').slice(1)
 assert.equal(lines.length,heads.length)
 for(const [i,s] of lines.entries()){
  const [x,y,u,v]=coords(s),[a,b,c,d,e,f]=coords(heads[i])
  assert.deepEqual([a,b],[u,v])
  const h=Math.hypot(a-(c+e)/2,b-(d+f)/2),len=Math.hypot(u-x,v-y)
  assert.ok(h<=len/3+.02&&h>0,'head '+h+' for length '+len)
 }
})
test('spiral trace stays close to the true curve between vertices',()=>{
 const [path]=paths(Spiral,.5,'data-trace')
 const points=path.split('M')[1].split('L').map(coords)
 const [x,y]=points[0],scale=(points.at(-1)[0]-x)/(6*Math.PI)
 let max=0
 for(let i=1;i<points.length;i++){
  const [a,b]=points[i-1],[c,d]=points[i]
  const angle=(Math.hypot(a-x,b-y)+Math.hypot(c-x,d-y))/(2*scale)
  max=Math.max(max,Math.hypot(x+scale*angle*Math.cos(angle)-(a+c)/2,y-scale*angle*Math.sin(angle)-(b+d)/2))
 }
 assert.ok(max<.3,'maximum midpoint error '+max)
})
test('intersecting transparent meshes interleave in camera depth',()=>{
 const src='model();A=graph(x,-1,1);B=graph(-x,-1,1);material(Glass,blue,1,.25,solid);use(A,Glass);show(A,B);orbitCamera(0,180,25)'
 const layers=t=>Array.from(sdk.sampleDrawing(src,t).svg.matchAll(/<path data-object="([AB])"/g),m=>m[1])
 assert.ok(layers(0).length>2)
 assert.notEqual(layers(0)[0],layers(.5)[0])
})
test('a tightly wound mathematical curve is refined without changing a polygon',()=>{
 const source='model();C=curve(cos(t),sin(t),0,0,10*pi);show(C);orbitCamera(0,0,90)'
 const [path]=paths(source,0,'data-object="C"')
 const points=path.slice(1).split('L').map(coords)
 const radius=Math.hypot(points[0][0]-320,points[0][1]-190)
 for(let i=1;i<points.length;i++){
  const [x,y]=points[i], [u,v]=points[i-1]
  assert.ok(Math.abs(Math.hypot((x+u)/2-320,(y+v)/2-190)-radius)<.35)
 }
 assert.equal(paths('model();A=dot(0,0);B=dot(1,1);L=segment(A,B);show(L);label(L,b)',0,'data-object="L"')[0].split('L').length,2)
})
test('two full turns per sampling interval cannot collapse to a radial line',()=>{
 const source='model();box(-2,2,-2,2,-1,1,4);C=curve((1+t/2000)*cos(t),(1+t/2000)*sin(t),0,0,96*pi);show(C);orbitCamera(0,360,90)'
 const [path]=paths(source,0,'data-object="C"')
 const points=path.slice(1).split('L').map(coords)
 let angle=0,maxSag=0
 for(let i=1;i<points.length;i++){
  const [x,y]=points[i-1],[u,v]=points[i]
  const r=Math.hypot(x-320,y-190),s=Math.hypot(u-320,v-190)
  angle+=Math.atan2((y-190)*(u-320)-(x-320)*(v-190),(x-320)*(u-320)+(y-190)*(v-190))
  maxSag=Math.max(maxSag,(r+s)/2-Math.hypot((x+u)/2-320,(y+v)/2-190))
 }
 assert.ok(Math.abs(angle/Math.PI/2-48)<.01,'winding '+angle/(2*Math.PI))
 assert.ok(maxSag<.35,'sag '+maxSag)
})
