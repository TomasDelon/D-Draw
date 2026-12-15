const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const examples=require('../sdk/examples/verification/foundation.json')
const out=path.resolve('output/foundation')
fs.mkdirSync(out,{recursive:true})
const {chromium}=require('../sdk/node_modules/playwright')
const html=[],metrics={}
async function run(){
 const browser=await chromium.launch()
 try{
  const page=await browser.newPage({offline:true,viewport:{width:640,height:380}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  for(const [name,input] of Object.entries(examples)){
   fs.writeFileSync(path.join(out,name+'.dd'),input)
   const sizes=metrics[name]={}
   for(const format of ['static-svg','animated-svg','interactive-svg']){
    const rev=sdk.createRevision(input,{format,theme:'dark'})
    const svg=sdk.shareRevision(rev.manifest,rev.artifact)
    const recovered=sdk.recoverRevision(svg)
    assert.equal(recovered.manifest.source.input,input)
    sdk.rebuildRevision(recovered.manifest)
    const file=path.join(out,name+(format==='interactive-svg'?'':'-'+format.split('-')[0])+'.svg')
    fs.writeFileSync(file,svg)
    sizes[format]=Buffer.byteLength(svg)
    if(format==='static-svg')continue
    await page.goto(pathToFileURL(file).href)
    assert.equal(await page.locator('parsererror').count(),0)
    if(format==='animated-svg'){
     assert.doesNotMatch(svg,/<script/)
     assert.match(svg,/repeatCount="indefinite"/)
     const capture=async t=>{
      await page.evaluate(t=>{const s=document.documentElement;s.pauseAnimations();s.setCurrentTime(t)},t)
      return page.screenshot()
     }
     assert.ok(!(await capture(.1)).equals(await capture(2.8)),name+' frozen')
    }else{
     await page.screenshot({path:path.join(out,name+'.png')})
     if(name!=='Sequence'){
      const sig=()=>page.locator('[data-stage]').innerHTML()
      const before=await sig(),handle=page.locator('[data-handle]').first()
      const p=await handle.count()?await handle.boundingBox():{x:310,y:190,width:0,height:0}
      const x=p.x+p.width/2,y=p.y+p.height/2
      await page.mouse.move(x,y);await page.mouse.down()
      await page.mouse.move(x+92,y-64,{steps:10});await page.mouse.up()
      await page.waitForTimeout(100)
      assert.notEqual((await sig())===before,true,name+' drag')
      await page.keyboard.press('Home')
      await page.waitForTimeout(80)
      assert.equal(await page.locator('[data-drag]').count(),0)
     }
     const embed='data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64')
     const movie='data:image/svg+xml;base64,'+fs.readFileSync(path.join(out,name+'-animated.svg')).toString('base64')
     html.push('<section><iframe title="'+name+'" src="'+embed+'"></iframe><details><summary>'+name+'</summary><pre>'+input.replaceAll(';','\n')+'</pre><img alt="'+name+'" src="'+movie+'"></details></section>')
    }
    assert.deepEqual(errors,[])
   }
   console.log(name,sizes)
  }
  fs.writeFileSync(path.join(out,'Foundation.html'),'<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>D Draw</title><style>body{margin:auto;max-width:1260px;background:#101010;color:#ddd;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(520px,100%),1fr));font:16px Georgia}iframe,img{border:none;width:100%;aspect-ratio:640/380}summary{cursor:pointer;color:#aabac7}details{margin:1rem}pre{white-space:pre-wrap}</style>'+html.join(''))
  fs.writeFileSync(path.join(out,'sizes.json'),JSON.stringify(metrics,null,2))
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
