'use strict'
const assert=require('node:assert/strict')
const sdk=require('../sdk')
const {read}=require('./language.cjs')
const near=(x,y,tol=1e-8)=>assert(Math.abs(x-y)<tol,x+' != '+y)
require('./test-eigen-boundary.cjs')
const sample=(id,t)=>sdk.sampleDrawing(read(id,'relations'),t).observations.objects
let maxError=0,maxVolumeError=0
for(let i=0;i<=20;i++){
 const phase=i/40
 const eigen=sample('eigen',phase)
 const {P,Q,H,W,A,B,O}=eigen
 const arrows=Object.values(eigen).filter(obj=>obj.arrow)
 assert.equal(arrows.length,3)
 for(const point of [A,B,P])assert(arrows.some(obj=>
  obj.lines[0][0].every((x,j)=>x===O.points[0][j])&&obj.lines[0][1].every((x,j)=>x===point.points[0][j])))
 assert.deepEqual(eigen.Vertical.lines[0],[O.points[0],Q.points[0]])
 const k=1-.25+2*i/20
 near(P.points[0][0],2.5*k)
 near(Q.points[0][1],2.5*(2-k))
 for(const [j,line] of W.lines.entries())for(const [l,[x,y]] of line.entries()){
  near(x,k*H.lines[j][l][0])
  near(y,(2-k)*H.lines[j][l][1])
 }
 const disk=sample('volume',phase),r=disk.P.points[0][0]
 near(disk.T.points[0][2],2.5-.32*r*r)
 near(disk.D.points[0][0],r)
 near(disk.T.points[0][0],r)
 const boundary=disk.U.faces[0]
 const twiceArea=boundary.reduce((sum,[x,y],j)=>{
  const [a,b]=boundary[(j+1)%boundary.length]
  near(Math.hypot(x,y),r)
  return sum+x*b-y*a
 },0)
 near(Math.abs(twiceArea)/2,Math.PI*r*r,.001*Math.PI*r*r)
 const base=new Set(disk.BaseDisk.faces.flat().map(p=>p.join(",")))
 for(const face of disk.W.faces)for(const p of face)if(p[2]===0)assert(base.has(p.join(",")))
 let volume=0
 for(const [a,b,c,d] of disk.S.faces)for(const [p,q] of [[b,c],[c,d]]){
  const area=Math.abs((p[0]-a[0])*(q[1]-a[1])-(p[1]-a[1])*(q[0]-a[0]))/2
  volume+=area*(a[2]+p[2]+q[2])/3
 }
 const exact=Math.PI*r*r*(2.5-.16*r*r)
 maxVolumeError=Math.max(maxVolumeError,Math.abs(volume/exact-1))
 near(volume,exact,.025*exact)
 for(const face of disk.S.faces)for(const [x,y,z] of face){
  assert(Math.hypot(x,y)<=r+1e-8)
  near(z,2.5-.32*(x*x+y*y))
 }
 // The two meshes share one rim with matching angular samples.
 const rim=new Set(disk.S.faces.flat().map(p=>p.join(',')))
 for(const face of disk.W.faces)for(const p of face)if(p[2]>0)assert(rim.has(p.join(',')))
 for(const face of disk.W.faces)for(const [x,y,z] of face){
  near(Math.hypot(x,y),r)
  assert(z>=0&&z<=2.5-.32*r*r+1e-8)
 }
 const product=sample('product',phase),[u,h]=product.Q.points[0]
 near(product.L.points[0][0],2*u/3)
 near(product.L.points[0][1],Math.exp(-2*u*u/3))
 near(h+1.65,Math.sqrt(Math.PI/3)*Math.exp(-2*u*u/3))
 near(product.S.area,h+1.65,1e-7)
 maxError=Math.max(maxError,Math.abs(product.S.area-h-1.65))
 for(const [t,v] of product.S.faces[0])if(v!==0)near(v,Math.exp(-t*t)*Math.exp(-2*(u-t)**2))
 for(const [t,v] of product.F.lines[0])near(v-1.65,Math.exp(-t*t))
 for(const [t,v] of product.G.lines[0])near(v-1.65,Math.exp(-2*(u-t)**2))
 for(const [t,value] of product.M.lines[0])near(value,Math.exp(-t*t)*Math.exp(-2*(u-t)**2))
}
// Check the two parameters independently. Playback alone traverses the diagonal.
const source=read('uniform','relations')
for(const x of [0,.5,2.55,3,4])for(const y of [0,.999,1,1.001,2.8,3.35,4]){
 const s=source.replace('2.55,0,4',x+',0,4').replace('3.35,0,4',y+',0,4')
 const {X,Y,P,Q,L,R,B,T}=require('../sdk/model-driver.cjs').parse(require('../sdk/model-short.cjs')(s)).spec.objects
 near(X.points[0][0],x);near(Y.points[0][0],y)
 near(L.points[0][0],x-1);near(R.points[0][0],x+1)
 const f=P.points[0][1],g=Q.points[0][1]
 near(f,.4+x*x/8);near(g,.4+y*y/8)
 near(B.points[0][1],f-1);near(T.points[0][1],f+1)
 near(Math.abs(f-g),Math.abs(x-y)*(x+y)/8)
 if(Math.abs(x-y)<1)assert(Math.abs(f-g)<1)
}
console.log("Maximum mesh relative volume error",maxVolumeError)
console.log('21 phases per single control and 35 independent pairs passed. Maximum Gaussian area error',maxError)
const {compile}=require('./language.cjs')
const row=compile({source,title:'Continuidad'})
const unpack=payload=>require('node:zlib').gunzipSync(Buffer.from(payload,'base64')).toString()
assert.notEqual(row.us,row.svg)
assert.equal(unpack(row.us),sdk.generateDiagram(row.usSource,{format:'interactive-svg',theme:'dark'}).svg)
for(const [input,n] of [[row.source,4],[row.usSource,13]]){
 const marks=Object.values(sdk.sampleDrawing(input,.25).observations.objects).filter(o=>o.lines?.length===3)
 assert.equal(marks.length,2)
 for(const mark of marks)assert.equal(mark.lines[1].length,n)
}
// The second independent input used to shadow the first for the entire sweep.
for(const input of [row.source,row.usSource]){
 for(let i=0;i<=24;i++){
  const {X,Y,P,Q}=sdk.sampleDrawing(input,i/24).observations.objects
  const x=4*(1-Math.abs(1-i/12)),y=4-x
  near(X.points[0][0],x)
  near(Y.points[0][0],y)
  near(P.points[0][1],.4+x*x/8)
  near(Q.points[0][1],.4+y*y/8)
 }
 const prior=input.replace(/\s*reverse\(b\)$/, '')
 for(const theme of ['light','dark']){
  const interactive=s=>sdk.generateDiagram(s,{theme,format:'interactive-svg'}).svg
  assert.equal(interactive(input),interactive(prior))
 }
}
