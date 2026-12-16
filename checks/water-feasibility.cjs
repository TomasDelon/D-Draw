'use strict'
const {chromium}=require('../sdk/node_modules/playwright')
const sdk=require('../sdk'),fs=require('node:fs'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const source=id=>fs.readFileSync(__dirname+'/../sdk/examples/scenes/'+id+'.dd','utf8')
const url=svg=>'data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64')
const press=`scene(640,440,5)
load(water)
W=water()
s=(1-cos(2*pi*t/duration))/2
a=159+107*s
b=211-107*s/4
path(W.body,none,0,1,M(92,a),L(196,a),L(196,299),L(335,299),L(335,b),L(543,b),L(543,364),L(92,364),Z())
observe(left,a)
observe(right,b)`
async function run(){
 const browser=await chromium.launch()
 try{
  const page=await browser.newPage({offline:true,viewport:{width:640,height:440}})
  await page.addInitScript(()=>{window.requestAnimationFrame=f=>window.tick=f;performance.now=()=>0})
  const prototype=id=>page.goto(pathToFileURL(__dirname+'/../gallery/prototypes/02-'+id+'.svg').href)
  const raster=async(svg,points)=>page.evaluate(async({svg,points})=>{
   const img=new Image()
   img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
   await img.decode()
   const c=document.createElementNS('http://www.w3.org/1999/xhtml','canvas')
   const [,,w,h]=new DOMParser().parseFromString(svg,'image/svg+xml').documentElement.getAttribute('viewBox').split(' ').map(Number)
   c.width=w;c.height=h
   const ctx=c.getContext('2d',{willReadFrequently:true})
   ctx.drawImage(img,0,0,w,h)
   if(!points)return c.toDataURL()
   return points.map(([x,y])=>Array.from(ctx.getImageData(x,y,1,1).data))
  },{svg,points})
  await prototype('press')
  const sampler=sdk.compileSampler(press)
  for(const phase of [.31,.5,.75,0,.17,.30]){
   const {svg,observations:{signals:{left,right}}}=sampler(phase)
   assert(Math.abs(left-159+4*(right-211))<1e-8)
   const reference=await page.evaluate(phase=>{
    window.tick((phase-.31+1)%1*5000)
    const root=document.documentElement.cloneNode(false)
    root.append(document.querySelector('defs').cloneNode(true),document.getElementById('liquid').cloneNode(true))
    return new XMLSerializer().serializeToString(root)
   },phase)
   assert.ok(await raster(svg)===await raster(reference),'Press liquid pixels differ at phase '+phase)
  }
  console.log('Press: coupled displacement and full liquid raster at six phases')
  await prototype('tank')
  const drift=await page.evaluate(()=>{
   let max=0
   for(let i=0;i<80;i++){
    window.tick(i*4600/80)
    const coords=document.getElementById('surface').getAttribute('d').slice(1).split('L').map(p=>p.split(' ').map(Number))
    let area=0
    for(let j=1;j<coords.length;j++){
     const [a,b]=coords[j-1],[x,y]=coords[j]
     area+=(x-a)*(310-(b+y)/2)
    }
    max=Math.max(max,Math.abs(area-350*99))
   }
   return max
  })
  assert(drift<1e-7)
  console.log('Tank: maximum area drift over 80 phases',drift)
  await prototype('drop')
  const impact=await page.evaluate(()=>{
   window.tick((.79-.657)*2800)
   const drop=document.getElementById('drop').getBBox()
   return drop.y+drop.height
  })
  assert(Math.abs(impact-324)<.001)
  await prototype('flow')
  const speeds=await page.evaluate(()=>{
   const dots=Array.from(document.querySelectorAll('#dots circle'))
   const x=()=>dots.map(dot=>+dot.getAttribute('cx'))
   const before=x()
   window.tick(6)
   const after=x()
   return [[70,130],[300,370]].map(([l,r])=>{
    const j=before.findIndex(v=>l<v&&v<r)
    return after[j]-before[j]
   })
  })
  assert(Math.abs(speeds[1]/speeds[0]-2.5)<1e-7)
  console.log('Drop: contact at y='+impact+'; channel speed ratio',speeds[1]/speeds[0])
  for(const id of ['flask','island']){
   const input=source(id)
   for(const format of ['interactive-svg','static-svg','animated-svg']){
    const rev=sdk.createRevision(input,{format})
    const recovered=sdk.recoverRevision(sdk.shareRevision(rev.manifest,rev.artifact))
    assert.equal(recovered.manifest.source.input,input)
    assert.ok(recovered.artifact===rev.artifact)
   }
   const sample=sdk.compileSampler(input)
   if(id==='flask'){
    const a=await raster(sample(0).svg,[[160,140],[160,195],[70,245],[160,260]])
    assert.deepEqual(a.map(p=>p[3]>0),[false,true,false,false])
    await page.setViewportSize({width:320,height:300})
    await page.goto(url(sdk.createRevision(input,{format:'interactive-svg'}).artifact))
    await page.mouse.move(160,162);await page.mouse.down();await page.mouse.move(160,65);await page.mouse.up()
    assert.equal(await page.locator('rect').getAttribute('y'),'65')
   }else{
    for(const phase of [0,.5]){
     const a=await raster(sample(phase).svg,[[200,114],[102,114],[298,114],[102,65],[200,92]])
     assert.deepEqual(a[1],a[2])
     assert.deepEqual(a.map(p=>p[3]>0),[false,true,true,phase===.5,false])
    }
   }
   console.log(id,'clipping and portable SVG recovery passed')
  }
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
