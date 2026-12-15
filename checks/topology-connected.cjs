const assert=require('node:assert/strict')
const {chromium}=require('../sdk/node_modules/playwright')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const sample=body=>sdk.sampleDrawing('model();'+body,0).observations.objects
function near(x,y,eps=1e-8){assert.ok(Math.abs(x-y)<eps,x+' != '+y)}
const dot=(p,q)=>p.reduce((s,x,i)=>s+x*q[i],0)
const sub=(p,q)=>p.map((x,i)=>x-q[i])
const check=(p,q)=>near(Math.hypot(...sub(p,q)),0)
const boundary='A=dot(-2,-1);B=dot(2,-1);C=dot(2,1);D=dot(-2,1);L=segment(A,D);R=segment(B,C);U=segment(D,C);V=segment(A,B);W=segment(C,B);I=directionMarks(L);J1=directionMarks(R);J2=directionMarks(U);J3=directionMarks(V);J4=directionMarks(W);H=segment(D,C);K=segment(A,B);material(J,teal,2);material(M,gold,2);use(L,J);use(I,J);use(U,M);use(V,M);'
const torus=boundary+'use(R,J);use(J1,J);use(J2,M);use(J3,M);T=patch((2+.7*cos(v))*cos(u),(2+.7*cos(v))*sin(u),.7*sin(v),0,2*pi,0,2*pi,32,12);show(L,R,U,V,I,J1,J2,J3);panel(T)'
const mobius=boundary.replace('use(U,M);use(V,M);','')+'use(W,J);use(J4,J);T=patch((2+v*cos(u/2))*cos(u),(2+v*cos(u/2))*sin(u),v*sin(u/2),0,2*pi,-.7,.7,32,12);show(L,W,H,K,I,J4);panel(T)'
for(const [body,twist] of [[torus,false],[mobius,true]]){
 const objects=sample(body)
 const delta=id=>sub(objects[id].lines[0][1],objects[id].lines[0][0])
 near(dot(delta('L'),delta(twist?'W':'R')),twist?-4:4)
 if(!twist)near(dot(delta('U'),delta('V')),16)
 for(const [edge,mark] of twist?[['L','I'],['W','J4']]:[['L','I'],['R','J1'],['U','J2'],['V','J3']]){
  assert.ok(objects[mark].arrow&&dot(delta(edge),delta(mark))>0)
 }
 const faces=objects.T.faces
 for(let j=0;j<12;j++){
  const first=faces[j],last=faces[31*12+(twist?11-j:j)]
  check(first[0],last[twist?2:1])
  check(first[3],last[twist?1:2])
 }
 if(!twist)for(let i=0;i<32;i++)check(faces[12*i][0],faces[12*i+11][3])
}
const vertices='A=dot(-2,-2);B=dot(2,-2);C=dot(2,2);D=dot(-2,2);E=dot(-1,-1);F=dot(1,-1);G=dot(1,1);H=dot(-1,1)'
const ring='triangle(A,B,F),triangle(A,F,E),triangle(B,C,G),triangle(B,G,F),triangle(C,D,H),triangle(C,H,G),triangle(D,A,E),triangle(D,E,H)'
const edges='edge(E,F),edge(F,G),edge(G,H),edge(H,E)'
const cycles=vertices+';R=simplicialComplex('+ring+');S=simplicialComplex('+ring+',triangle(E,F,G),triangle(E,G,H));P=complexCycle(R,'+edges+');Q=complexCycle(S,'+edges+');material(M,gold,3);use(P,M);use(Q,M);show(R,P);panel(S,Q)'
const {R,S,P,Q}=sample(cycles)
assert.ok(P.isCycle&&Q.isCycle&&!P.isBoundary&&Q.isBoundary)
assert.equal(R.euler,0);assert.equal(S.euler,1)
assert.deepEqual(P.lines,Q.lines)
const sphere=n=>'box(-1,1,-1,1,-1,1,'+n+');S=globe(1);P=geodesic(S,1,0,0,0,1,0);show(S,P)'
let previous=1
for(const n of [4,8,16,32]){
 const pts=sample(sphere(n)).P.points
 check(pts[0],[1,0,0]);check(pts.at(-1),[0,1,0])
 let length=0
 for(let i=1;i<pts.length;i++)length+=Math.hypot(...sub(pts[i],pts[i-1]))
 near(length,n*Math.sin(Math.PI/(2*n)))
 const error=Math.abs(Math.PI/2-length)
 assert.ok(error<previous*.26)
 previous=error
 console.log(n,'quarter-circle edge path length',length,'absolute error',error)
}
const curvature='G=graph((x^2+y^2)/2,-1,1);K=curvature(G,gaussian);show(K)'
const {K}=sample(curvature)
for(const [i,face] of K.faces.entries()){
 const [x,y]=[0,1].map(j=>face.reduce((s,p)=>s+p[j]/4,0))
 near(K.values[i],1/(1+x*x+y*y)**2,1e-6)
}
const charts='s=parameter(.5,-.9,.9);A=patch(u,v,(u^2+v^2)/2,-1,1,-1,1);B=patch(-v,u,(u^2+v^2)/2,-1,1,-1,1);P=uvPoint(A,s,.3);Q=uvPoint(B,.3,-s);F=frame(A,s,.3,.45);G=frame(B,.3,-s,.45);show(A,F,P);panel(B,G,Q)'
for(let i=0;i<=24;i++){
 const {P,Q,F,G}=sdk.sampleDrawing('model();'+charts,i/48).observations.objects
 const [x,y]=P.points[0]
 check(P.points[0],Q.points[0])
 for(const f of [F,G]){
  for(const [p] of f.lines)check(p,P.points[0])
  for(const [p,q] of f.lines.slice(0,2))near(dot(sub(q,p),[-x,-y,1]),0)
 }
 check(F.lines[2][1],G.lines[2][1])
 const first=f=>sub(f.lines[0][1],P.points[0])
 near(first(F)[1],0);near(first(G)[0],0)
}
const theta='pi/4*(2-(t-1+abs(t-1))+(t-2+abs(t-2))+(t-3+abs(t-3)))'
const phi='pi/4*(2*t-(t-1+abs(t-1))-(t-2+abs(t-2))+(t-3+abs(t-3)))'
const triangle='S=globe(1);T=sphereTransport('+theta+','+phi+',0,4,0,.4,0,96);show(S,T)'
const [curve,tips]=sample(triangle).T.lines
for(const [i,p] of [[0,[1,0,0]],[24,[0,1,0]],[48,[0,0,1]],[72,[0,0,1]],[96,[1,0,0]]])check(curve[i],p)
for(const [i,p] of curve.entries()){
 const v=sub(tips[i],p)
 near(dot(v,p),0);near(Math.hypot(...v),.4)
}
check(sub(tips[96],curve[96]),[0,0,.4])
const disk='D=curve(cos(t),sin(t),0,2*pi);A=hyperbolicArc(.999999,0,0,.999999);B=hyperbolicArc(-.999999,0,0,-.999999);C=hyperbolicArc(-.7071,.7071,.7071,-.7071);show(D,A,B,C)'
const {A,B,C}=sample(disk)
for(const [arc,sign] of [[A,1],[B,-1]]){
 const pts=arc.points
 for(const [x,y] of pts)near((x-sign)**2+(y-sign)**2,1)
 for(const i of [0,pts.length-1]){
  const radial=pts[i],tangent=sub(pts[i?i-1:1],radial)
  near(Math.abs(dot(radial,tangent)/Math.hypot(...tangent)),1,.0001)
 }
}
for(const [x,y] of C.points)near(x,-y)
console.log('Gluing, homology, curvature, chart transition, spherical holonomy and disk orthogonality passed')
const f='sin(x)+sin(2*x)+sin(3*x)+sin(4*x)'
const basis='k=steps(2,1,4,6);F=plot('+f+',-pi,pi);S=fourier('+f+',k,256);E=dot(k,sqrt(pi*(4-k)));N=ordinate(E,k,y,3);show(F,S);panel(N)'
for(let k=1;k<=4;k++){
 const {S,E,N}=sdk.sampleDrawing('model();'+basis,(k-1)/6).observations.objects
 const error=Math.sqrt(S.lines[0].slice(0,-1).reduce((sum,[x,y])=>{
  const exact=[1,2,3,4].reduce((v,n)=>v+Math.sin(n*x),0)
  return sum+(exact-y)**2*2*Math.PI/256
 },0))
 near(E.points[0][0],k)
 near(E.points[0][1],error)
 assert.equal(N.caption.text,error.toFixed(3))
}
const shell=';material(Glass,blue,1,.08,glass);use(S,Glass);orbitCamera(42,402,26)'
const examples={torus,mobius,cycles,charts,curvature,sphere:sphere(12)+shell,triangle:triangle+shell,disk,intervals:require('../sdk/test-intervals.cjs'),basis}
const titles={torus:'Torus edge identifications',mobius:'Reversed edge identification',cycles:'A cycle before and after filling',charts:'Tangent frames on overlapping charts',curvature:'Gaussian curvature',sphere:'Mesh geodesic',triangle:'Parallel transport',disk:'Poincaré disk',intervals:'Interval refinement and measure',basis:'Fourier truncation and norm error'}
async function run(){
 const browser=await chromium.launch()
 try{
  const prior=require(require('node:path').resolve(process.argv[2]))
  const studio=await browser.newPage({offline:true})
  await studio.goto(require('node:url').pathToFileURL(require('node:path').resolve('sdk/output/studio/index.html')).href)
  for(const s of [sphere(12),triangle,disk,curvature,'G=graph(x^2-y^2,-1,1);P=point(G,.4,.7);show(G,P)']){
   const source='model();'+s
   const old=prior.createRevision(source,{format:'interactive-svg'})
   assert.ok(sdk.rebuildRevision(old.manifest).artifact===old.artifact)
   const result=await studio.evaluate(source=>window.dd.compile(source,'interactive-svg','light'),source)
   assert.ok(result.svg===sdk.createRevision(source,result.options).artifact,'Studio coordinates '+s.slice(0,20))
   const r=sdk.createRevision(source,result.options)
   const recovered=await studio.evaluate(text=>window.dd.recover(text),sdk.shareRevision(r.manifest,r.artifact))
   assert.equal(recovered.revisionId,r.manifest.revisionId)
   console.log(s.slice(0,14),old.artifact.length,r.artifact.length)
  }
  await studio.close()
  for(const [id,s] of Object.entries(examples)){
   const r=sdk.createRevision('model();'+s,{format:'interactive-svg',theme:'dark'})
   assert.ok(sdk.recoverRevision(sdk.shareRevision(r.manifest,r.artifact)).artifact===r.artifact,id)
  }
  await require('./study-sheet.cjs')(browser,'Topology',examples,titles,id=>
   ['intervals','basis'].includes(id)?'animated-svg':['disk','cycles'].includes(id)?'static-svg':'interactive-svg')
  const page=await browser.newPage({offline:true,viewport:{width:1180,height:1400},deviceScaleFactor:.65})
  await page.goto(require('node:url').pathToFileURL(require('node:path').resolve('output/dd/Topology.html')).href)
  const read=(frame,length,duration)=>frame.evaluate(([length,duration])=>{
   const root=document.documentElement
   root.pauseAnimations()
   return Array.from({length},(_,i)=>{
    root.setCurrentTime((i+.25)*duration/length)
    return [...root.querySelectorAll('text[data-object="N"]')].filter(e=>e.getClientRects().length&&+getComputedStyle(e).opacity>.99).map(e=>e.textContent)
   })
  },[length,duration])
  const frames=page.frames()
  assert.deepEqual(await read(frames.at(-2),10,8),Array.from({length:10},(_,i)=>[((2/3)**Math.min(i,10-i)).toFixed(3)]))
  assert.deepEqual(await read(frames.at(-1),6,6),[1,2,3,4,3,2].map(n=>[Math.sqrt(Math.PI*(4-n)).toFixed(3)]))
  await page.screenshot({path:'output/dd/topology.png',fullPage:true})
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
