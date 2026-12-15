'use strict'
const {read}=require('./language.cjs')
const {sampleDrawing}=require('../sdk')
const assert=require('node:assert/strict')
const get=(id,t)=>sampleDrawing(read(id,'atlas'),t).observations.objects
const near=(x,y)=>assert(Math.abs(x-y)<1e-8,x+' vs '+y)
const point=(o,id)=>o[id].points[0]
function arrow(o,index,base){
 const shape=o['Inline'+index]
 if(!shape.end){
  assert.equal(shape.lines?.length||0,0,'zero arrow has ink')
  return [0,0]
 }
 const [a,b]=shape.lines[0]
 assert.deepEqual(a,point(o,base))
 assert.deepEqual(b,shape.end)
 return [b[0]-a[0],b[1]-a[1]]
}
for(const n of [0,1]){
 const o=get('F13-B',n/2),sign=n?1:-1
 const [v0,p0]=point(o,'A'),[v1,p1]=point(o,'C')
 for(const [index,base,dx,dy] of [[4,'U',0,sign],[5,'J',0,-sign],[6,'P',sign,0],[7,'H',-sign,0]]){
  const [x,y]=arrow(o,index,base)
  near(x,dx);near(y,dy)
  for(const [v,p] of o['Inline'+index].lines[0]){
   assert(v>=v0&&v<=v1&&p>=p0&&p<=p1,'F13-B arrow leaves the cycle at '+[v,p])
   if(dx)near(p,base==='P'?p1:p0)
   if(dy)near(v,base==='U'?v0:v1)
  }
 }
 const work=(v1-v0)*(p1*Math.sign(arrow(o,6,'P')[0])+p0*Math.sign(arrow(o,7,'H')[0]))
 near(work,sign*3.6)
}
for(let i=0;i<=28;i++){
 const t=i/56
 const pulley=get('F03-B',t),mass=2*(point(pulley,'P')[0]-point(pulley,'R')[0])
 const [lx,ly]=arrow(pulley,6,'L'),[rx,ry]=arrow(pulley,7,'R')
 near(lx,0);near(rx,0);near(ly+ry,0)
 near(ly+2,mass*(ry+2)) // equal ideal tensions, drawn gravity scale 2
 const collision=get('F04-B',t),m=4*(point(collision,'P')[0]-point(collision,'B')[0])
 const [before,vy]=arrow(collision,3,'A'),[joined,wy]=arrow(collision,7,'K')
 near(vy,0);near(wy,0);near(before,(1+m)*joined)
 assert((1+m)*joined**2<before**2)
 const bridge=get('I05-C',t),{components,voltage}=bridge.T
 for(const [id,value] of Object.entries(voltage)){
  let current=0
  for(const part of components){
   current+=part.current*((part.a===id)-(part.b===id))
   if(part.kind==='resistor')near(voltage[part.a]-voltage[part.b],part.value*part.current)
  }
  near(current,0)
  if(id==='B'||id==='C')near(point(bridge,id==='B'?'Q':'P')[1],value)
 }
 near(voltage.C,point(bridge,'R')[1])
 assert.equal(Math.sign(Math.round(1e8*(voltage.C-voltage.B))),Math.sign(i-14))
}
const overlap=x=>Math.max(0,Math.min(x+.6,1)-Math.max(x-.6,-1))
for(let i=0;i<=84;i++){
 const o=get('F11-C',i/168),u=point(o,'G')[0]
 const [current,dy]=arrow(o,3,'P')
 near(dy,0)
 // The source smooths the field boundary. Check sign on the interior of
 // each ramp and bound the residual far from every transition.
 const slope=(overlap(u+.001)-overlap(u-.001))/.002
 if(Math.abs(slope)>.9)assert.equal(Math.sign(current),-Math.sign(slope))
 if(Math.abs(slope)<1e-8&&Math.min(Math.abs(Math.abs(u)-.4),Math.abs(Math.abs(u)-1.6))>.15)
  assert(Math.abs(current)<.02)
}
console.log('Cycle orientation, Atwood tension, collision momentum, bridge balance and induction passed')
