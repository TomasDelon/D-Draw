const test=require('node:test'), assert=require('node:assert/strict')
const sdk=require('./index.cjs')
const scene=(style='',angle=90,op='segment')=>'A=dot(-1,0,-1);B=dot(1,0,1);P=plane(z=0);L='+op+'(A,B);show(P'+style+',L,A,B);orbitCamera(0,0,'+angle+')'
const elements=(svg,name)=>[...svg.matchAll(/<(?:path|circle) [^>]+>/g)].map(m=>m[0]).filter(tag=>tag.includes('data-object="'+name+'"'))
const depth=(svg,name,key)=>elements(svg,name).filter(s=>s.includes('data-depth="'+key+'"'))
const coords=tag=>tag.match(/ d="([^"]+)"/)[1].match(/-?[\d.]+/g).map(Number)
const render=src=>sdk.createRevision(src,{format:'static-svg'}).artifact
test('a piercing segment changes visibility at the plane and reverses with the camera',()=>{
 for(const style of ['.faint','','.glass','.shaded'])for(const angle of [90,-90]){
  const svg=render(scene(style,angle))
  const rear=depth(svg,'L','rear'),front=depth(svg,'L','front')
  assert.equal(rear.length,1,style+' '+angle+' missing rear')
  assert.equal(front.length,1)
  assert.match(rear[0],/stroke-dasharray/)
  assert.doesNotMatch(front[0],/stroke-dasharray/)
  const a=coords(rear[0]),b=coords(front[0])
  assert.ok(a.includes(190)&&b.includes(190))
  assert.ok(Math.min(a[1],a.at(-1))<190&&Math.max(b[1],b.at(-1))>190)
  assert.equal(depth(svg,angle>0?'A':'B','rear').length,1)
  assert.equal(depth(svg,angle>0?'B':'A','front').length,1)
 }
})
test('plain model paths use the same depth rules without any material directives',()=>{
 const src='model();P=graph(0,-2,2);A=dot(-.4,0,-.3);B=dot(.4,0,.3);L=vector(A,B);show(P,L,A,B)'
 const svg=render(src)
 assert.ok(depth(svg,'L','rear').some(t=>t.includes('stroke-dasharray')))
 assert.ok(depth(svg,'L','front').length)
 assert.equal(depth(svg,'A','rear').length,1)
 assert.equal(depth(svg,'B','front').length,1)
})
test('a convex graph cannot hide its own attached field in a top view',()=>{
 const field=require('./examples/verification/composition.json').Field.replace(',58)',',90)')
 const svg=render(field)
 for(const name of ['S','A'])assert.equal(depth(svg,name,'rear').length,0,name)
})
test('a finite plane hides only the middle of a longer line',()=>{
 const src='P=plane(0,0,1,0,1);A=dot(-2,0,-1);B=dot(2,0,-1);L=segment(A,B);show(P.faint,L.highlight);orbitCamera(0,0,90)'
 const svg=render(src)
 const front=coords(depth(svg,'L','front')[0]),rear=coords(depth(svg,'L','rear')[0])
 assert.equal(front.length,8)
 assert.equal(front[3],rear[1])
 assert.equal(front[5],rear.at(-1))
 assert.ok(Math.abs((front.at(-1)-front[1])/2-(rear.at(-1)-rear[1]))<.03)
})
test('overlapping planes hide the union of their projections irrespective of order',()=>{
 const src='P=plane(0,0,1,0,1);Q=plane(0,0,1,1,.6);A=dot(-2,0,-1);B=dot(2,0,-1);L=segment(A,B);show(P.faint,Q.faint,L);orbitCamera(0,0,90)'
 const spans=s=>coords(depth(render(s),'L','front')[0])
 assert.deepEqual(spans(src),spans(src.replace('P.faint,Q.faint','Q.faint,P.faint')))
 assert.equal(spans(src).length,8)
})
test('a rear arrowhead is dimmed with its shaft',()=>{
 const svg=render(scene('.faint',-90,'vector'))
 assert.ok(depth(svg,'L','rear').some(t=>t.includes('opacity="0.36"')&&t.includes('Z"')))
})
test('plane outlines break at a crossing with another surface',()=>{
 const svg=render('P=plane(0,0,1,0,2);Q=plane(1,0,1,0,1);show(P.faint,Q.faint);orbitCamera(0,0,90)')
 for(const side of ['front','rear'])assert.ok(depth(svg,'Q',side).length,side)
})
test('a full orbit agrees with independent ray versus finite plane tests',()=>{
 let checked=0
 for(const elevation of [-65,-25,25,65])for(let az=0;az<360;az+=15){
  const scene='A=dot(-2,-.4,-1);B=dot(2,.4,1);P=plane(0,0,1,0,1);L=segment(A,B);show(P.faint,A,B,L);orbitCamera('+az+','+az+','+elevation+')'
  const svg=render(scene)
  const center=n=>['cx','cy'].map(k=>Number(elements(svg,n)[0].match(new RegExp(k+'="([^"]+)"'))[1]))
  const [x,y]=center('A'),[u,v]=center('B'),dx=u-x,dy=v-y
  const t=(a,b)=>((a-x)*dx+(b-y)*dy)/(dx*dx+dy*dy)
  const spans=elements(svg,'L').flatMap(tag=>tag.match(/ d="([^"]+)"/)[1].slice(1).split('M').map(run=>{
   const p=run.match(/-?[\d.]+/g).map(Number)
   return [t(p[0],p[1]),t(p.at(-2),p.at(-1)),tag.includes('data-depth="rear"')]
  }))
  const a=az*Math.PI/180,b=elevation*Math.PI/180
  for(let i=0;i<41;i++){
   const f=(i+.3)/41,z=2*f-1,d=-z/Math.sin(b)
   const edge=Math.max(Math.abs(2*z+d*Math.cos(a)*Math.cos(b)),Math.abs(.4*z+d*Math.sin(a)*Math.cos(b)))
   if(Math.abs(edge-1)<.005)continue
   const hits=spans.filter(([lo,hi])=>lo<f&&f<hi)
   assert.deepEqual(hits.map(s=>s[2]),[d>0&&edge<1],scene+' at '+f)
   checked++
  }
 }
 assert.ok(checked>3800)
})
test('transparent planes swap fill order across their intersection, from either side',()=>{
 for(const elevation of [90,-90])for(const order of ['P,Q.faint','Q.faint,P']){
  const svg=render('P=plane(0,0,1,0,2);Q=plane(1,0,1,0,1);show('+order+');orbitCamera(0,0,'+elevation+')')
  const fills=[...svg.matchAll(/<path data-object="([PQ])" d="([^"]+)" fill="#/g)]
  // The eye looks along z. At y-screen < 190 the tilted plane is closer,
  // while at y-screen > 190 the horizontal one is closer.
  for(const [y,expected] of [[170,'PQ'],[210,'QP']]){
   const order=fills.filter(m=>{
    const ys=m[2].match(/-?[\d.]+/g).map(Number).filter((_,i)=>i%2)
    return y>Math.min(...ys)&&y<Math.max(...ys)
   }).map(m=>m[1]).join('')
   assert.equal(order,expected)
  }
 }
})
