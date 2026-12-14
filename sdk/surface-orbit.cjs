// Retain one path per painted primitive. The depth sort still interleaves
// translucent faces, grid strokes and highlighted parameter lines exactly.
module.exports=function surfaceOrbit(layer,initial,build,camera,shade){
 const {mesh,frame}=build(initial.geometry);
 const mode=initial.material,vertices=new Map(),items=[];
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 function vertex(p){
  if(!vertices.has(p))vertices.set(p,{p,xy:''});
  return vertices.get(p);
 }
 function item(points,style,bias=0){
  const center=[0,1,2].map(i=>points.reduce((sum,p)=>sum+p[i],0)/points.length);
  items.push({center,index:items.length,points:points.map(vertex),style,bias,z:0});
 }
 const meshLine=layer.querySelector('[data-mesh]');
 const meshStyle=meshLine&&{stroke:meshLine.getAttribute('stroke'),
  'stroke-width':meshLine.getAttribute('stroke-width'),'stroke-opacity':meshLine.getAttribute('stroke-opacity')};
 for(const f of mesh.faces){
  const edges=mode==='shaded'?f.edges:f.alternateEdges;
  if(mode==='wireframe'&&!edges.length)continue;
  item(f.points,{edges,normal:f.normal,front:shade(f,1),back:shade(f,-1)});
 }
 for(const l of mesh.segments)item([l.a,l.b],l.attrs,l.bias);
 const slots=[],points=[...vertices.values()];
 let last;
 const alpha=mode==='translucent'?.24:1;
 const faceStyle={stroke:'none','stroke-width':mode==='translucent'?0:.42,'stroke-opacity':alpha,'fill-opacity':alpha};
 function draw(view){
  const {right,up,toward}=camera(view);
  const cx=dot(frame.center,right),cy=dot(frame.center,up),s=132*initial.zoom/frame.radius;
  for(const v of points){
   const x=260+(dot(v.p,right)-cx)*s,y=150-(dot(v.p,up)-cy)*s;
   v.xy=Math.round(x*1000)/1000+' '+Math.round(y*1000)/1000;
  }
  for(const f of items)f.z=dot(f.center,toward)+f.bias;
  items.sort((a,b)=>a.z-b.z||a.index-b.index);
  let index=0;
  function paint(d,style,fill){
   const slot=slots[index++];
   const node=slot.node;
   node.setAttribute('d',d);
   if(slot.style!==style){
    node.setAttribute('stroke',style.stroke);
    node.setAttribute('stroke-width',style['stroke-width']);
    node.setAttribute('stroke-opacity',style['stroke-opacity']??1);
    node.setAttribute('fill-opacity',style['fill-opacity']??1);
    if(!fill)node.setAttribute('fill','none');
    slot.style=style;
   }
   if(slot.fill!==fill&&fill){
    node.setAttribute('fill',fill);
    if(mode==='shaded')node.setAttribute('stroke',fill);
   }
   slot.fill=fill;
  }
  for(const {points:p,style} of items){
   if(!style.edges){paint('M'+p[0].xy+'L'+p[1].xy,style);continue}
   if(mode!=='wireframe'){
    const color=dot(style.normal,toward)<0?style.back:style.front;
    paint('M'+p[0].xy+'L'+p[1].xy+'L'+p[2].xy+'L'+p[3].xy+'Z',faceStyle,color);
   }
   for(const i of style.edges)paint('M'+p[i].xy+'L'+p[(i+1)%4].xy,meshStyle);
  }
 }
 function render(state){
  if(state.material!==mode){last=null;return false}
  const {azimuth,elevation}=state.camera;
  if(last&&last.azimuth===azimuth&&last.elevation===elevation)return true;
  if(!last){
   if(!slots.length){
    const count=items.reduce((n,f)=>n+(f.style.edges?f.style.edges.length+Number(mode!=='wireframe'):1),0);
    for(let i=0;i<count;i++)slots.push({node:document.createElementNS(layer.namespaceURI,'path')});
   }
   layer.replaceChildren(...slots.map(s=>s.node));
  }
  draw(state.camera);
  layer.setAttribute('data-material-mode',mode);
  last={azimuth,elevation};
  return true;
 }
 render(initial);
 return render;
};
