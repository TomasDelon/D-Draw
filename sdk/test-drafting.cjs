const assert=require('node:assert/strict')
const sdk=require(process.env.DDRAW_SDK||'./index.cjs')
const sample=(s,t=0)=>sdk.sampleDrawing('model();'+s,t).observations.objects
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-8,x+' != '+y)
const plate='u=parameter(4,2,6);O=dot(0,0);A=dot(u,0);B=dot(u,2);C=dot(0,2);P=contourPath(O,to(A),to(B),to(C),close());'
const drawing=plate+'S=prism(P,1.5);F=ortho(S,xz);L=sectionMesh(S,0,0,1,.75);G=ortho(L,xy);J=outline(G);H=regionOf(J);material(Cut,teal,1,.85,hatch);use(H,Cut);D=dimension(O,A,-.6,mm,.02);show(S);panel(F);panel(H,G,D)'
for(let i=0;i<=24;i++){
 const {S,F,G,H,D}=sample(drawing,i/24),u=2+4*(1-Math.abs(1-i/12))
 assert.equal(S.faces.length,6)
 for(const path of [F,G]){
  assert.equal(path.lines.length,4)
  near(Math.max(...path.lines.flat().map(p=>p[0])),u)
 }
 near(Math.max(...F.lines.flat().map(p=>p[1])),1.5)
 assert.equal(H.faces.length,1)
 assert.deepEqual(H.faces[0].map(p=>p.join()).sort(),[...new Set(G.lines.flat().map(p=>p.join()))].sort())
 near(D.value,u)
 assert.equal(D.unit,'mm')
 near(D.lines[1][0][0],u)
 assert.match(D.caption.text,/±0\.02 mm$/)
}
module.exports={drawing}
const local='u=parameter(.3,-1,1);O=dot(0,0);A=dot(4,0);B=dot(4,1);C=dot(0,1);P=contourPath(O,to(A),to(B),to(C),close());D=dimension(O,A,-.5,mm,.01);K=dot(2,2);F=localFrame(K,u,1.5);R=inFrame(P,F);Q=inFrame(D,F);J=inFrame(B,F);E=dot(6,7);L=leader(J,E,B);show(R,Q,J,L)'
for(const scale of [.5,1.5,2])for(let i=0;i<=12;i++){
 const {R,Q,J,L}=sample(local.replace('u,1.5','u,'+scale),i/12)
 const [p,q,r]=R.lines[0]
 assert.deepEqual(p,Q.lines[0][0]);assert.deepEqual(q,Q.lines[1][0])
 assert.deepEqual(r,J.points[0]);assert.deepEqual(r,L.lines[0][1])
 assert.equal(Q.caption.text,'4±0.01 mm')
 near(Math.hypot(...q.map((v,k)=>v-p[k])),4*scale)
}
const tiling='O=dot(0,0);A=dot(.24,0);B=dot(0,.24);T=contourPath(O,to(A),to(B),close());G=lattice(1,0,.4,.8,3);R=tile(T,G,49);show(R)'
assert.equal(sample(tiling).R.lines.length,49)
assert.throws(()=>sample(tiling.replace('49','48')),/limit/)
Object.assign(module.exports,{local,tiling})
const symbol='A=artwork(M0 0 L1 0 C1 .55 .55 1 0 1 Z M.2 .2 Q.5 .4 .2 .6);P=dot(0,0);Q=dot(3,0);B=place(A,P,0,1,1);C=place(A,Q,pi/2,1.4,1.4);material(Accent,teal,3);use(C,Accent);show(B,C)'
const art=sample(symbol)
for(const name of ['A','B','C']){
 assert.equal(art[name].artwork,'local-path')
 assert.equal(art[name].lines.length,2)
}
assert.deepEqual(art.A.lines,art.B.lines)
near(art.C.lines[0][1][1],1.4)
for(const bad of ['M0 0 <image href="x"/>','M0 0 L1 2 Z javascript','M0 0 L1e99 1','M0 0 Q1 2','M0 0 '+'L1 0 '.repeat(130)])assert.throws(()=>sample('A=artwork('+bad+');show(A)'))
module.exports.symbol=symbol
const field='M=patch(u,v,.16*u*v,-2,2,-1,1,4,3);T=facetValues(M,MPa,Run17,0,100,0,10,20,30,40,50,60,70,80,90,95,100);show(T);orbitCamera(15,375,25)'
const {T}=sample(field)
assert.deepEqual(T.fieldData,{source:'Run17',unit:'MPa',range:[0,100],values:[0,10,20,30,40,50,60,70,80,90,95,100]})
assert.equal(new Set(T.colors).size,12)
for(const format of ['static-svg','interactive-svg','animated-svg']){
 const r=sdk.createRevision('model();'+field,{format})
 for(const color of T.colors)assert.ok(r.artifact.includes(color),color)
 assert.equal(sdk.recoverRevision(sdk.shareRevision(r.manifest,r.artifact)).manifest.source.input,'model();'+field)
}
assert.throws(()=>sample(field.replace('95,100','95')),/per face/)
assert.throws(()=>sample(field.replace('95,100','95,110')),/range/)
module.exports.field=field
// Two local frames share the same hinge through the entire motion.
const hinge='u=parameter(.5,-.9,.9);O=dot(0,0);A=dot(3,0);B=dot(3,.8);C=dot(0,.8);P=contourPath(O,to(A),to(B),to(C),close());K=dot(-1,0);F=localFrame(K,u);X=inFrame(P,F);Q=inFrame(A,F);G=localFrame(Q,u);Y=inFrame(P,G);show(X,Y,Q)'
for(let i=0;i<=48;i++){
 const {X,Y,Q}=sample(hinge,i/48)
 assert.deepEqual(X.lines[0][1],Y.lines[0][0])
 assert.deepEqual(Q.points[0],Y.lines[0][0])
 for(let j=0;j<2;j++)near(X.lines[0][2][j],Y.lines[0][3][j])
}
module.exports.hinge=hinge
assert.throws(()=>sample(field.replace('show(T)','material(A,red);use(T,A);show(T)')),/calibrated/)
const styled=sdk.generateDiagram('model();'+symbol,{format:'static-svg'}).svg
assert.match(styled,/<path data-object="C"[^>]+stroke-width="3"/)
assert.doesNotMatch(styled,/<path data-object="B"[^>]+stroke-width="3"/)
const guide=require('node:path').resolve(process.env.DDRAW_SDK||__dirname,'skills/math-diagrams/references/drafting.md')
const examples=[...require('node:fs').readFileSync(guide,'utf8').matchAll(/```text\n(.+)\n```/g)]
assert.equal(examples.length,6)
for(const [,source] of examples){
 const r=sdk.createRevision(source,{format:'interactive-svg'})
 assert.equal(sdk.recoverRevision(sdk.shareRevision(r.manifest,r.artifact)).artifact,r.artifact)
}
