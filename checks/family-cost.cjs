// Run from the repository root. Each cold trial loads the extracted package in a fresh process.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const root=path.resolve(process.env.DDRAW_SDK||'sdk')
const examples=require(root+'/examples/verification/connected.json')
const networks=require(root+'/examples/verification/networks.json')
const scenes=[
 ['derivation',require('../sdk/test-derivation.cjs'),'B:b^2','B:y^2'],
 ['recipe','sphere','sphere','vector'],
 ['construction','A=(0,0);B=drag(2,1);M=mid(A,B);segment(A,B)','2,1','3,1'],
 ['function','tangent(sin,0)','sin','cos'],
 ['cut','cut(sphere(2),1)','2','3'],
 ['section','cut(sphere(5),3).linked','3','2'],
 ['space','space();A=(0,0,0);B=(1,1,1);segment(A,B)','1,1,1','2,1,1'],
 ['equation','sphere(1)','1','2'],
 ['tube','curve3(cos(t),sin(t),t/4,0,6*pi).tube(.05)','6*pi','5*pi'],
 ['field3','field3(-y,x,0).grid(3).seed(1,0,0).trace(.03,100)','100','150'],
 ['model','model();F=plot(x^2,-2,2);show(F)','x^2','x^3'],
 ['mechanics',examples.truss,'-8','-12'],
 ['electronics',examples.divider,'4000),resistor','2000),resistor'],
 ['laboratory','tangentPlane((x^2-y^2)/2,-2,2,-2,2,1,1,45,2)','45','60'],
 ['graph',examples.dfa,'101','100'],
 ['molecule',examples.molecule,'N1,1);hydrogens','N1,0);hydrogens'],
 ['gallery','gallery(trefoil)','trefoil','torus-cycles'],
 ['gallery-flat','gallery(roots-unity)','roots-unity','torus-cycles'],
 ['projection','project(3,2,1,1)','3,2','4,2'],
 ['automaton','graph();layout(compact);layer(A);layer(B);initial(A);final(B);A->B("0");run("0")','final(B)','final(A)'],
 ['truss',networks.Truss,'-8','-10'],
 ['circuit',networks.Divider,'2000','3000'],
 ['data','data();histogram();x("Time","ms",0,3);bins(0,1,2,3);values(0.5,1.3,2.4)','1.3','2.3','static-svg'],
 ['panels','panels()\nsphere(1)\n---\nsphere(2)','sphere(2)','torus(2,1)','static-svg']
]
function trial([name,source,before,after,format='interactive-svg']){
 const start=performance.now()
 const sdk=require(root)
 const rev=sdk.createRevision(source,{format})
 const cold=performance.now()-start
 const changed=source.replace(before,after)
 assert.notEqual(changed,source,name)
 const t=performance.now()
 const edit=sdk.reviseRevision(rev.manifest,[{op:'replace',path:'/input',value:changed}])
 const ms=performance.now()-t
 assert.notEqual(edit.artifact,rev.artifact,name)
 assert.equal(edit.manifest.source.input,changed)
 const peak=process.resourceUsage().maxRSS
 const raw=Buffer.byteLength(rev.artifact)
 const gzip=require('node:zlib').gzipSync(rev.artifact).length
 return {name,format,cold,edit:ms,peakKiB:peak,raw,gzip}
}
if(process.argv[2]==='--trial')console.log(JSON.stringify(trial(scenes[+process.argv[3]])))
else if(process.argv[2]==='--probe'){
 for(const s of scenes)try{trial(s)}catch(e){console.error(s[0],e.message.slice(0,130));process.exitCode=1}
}
else main().catch(e=>{console.error(e.message.slice(0,320));process.exitCode=1})
async function camera(browser,[name,source],steps){
 const page=await browser.newPage({offline:true,viewport:{width:720,height:420}})
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,122))})
 try{
  const {svg}=require(root).generateDiagram(source,{format:'interactive-svg'})
  await page.goto('data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64'))
  const settle=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
  await settle()
  const view=()=>page.evaluate(()=>{
   const root=document.documentElement
   const v=root.mathDiagram?.snapshot().viewport
   const {x,y,width}=root.viewBox.baseVal
   return v?{pos:v.offset||v.center,z:v.zoom}:{pos:[x,y],w:width}
  })
  const initial=await view()
  const area=await page.locator('svg').first().boundingBox()
  const x=Math.round(area.x+area.width*.075),y=Math.round(area.y+area.height*.09)
  const wheel=async dy=>{
   await page.mouse.move(name==="recipe"?110:x,name==="recipe"?90:y)
   for(let i=0;i<8;i++){await page.mouse.wheel(0,dy);if(initial.z)await settle()}
   await settle()
   const v=await view()
   return v.z??initial.w/v.w
  }
  const fit=async()=>{
   const background=await page.evaluate(([x,y])=>{
    for(const delta of [0,-5,5,-12,12,-21,21]){
     const hit=document.elementFromPoint(x+delta,y)
     if(hit===document.documentElement||hit?.matches('rect, #canvas, #md-viewport'))return [x+delta,y]
    }
   },[x,y])
   assert.ok(background,'no background hit')
   await page.mouse.dblclick(...background)
   await settle()
   const v=await view()
   assert.ok(Math.abs((v.z??initial.w/v.w)-1)<1e-6,'background reset '+JSON.stringify(v))
   assert.ok(v.pos.every((value,i)=>Math.abs(value-initial.pos[i])<1e-5),'reset center '+JSON.stringify(v))
  }
  assert.equal(await wheel(4000),.5,'minimum')
  await fit()
  assert.equal(await wheel(-4000),4,'maximum')
  const before=await view()
  const sx=name==="recipe"?138:x,sy=name==="recipe"?110:y,sign=name==="recipe"?-1:1
  await page.mouse.move(sx,sy)
  await page.keyboard.down(initial.z?'Shift':'Alt')
  await page.mouse.down()
  await page.evaluate(()=>{
   window.intervals=[]
   let last
   function tick(t){
    if(last!==undefined)intervals.push(t-last)
    last=t
    window.frame=requestAnimationFrame(tick)
   }
   window.frame=requestAnimationFrame(tick)
  })
  for(let i=1;i<=steps;i++)await page.mouse.move(sx+sign*55*i/steps,sy+sign*27*i/steps)
  await page.mouse.up()
  await page.keyboard.up(initial.z?'Shift':'Alt')
  const intervals=await page.evaluate(()=>{cancelAnimationFrame(window.frame);return intervals})
  await settle()
  const after=await view()
  assert.notDeepEqual(after.pos,before.pos,'pan '+JSON.stringify(before))
  await fit()
  assert.deepEqual(errors,[])
  assert.ok(intervals.length>=steps*.6,'insufficient frames')
  intervals.sort((a,b)=>a-b)
  return {frames:intervals.length,p95:intervals[Math.ceil(intervals.length*.95)-1]}
 }finally{await page.close()}
}
async function main(){
 const probe=process.argv[2]==='--camera'
 const rows=[]
 const metadata={node:process.version,platform:process.platform,arch:process.arch}
 if(!probe){
  for(const [i,s] of scenes.entries()){
   const runs=Array.from({length:3},()=>JSON.parse(require('node:child_process').execFileSync(process.execPath,[__filename,'--trial',i],{encoding:'utf8'})))
   const median=k=>runs.map(r=>r[k]).sort((a,b)=>a-b)[1]
   const {name,format,raw,gzip}=runs[0]
   rows.push({name,format,raw,gzip,cold:median('cold'),edit:median('edit'),peakKiB:median('peakKiB'),runs})
  }
 }
 const browser=await require('../sdk/node_modules/playwright').chromium.launch()
 try{
  for(const [i,s] of scenes.entries()){
   if(s[4]==='static-svg'||(probe&&process.argv[3]&&s[0]!==process.argv[3]))continue
   try{
    const result=await camera(browser,s,probe?6:48)
    if(!probe)rows[i].pan=result
    console.log(s[0],result)
   }catch(e){console.error(s[0],e.message.slice(0,200));process.exitCode=1}
  }
 }finally{await browser.close()}
 if(!probe&&!process.exitCode)fs.writeFileSync('output/dd/family-cost.json',JSON.stringify({metadata,rows},null,2))
}
