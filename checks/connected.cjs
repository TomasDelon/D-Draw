const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const sdkRoot=process.env.DDRAW_SDK||path.resolve(__dirname,'../sdk')
const sdk=require(sdkRoot+'/index.cjs')
const sources=require(sdkRoot+'/examples/verification/connected.json')
const out=path.resolve(__dirname,'../output/dd')
fs.mkdirSync(out,{recursive:true})
const {chromium}=require('../sdk/node_modules/playwright')
;(async()=>{
 const browser=await chromium.launch()
 try{
  const page=await browser.newPage({viewport:{width:800,height:380},offline:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  let html='<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>D Draw</title><style>body{background:#101010;max-width:900px;margin:auto}iframe{display:block;width:100%;border:0;margin:20px auto}</style>'
  for(const [name,source] of Object.entries(sources)){
   const edits={truss:['-8','-12'],divider:['4000),resistor','2000),resistor'],dfa:['a:E->O','a:E->E'],molecule:['C3,1);hydrogens','C3,0);hydrogens']}
   const edited=source.replace(...edits[name])
   assert.notEqual(edited,source)
   for(const [version,input] of [['original',source],['edit',edited]]){
    for(const format of ['static-svg','animated-svg','interactive-svg']){
     const r=sdk.createRevision(input,{format,theme:'dark'})
     const embedded=sdk.shareRevision(r.manifest,r.artifact)
     assert.equal(sdk.recoverRevision(embedded).manifest.source.input,input)
     assert.equal(sdk.rebuildRevision(r.manifest).artifact,r.artifact)
     if(format==='animated-svg')assert.doesNotMatch(r.artifact,/<script/)
     fs.writeFileSync(path.join(out,name+'-'+version+'-'+format+'.svg'),embedded)
    }
   }
   const rev=sdk.createRevision(source,{format:'interactive-svg',theme:'dark'})
   assert.equal(sdk.rebuildRevision(rev.manifest).artifact,rev.artifact)
   const svg=rev.artifact
   const file=path.join(out,name+'.svg')
   fs.writeFileSync(file,svg)
   await page.goto('file://'+file)
   const size=await page.evaluate(()=>{const v=document.documentElement.viewBox.baseVal;return v.height/v.width})
   html+='<iframe title="'+name+'" style="aspect-ratio:1/'+size+'" src="data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64')+'"></iframe>'
   for(const width of [365,800]){
    await page.setViewportSize({width,height:Math.round(width*size)})
    await page.screenshot({path:path.join(out,name+width+'.png')})
    if(name==='molecule'){
     for(const key of ['atom:N1','bond:C1:N1']){
      const selector='[data-key="'+key+'"]'
      await page.locator('[data-view="skeletal"] '+selector+(key.startsWith('bond')?' line.hit':' circle')).click({force:true})
      assert.equal(await page.locator(selector+'[data-selected="true"]').count(),3)
     }
    }
    if(name==='dfa'){
     await page.evaluate(()=>document.documentElement.focus())
     for(let i=0;i<4;i++){
      await page.keyboard.press(i?'ArrowRight':'Home')
      assert.equal(await page.locator('[data-step][display="inline"]').getAttribute('data-step'),String(i))
     }
    }
    if(name==='truss'||name==='divider'){
     const marker=page.locator('circle[data-object="Q"]').first()
     const before=await marker.getAttribute('cx')
     const handle=page.locator('[data-handle]').first()
     const box=await handle.boundingBox()
     const x=box.x+box.width/2,y=box.y+box.height/2
     await page.mouse.move(x,y);await page.mouse.down()
     await page.mouse.move(x+.08*width,y,{steps:5});await page.mouse.up()
     await page.waitForFunction(cx=>document.querySelector('circle[data-object="Q"]').getAttribute('cx')!==cx,before,{timeout:1500})
     await page.keyboard.press('Home')
     await page.waitForTimeout(70)
     assert.equal(await marker.getAttribute('cx'),before)
    }
   }
   console.log(name,svg.length,size)
  }
  assert.deepEqual(errors,[])
  fs.writeFileSync(path.join(out,'Connected.html'),html)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
