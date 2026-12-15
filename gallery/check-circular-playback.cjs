'use strict'
const assert=require('node:assert/strict')
const engine=require('../sdk/node_modules/playwright')[process.env.MD_BROWSER||'chromium']
const url=require('node:url').pathToFileURL(__dirname+'/../output/gallery/D-Draw.html').href
const id='velocity-and-acceleration-in-circular-motion'
const animated=require('./sources.json').filter(e=>e.format==='animated-svg')
assert.deepEqual(animated.map(e=>e.id),[id],'Add a playback check for each new animation')
const source=require('./language.cjs').read(id,animated[0].folder)
function standalone(theme){
 const {svg}=require('../sdk').generateDiagram(source,{theme,format:'animated-svg'})
 return 'data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64')
}
async function main(){
 const browser=await engine.launch()
 try{
  for(const theme of ['published','light','dark']){
   const documentURL=theme==='published'?url:standalone(theme)
   for(const width of [375,768,1120]){
    const page=await browser.newPage({offline:engine.name()!=='webkit',viewport:{width,height:820},reducedMotion:'no-preference'})
    page.setDefaultTimeout(5000)
    await page.goto(documentURL)
    let svg=page.locator('svg').first()
    if(theme==='published'){
     const cards=page.locator('article')
     const index=await cards.evaluateAll((els,id)=>els.findIndex(c=>c.row.id===id),id)
     assert(index>=0)
     const tile=cards.nth(index)
     await tile.evaluate(el=>el.scrollIntoView({block:'center'}))
     svg=tile.frameLocator('iframe').locator('svg').first()
    }
    const poses=await svg.evaluate(root=>{
     root.pauseAnimations()
     const get=name=>root.querySelector('[data-object="'+name+'"]')
     const center=name=>[get(name).cx.animVal.value,get(name).cy.animVal.value]
     const path=(name,d)=>{const p=get(name).getPointAtLength(d);return [p.x,p.y]}
     return Array.from({length:769},(_,i)=>{
      root.setCurrentTime(i/128)
      return [center('O'),center('P'),path('Inline3',0),path('Inline3',10),path('Inline4',0),path('Inline4',10),root.getCurrentTime()]
     })
    })
    const radius=poses[0][1][0]-poses[0][0][0]
    assert(radius>10)
    const close=(a,b,tol)=>assert(Math.hypot(a[0]-b[0],a[1]-b[1])<tol,JSON.stringify({a,b,tol}))
    for(const [i,[o,p,v,w,a,b,time]] of poses.entries()){
     // Firefox rounds SMIL seeks to milliseconds. Validate the clock separately.
     assert(Math.abs(time-i/128)<.000501,'Unexpected seek time '+time)
     const phi=2*Math.PI*time/3,c=Math.cos(phi),s=Math.sin(phi)
     // Between adjacent keys the circular arc is a chord.
     close(p,[o[0]+radius*c,o[1]-radius*s],radius*(1-Math.cos(Math.PI/192))+.03)
     close(v,p,.02)
     close(a,p,.02)
     close(w,[p[0]-10*s,p[1]-10*c],.03)
     close(b,[p[0]-10*c,p[1]+10*s],.03)
     if(i>=384)close(p,poses[i-384][1],.01)
    }
    console.log(theme,width,id,'769 poses across two cycles passed')
    await page.close()
   }
  }
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
