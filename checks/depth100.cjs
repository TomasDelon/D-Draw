const assert=require('node:assert/strict');
const {sectionMesh}=require('../engine/src/section-mesh.js');
const {Scene3D,sphere,torus,camera}=require('../engine/src/geometry3d.js');
const sdk=require(require('node:path').resolve(process.argv[2]||'sdk'));
const samples=['wireframe','translucent','shaded'].map(material=>{
 const s='surface((x^2-y^2)/2,-1.7,1.7).view(30,-25).'+material;
 const f=sdk.sampleDrawing(s,0);
 assert.equal(f.observations.material,material);
 assert.equal(sdk.recoverRevision((r=>sdk.shareRevision(r.manifest,r.artifact))(sdk.createRevision(s,{format:'interactive-svg'}))).manifest.source.input,s);
 return f;
});
for(const f of samples.slice(1)){
 assert.deepEqual(f.observations.camera,samples[0].observations.camera);
 assert.deepEqual(f.observations.geometry,samples[0].observations.geometry);
 assert.notEqual(f.svg,samples[0].svg);
}
for(const kind of ['sphere','torus']){
 const ball=kind==='sphere',R=ball?1:4,r=1,size=ball?1:5;
 const mesh=new Scene3D().addSurface(ball?sphere(R):torus(R,r),{u:[0,2*Math.PI],v:ball?[-Math.PI/2,Math.PI/2]:[0,2*Math.PI],nu:72,nv:32,meshU:6,meshV:4});
 const draw=sectionMesh({kind,R,r,size});
 let front=0,back=0,blocked=0;
 for(let i=0;i<(ball?72:12);i++){
  const azimuth=i*Math.PI/36+.013,elevation=ball?1.67*Math.sin(azimuth):[.045,.35,.74,-.08,-.42,-.8][i%6];
  const cam=camera({azimuth,elevation}),svg=draw(azimuth,elevation,100,true);
  const paths=Object.fromEntries([...svg.matchAll(/<path d="([^"]*)" data-mesh="(front|back)"/g)].map(([,d,k])=>[k,new Set(d.slice(1).split('M'))]));
  const xy=p=>cam.coordinates(p).slice(0,2).map(n=>+(100*n).toFixed(2)).join(' ');
  for(const f of mesh.faces)for(const edge of f.edges){
   const a=f.points[edge],b=f.points[(edge+1)%4],key=xy(a)+'L'+xy(b);
   const p=a.map((n,j)=>(n+b[j])/2);
   if(ball){
    const depth=cam.coordinates(p)[2];
    if(Math.abs(depth)<1e-8)continue;
    assert.ok(paths[depth>0?'front':'back'].has(key));
    if(depth>0)front++;else back++;
   }else{
    // An analytic tube interior on the outgoing ray proves occlusion.
    // Leave a margin for the difference between the mesh and ideal torus.
    const [u,v,w]=cam.toward;
    for(let d=.1;d<10;d+=.05){
     if(Math.hypot(Math.hypot(p[0]+u*d,p[1]+v*d)-R,p[2]+w*d)<.96){
      assert.ok(paths.back.has(key));
      blocked++;break;
     }
    }
   }
  }
 }
 if(ball)assert.ok(front>30000&&back>30000);
 else assert.ok(blocked>1000);
 console.log(kind,{front,back,blocked});
}
