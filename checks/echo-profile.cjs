const assert=require('node:assert/strict')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const {chromium}=require('../sdk/node_modules/playwright')
const echo='u=parameter(0,-5,5);F=plot(-3+.6*cos(x)+.15*x,-6,6);W=plot(0,-6,6);A=dot(u,0);B=at(F,u);R=segment(A,B);L=dot(u-.45,0);H=dot(u+.45,.26);V=controlVolume(L,H);T=plot(2*(3-.6*cos(x)-.15*x)/1.5,-6,6);Q=at(T,u);show(F,W,V,R,A,B);panel(T,Q)'
for(const speed of [1.5,1.48]){
 const s='model();'+echo.replace('/1.5','/'+speed)
 for(let i=0;i<=48;i++){
  const {A,B,R,Q}=sdk.sampleDrawing(s,i/48).observations.objects
  const [x,y]=B.points[0]
  assert.deepEqual(R.lines[0],[A.points[0],B.points[0]])
  assert.equal(A.points[0][0],x)
  assert.equal(Q.points[0][0],x)
  assert.ok(Math.abs(Q.points[0][1]*speed+2*y)<1e-8)
 }
}
;(async()=>{
 const b=await chromium.launch()
 try{await require('./study-sheet.cjs')(b,'Acoustics',{echo},{echo:'Vertical echo and round-trip delay'},()=> 'animated-svg')
  await verifyMotion(b)
 }
 finally{await b.close()}
})()

async function verifyMotion(browser){
 const page=await browser.newPage({offline:true})
 await page.goto(require('node:url').pathToFileURL(require('node:path').resolve('output/dd/acoustics/echo.svg')).href)
 const frames=await page.evaluate(async()=>{
  const svg=document.documentElement
  const obj=id=>svg.querySelector('[data-object="'+id+'"]')
  const point=id=>[obj(id).cx.animVal.value,obj(id).cy.animVal.value]
  const read=()=>{
   const ray=obj('R'),start=ray.getPointAtLength(0),end=ray.getPointAtLength(ray.getTotalLength())
   return {t:svg.getCurrentTime(),A:point('A'),B:point('B'),Q:point('Q'),start:[start.x,start.y],end:[end.x,end.y],visible:ray.getClientRects().length}
  }
  svg.pauseAnimations()
  const snapshots=Array.from({length:97},(_,i)=>{svg.setCurrentTime((96-i)/16);return read()})
  svg.setCurrentTime(5.8)
  svg.unpauseAnimations()
  for(let i=0;i<60;i++){
   await new Promise(resolve=>requestAnimationFrame(resolve))
   snapshots.push(read())
   if(svg.getCurrentTime()>6.2)break
  }
  return snapshots
 })
 assert.ok(frames.at(-1).t>6.2 && frames[97].t<6)
 const scale=(frames[48].A[0]-frames[0].A[0])/10
 assert.ok(scale>10)
 const origin=frames[24]
 const close=(a,b,tol)=>assert.ok(Math.abs(a-b)<tol,[a,b,tol].join(' '))
 for(const f of frames){
  const [x,y]=sdk.sampleDrawing('model();'+echo,(f.t%6)/6).observations.objects.B.points[0]
  assert.ok(f.visible)
  for(const k of [0,1]){
   close(f.A[k],f.start[k],.02)
   close(f.B[k],f.end[k],.02)
  }
  close(f.A[0],origin.A[0]+x*scale,.03)
  close(f.B[0],f.A[0],.02)
  close(f.B[1],f.A[1]-y*scale,.13)
  close(f.Q[0],origin.Q[0]+x*scale,.03)
  close(f.Q[1],origin.Q[1]+(y+2.4)*2*scale/1.5,.16)
 }
 console.log('97 reverse seeks and',frames.length-97,'live frames through the loop matched the model')
}
