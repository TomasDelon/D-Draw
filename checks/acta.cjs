'use strict'
const assert=require('node:assert/strict'),sdk=require('../sdk')
const entries=require('../gallery/worlds.cjs').entries().filter(e=>['Energy and motion','Mathematical methods','Computing systems'].includes(e.group))
assert.equal(entries.length,24)
const models={}
for(const e of entries){
 if(e.source.startsWith('scene'))models[e.id.slice(6)]=sdk.compileProgram(e.source)
 for(const format of ['static-svg','interactive-svg','animated-svg']){
  const r=sdk.createRevision(e.source,{format,theme:'dark'})
  const doc=sdk.recoverRevision(sdk.shareRevision(r.manifest,r.artifact))
  assert.equal(doc.artifact,r.artifact)
  assert.equal(doc.manifest.source.input,e.source)
 }
}
function near(a,b,t=1e-8){assert(Math.abs(a-b)<t,a+' != '+b)}
for(let i=0;i<=120;i++){
 const h=i/120
 const c=models.impulse(6*h)
 near(c.momentum,1);near(c.kinetic,.5);assert(c.gap>=0)
 const q=models['orbit-transfer'](16*h)
 near(q.E,-.3,1e-5);near(q.L,-Math.sqrt(1.4),1e-5)
 const b=models['three-body'](12*h)
 assert(b.center<1e-10&&b.closure<.00005)
 near(models['heat-mode'](h).center,Math.exp(-.06*Math.PI**2*h))
 near(models['standing-wave'](4*h).node,192)
 const f=models['field-lines'](0,{gap:38+86*h})
 near(f.d*f.field,4800)
 const eps=31+127*h
 const seq=models.cauchy(0,{eps})
 assert(seq.diameterBound<eps)
 const p=models.conditional(0,{a:100+319*h})
 near(p.p,Math.max(0,100+319*h-218)/(100+319*h-65))
 const rate=.09+.53*h
 const [x,y]=models.descent(0,{rate}).last
 near(x,226*(1-rate)**12);near(y,-146*(1-rate*3)**12)
 const a=.25+1.17*h
 near(models['singular-values'](0,{a}).area,Math.PI*a*1.7)
 near(models.lagrange(0,{a:h*Math.PI}).value,1)
 assert(models.pca(0,{beta:-1.55+3.1*h}).error>=models.pca(0,{beta:-.54}).error-1e-6)
 near(models.packet(0,{delay:45+93*h}).rtt,141+186*h)
}
for(let n=0;n<=10;n++){
 const [a,b]=models.markov(0,{x:78+53*n}).p
 near(a+b,1);near(a,.4+.6*.5**n)
}
for(let i=0;i<8;i++){
 const {sum,carry}=models['full-adder'](0,{a:i&1,b:(i>>1)&1,c:i>>2})
 assert.equal(sum+2*carry,(i&1)+((i>>1)&1)+(i>>2))
 const merged=models.merge(0,{x:82+78*i})
 assert.equal(merged.consumed,i)
 assert.equal(merged.next,[1,2,3,4,5,5,7,8][i])
}
for(let i=0;i<5;i++){
 const {head,carry}=models['binary-increment'](0,{x:523-78*i})
 assert.equal(head,5-i);assert.equal(carry,Number(i<4))
}
assert.equal(models.recursion(0,{x:570}).result,120)
assert.equal(models.pointer(0,{x:578}).value,4)
assert.equal(models.deadlock(0,{x:169}).cycle,1)
assert.equal(models.residue(0,{r:118}).defined,0)
assert.equal(models['orthogonal-series'](0,{x:585}).N,9)
console.log('24 studies, 72 portable revisions and analytic checks passed')
const historical=require('./fixtures/acta/old-cache.json')
assert.deepEqual(sdk.rebuildRevision(historical).manifest,historical)
