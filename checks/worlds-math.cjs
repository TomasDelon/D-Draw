'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const sdk=require('../sdk')
const root=path.join(__dirname,'../sdk/examples/worlds')
const sources={}
for(const folder of ['topology','analysis','statistics']){
 for(const file of fs.readdirSync(path.join(root,folder)).filter(f=>f.endsWith('.dd'))){
  const source=fs.readFileSync(path.join(root,folder,file),'utf8')
  sources[path.basename(file,'.dd')]=source
  for(const format of ['static-svg','interactive-svg','animated-svg']){
   const {manifest,artifact}=sdk.createRevision(source,{format,theme:'dark'})
   assert.equal(sdk.recoverRevision(sdk.shareRevision(manifest,artifact)).artifact,artifact)
   assert(!artifact.includes('NaN'))
   if(format!=='interactive-svg')assert(!artifact.includes('<script'))
  }
 }
}
const run=Object.fromEntries(Object.entries(sources).map(([id,s])=>[id,sdk.compileProgram(s)]))
const near=(x,y)=>assert(Math.abs(x-y)<1e-8,JSON.stringify({x,y}))
for(let i=0;i<41;i++){
 const u=i/40
 const v=.08+.74*u
 const sum=run.addition(0,{b:v})
 near(sum.total,sum.first+sum.second)
 assert(sum.first<=1&&sum.second<=1)
 assert.equal(sum.inTriangle,+(v<=.23))
 const r=18+43*u
 const a=run['disk-boundary'](0,{a:2*Math.PI*u,r})
 near(a.distance,113)
 assert(a.innerRadius<a.distance&&a.outerRadius>a.distance)
 assert(a.outerRadius-a.distance<r&&a.distance-a.innerRadius<r)
 const h=206*u-103
 const chord=run['convex-chord'](0,{h})
 near(chord.chordLength,2*Math.sqrt(137**2-h**2))
 near(chord.missingLength,2*Math.sqrt(Math.max(0,66**2-h**2)))
 const s=run['lipschitz-cone'](0,{a:5*u-2.5,b:3-6*u})
 assert(s.imageDistance<=s.distance+1e-10)
 const y=1+6*u,Y=[2,5,4,1,y],mean=Y.reduce((a,b)=>a+b)/Y.length
 const variance=run['variance-squares'](0,{h:y})
 near(variance.variance,Y.reduce((v,t)=>v+t*t,0)/Y.length-mean*mean)
 near(variance.stddev**2,variance.variance)
 const tilt=5*u-2.5
 near(run['covariance-tilt'](0,{h:tilt}).covariance,(4*tilt+2.7)/5)
 const m=1+5.5*u,fit=run['residual-projection'](0,{h:m})
 near(fit.orthogonal,0)
 near(fit.residual,2*(m-3)**2/3)
 near(fit.total,fit.explained+fit.residual)
}
assert.equal(run.addition(0,{b:.23}).inTriangle,1)
for(const h of [-66,66])near(run['convex-chord'](0,{h}).missingLength,0)
for(let n=1;n<=25;n++){
 near(run.compactness(0,{u:1/n}).term,1/n)
 if(n>=2&&n<=20)near(run['moving-peak'](0,{q:1/n}).area,1/n)
 if(n<=10){
  const t=run['uniform-envelope'](0,{h:1/n})
  near(t.supremum,Math.sin(n*Math.PI/(2*n))/n)
  assert.equal(t.strict,+(1/n<t.tolerance))
 }
}
console.log('Verified '+Object.keys(sources).length+' scenes in three formats and sampled mathematical invariants')
async function gestures(){
 const browser=await require('../sdk/node_modules/playwright').chromium.launch()
 try{
  const p=await browser.newPage({offline:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  for(const [id,source] of Object.entries(sources)){
   const svg=sdk.generateDiagram(source,{format:'interactive-svg',theme:'dark'}).svg
   for(const width of [365,720]){
    await p.setContent('<style>body{margin:0}svg{width:'+width+'px}</style>'+svg)
    const control=p.locator('[data-control]').first()
    const before=await control.getAttribute('aria-valuenow')
    const bounds=await control.locator('circle,path').first().boundingBox()
    const x=bounds.x+bounds.width/2,y=bounds.y+bounds.height/2
    await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+53,y+38,{steps:4});await p.mouse.up()
    await p.waitForFunction(value=>document.querySelector('[data-control]').getAttribute('aria-valuenow')!==value,before,{timeout:1500}).catch(()=>assert.fail(id+' did not move at '+width))
   }
  }
  assert.deepEqual(errors,[])
  console.log('Offline Chromium pointer drags passed at 365 and 720 pixels.')
 }finally{await browser.close()}
}
if(process.argv.includes('--browser'))gestures().catch(e=>{console.error(e);process.exitCode=1})
