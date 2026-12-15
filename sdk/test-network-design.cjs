const assert=require('node:assert/strict')
const sdk=require('./index.cjs')
const sources=[
 'graph();layer(A);layer(B);A->B("x")',
 'truss();A(0,0);B(6,0);C(3,4);pin(A);roller(B);bar(A,C);bar(B,C);bar(A,B);load(C,0,-8);values()',
 'circuit();A(0,0);B(2,0);current(A,B,.002);resistor(A,B,500);ground(A);values()'
]
module.exports=sources
if(require.main===module){
 for(const source of sources){
  function draw(size,shape){
   const profile={vectors:{arrowhead:shape,arrowSize:size},typography:{scale:size===6?.85:1.15}}
   const result=sdk.generateDiagram(source,{format:'static-svg',profile})
   const svg=result.svg
   if(shape!=='open')assert.ok(result.profileCoverage.applied.includes('vectors.arrowhead'))
   assert.ok(svg.includes('data-tip="'+shape+'"'))
   if(source.startsWith('circuit'))assert.match(svg,/font-style="normal"[^>]*>0.002 A</)
   const tip=svg.match(/<path data-tip="\w+" d="([^"]+)"/)
   const xy=tip?.[1].match(/-?[\d.]+/g).map(Number)
   const font=+svg.match(/font-size="([\d.]+)"/)[1]
   if(shape==='none')return assert.ok(!tip)
   assert.ok(result.profileCoverage.applied.includes('vectors.arrowSize'))
   return {font,length:Math.hypot(xy[0]-xy[2],xy[1]-xy[3]),end:xy.slice(2,4)}
  }
  const small=draw(6,'open'),big=draw(15,'filled')
  assert.deepEqual(small.end,big.end)
  assert.ok(big.font>small.font)
  assert.ok(big.length>1.5*small.length)
  draw(6,'none')
 }
 console.log('Network typography and vector overrides passed in three families')
}
