const test=require('node:test'),assert=require('node:assert/strict'),sdk=require('./index.cjs')
const sample=(src,t=0)=>sdk.sampleDrawing(src,t).observations.objects
const section='S=sphere(2);P=plane(z=h);h=drag(-3,3);C=intersect(S,P);A=on(C,0);L=tangent(C,A);show(S.glass,P.faint,C.highlight,A,L)'
test('section members survive tangency, disappear at a miss and recover',()=>{
 for(const t of [0,1/12,.25,5/12,.5,.75]){
  const {C,A,L}=sample(section,t)
  if(C.type==='circle'){
   assert.deepEqual(A.points[0],[2,0,0])
   assert.ok(L.lines[0].every(([x,,z])=>x===2&&z===0))
  }else{
   assert.equal(A.points.length,C.type==='point'?1:0)
   assert.deepEqual(L.lines,[])
  }
 }
})
test('a constrained point follows a moving seed within both limits',()=>{
 const src='t=drag(-2,2);O=dot(0,0);B=dot(1,0);Q=dot(t,1);P=solvePoint(Q,on(O,B),inside(O,1));show(O,B,P);handle(P)'
 for(const t of [0,.25,.5])assert.deepEqual(sample(src,t).P.points,[[4*t-1,0,0]])
})
test('short functions expand into composable named geometry',()=>{
 const src='f(x)=x^3-3*x;P=on(f,1);show(f,P,tangent(f,P),derivative(f));mark(roots(f));mark(extrema(f))'
 const o=Object.values(sample(src))
 assert.ok(o.some(q=>q.slope===0))
 assert.ok(o.some(q=>q.points?.length===3))
 assert.ok(o.some(q=>q.points?.length===2))
})
const orbit='t=animate(0,2*pi,6s);O=dot(0,0);C=circle(O,1);P=on(C,t);swatch(accent,red,2,.2,solid);show(C.auxiliary,P.accent);labels(P)'
test('one continuous revolution and requested labels',()=>{
 assert.ok(sample(orbit,.75).P.points[0][1]<-.99)
 assert.equal(sdk.auditDrawing(orbit).metrics.sampled,5)
 assert.match(sdk.sampleDrawing(orbit,0).svg,/>P<\/text>/)
 assert.throws(()=>sample(orbit.replace('accent,red','glass,red')))
})
test('ordered reveals and fades',()=>{
 const src='A=dot(1,1);B=dot(2,2);show(A.focus,B.construction);sequence(draw(A),draw(B),fade(A))'
 assert.notEqual(sdk.sampleDrawing(src,0).svg,sdk.sampleDrawing(src,.5).svg)
})
test('intersecting meshes switch paint order across the crossing and from below',()=>{
 for(const elevation of [90,-90]){
  const src='box(-2,2,-2,2,-2,2,4);G=graph(x+.31+.1*y^2);H=graph(.1*y^2);show(G.glass,H.faint);orbitCamera(0,0,'+elevation+');paintOrder(split)'
  const svg=sdk.sampleDrawing(src,0).svg
  const polys=[...svg.matchAll(/<path data-object="(.)" data-facet="" d="([^"]+)"/g)].map(([,id,d])=>[id,d.slice(1,-1).split('L').map(p=>p.split(' ').map(Number))])
  for(const y of [162,218]){
   const stack=polys.filter(([,ps])=>ps.reduce((odd,[a,b],i)=>{
    const [c,d]=ps[(i+1)%ps.length]
    return odd!==((b>y)!==(d>y)&&a+(y-b)*(c-a)/(d-b)<267)
   },false)).map(([id])=>id)
   assert.deepEqual(stack,y>190?['H','G']:['G','H'])
  }
 }
})
test('local edits reuse only unchanged geometry and survive an invalid edit',()=>{
 const session=sdk.createModelSession()
 const src='G=graph(x^2-y^2);P=point(G,1,.5);N=normal(G,P);show(G.glass,P,N)'
 const edit=src.replace('G,1','G,0')
 assert.deepEqual(session.update(src).reused,[])
 assert.throws(()=>session.update(src.replace('G,1','G,10')))
 const next=session.update(edit)
 assert.deepEqual(next.reused,['G'])
 assert.equal(next.svg,sdk.sampleDrawing(edit,0).svg)
 assert.deepEqual(session.update(edit.replace('glass','wire')).reused,['G','P','N'])
 assert.deepEqual(session.update(edit.replace('x^2','2*x^2')).reused,[])
 assert.deepEqual(session.update('box(-2,2,-2,2,-2,2,8);'+edit).reused,[])
})
test('audit checks model point motion and a broken loop',()=>{
 const full=sdk.auditDrawing(orbit,{loop:true})
 assert.ok(full.metrics.maxMotion>1 && full.metrics.seamDistance<1e-8)
 assert.ok(sdk.auditDrawing(orbit.replace('2*pi','pi'),{loop:true}).warnings.some(w=>w.code==='animation-seam'))
})
test('independent source pairs retain the requested relationships',()=>{
 for(const a of [3,2]){
  const o=Object.values(sample('f(x)=x^3-'+a+'*x;show(f,derivative(f));mark(extrema(f))'))
  const e=o.find(v=>v.points?.length===2)
  assert.ok(e.points.every(([x])=>Math.abs(3*x*x-a)<1e-6))
 }
 for(const z of [1,2]){
  const {C,A}=sample('S=sphere(3);P=plane(z='+z+');C=intersect(S,P);A=on(C,0);show(S.glass,P.faint,C.highlight,A,tangent(C,A))')
  assert.ok(Math.abs(C.radius**2+z*z-9)<1e-8)
  assert.equal(A.points[0][2],z)
 }
 for(const r of [1,2]){
  const src='t=drag(-4,4);O=dot(0,0);B=dot(1,0);Q=dot(t,1);R=solvePoint(Q,on(O,B),inside(O,'+r+'));show(O,B,R);handle(R)'
  for(const t of [0,.25,.5])assert.deepEqual(sample(src,t).R.points,[[r*(4*t-1),0,0]])
 }
})
test('mesh order audit recommends bounded splitting and reports its limits',()=>{
 const pair='G=graph(x*y);H=graph(x-y);show(G.glass,H.faint)'
 assert.ok(sdk.auditDrawing(pair,{phases:[0]}).warnings.some(w=>w.code==='mesh-order'))
 const split=pair+';paintOrder(split)'
 assert.ok(!sdk.auditDrawing(split,{phases:[0]}).warnings.some(w=>w.code==='mesh-order'))
 assert.throws(()=>sample('box(-2,2,-2,2,-2,2,32);'+split),/2048/)
})
test('continuous animation returns to the start without reversing at halfway',()=>{
 const {artifact}=sdk.createRevision(orbit,{format:'animated-svg'})
 assert.match(artifact,/repeatCount="indefinite"/)
 assert.doesNotMatch(artifact,/<script/)
 const y=artifact.match(/attributeName="cy"[^>]*values="([^"]+)"/)[1].split(';').map(Number)
 assert.ok(y[12]<y[0]&&y[36]>y[0])
 assert.equal(y[0],y.at(-1))
})
