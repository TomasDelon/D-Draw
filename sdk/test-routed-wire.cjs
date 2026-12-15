const assert=require('node:assert/strict')
const sdk=require(process.env.DDRAW_SDK||'./index.cjs')
const sample=s=>sdk.sampleDrawing(s,1)
const crossing='circuit();A(-2,0);B(2,0);C(0,-2);D(0,2);wire(A,B,via(-2,1),via(2,1));wire(C,D);source(A,C,9);resistor(B,D,1000)'
for(const source of [crossing,crossing.replaceAll(',1)',',-1)'),crossing.replace('via(-2,1),via(2,1)','via(0,1)')]){
 const {observations:o,svg}=sample(source)
 assert.deepEqual(o.voltage,{A:9,B:9,C:0,D:0})
 assert.equal(o.sites.length,4)
 assert.equal(o.components[3].current,.009)
 assert.match(svg,/data-wire-gap="1"/)
}
assert.throws(()=>sample(crossing.replace('via(-2,1)','via(-2,0)')),/zero length/)
assert.throws(()=>sample(crossing.replace('via(-2,1)','via(0,2)')),/terminal/)
for(let i=0;i<16;i++){
 const t=Math.PI*i/8,x=+Math.cos(t).toFixed(12),y=+Math.sin(t).toFixed(12)
 const s='circuit();A('+x+','+y+');B('+(-x)+','+(-y)+');source(A,B,9);resistor(A,B,1000)'
 const {observations:o,svg}=sample(s)
 assert.equal(o.voltage.A-o.voltage.B,9)
 const source=svg.split('data-part="0">')[1].split('</g>')[0]
 const plates=[...source.matchAll(/d="M([-.\d]+) ([-.\d]+)L([-.\d]+) ([-.\d]+)"/g)].slice(-2).map(m=>{
  const [a,b,c,d]=m.slice(1).map(Number)
  return {length:Math.hypot(a-c,b-d),position:((a+c)*x-(b+d)*y)/2}
 })
 assert.equal(plates.length,2)
 const [long,short]=plates.sort((a,b)=>b.length-a.length)
 assert.ok(Math.abs(long.length-2*short.length)<.05)
 assert.ok(Math.abs(long.position-short.position-10)<.03)
}
module.exports={crossing}
