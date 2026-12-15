const test=require('node:test'),assert=require('node:assert/strict')
const sdk=require('./index.cjs')
const artifact=(s,format='static-svg')=>sdk.createRevision(s,{format}).artifact
const crossing='A=dot(-2,0,-1);B=dot(2,0,-1);P=plane(0,0,1,0,.81);L=segment(A,B);show(P.faint,A,B,L);orbitCamera(0,360,90)'
const arrows='model();C=curve(cos(t),sin(t),0,0,2*pi);A=lineIntegral(C,-y,x,0,1);show(C,A)'
module.exports={crossing,arrows}
if(require.main===module){
 test('dash phase at a silhouette follows the full projected stroke',()=>{
  for(const angle of [0,37,110,180,251]){
   const svg=artifact(crossing.replace('0,360',angle+','+angle))
   const tag=svg.match(/<path data-object="L" data-depth="rear"[^>]+>/)[0]
   const [x,y]=svg.match(/<circle data-object="A"[^>]+cx="([^"]+)" cy="([^"]+)"/).slice(1).map(Number)
   const [u,v]=tag.match(/ d="M([^L]+)L/)[1].split(' ').map(Number)
   const offset=Number(tag.match(/stroke-dashoffset="([^"]+)"/)?.[1]||0)
   assert.ok(Math.abs(Math.hypot(u-x,v-y)%8-offset)<.025,angle+' '+tag)
  }
 })
}
if(require.main===module){
 function vectors(source,name,n){
  const paths=artifact(source).match(new RegExp('<path data-object="'+name+'"[^>]+>','g'))
  const coords=d=>d.match(/-?[\d.]+/g).map(Number)
  const [shaft,...heads]=paths.map(p=>p.match(/ d="([^"]+)"/)[1])
  const lines=shaft.split('M').slice(1).map(coords)
  assert.equal(lines.length,n)
  assert.equal(heads.length,n)
  for(const [i,[x,y,u,v]] of lines.entries()){
   const [tx,ty,l,m,r,s]=coords(heads[i])
   assert.deepEqual([tx,ty],[u,v])
   const length=Math.hypot(u-x,v-y)
   const head=Math.hypot(tx-(l+r)/2,ty-(m+s)/2)
   assert.ok(head>0&&head<=length*.301+.02)
   assert.ok((u-x)*(tx-(l+r)/2)+(v-y)*(ty-(m+s)/2)>0)
  }
  return lines
 }
 test('short force vectors preserve signed SI component ratios at their actual arrow tips',()=>{
  const s='model();X=quantity(3,N);Y=quantity(-.004,kN);P=coordinate(X,Y,N);O=dot(0,0);V=vector(O,P);B=dot(240,0);show(O,V,B);layout()'
  const [[x,y,u,v]]=vectors(s,'V',1)
  assert.ok(u>x&&v>y)
  assert.ok(Math.abs((v-y)/(u-x)-4/3)<.005)
  assert.throws(()=>artifact(s.replace('kN','ms')),/dimension/)
 })
 test('dense field tips and nearly end-on 3D vectors leave at least 69 percent shaft',()=>{
  const field=require('./examples/verification/composition.json').Field
  vectors(field.replace(',58)',',90)'),'A',64)
  for(const elevation of [1,2,5,45,90]){
   vectors('model();A=dot(-1,0,0);B=dot(1,0,0);V=vector(A,B);show(V);orbitCamera(0,0,'+elevation+')','V',1)
  }
 })
}
if(require.main===module)test('batch hidden segments with identical dash phases',()=>{
 const svg=artifact(require('./examples/verification/composition.json').Contact)
 const paths=[...svg.matchAll(/<path data-object="C" data-depth="rear"[^>]+stroke-dashoffset="([^"]+)"/g)]
 assert.ok(paths.length>0)
 assert.equal(new Set(paths.map(m=>m[1])).size,paths.length)
})
