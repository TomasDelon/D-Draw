const assert=require('node:assert/strict')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
for(const [source,limit,format] of [
 ['model();F=plot('+('x+'.repeat(1000))+'x,-1,1);show(F)',/96 tokens/,'static-svg'],
 ['model();M=patch(u,v,u*v,-1,1,-1,1,128,128);show(M)',/8000 faces/,'interactive-svg'],
 ['O=(0,0);P=on(O,1,0);segment(O,P);spin(P);time(500)',/0.5 to 30/,'animated-svg']
]){
 const compile=s=>sdk.createRevision(s,{format})
 assert.throws(()=>compile(source),limit)
 const fixed=source.replace('x+'.repeat(1000)+'x','1001*x').replace('128,128','32,32').replace('500)','10)')
 assert.match(compile(fixed).artifact,/^<svg/)
}
for(const kind of ['heat','wave']){
 const run=steps=>sdk.pde.evolve(kind,'sin(x)*cos(y)',1,1,1,21,steps)
 let minimum
 assert.throws(()=>run(1),error=>{
  const match=error.message.match(/Use at least (\d+) steps/)
  minimum=Number(match?.[1])
  return minimum>1
 })
 assert.throws(()=>run(minimum-1),/Unstable/)
 const result=run(minimum)
 assert.ok(result.stability.ratio<=result.stability.limit)
 assert.deepEqual(result.points,run().points)
}
console.log('Expression, surface, timeline and two stability limits rejected excess and accepted repairs')
