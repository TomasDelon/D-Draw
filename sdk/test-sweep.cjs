const assert=require('node:assert/strict'),sdk=require('./index.cjs')
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-7,x+' vs '+y)
for(const id of [12,14,16,17,19,20]){
 const source=require('fs').readFileSync(__dirname+'/examples/verification/retired/GC'+id+'.dd','utf8').trim()
 const edit={12:s=>s.replace('(2,','(3,').replace(',5)',',6)'),14:s=>s.replace('(2,3,4)','(2,-3,4)'),16:s=>s.replace('2*cos','1.5*cos').replace('2*sin','-1.5*sin'),17:s=>s.replace('2,2,2','2,2,3').replace('6.5','7.5'),19:s=>s.replaceAll('cos(','2*cos(').replaceAll('sin(','2*sin('),20:s=>s.replace('75','60').replaceAll('(1,0,','(-1,0,').replace('-tan(','tan(')}[id]
 for(const changed of [false,true]){
  const src=changed?edit(source):source,sampler=sdk.compileSampler(src)
  for(let i=0;i<=48;i++){
   const t=i/48,o=sampler(t).observations,p=o.points
   if(id===12)near(o.area,o.offset<0||o.offset>4?0:Math.PI*(changed?9:4))
   if(id===14){near(p.F[0]-1,p.F[1]);near(p.B.reduce((s,b,j)=>s+(b-p.A[j])*(p.F[j]-p.P[j]),0),0)}
   if(id===16){near(p.P[2],3*t);near(p.H[2],3*t);near(p.P[1],(changed?-1.5:2)*Math.sin(t*2*Math.PI))}
   if(id===17)for(const [x,y,z] of o.vertices){near(x+y+z,o.offset);assert.ok(x<=2&&y<=2&&z<=(changed?3:2))}
   if(id===19){near(o.angle,15+135*t);near(Math.hypot(...p.P),changed?2:1)}
   if(id===20){const a=(changed?60:75)*t*Math.PI/180;near(p.N[0],Math.sin(a));near(p.N[2],Math.cos(a));for(const [x,,z] of [p.A,p.B,p.C,p.D,p.P])near(x*Math.sin(a)+z*Math.cos(a),0)}
  }
  const format=[16,20].includes(id)?'animated-svg':'interactive-svg'
  const r=sdk.createRevision(src,{format})
  sdk.rebuildRevision(r.manifest)
  if(format==='animated-svg')assert.ok(r.artifact.includes('begin="'+(id===16?4:3)+'s"'))
 }
}
const ruler=require('fs').readFileSync(__dirname+'/examples/verification/retired/GC06-heading.dd','utf8').trim()
for(const last of [150,210]){
 const s=last===150?ruler:ruler.replace('150','210').replaceAll('2*','1.5*')
 const at=sdk.compileSampler(s)
 for(let i=0;i<=96;i++){
  const {observations,svg}=at(i/96)
  near(observations.heading,30+(last-30)*i/96)
  assert.ok(svg.includes('°'))
 }
 assert.ok(sdk.createRevision(s,{format:'animated-svg'}).artifact.includes('begin="4s"'))
}
const lesson=require('fs').readFileSync(__dirname+'/examples/verification/lessons150/rotation.dd','utf8').trim()
const study=sdk.compileSampler(lesson)
for(const q of [.1,.4,.5,.6,.75,1,0]){
 const {svg,observations:o}=study(q)
 const t=(q<.4?q:q<.6?.4:q-.2)/.8*Math.PI/2
 near(o.t,t)
 near(Math.hypot(...o.points.P),1)
 if(q>=.4){
  near(o.angle,t*180/Math.PI)
  near(o.readout,Math.sin(t))
  assert.ok(svg.includes('sin(t)'))
 }else assert.equal(o.angle,undefined)
}
for(const bad of ['1/(t-.123)','tan(2*t)'])assert.throws(()=>studyError(bad),/discontinuity|Undefined/)
function studyError(expr){sdk.sampleDrawing('sweep3(0,1,4);A=(t,'+expr+',0);mark(A);trace(A)',0)}
for(const format of ['interactive-svg','animated-svg'])sdk.rebuildRevision(sdk.createRevision(lesson,{format}).manifest)
const linked='sweep3(-2,2,4);P=(t,t^2,0);H=(P.x,0,0);L=(0,P.y,0);M=((H.x+L.x)/2,L.y/2,0);trace(P);mark(P);segment(P,H);segment(P,L);segment(H,L);mark(M)'
const linkedAt=sdk.compileSampler(linked)
for(let i=0;i<=48;i++){
 const {P,H,L,M}=linkedAt(i/48).observations.points
 near(P[1],P[0]**2);near(H[0],P[0]);near(H[1],0);near(L[1],P[1]);near(L[0],0)
 near(M[0],P[0]/2);near(M[1],P[1]/2)
}
assert.throws(()=>sdk.sampleDrawing(linked.replace('P.x','Z.x'),0),/earlier point/)
