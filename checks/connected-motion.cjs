const sdk=require(process.env.DDRAW_SDK||'../sdk')
const {chromium}=require('../sdk/node_modules/playwright')
const assert=require('node:assert/strict'),fs=require('node:fs')
const sources=require('../sdk/examples/verification/connected.json')
const detail='u=drag(1,-2,2);F=plot(x^2,-3,3);P=at(F,u);T=tangent(F,P);show(F,T,P);handle(P);inset(P,.7,F,T,P)'
const out='output/dd/'
;(async()=>{
 const b=await chromium.launch()
 try{
  const p=await b.newPage({offline:true,viewport:{width:800,height:380}})
  const errors=[]
  p.on('pageerror',err=>errors.push(err.message))
  p.on('request',req=>{if(/^https?:/.test(req.url()))errors.push(req.url())})
  const open=async (source,format)=>{
   const rev=sdk.createRevision(source,{format,theme:'dark'})
   await p.goto('data:image/svg+xml;base64,'+Buffer.from(rev.artifact).toString('base64'))
   assert.equal(await p.locator('parsererror').count(),0)
   if(format==='animated-svg')assert.equal(await p.locator('script').count(),0)
  }
  await open(detail,'interactive-svg')
  await p.screenshot({path:out+'detail.png'})
  const dot=p.locator('circle[data-object="P"][clip-path]')
  const path=p.locator('path[data-object="F"][clip-path]')
  const d=await path.getAttribute('d')
  await p.evaluate(()=>document.documentElement.focus())
  await p.keyboard.press('ArrowRight')
  await p.waitForFunction(d=>document.querySelector('path[data-object="F"][clip-path]').getAttribute('d')!==d,d,{timeout:1500})
  assert.equal(await dot.getAttribute('cx'),'600')
  assert.equal(await dot.getAttribute('cy'),'190')
  await open(sources.dfa,'interactive-svg')
  for(const i of [2,3,1,0]){
   await p.locator('#graph-trace-'+i).click()
   assert.equal(await p.locator('[data-step][display="inline"]').getAttribute('data-step'),String(i))
  }
  for(const [name,input] of Object.entries({detail,truss:sources.truss,divider:sources.divider,dfa:sources.dfa})){
   await open(input,'animated-svg')
   for(const t of [0,.125,.25,.5,.75,.875,.99999,1]){
    const sample=sdk.sampleDrawing(input,t===1?0:t)
    const result=await p.evaluate(({t,seconds,still})=>{
     const root=document.documentElement
     root.pauseAnimations();root.setCurrentTime(t*seconds)
     const expected=new DOMParser().parseFromString(still,'image/svg+xml')
     const visible=n=>{for(;n&&n.nodeType===1;n=n.parentNode)if(getComputedStyle(n).display==='none'||getComputedStyle(n).opacity==='0')return false;return true}
     const centers=[...expected.querySelectorAll('circle[data-object]')].filter(n=>+n.getAttribute('opacity')!==0)
     for(const c of centers){
      const other=[...root.querySelectorAll('circle[data-object]')].filter(visible)
      if(!other.some(m=>m.dataset.object===c.dataset.object&&Math.hypot(m.cx.animVal.value-c.cx.baseVal.value,m.cy.animVal.value-c.cy.baseVal.value)<.15))return c.outerHTML
     }
     if(root.querySelector('[data-step]')){
      const step=[...root.querySelectorAll('[data-step]')].find(visible)?.dataset.step
      if(step!==expected.querySelector('[data-step]').dataset.step)return 'wrong state '+step
     }else if(!centers.length)return 'no visible target'
     return 'ok'
    },{t,seconds:name==='dfa'?3.2:6,still:sample.svg})
    assert.equal(result,'ok',name+' phase '+t+' '+result)
   }
  }
  assert.deepEqual(errors,[])
  console.log('Inset follow, trace selection and 32 script-free phase comparisons passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
