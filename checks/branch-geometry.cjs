const assert=require('node:assert/strict')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
function paths(svg){
 return Array.from(svg.matchAll(/<path d="M([^"]+)" fill="none" stroke="[^"]+" stroke-width="2"/g),
   m=>m[1].split('L').map(pair=>pair.split(' ').map(Number)))
}
for(const theme of ['light','dark']){
 const draw=source=>sdk.generateDiagram(source,{format:'static-svg',theme}).svg
 for(const sign of ['-','+']){
  const d='(x*x'+sign+'.0246*x+.00015129)'
  const branches=paths(draw('fn(.1*'+d+'/'+d+',-1,1)'))
  assert.equal(branches.length,2)
  const hole=360+(sign==='-'?1:-1)*327*.0123
  assert.ok(branches[0].every(([x])=>x<hole))
  assert.ok(branches[1].every(([x])=>x>hole))
 }
 for(const factor of [1,.75]){
  // Envelope of y=t*x-k*t^3 has x=3kt^2, y=2kt^3.
  const source='envelope(-t,1,'+factor+'*t^3,-1,1,4)'
  const [ink]=paths(draw(source))
  const cusp=ink.findIndex(([x,y])=>x===360&&y===153)
  assert.ok(cusp>10&&cusp<ink.length-10)
  for(const [i,[x,y]] of ink.entries()){
   const t=Math.sign(i-cusp)*Math.sqrt((x-360)/(27.75*3*factor))
   assert.ok(Math.abs((153-y)-27.75*2*factor*t**3)<.012)
   if(i)assert.ok(i<=cusp?x<=ink[i-1][0]:x>=ink[i-1][0])
  }
  for(const i of [0,.25,.5,.75,1]){
   const [x,y]=sdk.sampleDrawing(source,i).observations.contact
   const t=2*i-1
   assert.ok(Math.hypot(x-3*factor*t*t,y-2*factor*t**3)<1e-7)
  }
 }
}
console.log('Separate printed branches around two holes and two semicubical cusps passed in both themes')
