'use strict'
const sdk=require('../sdk'),assert=require('node:assert/strict')
const {chromium}=require('../sdk/node_modules/playwright')
const {read}=require('./language.cjs')
async function run(){
 const browser=await chromium.launch()
 try{
  const page=await browser.newPage({offline:true,...(process.argv.includes('--capture')?{viewport:{width:420,height:420}}:{})})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  for(const terra of [true,false])for(const edited of [false,true]){
   const i=terra?'idx':'i',u=edited?5:3,k=edited?4:3,a=edited?4:2
   const trials=[
    'model();u=parameter('+u+',1,8);a=root(x^3-u,0,'+(terra?3:2)+');P=dot(a,u);F=plot(x^3,0,'+(terra?2.1:2)+');show(F.ink,P.focus,tag(P,P,.15,.1).ink);handle(P)',
    'model();n=steps(0,0,4);data=list('+a+',3,1,2);s=calc(0);'+i+'=calc(0);advance(n,set(s,s+item(data,'+i+')),set('+i+','+i+'+1));P=dot(n,s);show(P.focus,integerTag(P,s,'+(terra?'.15,.3':'0,.4')+').ink);handle(P)',
    'model();n='+(terra?'steps':'choice')+'(1,0,4);k=choice('+k+',0,4);P=dot(n,0);Q=dot(k,'+(terra?2:1)+');show(segment(P,Q).ink,P.focus,Q.focus);handle(P,n);handle(Q,k)'
   ]
   for(const [j,src] of trials.entries()){
    const s=src.replaceAll(';','\n')
    const {manifest,artifact}=sdk.createRevision(s,{format:'interactive-svg'})
    assert.equal(sdk.recoverRevision(sdk.shareRevision(manifest,artifact)).manifest.source.input,s)
    const o=sdk.sampleDrawing(s,.5).observations.objects
    if(!j)assert(Math.abs(o.P.points[0][0]-2)<1e-8)
    if(j===1)assert.equal(o.P.points[0][1],a+6)
    if(j===2)assert.equal(o.Q.points[0][0],k)
    await page.setContent(artifact)
    if(process.argv.includes('--capture')){
     const folder=__dirname+'/../output/pilot-check/trial'
     require('node:fs').mkdirSync(folder,{recursive:true})
     const name=[terra?'terra':'luna',edited?'edit':'first',j+1].join('-')
     await page.locator('svg').first().screenshot({path:folder+'/'+name+'.png'})
    }
    const handle=page.locator('[data-handle]').first()
    const pos=()=>handle.getAttribute('cx')
    const initial=await pos()
    await page.locator('svg').first().focus()
    await page.keyboard.press('ArrowRight')
    await page.waitForTimeout(70)
    assert.notEqual(await pos(),initial)
    await page.keyboard.press('Home')
    await page.waitForTimeout(70)
    assert.equal(await pos(),initial)
    console.log(terra?'Terra':'Luna',edited?'edit':'first',j+1,s.length,'bytes')
   }
  }
  for(const id of ['C01-A','C01-B','C02-B','C05-A','M02-B']){
   const {svg}=sdk.generateDiagram(read(id,'atlas'),{format:'interactive-svg'})
   await page.setContent(svg)
   const handles=page.locator('[data-control]')
   const get=()=>handles.evaluateAll(ns=>ns.map(n=>[n.getAttribute('cx'),n.getAttribute('cy')]))
   const before=await get()
   assert.equal(before.length,id==='M02-B'?3:2)
   for(let j=0;j<before.length;j++){
    await page.locator('svg').first().focus()
    await page.keyboard.press(['ArrowRight','ArrowUp','Shift+ArrowLeft'][j])
    await page.waitForTimeout(60)
    assert.notDeepEqual((await get())[j],before[j],id+' axis '+j)
    await page.keyboard.press('Home')
    await page.waitForTimeout(60)
    assert.deepEqual(await get(),before)
   }
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
