'use strict'
const sha=s=>require('node:crypto').createHash('sha256').update(s).digest('hex')
const fs=require('node:fs'),assert=require('node:assert/strict')
const {chromium}=require('../sdk/node_modules/playwright')
const {read}=require('./language.cjs')
const sdk=require('../sdk')
const entries=require('./sources.json')
const {execFileSync}=require('node:child_process')
async function run(){
 const browser=await chromium.launch()
 try{
  const results=[]
  for(const id of ['spring','F07-C','M12-A','M12-C','C01-A']){
   const source=read(id,entries.find(r=>r.id===id).folder)
   const rows=[]
   let fingerprint
   for(let repeat=0;repeat<3;repeat++){
    const raw=execFileSync(process.execPath,['-e',`
      const t=performance.now()
      const svg=require('./sdk').generateDiagram(process.argv[1],{format:'interactive-svg',theme:'dark'}).svg
      console.log(performance.now()-t,Buffer.byteLength(svg))
    `,source],{encoding:'utf8'})
    const [compile,bytes]=raw.trim().split(' ').map(Number)
    const page=await browser.newPage({offline:true,viewport:{width:720,height:540}})
    const svg=sdk.generateDiagram(source,{format:'interactive-svg',theme:'dark'}).svg
    fingerprint??=sha(svg)
    assert.equal(sha(svg),fingerprint)
    assert.equal(Buffer.byteLength(svg),bytes)
    await page.setContent(svg)
    const orbit=id.startsWith('M')
    const box=await page.locator(orbit?'svg':'[data-handle]').first().boundingBox()
    const x=box.x+box.width*(orbit?.16:.5),y=box.y+box.height*.5
    await page.mouse.move(x,y);await page.mouse.down()
    const stats=await page.evaluate(async({x,y,orbit})=>{
     const root=document.querySelector('svg'),times=[],latency=[],seen=new Set()
     const stage=root.querySelector('[data-stage]')
     for(let i=0;i<48;i++){
      const t=performance.now()
      root.dispatchEvent(new PointerEvent('pointermove',{pointerId:1,buttons:1,clientX:x+(orbit?i*3:150*Math.sin(i/9)),clientY:y+60*Math.sin(i/11)}))
      await new Promise(resolve=>requestAnimationFrame(resolve))
      times.push(performance.now())
      latency.push(performance.now()-t)
      seen.add(stage.querySelector('[data-handle]').getAttribute('cx')+','+stage.querySelector('[data-handle]').getAttribute('cy'))
     }
     const ms=times.slice(1).map((t,i)=>t-times[i]).sort((a,b)=>a-b)
     return {median:ms[23],p95:ms[44],dispatchToFrameP95:latency.sort((a,b)=>a-b)[45],poses:seen.size}
    },{x,y,orbit})
    await page.mouse.up()
    await page.keyboard.press('Home')
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
    Object.assign(stats,await require('./trace-gesture.cjs')(page,{x,y,orbit}))
    await page.close()
    assert(stats.poses>1,id+' inactive')
    rows.push({compile,bytes,...stats})
   }
   results.push({id,source:sha(source),svg:fingerprint,rows})
   console.log(id,rows.map(r=>[r.bytes,...[r.compile,r.median,r.p95].map(Math.round)]))
  }
  fs.mkdirSync('output/gallery',{recursive:true})
  fs.writeFileSync('output/gallery/performance.json',JSON.stringify({node:process.version,viewport:[720,540],platform:process.platform,arch:process.arch,chromium:browser.version(),results},null,2))
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
