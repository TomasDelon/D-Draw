const assert=require('node:assert/strict')
const sdk=require(process.env.DDRAW_SDK||'./index.cjs')
const sample=source=>sdk.sampleDrawing('model();'+source,0).observations.objects
function near(x,y,e=1e-8){assert.ok(Math.abs(x-y)<e,x+' != '+y)}
const dipole='box(-2,2,-2,2,-3,3,24);V=electrostatic(.25,1,-1,0,0,-1,1,0,0);E=electric(V,11);C=levels(V,-.7,0,.7);show(C,E)'
const {V,E,C}=sample(dipole)
assert.equal(E.lines.length,121)
const potential=(x,y)=>1/Math.hypot(x+1,y,.25)-1/Math.hypot(x-1,y,.25)
for(const [[x,y,v],[X,Y]] of E.samples){
 near(v,potential(x,y))
 const h=.00001
 near(X,(potential(x-h,y)-potential(x+h,y))/(2*h),1e-6)
 near(Y,(potential(x,y-h)-potential(x,y+h))/(2*h),1e-6)
 const mirror=E.samples.find(([[a,b]])=>Math.abs(a+x)<1e-8&&Math.abs(b-y)<1e-8)
 near(mirror[1][0],X);near(mirror[1][1],-Y)
}
assert.ok(V.faces.length&&C.lines.length>50)
let count=0
for(const [[x,y],[u,v]] of C.lines){
 const a=(x+u)/2,b=(y+v)/2,h=.00001
 const dx=potential(a+h,b)-potential(a-h,b),dy=potential(a,b+h)-potential(a,b-h)
 if(Math.hypot(dx,dy)<1e-8||Math.hypot(x-u,y-v)<.01)continue
 const dot=(dx*(x-u)+dy*(y-v))/(Math.hypot(dx,dy)*Math.hypot(x-u,y-v))
 assert.ok(Math.abs(dot)<.13,dot)
 count++
}
assert.ok(count>50)
console.log(count,'dipole contour segments and 121 independent field gradients checked')
const refraction='R=refraction(30,1,1,1.5,2,1);I=interfaces(R);show(I,R)'
const {R,I}=sample(refraction)
assert.equal(I.lines.length,2)
assert.deepEqual(R.events.map(e=>e.kind),['transmission','transmission'])
for(const e of R.events)near(e.from*Math.sin(e.incident),e.to*Math.sin(e.outgoing))
near(R.events[1].outgoing,Math.PI/6)
const reflected=sample('R=refraction(-45,1.5,1,1.6,2,1);show(R)').R
assert.deepEqual(reflected.events.map(e=>e.kind),['transmission','reflection','transmission'])
near(reflected.lines[0].at(-1)[0],0);near(reflected.events[2].outgoing,-Math.PI/4)
const critical=sample('R=refraction(30,2,1,1);show(R)').R
assert.equal(critical.events[0].kind,'critical')
near(critical.lines[0].at(-1)[0],1)
assert.throws(()=>sample('R=refraction(90,1,1,2);show(R)'),/angle/)
const marked=sample(refraction.replace('show(I,R)','K=directionMarks(R);show(I,R,K)'))
for(const [i,[p,q]] of marked.K.lines.entries()){
 const [u,v]=R.lines[0].slice(i,i+2)
 for(let j=0;j<2;j++)near((p[j]+q[j])/2,(u[j]+v[j])/2)
 assert.ok((q[0]-p[0])*(v[0]-u[0])>0)
}
const lens=(f,d)=>'L=thinLens('+f+','+d+',1,6);B=bench(L);V=virtualRays(L);O=imageArrow(L);material(D,teal,1.5,.4,dash);use(V,D);show(B,L,V,O)'
for(const [f,d] of [[2,4],[2,1],[-2,3],[2,2]]){
 const {L,V,O}=sample(lens(f,d))
 if(d===f){
  assert.equal(L.status,'infinity');assert.equal(O.lines.length,0)
  assert.ok(L.lines.every(l=>l.flat().every(Number.isFinite)))
  continue
 }
 const [x,y]=L.image
 near(1/x+1/d,1/f);near(y,-x/d)
 assert.equal(V.lines.length,x<0?2:0)
 for(const line of L.lines){
  const [p,q]=line.slice(-2)
  near(p[1]+(x-p[0])*(q[1]-p[1])/(q[0]-p[0]),y)
 }
 near(O.lines[0][1][0],x)
}
const interference='F=fringes(.01,.1,.4,10,1);show(F)'
const F=sample(interference).F
near(F.spacing,.25);near(F.firstNull,1)
near(F.lines[0][256][1],1)
for(const i of [0,512,288])near(F.lines[0][i][1],0)
near(sample(interference.replace('.01','.02')).F.spacing,.5)
near(sample(interference.replace('.1,','.2,')).F.firstNull,.5)
console.log('Optical paths, image vergence and slit intensities checked')
const relativity='X=dot(-2,0);Y=dot(2,0);O=dot(0,-2);U=dot(0,2);H=vector(X,Y);J=vector(O,U);A=dot(-1,0);B=dot(1,0);C=boost(A,.6);D=boost(B,.6);K=segment(C,D);show(H,J,A,B);panel(H,J,K,C,D);label(A,A);label(B,B);label(C,A);label(D,B)'
const events=sample(relativity)
for(const name of ['C','D']){
 const [[x,t]]=events[name].points
 near(x*x-t*t,1);near(t,-.6*x)
}
near(events.D.points[0][1]-events.C.points[0][1],-1.5)
const wave='W=wavefunction(cos(x),sin(x),0,2*pi);D=density(W);show(W);panel(D)'
const {W,D}=sample(wave)
near(W.norm,Math.sqrt(2*Math.PI))
near(W.lines[0][64][1],0);near(W.lines[0][64][2],1/W.norm)
for(const [,p] of D.lines[0])near(p,1/(2*Math.PI))
assert.throws(()=>sample(wave.replace('cos(x),sin(x)','0,0')),/norm/)
const spin='S=spinor(1,0,0,1);T=pauli(S,x);show(S,T)'
for(const input of [spin,spin.replace('1,0,0,1','2,1,-1,3')]){
 const {S,T}=sample(input)
 for(const state of [S,T])near(Math.hypot(...state.lines[0][1]),1)
 const [x,y,z]=S.lines[0][1],[u,v,w]=T.lines[0][1]
 near(x,u);near(y,-v);near(z,-w)
}
near(sample(spin).T.lines[0][1][1],-1)
const spectrum='E=energyLevels(0,2,5,8);T=transition(E,4,2,2);F=spectralLine(T);show(E,T);panel(F)'
const {T,F:line}=sample(spectrum)
near(T.delta,-6);near(line.lines[1][0][0],3)
assert.equal(T.kind,'emission')
const nodes='box(-2,2,-2,2,-2,2,12);W=solid(x*exp(-x^2-y^2-z^2));A=isovalue(W,.2);B=isovalue(W,-.2);N=isovalue(W,0);show(A,B,N)'
for(const [id,m] of Object.entries(sample(nodes))){
 if(id==='W')continue
 assert.ok(m.faces.length>40)
 for(const [x,y,z] of m.faces.flat()){
  if(id==='N')near(x,0)
  else assert.ok(id==='A'?x>0:x<0)
  near(x*Math.exp(-x*x-y*y-z*z),m.level,.04)
 }
}
console.log('Simultaneity, wave normalization, spin, energy and signed nodes checked')
const crystal='L=lattice(1,.2,.3,1,2);G=reciprocal(L);B=band(G,1,.4,0);show(L);panel(G);panel(B)'
const crystalObjects=sample(crystal)
for(const [i,p] of crystalObjects.L.basis.entries())for(const [j,q] of crystalObjects.G.basis.entries())
 near(p[0]*q[0]+p[1]*q[1],i===j?2*Math.PI:0)
const band=crystalObjects.B.lines[0]
near(band[0][1],.8);near(band[128][1],-.8);near(band[256][1],.8)
near(band[256][0],Math.hypot(...crystalObjects.G.basis[0])/2)
const sky=t=>'B=binary(4,0,63,1,'+t+');S=sky(B,pi/2,0);T=transit(S,1,.25);F=brightness(T);show(B);panel(T);panel(F)'
for(const t of [0,.5,1.3,Math.PI/2,1.85,Math.PI,3*Math.PI/2]){
 const {S,T,F}=sample(sky(t))
 near(T.separation,Math.abs(4*Math.cos(t)))
 near(S.depth[1]-S.depth[0],4*Math.sin(t))
 near(F.points[0][0],t)
 if(t===Math.PI/2)near(F.points[0][1],1-.25**2)
 if(t===3*Math.PI/2||T.separation>1.25)near(F.points[0][1],1)
}
for(const side of [-1,1]){
 const angle=Math.asin(1.25/4)
 const read=delta=>sample(sky(Math.PI/2+side*(angle+delta))).F.points[0][1]
 near(read(0),1);near(read(.001),1);assert.ok(read(-.001)<1)
}
for(const [i,n] of [[.3,-1],[.5,.4],[1.2,2]]){
 const {B,S}=sample(sky(.6).replace('pi/2,0',i+','+n))
 for(const [j,[x,y]] of B.points.entries()){
  const [u,v]=S.points[j]
  near(u*Math.cos(n)+v*Math.sin(n),x)
  near(-u*Math.sin(n)+v*Math.cos(n),y*Math.cos(i))
  near(S.depth[j],y*Math.sin(i))
 }
}
console.log('Reciprocal basis, band limits, sky projection and transit contacts checked')
const examples={
 dipole:dipole.replace('V,11','V,7').replace('V=electrostatic(.25,1,-1,0,0,-1,1,0,0)','P=dot(-1,0);Q=dot(1,0);V=electrostatic(.25,1,P,-1,Q)').replace('show(C,E)','show(C,E,P,Q);label(P,+);label(Q,-)'),refraction:'u=parameter(30,-55,55);'+refraction.replace('30,','u,').replace('show(I,R)','K=directionMarks(R);show(I,R,K)'),
 internal:'R=refraction(45,1.5,1,1.6,2,1);I=interfaces(R);K=directionMarks(R);show(I,R,K)',
 virtual:lens(2,1),real:lens(2,4),interference,
 simultaneity:relativity,
 wave:'W=wavefunction(exp(-x^2/4)*cos(5*x),exp(-x^2/4)*sin(5*x),-3,3);D=density(W);show(W);panel(D)',
 spin:spin.replace('show(S,T)','G=globe(1);show(G,S,T);material(M,blue,1,.08,glass);use(G,M)'),
 spectrum,nodes,crystal,
 transit:'u=parameter(1.570796326795,.8,2.4);'+sky('u')
}
for(const [id,body] of Object.entries(examples)){
 const source='model();'+body
 const modes=['static-svg','interactive-svg']
 if(body.includes('parameter('))modes.push('animated-svg')
 for(const format of modes){
  const revision=sdk.createRevision(source,{format,theme:'dark'})
  const svg=revision.artifact
  assert.ok(!/NaN|Infinity/.test(svg.split('<script')[0]),id)
  if(format==='animated-svg')assert.ok(!svg.includes('<script')&&svg.includes('<animate'),id)
  const shared=sdk.shareRevision(revision.manifest,svg)
  assert.ok(sdk.recoverRevision(shared).artifact===svg,id)
 }
 console.log(id,'passed')
}
module.exports=examples
const moving='u=parameter(1,.5,1.5);P=dot(-u,0);Q=dot(u,0);V=electrostatic(.25,1,P,-1,Q);E=electric(V,7);show(P,Q,E);handle(Q)'
for(const phase of [0,.125,.25,.375,.5]){
 const {P,Q,E}=sample(moving,phase)
 const x=Q.points[0][0]
 near(P.points[0][0],-x)
 const [[,,potential],[X,Y]]=E.samples[24]
 near(potential,0);near(X,2*x/(x*x+.25**2)**1.5);near(Y,0)
}
assert.throws(()=>sample('A=dot(1,0);B=dot(-1,0);L=segment(A,B);V=electrostatic(.25,1,L);show(V)'),/single point/)
console.log('Named charge locations and dependent fields move together')
// Three independent frequencies must retain their ratios in the actual plot.
const ladder='E=energyLevels(0,2,5,8);A=transition(E,2,1,2);B=transition(E,3,1,2);C=transition(E,1,4,2);L=spectralLine(A,B,C);show(E);panel(L)'
const spectrumPlot=sdk.createRevision('model();'+ladder,{format:'static-svg'}).artifact
const d=spectrumPlot.match(/<path data-object="L" d="([^"]+)"/)[1]
const [origin,first,second,third]=[...d.matchAll(/M(-?[\d.]+) /g)].map(m=>Number(m[1]))
near((second-origin)/(first-origin),2.5,.001)
near((third-origin)/(first-origin),4,.001)
assert.equal(sample(ladder).C.kind,'absorption')
assert.throws(()=>sample('W=spinor(0,0,0,0);show(W)'),/nonzero/)
assert.throws(()=>sample('W=spinor(1,0,0,0);P=pauli(W,r);show(P)'),/spinor/)
for(const axis of ['x','y','z']){
 const {S,U}=sample('S=spinor(2,1,-1,3);T=pauli(S,'+axis+');U=pauli(T,'+axis+');show(S,U)')
 S.amplitudes.forEach((v,i)=>near(v,U.amplitudes[i]))
}
const {S:up,T:down}=sample(spin)
near(up.lines[0][1].reduce((s,x,i)=>s+x*down.lines[0][1][i],0),-1)
console.log('Three rendered spectral frequency ratios and all Pauli involutions passed')
