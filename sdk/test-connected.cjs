const sdk=require('./index.cjs'),test=require('node:test'),assert=require('node:assert/strict')
const sample=(s,t=0)=>sdk.sampleDrawing(s,t)
test('parallel routes keep separate components and preserve the signed current',()=>{
 for(const nodes of ['A(0,0);B(2,0)','A(1,2);B(1,0)'])for(const order of ['A,B','B,A']){
  const src='circuit();'+nodes+';source(A,B,9);resistor('+order+',1000)'
  const {svg,observations:o}=sample(src,1)
  assert.equal(o.components[1].current,order==='A,B'?.009:-.009)
  const paths=[...svg.matchAll(/<path d="M([^"]+)"/g)].map(m=>m[1].split('L').map(p=>p.split(' ').map(Number)))
  const axis=nodes.startsWith('A(0')?1:0
  const battery=paths.find(p=>p.length===2&&Math.abs(p[0][axis]-p[1][axis])===36)
  const zigzag=paths.find(p=>p.length===8)
  assert.ok(Math.abs((battery[0][axis]+battery[1][axis])/2-zigzag[0][axis])>=52)
 }
})
const moving='u=drag(3,0,6);A=dot(0,0);B=dot(6,0);C=dot(u,4);T=truss(pin(A),roller(B),bar(A,C),bar(B,C),bar(A,B),load(C,0,-8));F=reaction(T,A,.24);G=reaction(T,B,.24);R=resultant(A,F,G);Q=reading(T,B,vertical,u);show(T,F,G,C);handle(C);panel(Q)'
test('one moving joint drives support loads, vectors and a response curve',()=>{
 const frame=sdk.compileSampler(moving)
 for(const [t,x,y] of [[.125,1.5,2],[.25,3,4],[.375,4.5,6]]){
  const {svg,observations:{objects:o}}=frame(t)
  assert.ok(Math.abs(o.Q.points[0][1]-y)<1e-10)
  assert.equal(o.Q.points[0][0],x)
  assert.equal(o.T.sites[2].x,x)
  assert.ok(Math.abs(o.R.sum[1]-1.92)<1e-10)
  assert.match(svg,/data-object="Q"[^>]* d="M/)
 }
})
const divider='u=drag(1000,250,4000);A=dot(0,4);B=dot(4,4);C=dot(4,2);D=dot(4,0);E=dot(0,0);Z=circuit(source(A,E,9),wire(A,B),resistor(B,C,u),resistor(C,D,4000),resistor(C,D,4000),wire(D,E));Q=reading(Z,C,voltage,u);show(Z,C);panel(Q);handle(Q)'
test('parallel divider and sampled response share the same resistance',()=>{
 const frame=sdk.compileSampler(divider)
 for(const r of [250,1000,2000,4000]){
  const {objects:o}=frame((r-250)/7500).observations
  assert.ok(Math.abs(o.Q.points[0][1]-18000/(r+2000))<1e-10)
  assert.equal(o.Z.components[3].current,o.Z.components[4].current)
 }
})
test('unstable state clears reactions and readings then recovers',()=>{
 const frame=sdk.compileSampler(moving.replace('dot(u,4)','dot(3,u)'))
 const bad=frame(0).observations.objects
 assert.equal(bad.T.status,'unstable')
 assert.deepEqual(bad.Q.points,[])
 assert.deepEqual(bad.R.lines,[])
 assert.equal(frame(.25).observations.objects.T.status,'solved')
})
for(const source of [moving,divider])for(const format of ['static-svg','interactive-svg','animated-svg']){
 test(source.slice(0,11)+' '+format,()=>{
  const rev=sdk.createRevision(source,{format})
  assert.equal(sdk.rebuildRevision(rev.manifest).artifact,rev.artifact)
 })
}
test('audit records the unstable configuration and ambiguous chemistry',()=>{
 const bad=moving.replace('dot(u,4)','dot(3,u)')
 const report=sdk.auditDrawing(bad,{phases:[0,.25]})
 assert.ok(report.warnings.some(w=>w.code==='unstable-network'&&w.phase===0))
 assert.ok(!report.warnings.some(w=>w.code==='unstable-network'&&w.phase===.25))
 const sites=sdk.auditDrawing('molecule();C(0,0);H(1,0);bond(C,H)')
 assert.ok(sites.warnings.some(w=>w.code==='site-diagnostic'&&w.ids[0]==='C'))
})
test('two voltage sources, directed current and a chosen zero obey Kirchhoff balance',()=>{
 const s='circuit();A(0,0);B(0,2);C(2,2);D(2,0);source(B,A,5);source(C,B,3);resistor(C,D,1000);wire(D,A);current(D,C,.002);ground(B)'
 const o=sample(s).observations
 assert.equal(o.voltage.B,0)
 assert.equal(o.voltage.D,-5)
 assert.equal(o.voltage.C,3)
 assert.ok(Math.abs(o.components[0].current+.006)<1e-10)
 assert.equal(sample(s.replace('ground(B)','ground(A)')).observations.voltage.C,8)
 assert.throws(()=>sample(s+';source(C,A,7)'),/singular|ill-conditioned/)
 const a='circuit();A(0,0);B(2,0);current(A,B,.002);resistor(A,B,500);ground(A)'
 assert.equal(sample(a).observations.voltage.B,1)
 assert.equal(sample(a.replace('A,B,.002','B,A,.002')).observations.voltage.B,-1)
})
