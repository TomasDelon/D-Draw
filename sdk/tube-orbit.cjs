// Serialized with the equation factory. The mesh belongs to one immutable
// construction. Only the camera and painter order change during orbit.
function tubeOrbit(layer,build,geometry,camera,shade){
 const {mesh,frame}=build(geometry);
 function prepare(model){
  const vertices=new Map();
  function vertex(p){
   if(!vertices.has(p))vertices.set(p,{p,xy:''});
   return vertices.get(p);
  }
  const faces=model.faces.map((f,index)=>{
   const center=[0,1,2].map(i=>f.points.reduce((v,p)=>v+p[i],0)/4);
   return {index,center,normal:f.normal,corners:f.points.map(vertex),
    front:shade(f,1),back:shade(f,-1),z:0};
  });
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  return (paths,state)=>{
   const {right,up,toward}=camera(state.camera);
   const cx=dot(frame.center,right),cy=dot(frame.center,up),s=132*state.zoom/frame.radius;
   for(const v of vertices.values()){
    const x=260+(dot(v.p,right)-cx)*s,y=150-(dot(v.p,up)-cy)*s;
    v.xy=+x.toFixed(3)+' '+(+y.toFixed(3));
   }
   for(const f of faces)f.z=dot(f.center,toward);
   faces.sort((a,b)=>a.z-b.z||a.index-b.index);
   for(let i=0;i<faces.length;i++){
    const f=faces[i],p=f.corners,node=paths[i];
    node.setAttribute('d','M'+p[0].xy+' L'+p[1].xy+' L'+p[2].xy+' L'+p[3].xy+' Z');
    const color=dot(f.normal,toward)<0?f.back:f.front;
    if(node.getAttribute('fill')!==color){
     node.setAttribute('fill',color);
     node.setAttribute('stroke',color);
    }
   }
  };
 }
 const full=prepare(mesh);
 let paths,last;
 return state=>{
  if(state.material!=='shaded'){
   paths=last=null;
   return false;
  }
  if(!paths){
   if(layer.querySelector('[data-mesh]'))return false;
   paths=Array.from(layer.querySelectorAll('path'));
   if(paths.length!==mesh.faces.length){paths=null;return false}
  }
  const {azimuth,elevation}=state.camera;
  if(last&&last.azimuth===azimuth&&last.elevation===elevation&&last.zoom===state.zoom)return true;
  full(paths,state);
  last={azimuth,elevation,zoom:state.zoom};
  layer.setAttribute('data-material-mode',state.material);
  return true;
 };
}

// Bind the existing scene builder and lighting inside the portable factory.
// Leave the signed historical factory and all other controls byte-identical.
module.exports=function accelerate(program){
 function insert(anchor,code){
  if(!program.includes(anchor))throw Error('Missing orbit integration point '+anchor);
  program=program.replace(anchor,()=>code+'\n'+anchor);
 }
 insert('return draw;', 'draw.prepare=(layer,geometry)=>('+tubeOrbit+')(layer,build,geometry,__load("engine/src/geometry3d.js").camera,__load("engine/src/geometry3d.js").shade);');
 insert('exports.camera = camera;', 'exports.shade=(f,sign)=>tone(f.palette,0.5+0.82*Math.max(0,sign*dot(f.normal,light)));');
 insert('function paint(){','const update=render.prepare(root.querySelector("[data-original]"),initial.geometry);');
 insert('const xml=stable(render(', 'if(update(state))return;');
 return program;
};
