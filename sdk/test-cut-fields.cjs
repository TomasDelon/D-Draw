const assert=require('node:assert/strict')
const sdk=require(process.env.DDRAW_SDK||'./index.cjs')
const sample=(s,t)=>sdk.sampleDrawing('model();'+s,t).observations.objects
const near=(x,y,e=1e-8)=>assert.ok(Math.abs(x-y)<e,x+' != '+y)
const slice='h=parameter(.25,-.6,.6);F=solid(x^2+y^2+z^2-1);P=plane(0,0,1,h,1.3);S=fieldSlice(F,P,40);C=levels(S,0);K=onSlice(S,C);L=profileAt(S,0);show(P,K);panel(C);panel(L)'
for(let i=0;i<17;i++){
 const {S,C,K,L,P}=sample(slice,i/16),h=P.plane.d
 assert.ok(C.lines.length>20)
 assert.equal(C.lines.length,K.lines.length)
 for(const [x,y,z] of K.lines.flat()){
  near(z,h);near(x*x+y*y+z*z,1,.006)
 }
 for(const [x,f] of L.lines[0])near(f,x*x+h*h-1)
 assert.equal(S.faces.length,1600)
}
module.exports={slice}
const layers='A=dot(-1,-1);B=dot(1,.5);X=graph(.2*x+.1*y,-2,2);Y=graph(.65+.2*x+.1*y+.12*sin(5*x),-2,2);Z=graph(1.2+.2*x+.1*y,-2,2);T=transect(A,B,X,Y,Z);L=stratum(T,1);H=stratum(T,2);W=cutWall(T,1);V=cutWall(T,2);material(Rock,gold);material(Cap,teal);use(W,Rock);use(V,Cap);use(L,Rock);use(H,Cap);show(W,V);panel(L,H)'
for(const s of [layers,layers.replace('1,.5','1,1')]){
 const {T,L,H,W}=sample(s,0)
 const d=Math.hypot(2,s===layers?1.5:2)
 near(T.length,d)
 for(const [i,p] of T.rows.entries()){
  near(p[0],d*i/(T.rows.length-1))
  assert.ok(p[1]<p[2]&&p[2]<p[3])
  near(W.faces[0][i][2],p[1])
 }
 assert.deepEqual(L.faces[0].slice(T.rows.length).reverse(),H.faces[0].slice(0,T.rows.length))
}
assert.throws(()=>sample(layers.replace('.65+','.01+'),0),/order/)
const exploded='u=parameter(.5,.26,1);A=dot(-1,-1);B=dot(1,-1);C=dot(1,1);D=dot(-1,1);R=contourPath(A,to(B),to(C),to(D),close());S=prism(R,.4);P=plane(0,0,1,.2,1.2);U=offsetMesh(S,P,u);V=offsetMesh(S,P,-u);X=sectionMesh(S,0,0,1,.2);show(U,V,X)'
for(let i=0;i<=12;i++){
 const {S,U,V,X}=sample(exploded,i/12)
 assert.equal(X.lines.length,4)
 for(let j=0;j<S.faces.length;j++)for(let k=0;k<4;k++){
  const p=S.faces[j][k],q=U.faces[j][k],r=V.faces[j][k]
  near(p[0],q[0]);near(p[1],r[1]);near(q[2]+r[2],2*p[2])
 }
}
Object.assign(module.exports,{layers,exploded})
const map='T=trajectory(140+80*t,55+8*sin(pi*t),0,1,80);M=mercator(T);P=dot(164,55);S=mapScale(P);G=graticule(30);material(Grid,blue,.65);use(G,Grid);show(G,M,S)'
for(const input of [map,map.replace('140+80','-140-80')]){
 const {M,S}=sample(input,0)
 assert.equal(M.lines.length,2)
 near(Math.abs(M.lines[0].at(-1)[0]),Math.PI)
 near(M.lines[1][0][0],-M.lines[0].at(-1)[0])
 near(M.lines[1][0][1],M.lines[0].at(-1)[1])
 for(const line of M.lines)for(let i=1;i<line.length;i++)assert.ok(Math.abs(line[i][0]-line[i-1][0])<.02)
 near(S.factor,1/Math.cos(55*Math.PI/180))
}
assert.throws(()=>sample(map.replace('164,55','164,90'),0),/latitude/)
module.exports.map=map
