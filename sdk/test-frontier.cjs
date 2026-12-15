const sdk=require('./index.cjs')
const test=require('node:test')
const assert=require('node:assert/strict')
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-8,x+' != '+y)
const graph='f(x,y)=sin(x)*cos(y)\nS=graph(f)\nP=on(S,1,1)\nshow(S,P,tangentPlane(S,P),normal(S,P))'
test('a function, attached point, tangent plane and normal share one graph',()=>{
 const r=sdk.createRevision(graph,{format:'interactive-svg'})
 assert.match(r.artifact,/data-point="P"/)
 const items=sdk.sampleDrawing(graph,0).observations.objects
 near(items.P.points[0][2],Math.sin(1)*Math.cos(1))
 assert.ok(Object.values(items).some(o=>o.relation==='normal'))
 assert.equal(sdk.recoverRevision(sdk.shareRevision(r.manifest,r.artifact)).manifest.source.input,graph)
})
const section='S=sphere(2);P=plane(z=h);h=drag(-2,2);C=intersect(S,P);show(S.glass,P.faint,C.highlight)'
test('a late driver moves the plane from pole to pole with exact tangencies',()=>{
 for(const t of [0,.125,.25,.375,.5]){
  const {C}=sdk.sampleDrawing(section,t).observations.objects
  const h=-2+8*t
  if(Math.abs(h)===2)assert.deepEqual(C.points,[[0,0,h]])
  else{
   assert.ok(C.lines[0].length>=80)
   for(const [x,y,z] of C.lines[0]){near(z,h);near(x*x+y*y,4-h*h)}
  }
 }
 const svg=sdk.createRevision(section,{format:'interactive-svg'}).artifact
 assert.match(svg,/data-handle="0"/)
})
test('a glass shell hides the far semicircle and reverses the visible half from below',()=>{
 const source=section.replace('z=h','x=h')+';orbitCamera(35,215,30)'
 for(const t of [.25,.24]){
  const svg=sdk.sampleDrawing(source,t).svg
  for(const key of ['front','rear'])assert.ok(svg.includes('data-object="C" data-depth="'+key+'"'),key)
 }
 const fixed='S=sphere(2);P=plane(z=0);C=intersect(S,P);show(S.glass,C.highlight);orbitCamera(0,180,25)'
 const paths=[0,.5].map(t=>sdk.sampleDrawing(fixed,t).svg.match(/data-object="C" data-depth="front" d="([^"]+)"/)[1])
 for(const d of paths){
  const ys=Array.from(d.matchAll(/[ML][\d.]+ ([\d.]+)/g),m=>Number(m[1]))
  assert.ok(Math.max(...ys)>225&&Math.min(...ys)>180)
 }
})
test('cylinder sections have two components, one connected loop or no real intersection',()=>{
 for(const [x,count] of [[.45,2],[1.5,1],[4,0]]){
  const src='S=sphere(2);B=cylinder(.9,-2.5,2.5,'+x+',0);C=intersect(B,S);show(S.glass,B.faint,C.highlight)'
  const {C}=sdk.sampleDrawing(src,0).observations.objects
  assert.equal(C.lines.length,count)
  for(const loop of C.lines){
   assert.deepEqual(loop[0],loop.at(-1))
   for(const [u,v,w] of loop){near(u*u+v*v+w*w,4);near((u-x)**2+v*v,.81)}
  }
 }
})
const ribbon='t=drag(0,0,2*pi);M=patch((2+v*cos(u/2))*cos(u),(2+v*cos(u/2))*sin(u),v*sin(u/2),0,2*pi,-.65,.65);P=uvPoint(M,t,0);F=frame(M,t,0,.7);handle(P);show(M.shaded,F,P)'
test('a moving surface frame is orthonormal and its normal reverses after a Möbius circuit',()=>{
 const axes=t=>sdk.sampleDrawing(ribbon,t).observations.objects.F.lines.map(([a,b])=>b.map((v,i)=>(v-a[i])/.7))
 const dot=(u,v)=>u.reduce((s,x,i)=>s+x*v[i],0)
 for(const t of [0,.15,.25,.5]){
  const frame=axes(t)
  for(const [i,a] of frame.entries())for(const [j,b] of frame.entries())near(dot(a,b),+(i===j))
 }
 near(dot(axes(0)[2],axes(.5)[2]),-1)
 const svg=sdk.createRevision(ribbon,{format:'interactive-svg'}).artifact.split('<script')[0]
 assert.ok(new Set(Array.from(svg.matchAll(/data-shade="(\d+)"/g),m=>m[1])).size>=4)
})
test('patch resolution can follow the two parameter directions independently',()=>{
 const source='M=patch(cos(u),sin(u),v,0,2*pi,0,1,80,6);show(M.shaded)'
 const obj=sdk.sampleDrawing(source,0).observations.objects.M
 assert.equal(obj.faces.length,480)
 assert.throws(()=>sdk.expandDrawing(source.replace('80,6','20000,6')),/resolution/)
})
test('a styled sphere needs no boilerplate and an unshown plane creates no handle',()=>{
 const single=sdk.createRevision('S=sphere(3);show(S.glass)',{format:'interactive-svg'}).artifact
 assert.match(single,/data-depth="front"/)
 const hidden=sdk.createRevision(section.replace('P.faint,',''),{format:'interactive-svg'}).artifact
 assert.doesNotMatch(hidden.split('<script')[0],/data-handle="0"/)
 assert.throws(()=>sdk.expandDrawing('S=sphere(1);show(S.glas)'),/Unknown style/)
})
test('a named material and a formula can be combined with shorthand',()=>{
 const input='model();S=sphere(2);P=plane(1,70,70,198);C=intersect(P,S);show(S.glass,C.highlight)'
 assert.equal(sdk.sampleDrawing(input,0).observations.objects.C.type,'point')
 const outside=input.replace('198','201')
 assert.equal(sdk.sampleDrawing(outside,0).observations.objects.C.type,'empty')
 assert.throws(()=>sdk.expandDrawing(input.replace('1,70,70','0,0,0')),/nonzero/)
})
const examples=require('./examples/verification/frontier.json')
const objects=name=>sdk.sampleDrawing(examples[name],.15).observations.objects
test('vortex, lifted roots and transport obey their defining relations',()=>{
 const {A,S}=objects('Vortex')
 for(const [[x,y],[u,v]] of A.lines)near(x*(u-x)+y*(v-y),0)
 for(const [x,y,z] of S.lines.flat())assert.ok(Math.abs(z-.49)<.001)
 for(const [x,y,z] of objects('Sheets').W.faces.flat())near(2*z*z,Math.hypot(x,y)-x)
 const [path,tips]=objects('Transport').A.lines
 for(const [i,[x,y,z]] of path.entries()){
  const [a,b,c]=tips[i]
  near(x*x+y*y+z*z,1);near(a,x);near(b,y);near(c-z,.45)
 }
})
test('tube closes, clipped faces stay inside the cut and both tilted sections are circular',()=>{
 const {C,T}=objects('Knot')
 assert.deepEqual(C.points[0],C.points.at(-1))
 assert.ok(T.faces.length>500)
 const {H}=objects('Cutaway')
 assert.ok(H.faces.length>100)
 for(const [x] of H.faces.flat())assert.ok(x<=.55+1e-10)
 const o=objects('Oblique')
 for(const [key,d] of [['C',2],['D',-2]])for(const [x,y,z] of o[key].lines[0]){
  near(x+2*y+3*z,d);near(x*x+y*y+z*z,4)
 }
})
