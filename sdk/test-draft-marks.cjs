const assert=require('node:assert/strict')
const sdk=require('./index.cjs')
const sample=(body,names)=>sdk.sampleDrawing('model();A=dot(0,0);B=dot(4,0);'+body+';show('+names+')',0).observations.objects
const {K}=sample('K=coil(A,B,8,.25)','K')
assert.deepEqual(K.lines[0][0],[0,0,0])
assert.deepEqual(K.lines[0].at(-1),[4,0,0])
assert.equal(Math.max(...K.lines[0].map(p=>p[1])),.25)
const {F,X,H}=sample('F=push(A,-2,0);X=span(A,B);H=support(A,B,.25)','F,X,H')
assert.deepEqual(F.lines[0],[[0,0,0],[-2,0,0]])
assert.deepEqual(X.lines.map(l=>l.length),[2,3,3])
assert.equal(H.lines.length,17)
assert.deepEqual(sample('F=push(A,0,0);X=span(A,A)','A,F,X').F.lines,[])
assert.throws(()=>sample('K=coil(A,B,800,.1)','K'),/turns/)
const caption='model();P=dot(1,1);Q=tag(P,x,0,.2,0);show(P,Q)'
assert.doesNotMatch(sdk.generateDiagram(caption,{format:'static-svg'}).svg,/>x<\/text>/)
const rotated=sample('K=block(A,2,1,pi/2)','K').K
assert.ok(Math.abs(rotated.lines[0][0][0]-.5)<1e-10)
assert.ok(Math.abs(rotated.lines[0][0][1]+1)<1e-10)
const tagged=sdk.generateDiagram('model();A=dot(0,0);B=dot(2,1);show(A,B,tag(B,vec_F_s,0,.2).focus)',{format:'interactive-svg'}).svg
assert.match(tagged.slice(0,tagged.indexOf('<script')),/<use [^>]*href="#dd-mark-/)
const multiline=caption.replace('show(P,Q)','show(\n  P,\n  Q\n)')
assert.equal(sdk.generateDiagram(multiline,{format:'static-svg'}).svg,sdk.generateDiagram(caption,{format:'static-svg'}).svg)
const ray=sample('R=directed(A,B,.6)','R').R
assert.deepEqual(ray.lines[0],[[0,0,0],[4,0,0]])
assert.deepEqual(ray.lines[1][1],[2.4,0,0])
assert.throws(()=>sample('R=directed(A,B,1.1)','R'),/fraction/)
assert.deepEqual(sample('K=block(A,0,1)','A,K').K.lines,[])
assert.throws(()=>sample('K=block(A,-1,1)','K'),/nonnegative/)

{
 const source='model();k=parameter(.5,0,1);P=dot(1,k,2);N=screenTag(P,n,18,-16);show(P,N);handle(P)'
 for(const format of ['static-svg','interactive-svg','animated-svg']){
  const {svg}=sdk.generateDiagram(source,{format})
  const point=svg.match(/<circle [^>]*data-object="P"[^>]*>/)?.[0]
  const tag=svg.match(/<use [^>]*href="#dd-mark-N"[^>]*>/)?.[0]
  assert(point&&tag,format)
  const attr=(s,key)=>Number(s.match(new RegExp(' '+key+'="([^"]+)"'))[1])
  assert(Math.abs(attr(tag,'x')-attr(point,'cx')-18)<.01)
  assert(Math.abs(attr(tag,'y')-attr(point,'cy')+16)<.01)
 }
 assert.throws(()=>sdk.sampleDrawing(source.replace('18,-16','101,0'),0),/offset/)
}
for(const symbol of ['S_n+1','x_i-2']){
 const src='model();n=steps(1,0,3);P=dot(n,0);L=tag(P,'+symbol+',0,.2);show(P,L);handle(P)'
 for(const format of ['static-svg','interactive-svg','animated-svg']){
  const {svg}=sdk.generateDiagram(src,{format})
  const glyph=svg.match(/<g id="dd-mark-L"[^>]*>(.*?)<\/g>/)?.[1]
  assert.equal(glyph?.match(/<path /g)?.length,4)
  assert.equal(glyph.match(/scale\(0\.7\)/g)?.length,3)
  assert.equal(sdk.sampleDrawing(src,.25).observations.objects.L.caption.text,symbol)
 }
}
for(const symbol of ['S_n++1','S_n-','S_n+123','x_i/2'])
 assert.throws(()=>sample('N=tag(A,'+symbol+',0,.1)','N'),/short symbol/)
