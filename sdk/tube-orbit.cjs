// SVG-only renderer for one shaded tube. Keep every quad, including back
// faces. A path can paint many subpaths of the same colour in one DOM write.
function tubeOrbit(layer,initial,build,camera,shade){
 const {mesh,frame}=build(initial.geometry);
 const {nu,nv}=mesh.sources[0].o;
 if(mesh.faces.length!==nu*nv||initial.zoom!==1)return ()=>false;
 const start=mesh.faces[0].points[0],end=mesh.faces[(nu-1)*nv].points[1];
 const closed=Math.hypot(...start.map((v,i)=>end[i]-v))<=frame.radius*1e-9;
 const vertices=new Map(),colors=new Map();
 function vertex(p){
  if(!vertices.has(p))vertices.set(p,{p,x:0,y:0,xy:''});
  return vertices.get(p);
 }
 function color(hex){
  if(!colors.has(hex))colors.set(hex,colors.size);
  return colors.get(hex);
 }
 const faces=mesh.faces.map((f,index)=>({
  index,ring:Math.floor(index/nv),normal:f.normal,corners:f.points.map(vertex),
  center:[0,1,2].map(i=>f.points.reduce((v,p)=>v+p[i],0)/4),
  front:color(shade(f,1)),back:color(shade(f,-1)),z:0
 }));
 const inks=[...colors.keys()];
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 // The camera fits a 264-unit sphere in a fixed 520 by 300 viewBox. Zoom
 // and pan operate on the outer SVG. Tiles only track painting conflicts.
 const stride=130,depth=new Uint16Array(stride*75),ring=new Uint16Array(depth.length);
 const layers=[],points=[...vertices.values()];
 const template=layer.querySelector('path').cloneNode(false);
 const weight=parseFloat(getComputedStyle(layer.querySelector('path')).strokeWidth);
 template.setAttribute('stroke-width',1000*weight);
 function group(){
  const node=document.createElementNS(layer.namespaceURI,'g');
  node.setAttribute('transform','scale(.001)');
  layer.append(node);
  return {node,paths:[],data:[],used:[]};
 }
 function paint(g){
  for(const id of g.used){
   if(!g.data[id])g.paths[id].removeAttribute('d');
  }
  g.used.length=0;
  for(let id=0;id<g.data.length;id++){
   if(!g.data[id])continue;
   let path=g.paths[id];
   if(!path){
    path=g.paths[id]=template.cloneNode(false);
    path.setAttribute('fill',inks[id]);path.setAttribute('stroke',inks[id]);
    let next=id+1;
    while(next<g.paths.length&&!g.paths[next])next++;
    g.node.insertBefore(path,g.paths[next]||null);
   }
   path.setAttribute('d',g.data[id]);
   g.used.push(id);g.data[id]='';
  }
 }
 function update(view){
  const {right,up,toward}=camera(view);
  const cx=dot(frame.center,right),cy=dot(frame.center,up),s=132/frame.radius;
  for(const v of points){
   v.x=260+(dot(v.p,right)-cx)*s;v.y=150-(dot(v.p,up)-cy)*s;
   v.xy=Math.round(v.x*1000)+' '+Math.round(v.y*1000);
  }
  for(const f of faces)f.z=dot(f.center,toward);
  faces.sort((a,b)=>a.z-b.z||a.index-b.index);
  depth.fill(0);
  for(const f of faces){
   const a=f.corners[0],b=f.corners[1],c=f.corners[2],d=f.corners[3];
   const left=(Math.min(a.x,b.x,c.x,d.x)-.3)>>2,right=(Math.max(a.x,b.x,c.x,d.x)+.3)>>2;
   const top=((Math.min(a.y,b.y,c.y,d.y)-.3)>>2)*stride,bottom=((Math.max(a.y,b.y,c.y,d.y)+.3)>>2)*stride;
   // Neighbouring rings share a local surface. At a crossing, put the
   // nearer strand in a fresh layer over every tile the face touches.
   let rank=1;
   for(let y=top;y<=bottom;y+=stride)for(let k=y+left;k<=y+right;k++){
    const gap=Math.abs(f.ring-ring[k]);
    rank=Math.max(rank,depth[k]+(gap>8&&(!closed||nu-gap>8)?1:0));
   }
   for(let y=top;y<=bottom;y+=stride)for(let k=y+left;k<=y+right;k++){
    if(depth[k]!==rank){depth[k]=rank;ring[k]=f.ring}
   }
   // The transported tube's normals point inward. Paint its far side first.
   const near=dot(f.normal,toward)<0,id=near?f.back:f.front;
   const slot=(rank-1)*2+Number(near);
   while(layers.length<=slot)layers.push(group());
   const data=layers[slot].data;
   data[id]=(data[id]||'')+'M'+a.xy+'L'+b.xy+'L'+c.xy+'L'+d.xy+'Z';
  }
  for(const g of layers)paint(g);
 }
 let last;
 function render(state){
  if(state.material!=='shaded'){last=null;layers.length=0;return false}
  const {azimuth,elevation}=state.camera;
  if(last&&last.azimuth===azimuth&&last.elevation===elevation)return true;
  if(!last)layer.replaceChildren();
  update(state.camera);
  last={azimuth,elevation};
  layer.setAttribute('data-material-mode',state.material);
  return true;
 }
 render(initial);
 return render;
}
// Bind the existing scene builder and lighting inside the portable factory.
// Leave the signed historical factory and all other controls byte-identical.
module.exports=function accelerate(program){
 function insert(anchor,code){
  if(!program.includes(anchor))throw Error('Missing orbit integration point '+anchor);
  program=program.replace(anchor,()=>code+'\n'+anchor);
 }
 insert('return draw;', 'draw.prepare=(layer,initial)=>('+tubeOrbit+')(layer,initial,build,__load("engine/src/geometry3d.js").camera,__load("engine/src/geometry3d.js").shade);');
 insert('exports.camera = camera;', 'exports.shade=(f,sign)=>tone(f.palette,0.5+0.82*Math.max(0,sign*dot(f.normal,light)));');
 insert('function paint(){','const update=render.prepare(root.querySelector("[data-original]"),initial);');
 insert('const xml=stable(render(', 'if(update(state))return;');
 return program;
};
