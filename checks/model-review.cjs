const fs=require('node:fs'),path=require('node:path')
const {chromium}=require('../sdk/node_modules/playwright')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const examples=require('../sdk/examples/verification/models.json')
const assert=require('node:assert/strict')
const out=path.resolve('output/models')
fs.mkdirSync(out,{recursive:true})
const parts=[]
for(const [title,src] of Object.entries(examples)){
 const format=title==='Decomposition'?'animated-svg':'interactive-svg'
 const r=sdk.createRevision(src,{format,theme:'dark'})
 const svg=sdk.shareRevision(r.manifest,r.artifact)
 assert.equal(sdk.recoverRevision(svg).manifest.source.input,src)
 fs.writeFileSync(out+'/'+title+'.svg',svg)
 const url='data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64')
 parts.push('<section><iframe title="'+title+'" src="'+url+'"></iframe><details><summary>'+title+'</summary><pre>'+src+'</pre><a download="'+title+'.svg">SVG</a></details></section>')
}
const file=out+'/Models.html'
fs.writeFileSync(file,'<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>D Draw · Models</title><style>body{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,360px),1fr));gap:22px;max-width:1120px;margin:20px auto;background:#0a0a0a;color:#ddd;font:17px Georgia}iframe{display:block;width:100%;aspect-ratio:640/380;border:0}summary{cursor:pointer;padding:9px 0}pre{white-space:pre-wrap;overflow-wrap:anywhere;font:13px monospace}a{color:#8ed4ce}</style>'+parts.join('')+'<script>for(const a of document.links)a.href=a.closest("section").querySelector("iframe").src</script>')
;(async()=>{
 const b=await chromium.launch()
 try{
  const p=await b.newPage({offline:true,viewport:{width:1120,height:3700},deviceScaleFactor:.45})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(require('node:url').pathToFileURL(file).href)
  await p.screenshot({path:out+'/review.png',fullPage:true})
  for(const [i,title] of Object.keys(examples).entries()){
   const el=p.locator('iframe').nth(i),f=await el.elementHandle().then(e=>e.contentFrame())
   assert.ok(await f.locator('svg path').count(),title)
   if(title==='Decomposition'){
    const length=async t=>f.evaluate(time=>{
     const root=document.documentElement
     root.pauseAnimations()
     root.setCurrentTime(time)
     return root.querySelector('path').getTotalLength()
    },t)
    const start=await length(0)
    assert.ok(Math.abs(start-await length(3))>1)
    assert.ok(Math.abs(start-await length(6))<.01)
   }
   if(!['Decomposition','Argument','Conformal','Dual'].includes(title)){
    await el.scrollIntoViewIfNeeded()
    const {x,y,width,height}=await el.boundingBox()
    const signature=()=>f.locator('path').first().getAttribute('d')
    const before=await signature()
    await p.mouse.move(x+width/2,y+height/2);await p.mouse.down()
    await p.mouse.move(x+width/2-60,y+height/2+40,{steps:4});await p.mouse.up()
    await f.waitForFunction(d=>document.querySelector('path').getAttribute('d')!==d,before,{timeout:2000})
    await p.keyboard.press('Home')
    await f.waitForFunction(d=>document.querySelector('path').getAttribute('d')===d,before,{timeout:2000})
    if(title==='Tangent'){
     const point=f.locator('[data-point]'),box=await point.boundingBox()
     const initial=await point.getAttribute('cx')
     const gradient=()=>f.locator('path').last().getAttribute('d')
     const plane=()=>f.locator('path[stroke="#e4ae72"]').evaluateAll(paths=>paths.map(p=>p.getAttribute('d')).join(''))
     const surface=await plane()
     assert.ok(surface)
     const original=await gradient()
     const px=box.x+box.width/2,py=box.y+box.height/2
     await p.mouse.move(px,py);await p.mouse.down()
     await p.mouse.move(px+15,py-7,{steps:6});await p.mouse.up()
     await f.waitForFunction(x=>document.querySelector('[data-point]').getAttribute('cx')!==x,initial,{timeout:2000})
     assert.notEqual(await point.getAttribute('cx'),initial)
     assert.notEqual(await gradient(),original)
     assert.notEqual(await plane(),surface)
     await p.keyboard.press('Home')
     await f.waitForFunction(x=>document.querySelector('[data-point]').getAttribute('cx')===x,initial,{timeout:2000})
     assert.equal(await point.getAttribute('cx'),initial)
     assert.equal(await gradient(),original)
     assert.equal(await plane(),surface)
    }
   }
  }
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})()
