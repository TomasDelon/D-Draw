const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const examples=require(process.env.DDRAW_CASES||'../sdk/examples/verification/frontier.json')
const out=path.resolve(process.env.DDRAW_OUT||'output/frontier')
fs.mkdirSync(out,{recursive:true})
const {chromium}=require('../sdk/node_modules/playwright')
const url=require('node:url').pathToFileURL
async function run(){
 const browser=await chromium.launch()
 try{
  const page=await browser.newPage({offline:true,viewport:{width:640,height:380}})
  const errors=[],cards=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(()=>{
   const request=window.requestAnimationFrame.bind(window)
   window.costs=[]
   window.requestAnimationFrame=f=>request(time=>{
    const start=performance.now()
    f(time)
    window.costs.push(performance.now()-start)
   })
  })
  for(const [name,input] of Object.entries(examples)){
   const r=sdk.createRevision(input,{format:'interactive-svg',theme:'dark'})
   const file=path.join(out,name+'.svg'),svg=sdk.shareRevision(r.manifest,r.artifact)
   assert.equal(sdk.recoverRevision(svg).manifest.source.input,input)
   fs.writeFileSync(file,svg)
   fs.writeFileSync(path.join(out,name+'.dd'),input)
   cards.push('<section><iframe loading="lazy" title="'+name+'" src="data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64')+'"></iframe><details><summary>'+name+'</summary><pre>'+input.replaceAll('&','&amp;').replaceAll('<','&lt;')+'</pre><a download="'+name+'.svg">SVG</a></details></section>')
   await page.goto(url(file).href)
   await page.screenshot({path:path.join(out,name+'.png')})
   const sig=()=>page.evaluate(()=>document.querySelector('[data-stage],[data-field]').innerHTML)
   const checkBounds=async()=>{
    const ok=await page.evaluate(()=>{
     const group=document.querySelector('[data-stage],[data-field]')
     const {x,y,width,height}=group.getBBox()
     return !document.querySelector('parsererror,text')&&x>=0&&y>=0&&width>35&&height>35&&x+width<=640&&y+height<=380
    })
    assert.ok(ok,name+' bounds or unsolicited text')
   }
   await checkBounds()
   const start=await sig()
   await page.mouse.move(160,105);await page.mouse.down()
   for(let i=1;i<=30;i++)await page.mouse.move(160+i*5,105+Math.sin(i/9)*110)
   await page.mouse.up()
   await page.waitForTimeout(60)
   assert.ok(await sig()!==start,name+' did not orbit')
   await checkBounds()
   const costs=await page.evaluate(()=>window.costs.sort((a,b)=>a-b))
   console.log(name,svg.length,costs.length,'frames',costs[Math.floor(costs.length*.5)]?.toFixed(1),costs[Math.floor(costs.length*.95)]?.toFixed(1))
   await page.keyboard.press('Home');await page.waitForTimeout(60)
   const handle=page.locator('[data-handle],[data-point]').first()
   if(await handle.count()){
    const pos=async()=>handle.evaluate(n=>[n.getAttribute('cx'),n.getAttribute('cy')])
    const before=await pos(),box=await handle.boundingBox()
    const x=box.x+box.width/2,y=box.y+box.height/2
    await page.mouse.move(x,y);await page.mouse.down()
    await page.mouse.move(x+37,y-47,{steps:10});await page.mouse.up()
    await page.waitForTimeout(70)
    assert.notDeepEqual(await pos(),before,name+' did not drag')
   }
   assert.deepEqual(errors.map(e=>e.message),[])
  }
  fs.writeFileSync(path.join(out,'Frontier.html'),'<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>D Draw</title><style>body{margin:0 auto;max-width:920px;background:#101010;color:#ddd;font:17px Georgia}iframe{display:block;width:100%;aspect-ratio:640/380;border:0}section{margin-bottom:3em}summary{cursor:pointer}pre{white-space:pre-wrap;overflow-wrap:anywhere}a{color:#82b7e5}</style>'+cards.join('')+'<script>for(const a of document.links)a.href=a.closest("section").querySelector("iframe").src</script>')
  await page.goto(url(path.join(out,'Frontier.html')).href)
  for(const width of [365,920]){
   await page.setViewportSize({width,height:580})
   for(const name of Object.keys(examples)){
    const card=page.locator('iframe[title="'+name+'"]')
    await card.scrollIntoViewIfNeeded()
    const frame=await (await card.elementHandle()).contentFrame()
    await frame.locator('svg path').first().waitFor({state:'attached',timeout:5000})
    assert.ok((await card.boundingBox()).width<=width)
   }
  }
  assert.deepEqual(errors.map(e=>e.message),[])
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e.stack.slice(0,350));process.exitCode=1})
