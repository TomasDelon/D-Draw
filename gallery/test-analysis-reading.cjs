'use strict'
const assert=require('node:assert/strict')
const sdk=require('../sdk')
const {read}=require('./language.cjs')
const entries=require('./sources.json')
const sample=id=>{
 const src=read(id,entries.find(r=>r.id===id).folder)
 const at=sdk.compileSampler(src)
 return t=>at(t).observations.objects
}
const near=(x,y,tol=1e-9)=>assert(Math.abs(x-y)<tol,x+' != '+y)
const point=(o,key)=>o[key].points[0]
const tag=(o,name)=>Object.values(o).find(x=>x.caption?.text===name).caption.point
const faces=o=>Object.values(o).flatMap(x=>x.faces||[])
const area=polygon=>Math.abs(polygon.reduce((s,[x,y],i)=>{
 const [a,b]=polygon[(i+1)%polygon.length]
 return s+x*b-y*a
},0))/2

const jump=sample('M01-B'),hole=sample('M01-C')
for(let i=0;i<=40;i++){
 const j=jump(i/80),h=hole(i/80)
 assert.deepEqual(j.F.endpoints,[true,false,false,true])
 assert.deepEqual(j.F.points.slice(1,3),[point(j,'A'),point(j,'B')])
 assert(j.F.lines.every(line=>line.every(([x])=>x<=0)||line.every(([x])=>x>=0)))
 assert(point(j,'P')[0]<0&&point(j,'Q')[0]>0)
 assert.deepEqual(h.F.points.slice(1,3),[point(h,'L'),point(h,'L')])
 assert.equal(point(h,'P')[1]===point(h,'L')[1],i===0)
}

const geometric=sample('M02-A'),alternating=sample('M02-C')
for(let n=0;n<=5;n++){
 const g=geometric(n/10),s=alternating(n/10)
 const [whole,remainder]=faces(g).map(area)
 near(whole,4)
 near(remainder/whole,2**-n)
 assert(remainder>0)
 near(tag(g,'R_n')[0],point(g,'H')[0])
 assert(tag(g,'R_n')[1]>2)
 for(let k=1;k<5;k++){
  const [x,y]=point(g,'B_'+(k-1))
  near(x,2-2**(1-k))
  near(y,k<n?2:0)
 }
 const prev=point(s,'Q'),next=point(s,'P')
 near(prev[0],1-(-.5)**n)
 near(next[0],1-(-.5)**(n+1))
 assert((prev[0]-1)*(next[0]-1)<0)
 assert.deepEqual(Object.values(s).find(x=>x.arrow).lines[0],[prev,next])
 near(tag(s,'S_n')[0],prev[0])
 near(tag(s,'S_n+1')[0],next[0])
 assert(tag(s,'S_n+1')[1]<0&&tag(s,'S_n')[1]>0)
}

const pulse=sample('convolution'),gaussian=sample('product')
let worst=0
for(let i=0;i<=80;i++){
 const r=pulse(i/160),x=point(r,'B')[0],polygons=faces(r)
 const length=Math.max(0,Math.min(1,x+1)-Math.max(-1,x-1))
 near(polygons.length===2?0:area(polygons[2]),length)
 near(point(r,'P')[1]-point(r,'C')[1],.6*length)
 assert.equal(polygons.length,length?3:2)
 if(length)assert(Math.min(...polygons[2].map(p=>p[0]))>=Math.max(-1,x-1)-1e-9)
 const g=gaussian(i/160),[shift,value]=point(g,'Q')
 const [polygon]=g.S.faces
 const expected=Math.sqrt(Math.PI/3)*Math.exp(-2*shift**2/3)
 near(value+1.65,expected)
 worst=Math.max(worst,Math.abs(area(polygon)-expected))
 const top=polygon.filter(([,y])=>y!==0)
 near(top[0][0],-3.5)
 near(top.at(-1)[0],3.5)
 for(const [k,[t,y]] of top.entries()){
  near(y,Math.exp(-t*t)*Math.exp(-2*(shift-t)**2))
  if(k)assert(t>top[k-1][0])
 }
}
assert(worst<1e-7,'Actual Gaussian fill differs by '+worst)
console.log('Open endpoints, six partial sums and 81 shifts per convolution passed. Maximum Gaussian polygon error',worst)
