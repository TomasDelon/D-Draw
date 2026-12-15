const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const {chromium}=require('../sdk/node_modules/playwright')
const responses=JSON.parse(fs.readFileSync(process.argv[2]||path.resolve(__dirname,'author-results/transfer.json'),'utf8'))
const dir=process.argv[3]||'output/dd/transfer37'
const near=(a,b,tol=1e-8)=>assert.ok(Math.abs(a-b)<tol,a+' vs '+b)
async function grade(page,i,edited,source){
 const id=(i+1)+(edited?'-edit':'-first')
 if(!source?.trim())return {id,status:'omitted'}
 const format=[3,5].includes(i)?'static-svg':'interactive-svg'
 let r
 try{r=sdk.createRevision(source,{format})}catch(e){return {id,status:'compile failure',reason:e.message.slice(0,100)}}
 const result={id,status:'compiled',format}
 try{
  assert.equal(sdk.recoverRevision(sdk.shareRevision(r.manifest,r.artifact)).manifest.source.input,source)
  result.recovery=true
  await page.goto('data:image/svg+xml;base64,'+Buffer.from(r.artifact).toString('base64'))
  await page.screenshot({path:path.join(dir,id+'.png')})
  const sample=t=>sdk.sampleDrawing(source,t).observations
  const o=sample(0)
  switch(i){
   case 0:{
    assert.deepEqual(o.nodes.map(n=>[n.id,!!n.initial,!!n.final]),[['A',true,true],['B',false,false]])
    assert.deepEqual(o.edges.map(e=>e.from+e.label+e.to).sort(),['AxB','AyA','BxA','ByB'])
    assert.ok(o.panel)
    assert.equal(o.walk.vertices.join(''),edited?'AAABB':'AABAA')
    assert.equal(o.walk.accepted,!edited)
    assert.equal(o.walk.word,edited?'yyxy':'yxxy')
    result.math=true
    await page.locator('svg').first().focus()
    for(let n=0;n<=4;n++){
     if(n)await page.keyboard.press('ArrowRight')
     assert.equal(sample(n/4).cursor,n)
     assert.equal(await page.locator('[data-step][display="inline"]').getAttribute('data-step'),String(n))
    }
    break
   }
   case 1:{
    assert.deepEqual(o.sites.map(p=>[p.id,p.x,p.y]),[['O',0,0],['H1',-1,-1],['H2',1,-1]])
    assert.deepEqual(o.bonds.map(b=>[b.id,b.order]),[['H1:O',1],['H2:O',1]])
    const a=o.sites[0]
    assert.deepEqual([a.pairs,a.hydrogens,a.z],[2,0,edited?.7:.4])
    result.math=true
    await page.locator('[data-key="atom:O"]').first().click()
    assert.equal(await page.locator('[data-key="atom:O"][data-selected="true"]').count(),3)
    break
   }
   case 2:{
    const x=edited?4:6
    assert.deepEqual(o.points,{A:[0,0],B:[10,0],P:[x,0],Q:[0,x]})
    assert.equal((source.match(/segment\(A,[BPQ]\)/g)||[]).length,3)
    result.math=true
    for(const [index,limit] of [[0,3],[1,8]]){
     const target=await page.locator('#canvas circle[r="3.3"]').nth(index).boundingBox()
     const b=await page.locator('.halo[data-link="P"]').boundingBox()
     await page.mouse.move(b.x+b.width/2,b.y+b.height/2)
     await page.mouse.down()
     await page.mouse.move(target.x+target.width/2,target.y+target.height/2,{steps:8})
     await page.mouse.up()
     const {P,Q}=await page.evaluate(()=>document.documentElement.mathDiagram.snapshot().observations.points)
     near(P[0],limit);near(P[1],0);near(Q[0],0);near(Q[1],limit)
    }
    break
   }
   case 3:{
    near(o.height,edited?12:-5)
    near(o.radius,edited?5:12)
    near(Math.hypot(...o.rim),13)
    assert.ok(await page.locator('[data-linked]').count())
    result.math=true
    break
   }
   case 4:{
    for(const t of [0,.125,.25,.375,.5]){
     const a=sample(t)
     near(a.n1,1);near(a.n2,1);near(a.thetaIncident,a.thetaReflected)
     assert.equal(a.thetaTransmitted,null)
    }
    near(o.thetaIncident*180/Math.PI,edited?35:20)
    near(sample(.5).thetaIncident*180/Math.PI,55)
    result.math=true
    const lab=page.locator('[data-lab]')
    const old=await lab.innerHTML()
    await page.locator('svg').first().focus()
    await page.keyboard.press('ArrowRight')
    assert.notEqual(await lab.innerHTML(),old)
    break
   }
   case 5:{
    const line=Object.values(o.objects)[0].lines[0]
    assert.match(source,/,-5,5,-2,2,80,256\)/)
    assert.equal(line.length,81)
    const b=edited?2:1
    line.forEach(([x,y],j)=>{
     near(x,-2+j/20)
     near(y,Math.sqrt(Math.PI/(1+b))*Math.exp(-b*x*x/(1+b)),.001)
    })
    result.math=true
    break
   }
  }
  result.behavior=format==='static-svg'?'static':true
  result.status='pass'
 }catch(e){result.status=result.math?'behavior failure':result.recovery?'math failure':'recovery failure';result.reason=e.message.slice(0,150)}
 return result
}
async function run(){
 assert.equal(responses.length,6)
 fs.mkdirSync(dir,{recursive:true})
 const browser=await chromium.launch()
 try{
  const page=await browser.newPage({offline:true,viewport:{width:720,height:460}})
  const results=[]
  for(const [i,pair] of responses.entries())for(const edit of [false,true])results.push(await grade(page,i,edit,pair[edit?'edit':'first']))
  fs.writeFileSync(path.join(dir,'grade.json'),JSON.stringify(results,null,2))
  for(const r of results)console.log(r.id,r.status,r.reason||'')
  if(results.some(r=>r.status!=='pass'))process.exitCode=1
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
