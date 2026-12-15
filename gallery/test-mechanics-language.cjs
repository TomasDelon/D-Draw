const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const sdk=require('../sdk')
const read=name=>fs.readFileSync(__dirname+'/studies/mechanics/'+name+'.dd','utf8').trim()
const near=(a,b)=>assert(Math.abs(a-b)<1e-8,a+' != '+b)
function state(name,value){
 const source=read(name).replace(/drag\([^,]+/,'drag('+value)
 const [lo,hi]=({spring:[-1.92,1.92],incline:[0,1.36],rolling:[0,2*Math.PI],pendulum:[-1.3,1.3]})[name]
 const objects=sdk.sampleDrawing(source,(value-lo)/(2*(hi-lo))).observations.objects
 const pushes=Object.values(objects).filter(o=>o.end).map(o=>o.lines[0])
 return {objects,pushes,p:k=>objects[k].points[0],tag:key=>Object.values(objects).find(o=>o.pinned===key)?.caption?.point}
}
test('spring attachment, reaction, center of gravity and reference projection',()=>{
 for(const x of [-1.92,-.1,0,.1,1.92]){
  const {p,pushes,tag,objects}=state('spring',x)
  const [normal,weight,force]=pushes.filter(([a,b])=>a[1]!==-1.98)
  assert.deepEqual(normal[0],p('C'));assert.deepEqual(weight[0],p('M'))
  near(normal[1][1]-normal[0][1],weight[0][1]-weight[1][1])
  const segment=Object.values(objects).find(o=>o.lines?.length===3)
  if(x===0){assert(!force&&!segment&&!tag('x')&&!tag('vec_F_s'));continue}
  assert.deepEqual(force[0],p('B'));near(force[1][0]-force[0][0],-1.25*x)
  assert.deepEqual(segment.lines[0],[p('D'),p('E')])
  near(tag('x')[0],x/2)
 }
})
test('pendulum released from rest, tension and label follow the local frame',()=>{
 for(let i=-12;i<=12;i++){
  const u=i/10,{p,pushes,tag}=state('pendulum',u)
  const [x,y]=p('P'),[w,t]=pushes
  near(Math.hypot(x,y),3)
  assert.deepEqual(t[0],p('P'));assert.deepEqual(w[0],p('P'))
  near(t[1][0]*y-t[1][1]*x,0)
  near(Math.hypot(t[1][0]-x,t[1][1]-y),1.26*Math.cos(u))
  near(tag('vec_T')[0]-t[1][0],.25*Math.cos(u))
  near(tag('vec_T')[1]-t[1][1],.25*Math.sin(u))
 }
})
test('normal starts on the ramp and cancels perpendicular weight',()=>{
 for(const u of [0,.5,1,1.36]){
  const {p,pushes}=state('incline',u),[n,w]=pushes
  assert.deepEqual(n[0],p('C'));assert.deepEqual(w[0],p('M'))
  const dx=n[1][0]-n[0][0],dy=n[1][1]-n[0][1]
  near(dx*Math.cos(u)+dy*Math.sin(u),0)
  near(-dx*Math.sin(u)+(dy-1.68)*Math.cos(u),0)
 }
})
test('rolling velocity agrees with ground-frame position differences',()=>{
 const position=u=>[.88*(u-Math.sin(u)),-.88*Math.cos(u)]
 for(const u of [0,.3,2,Math.PI,4,5,2*Math.PI]){
  const {pushes,tag}=state('rolling',u)
  if(!u||u===2*Math.PI){assert.equal(pushes.length,1);assert(!tag('vec_v_P'));continue}
  const [a,b]=pushes[1]
  for(let i=0;i<2;i++)near(b[i]-a[i],(position(u+.00001)[i]-position(u-.00001)[i])/.00002)
 }
})
