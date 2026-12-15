const assert=require('node:assert/strict')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const targets=[
 (x,y)=>[(x+4)/2,y/2],(x,y)=>[x/4,y/4],x=>[x,0],
 (x,y)=>[8-y,x-8],(x,y)=>[(x+8)/3,y/3],(x,y)=>[(8+x)/2+2,y/2-1]
]
const tokens=s=>s.match(/[A-Za-z_]\w*|\d*\.\d+|\d+|\S/g)||[]
const pairs=(svg,tag,x,y)=>Array.from(svg.matchAll(new RegExp('<'+tag+' [^>]*?'+x+'="([^"]+)" '+y+'="([^"]+)"','g')),m=>[+m[1],+m[2]])
for(const arm of ['inline','named']){
 const attempts=require('./author-results/'+arm+'.json')
 assert.equal(attempts.length,6)
 const metrics={arm,original:0,edit:0,added:0,appends:0,correct:0}
 for(const [i,{first,edit}] of attempts.entries()){
  metrics.original+=tokens(first).length
  metrics.edit+=tokens(edit).length
  metrics.added+=tokens(edit).length-tokens(first).length
  metrics.appends+=Number(edit.startsWith(first))
  for(const [j,source] of [first,edit].entries()){
   const rev=sdk.createRevision(source,{format:'interactive-svg'})
   assert.equal(sdk.recoverRevision(sdk.shareRevision(rev.manifest,rev.artifact)).manifest.source.input,source)
   assert.ok(source.startsWith('A=(0,0);B=(8,0);C=drag(2,5,-4,12,1,7);'))
   assert.equal(source.includes('T='),arm==='named')
   for(const to of ['-4,7','12,1']){
    const sample=sdk.compileSampler(source+';move(C,'+to+');view(-10,16,-14,12)')
    for(const phase of [0,.125,.25,.375,.5]){
     const {svg,observations}=sample(phase)
     const dots=pairs(svg,'circle','cx','cy')
     assert.equal(dots.length,3)
     const [[ox,oy],[bx]]=dots,k=(bx-ox)/8
     const [u,v]=targets[i](...observations.points.C)
     const starts=pairs(svg,'line','x1','y1'),ends=pairs(svg,'line','x2','y2')
     assert.equal(ends.length,j+1)
     for(const [n,[x,y]] of ends.entries()){
      assert.deepEqual(starts[n],dots[n])
      assert.ok(Math.hypot((x-ox)/k-u,(oy-y)/k-v)<1e-6,[arm,i,j,to,phase])
     }
    }
   }
   metrics.correct++
  }
 }
 console.log(metrics)
}
