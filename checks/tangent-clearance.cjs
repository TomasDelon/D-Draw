const assert=require('node:assert/strict')
const path=require('node:path')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const {chromium}=require('../sdk/node_modules/playwright')
const poses=['sin','cos','[0,-1]','[0,0,1]','[0,8]']
async function run(){
 const browser=await chromium.launch()
 try{
  const page=await browser.newPage({offline:true})
  const studio=await browser.newPage({offline:true})
  await studio.goto(require('node:url').pathToFileURL(path.resolve('sdk/output/studio/index.html')).href)
  for(const fn of poses){
   const source='tangent('+fn+',0);move(P,1)'
   const sample=sdk.compileSampler(source)
   let previous
   for(let i=0;i<=120;i++){
    const {svg}=sample(i/240)
    const [,x,y]=svg.match(/<text[^>]+translate\(([-.\d]+) ([-.\d]+)/).map(Number)
    const [,px,py]=svg.match(/<circle cx="([-.\d]+)" cy="([-.\d]+)/).map(Number)
    if(i===0)assert.ok(Math.abs(x-px)>10&&Math.abs(y-py)>10,fn+' '+[x,y,px,py])
    const offset=[x-px,y-py]
    if(previous)assert.ok(Math.hypot(offset[0]-previous[0],offset[1]-previous[1])<3,fn)
    previous=offset
   }
   for(const format of ['static-svg','interactive-svg','animated-svg']){
    const options={format,theme:'dark',compress:false}
    const current=sdk.createRevision(source,options)
    const compiled=await studio.evaluate(([source,format])=>window.dd.compile(source,format,'dark'),[source,format])
    assert.ok(compiled.svg===current.artifact,fn+' '+format)
    if(format==='interactive-svg'){
     await page.goto('data:image/svg+xml;base64,'+Buffer.from(current.artifact).toString('base64'))
     const gap=await page.evaluate(()=>{
      const visible=selector=>Array.from(document.querySelectorAll(selector),n=>n.getBoundingClientRect()).find(r=>r.width>0)
      const box=visible('text')
      const p=visible('circle[r="4"]')
      const x=p.x+p.width/2
      return Math.max(box.left-x,x-box.right)
     })
     assert.ok(gap>2,fn+' '+gap)
    }
    for(const dir of process.argv.slice(2)){
     const prior=require(path.resolve(dir))
     const r=prior.createRevision(source,options)
     assert.ok(sdk.rebuildRevision(r.manifest).artifact===r.artifact)
     const recovered=await studio.evaluate(text=>window.dd.recover(text),prior.shareRevision(r.manifest,r.artifact))
     assert.equal(recovered.revisionId,r.manifest.revisionId)
    }
   }
  }
  console.log('Five slopes, 605 poses, browser clearance, Studio and historical revisions passed')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
