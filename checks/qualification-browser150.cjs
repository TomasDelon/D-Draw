const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {chromium}=require('../sdk/node_modules/playwright')
const sdk=require('../output/150/candidate/package')
const dir=path.resolve('output/150/qualification')
const rows=[]
for(const author of ['terra','luna'])for(const phase of ['first','edit']){
 const inputs=require(path.join(dir,author,phase+'.json')),fixes=require(path.join(dir,author,'fix-'+phase+'.json'))
 inputs.forEach((s,i)=>rows.push({author,phase,question:i+1,s:fixes[i+1]??s}))
}
const out=path.join(dir,'blind')
fs.mkdirSync(out,{recursive:true})
;(async()=>{
 const browser=await chromium.launch()
 try{
  for(const [index,row] of rows.entries()){
   const {question:id,s,phase}=row,edit=phase==='edit'
   const format=['static','interactive','animated','animated','static','interactive'][id-1]+'-svg'
   row.key='case-'+String((index*17+7)%24+1).padStart(2,'0')
   row.tokens=s.match(/[A-Za-z_]\w*|\d*\.\d+|\d+|\S/g).length
   const start=performance.now()
   let r
   try{r=sdk.createRevision(s,{format})}catch(e){row.error=e.message;continue}
   finally{row.ms=performance.now()-start}
   row.recovery=sdk.rebuildRevision(r.manifest).artifact===r.artifact
   const sample=t=>sdk.sampleDrawing(s,t).observations
   const o=sample(0)
   const near=(a,b)=>Math.abs(a-b)<1e-6
   if(id===1)row.math=Object.values(o.intersections).length===2&&Object.keys(o.intersections).every(k=>{const [x,y]=o.points[k];return near(x*x+y*y,4)&&near(x*(edit?5:4),4)})
   if(id===2)row.math=near(o.slopes.P,edit?-1:1)&&near(o.points.P[1],.5)
   if(id===3)row.math=near(o.angle,(edit?55:40)*Math.PI/180)&&near(o.velocity,0)&&near(sample(1).time,8*Math.PI/Math.sqrt(9.81))&&Math.abs(sample(.5).energy-o.energy)<1e-4
   if(id===4)row.math=near(sample(.25).points.P[1],2)&&near(sample(.25).points.H[1],0)&&s.includes('segment(A,P)')
   if(id===5)row.math=near(o.secantSlopes[1],(Math.cos(edit?1.5:1)-Math.cos(-1))/(edit?2.5:2))
   if(id===6)row.math=near(o.value,edit?0:.5)&&o.spectrumVisible
   for(const width of [365,720]){
    const page=await browser.newPage({offline:true,viewport:{width,height:Math.round(width*.7)}})
    try{
     await page.goto('data:image/svg+xml;base64,'+Buffer.from(r.artifact).toString('base64'))
     const root=page.locator('svg:root')
     const seek=t=>root.evaluate((svg,t)=>{svg.pauseAnimations();svg.setCurrentTime(t)},t)
     if(format==='animated-svg')await seek(id===3?1.2:1)
     await page.screenshot({path:path.join(out,row.key+'-'+width+'.png')})
     if(format==='animated-svg'){
      const a=await page.screenshot()
      await seek(id===3?3.4:3)
      assert.ok(!a.equals(await page.screenshot()))
      if(id===4)assert.ok(r.artifact.includes('dur="'+(edit?8:6)+'s"'))
     }
     if(format==='interactive-svg'){
      const snapshot=()=>root.evaluate(s=>s.mathDiagram.snapshot().observations)
      let [x,y]=await root.evaluate((s,id)=>{
       const p=s.querySelector('circle[r="4"]')
       const at=id===2?[+p.getAttribute('cx'),+p.getAttribute('cy')]:[400,145]
       const v=new DOMPoint(...at).matrixTransform(s.getScreenCTM())
       return [v.x,v.y]
      },id)
      await page.mouse.move(x,y);await page.mouse.down()
      await page.mouse.move(x+(edit||id===6?1:-1)*width*.1,y,{steps:6});await page.mouse.up()
      const a=await snapshot()
      if(id===2){assert.ok(!near(a.points.P[0],o.points.P[0]));assert.ok(near(a.points.P[0],a.slopes.P)&&near(a.points.P[1],a.points.P[0]**2/2))}
      else assert.ok(a.time>.2&&a.time<.9&&near(a.value,Math.sin(2*Math.PI*a.time)+.5*Math.sin(4*Math.PI*a.time+(edit?Math.PI:Math.PI/2))))
     }
     row[width]=format==='static-svg'?'static':'pass'
    }catch(e){row[width]=e.message.slice(0,200)}
    finally{await page.close()}
   }
  }
  fs.writeFileSync(path.join(dir,'browser.json'),JSON.stringify(rows,null,2))
  for(const r of rows)console.log(r.author,r.phase,r.question,r.math,r[365],r[720])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
