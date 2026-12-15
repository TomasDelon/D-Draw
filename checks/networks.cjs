const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const examples=require('../sdk/examples/verification/networks.json')
const out=path.resolve('output/networks')
fs.mkdirSync(out,{recursive:true})
const engine=require('../sdk/node_modules/playwright')[process.env.STUDIO_BROWSER||'chromium']
async function run(){
 const browser=await engine.launch()
 try{
  const page=await browser.newPage({offline:true,viewport:{width:640,height:380}})
  const errors=[],cards=[]
  page.on('pageerror',e=>errors.push(e.message))
  for(const [name,input] of Object.entries(examples)){
   fs.writeFileSync(path.join(out,name+'.dd'),input)
   const capture=async()=>page.screenshot()
   const wait=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
   for(const format of ['static-svg','animated-svg','interactive-svg']){
    const rev=sdk.createRevision(input,{format,theme:'dark'})
    const svg=sdk.shareRevision(rev.manifest,rev.artifact)
    const recovered=sdk.recoverRevision(svg)
    assert.equal(recovered.manifest.source.input,input)
    sdk.rebuildRevision(recovered.manifest)
    const file=path.join(out,name+(format==='interactive-svg'?'':'-'+format.split('-')[0])+'.svg')
    fs.writeFileSync(file,svg)
    await page.goto(process.env.STUDIO_BROWSER==='webkit'?'data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64'):pathToFileURL(file).href)
    assert.equal(await page.locator('parsererror').count(),0)
    if(format==='static-svg'){
     await page.screenshot({path:path.join(out,name+'.png')})
    }else if(format==='animated-svg'){
     assert.doesNotMatch(svg,/<script/)
     assert.match(svg,/repeatCount="indefinite"/)
     const seek=async t=>{
      await page.evaluate(t=>{const s=document.documentElement;s.pauseAnimations();s.setCurrentTime(t)},t)
      await wait()
      return capture()
     }
     assert.ok(!(await seek(.1)).equals(await seek(1.05)),name+' frozen')
    }else{
     await page.locator('svg').focus()
     const view=()=>page.locator('svg').getAttribute('viewBox')
     const original=await view()
     await page.mouse.move(315,189);await page.mouse.wheel(0,-250);await page.waitForTimeout(100)
     assert.notEqual(await view(),original,name+' zoom')
     await page.mouse.dblclick(22,25);await wait()
     assert.equal(await view(),original,name+' fit')
     const before=await capture()
     if(name==='Forces'){
      const h=await page.locator('[data-handle]').boundingBox()
      await page.mouse.move(h.x+h.width/2,h.y+h.height/2);await page.mouse.down()
      await page.mouse.move(h.x-80,h.y+10,{steps:5});await page.mouse.up()
     }else{
      await page.keyboard.press('ArrowRight')
      assert.equal(await page.locator('[data-step="1"]').getAttribute('display'),'inline')
     }
     await wait()
     assert.ok(!(await capture()).equals(before),name+' unchanged')
     await page.keyboard.press('Home');await wait()
     if(name!=='Forces')assert.equal(await page.locator('[data-step="0"]').getAttribute('display'),'inline')
     if(await page.locator('[data-part="1"]').count()){
      const [x,y]=await page.locator('[data-part="1"] path').first().evaluate(path=>{
       const p=path.getPointAtLength(path.getTotalLength()/2).matrixTransform(path.getScreenCTM())
       return [p.x,p.y]
      })
      await page.mouse.click(x,y)
      assert.equal(await page.locator('[data-step="1"]').getAttribute('display'),'inline',name+' component selection')
     }
     const data=s=>'data:image/svg+xml;base64,'+Buffer.from(s).toString('base64')
     const movie=data(fs.readFileSync(path.join(out,name+'-animated.svg')))
     cards.push('<section><iframe title="'+name+'" src="'+data(svg)+'"></iframe><details><summary>'+name+'</summary><pre>'+input.replaceAll(';','\n')+'</pre><img alt="'+name+'" src="'+movie+'"></details></section>')
    }
    assert.deepEqual(errors,[])
   }
   console.log(name,'passed')
  }
  fs.writeFileSync(path.join(out,'Networks.html'),'<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>D Draw</title><style>body{margin:auto;max-width:1260px;background:#101010;color:#ddd;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(520px,100%),1fr));font:16px Georgia}iframe,img{border:none;width:100%;aspect-ratio:640/380}summary{cursor:pointer;color:#aabac7}details{margin:1rem}pre{white-space:pre-wrap}</style>'+cards.join(''))
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
