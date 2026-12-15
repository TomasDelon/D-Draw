const test=require('node:test'),assert=require('node:assert/strict'),sdk=require('./index.cjs')
const sample=(s,t=0)=>sdk.sampleDrawing(s,t)
const source='model();O=dot(0,0);A=dot(2,0);B=dot(.8,0);X=contourPath(A,arc(O,2*pi),close());Y=contourPath(B,arc(O,2*pi),close());R=regionOf(X,Y);M=place(R,O,0,-1,1);N=clip(M,1,0,0,1.25);show(N)'
test('opposite winding keeps a clipped reflected ring hollow',()=>{
 const {observations:{objects:o},svg}=sample(source)
 const area=f=>f.reduce((s,[x,y],i)=>{const [u,v]=f[(i+1)%f.length];return s+x*v-u*y},0)/2
 assert.ok(o.N.faces.map(area).reduce((a,b)=>a*b)<0)
 assert.ok(Math.abs(area(o.R.faces[0])+area(o.R.faces[1])-Math.PI*(4-.64))<.01)
 assert.ok(o.N.flat)
 assert.match(svg,/data-object="N"/)
 assert.throws(()=>sample(source.replace('arc(O,2*pi),close()','arc(O,pi)')),/closed/)
})
test('smooth cubic takes its incoming tangent from the preceding arc',()=>{
 const s='model();O=dot(0,0);A=dot(1,0);B=dot(-1,0);C=dot(-2,0);P=contourPath(A,arc(O,pi/2),smooth(.6,B,C));show(P)'
 const ps=sample(s).observations.objects.P.lines[0]
 const i=ps.findIndex(p=>Math.abs(p[0])<1e-10)
 for(const j of [i-1,i])assert.ok(Math.abs((ps[j+1][1]-ps[j][1])/(ps[j+1][0]-ps[j][0]))<.05)
 assert.throws(()=>sample(s.replace('arc(O,pi/2),','')),/tangent/)
})
test('repeated local shapes reuse one source with separate angles',()=>{
 const s='u=drag(0,-1,1);A=dot(0,0);B=dot(1,0);C=dot(0,.5);X=contourPath(A,to(B),to(C),close());R=regionOf(X);P=dot(2,0);Q=dot(-2,0);M=place(R,P,u,1,1);S=stamp(R,Q,P);show(M,S)'
 assert.equal(sample(s).observations.objects.S.faces.length,2)
 assert.equal(sample(s,.25).observations.objects.M.faces[0][1][0],3)
 for(const format of ['static-svg','interactive-svg','animated-svg']){
  const r=sdk.createRevision(s,{format})
  assert.equal(sdk.rebuildRevision(r.manifest).artifact,r.artifact)
 }
})
