// Reuse occupied tile slots to avoid clearing thousands of arrays per frame.
// SVG-only renderer for one shaded tube. Keep every quad, including back
// faces. A path can paint many subpaths of the same colour in one DOM write.
function tubeOrbit(layer,initial,build,camera,shade){
 const {mesh,frame}=build(initial.geometry);
 const {nu,nv}=mesh.sources[0].o;
 if(mesh.faces.length!==nu*nv||initial.zoom!==1)return ()=>false;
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
  index,slot:0,seen:null,left:0,right:0,top:0,bottom:0,normal:f.normal,corners:f.points.map(vertex),
  center:[0,1,2].map(i=>f.points.reduce((v,p)=>v+p[i],0)/4),
  front:color(shade(f,1)),back:color(shade(f,-1)),z:0
 }));
 const inks=[...colors.keys()];
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 // The camera fits a 264-unit sphere in a fixed 520 by 300 viewBox. Zoom
 // and pan operate on the outer SVG. Tiles only track painting conflicts.
 const stride=130,tiles=Array.from({length:stride*75},()=>[]);
 const counts=new Uint32Array(tiles.length);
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
 // A separating edge proves that the projected interiors are disjoint.
 // Use the rounded SVG vertices so shared edges use identical endpoints.
 function separates(p,q){
  for(let i=0;i<4;i++){
   const a=p[i],b=p[(i+1)&3],c=p[(i+2)&3],d=p[(i+3)&3];
   let x=b.y-a.y,y=a.x-b.x;
   const u=x*(c.x-a.x)+y*(c.y-a.y),v=x*(d.x-a.x)+y*(d.y-a.y);
   if(u*v<0||(!u&&!v))continue;
   if(u+v<0){x=-x;y=-y}
   if(x*(q[0].x-a.x)+y*(q[0].y-a.y)<=0&&x*(q[1].x-a.x)+y*(q[1].y-a.y)<=0&&
      x*(q[2].x-a.x)+y*(q[2].y-a.y)<=0&&x*(q[3].x-a.x)+y*(q[3].y-a.y)<=0)return true;
  }
  return false;
 }
 function update(view){
  const {right,up,toward}=camera(view);
  const cx=dot(frame.center,right),cy=dot(frame.center,up),s=132/frame.radius;
  for(const v of points){
   v.x=260+(dot(v.p,right)-cx)*s;v.y=150-(dot(v.p,up)-cy)*s;
   v.x=Math.round(v.x*1000);v.y=Math.round(v.y*1000);v.xy=v.x+' '+v.y;
  }
  for(const f of faces)f.z=dot(f.center,toward);
  faces.sort((a,b)=>a.z-b.z||a.index-b.index);
  counts.fill(0);
  for(const f of faces){
   const a=f.corners[0],b=f.corners[1],c=f.corners[2],d=f.corners[3];
   f.left=Math.min(a.x,b.x,c.x,d.x);f.right=Math.max(a.x,b.x,c.x,d.x);
   f.top=Math.min(a.y,b.y,c.y,d.y);f.bottom=Math.max(a.y,b.y,c.y,d.y);
   const left=f.left/4000|0,right=f.right/4000|0,top=(f.top/4000|0)*stride,bottom=(f.bottom/4000|0)*stride;
   let slot=0;
   for(let y=top;y<=bottom;y+=stride)for(let k=y+left;k<=y+right;k++){
    const tile=tiles[k];
    for(let i=counts[k]-1;i>=0;i--){
     const g=tile[i];
     if(g.slot<slot||g.seen===f||g.left>=f.right||g.right<=f.left||g.top>=f.bottom||g.bottom<=f.top)continue;
     g.seen=f;
     if(!separates(f.corners,g.corners)&&!separates(g.corners,f.corners))slot=g.slot+1;
    }
    tile[counts[k]++]=f;
   }
   f.slot=slot;f.seen=null;
   const id=dot(f.normal,toward)<0?f.back:f.front;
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
module.exports=function accelerate(program,renderer=tubeOrbit){
 function insert(anchor,code){
  if(!program.includes(anchor))throw Error('Missing orbit integration point '+anchor);
  program=program.replace(anchor,()=>code+'\n'+anchor);
 }
 insert('return draw;', 'draw.prepare=(layer,initial)=>('+renderer+')(layer,initial,build,__load("engine/src/geometry3d.js").camera,__load("engine/src/geometry3d.js").shade);');
 insert('exports.camera = camera;', 'exports.shade=(f,sign)=>tone(f.palette,0.5+0.82*Math.max(0,sign*dot(f.normal,light)));');
 insert('function paint(){','const update=render.prepare(root.querySelector("[data-original]"),initial);');
 insert('const xml=stable(render(', 'if(update(state))return;');
 return program;
};
