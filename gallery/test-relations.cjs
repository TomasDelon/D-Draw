'use strict'
const assert=require('node:assert/strict')
const sdk=require('../sdk')
const {read}=require('./language.cjs')
const near=(x,y,tol=1e-8)=>assert(Math.abs(x-y)<tol,x+' != '+y)
const sample=(id,t)=>sdk.sampleDrawing(read(id,'relations'),t).observations.objects
let maxError=0
for(let i=0;i<=20;i++){
 const phase=i/40
 const {P,Q,H,W}=sample('eigen',phase)
 const k=1-.25+1.1*i/20
 near(P.points[0][0],2.5*k)
 near(Q.points[0][1],2.5*(2-k))
 for(const [j,line] of W.lines.entries())for(const [l,[x,y]] of line.entries()){
  near(x,k*H.lines[j][l][0])
  near(y,(2-k)*H.lines[j][l][1])
 }
 const disk=sample('volume',phase),r=disk.P.points[0][0]
 near(disk.U.area+disk.V.area,Math.PI*r*r,.001*Math.PI*r*r)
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
 near(h+1,Math.sqrt(Math.PI/3)*Math.exp(-2*u*u/3))
 near(product.S.area,h+1,1e-7)
 maxError=Math.max(maxError,Math.abs(product.S.area-h-1))
 for(const [t,value] of product.M.lines[0])near(value,Math.exp(-t*t)*Math.exp(-2*(u-t)**2))
}
// Check the two parameters independently. Playback alone traverses the diagonal.
const source=read('uniform','relations')
for(const x of [0,.5,2.55,3,4])for(const y of [0,.999,1,2.8,3.35,4]){
 const s=source.replace('2.55,0,4',x+',0,4').replace('3.35,0,4',y+',0,4')
 const {X,Y,P,Q,L,R,B,T}=require('../sdk/model-driver.cjs').parse(require('../sdk/model-short.cjs')(s)).spec.objects
 near(X.points[0][0],x);near(Y.points[0][0],y)
 near(L.points[0][0],x-1);near(R.points[0][0],x+1)
 const f=P.points[0][1],g=Q.points[0][1]
 near(f,.4+x*x/8);near(g,.4+y*y/8)
 near(B.points[0][1],f-1);near(T.points[0][1],f+1)
 if(Math.abs(x-y)<1)assert(Math.abs(f-g)<1)
}
console.log('21 phases per single control and 30 independent pairs passed. Maximum Gaussian area error',maxError)
