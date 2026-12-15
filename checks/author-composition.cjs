// Frozen responses from Terra Low and Luna Low, factored to share identical sources.
const sdk=require(process.env.DDRAW_SDK||'../sdk'),assert=require('node:assert/strict')
const shared=['model();G=grid(4);W=warp(G,x^2-y^2,2*x*y);show(W)','model();G=graph(x^2-y^2,-2,2);P=point(G,1,.5);T=tangentPlane(G,P);N=normal(G,P);C=intersect(G,T);show(G,P,T,N,C)']
for(const [author,first] of Object.entries({
 Luna:'model();a=parameter(1,-1.5,1.5);F=plot(x^2,-2,2);P=at(F,a);T=tangent(F,P);handle(P);show(F,T,P);panel(dot(a,2*a))',
 Terra:'model();a=parameter(1,-1.5,1.5);F=plot(x^2,-2,2);P=at(F,a);T=tangent(F,P);Q=dot(a,2*a);handle(P);show(F,T,P);panel(Q)'
})){
 for(const [i,s] of [first,...shared].entries())for(const edit of [false,true]){
  const source=edit?s.replace('parameter(1,','parameter(-.5,').replace('grid(4)','grid(6)').replace('point(G,1,','point(G,.75,'):s
  const r=sdk.createRevision(source,{format:'interactive-svg'})
  assert.equal(sdk.recoverRevision(sdk.shareRevision(r.manifest,r.artifact)).manifest.source.input,source)
  const {objects}=sdk.expandDrawing(source).spec
  if(i===0){
   const a=edit?-.5:1
   assert.equal(objects.T.slope,2*a)
   assert.deepEqual((objects.Q||objects.View1Item0).points[0],[a,2*a,0])
  }else if(i===1){
   assert.equal(objects.W.lines.length,edit?26:18)
   assert.deepEqual(objects.W.lines[0][0],[0,edit?72:32,0])
  }else{
   assert.equal(objects.P.points[0][0],edit?.75:1)
   assert.ok(objects.C.lines.length>10)
   for(const [x,y,z] of objects.C.lines.flat())assert.ok(Math.abs(x*x-y*y-z)<1e-5)
  }
 }
 console.log(author,'3 originals and 3 revisions')
}
