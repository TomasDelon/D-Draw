const test=require('node:test'),assert=require('node:assert/strict'),sdk=require('./index.cjs')
const sample=s=>sdk.sampleDrawing('model();'+s,0).observations.objects
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' != '+b)
test('signed distributed loads and an eccentric point load balance at both supports',()=>{
 for(const [w0,w1,x,F] of [[2,2,3,7],[0,6,6,0],[4,-4,4,-3]]){
  const {B,V,M}=sample('B=beam(8,'+[w0,w1,x,F]+');V=shear(B);M=bending(B);show(B);panel(V);panel(M)')
  near(B.total,4*(w0+w1))
  near(B.firstMoment,64*(w0+2*w1)/6)
  near(B.right*8,B.firstMoment+x*F)
  near(B.left+B.right,F+B.total)
  if(w0===0)near(B.centroid,16/3)
  if(w0===-w1)assert.equal(B.centroid,null)
  const v=V.lines[0],m=M.lines[0]
  near(m[0][1],0);near(m.at(-1)[1],0)
  near(v[64][1]-v[65][1],F)
  for(let i=1;i<64;i++)near((m[i+1][1]-m[i-1][1])/(x/32),v[i][1]-(w1-w0)/8*(x/64)**2/6)
 }
 assert.throws(()=>sample('B=beam(5,1,1,6,1);show(B)'),/inside/)
})
test('Mohr transformation conserves trace, determinant and principal directions',()=>{
 for(const [x,y,t] of [[3,-3,4],[4,4,0],[2,5,-2]]){
  const {S}=sample('S=mohr('+[x,y,t]+');show(S)')
  const [a,b]=S.principal
  near(a+b,x+y);near(a*b,x*y-t*t)
  if(a===b)assert.equal(S.angle,null)
  else near((y-x)*Math.sin(2*S.angle)/2+t*Math.cos(2*S.angle),0)
 }
})
test('the force, jump and moment share a horizontal station in every sampled frame',()=>{
 const s='model();u=parameter(3,1,7);B=beam(8,0,6,u,7);V=shear(B);M=bending(B);show(B);panel(V);panel(M)'
 for(const phase of [0,.125,.25,.5,.75,1]){
  const {svg}=sdk.sampleDrawing(s,phase)
  const [b,v,m]=Array.from(svg.matchAll(/<path data-object="\w+" d="([^"]+)"/g),match=>match[1].split('M').slice(1).map(l=>l.split('L').map(p=>p.split(' ').map(Number))))
  const x=b.at(-2)[0][0]
  assert.equal(v[0][64][0],x);assert.equal(v[0][65][0],x)
  assert.equal(m[0][64][0],x)
  assert.ok(v[0][64][1]<v[0][65][1])
  assert.ok(b[0][0][1]<v[0][0][1]&&v[0].at(-1)[1]<m[0][0][1])
 }
})
