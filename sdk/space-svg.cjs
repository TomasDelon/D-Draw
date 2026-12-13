const {json,drawingNode:node,drawingAttrs:attrs,escape,cdata}=require('./svg-markup.cjs');
const {motionSVG}=require('./motion-svg.cjs');
// Self-contained projection shared by offline interaction and captured frames.
function project(model,camera){
 const {parts,extent,colors}=model,{az,el,zoom,h}=camera;
 const {sin,cos,PI}=Math;
 const f=v=>+v.toFixed(5);
 const scale=model.size*zoom/extent;
 const view=[cos(az)*cos(el),sin(az)*cos(el),sin(el)];
 const add=(a,b)=>a.map((v,i)=>v+b[i]),mul=(a,k)=>a.map(v=>v*k);
 const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
 const delta=([x,y,z])=>[scale*(y*cos(az)-x*sin(az)),scale*((x*cos(az)+y*sin(az))*sin(el)-z*cos(el))];
 const screen=v=>add([220,180],delta(v)).map(f);
 const nodes=[],dots=[];
 let normal,section;
 function emit(tag,attrs,text){
  nodes.push({tag,attrs:{...attrs,'data-link':String(nodes.length)},text});
 }
 const style=(p,color='primary',w=1.8)=>({stroke:colors[p.color||color],'stroke-width':w,'stroke-linejoin':'round','stroke-linecap':'round',fill:'none',...(p.dashed?{'stroke-dasharray':'5 4'}:{})});
 function path(pts,attrs,closed=false){
  emit(closed?'polygon':'polyline',{...attrs,points:pts.map(screen).join(' ')});
 }
 function vec(origin,end,p){
  const [x,y]=screen(end),[u,v]=screen(origin),len=Math.hypot(x-u,y-v);
  const k=Math.min(9,len*.38)/(len||1),dx=(x-u)*k,dy=(y-v)*k;
  const tip=s=>[f(x-dx+s*dy*.4),f(y-dy-s*dx*.4)];
  path([origin,end],style(p,'secondary',2.2));
  emit('polyline',{...style(p,'secondary',2),points:[tip(1),[x,y],tip(-1)].join(' ')});
 }
 for(const p of parts){
  if(p.visible===false)continue;
  const paint=style(p);
  switch(p.type){
   case 'sphere':{
    emit('circle',{...style(p,'muted',1.4),cx:220,cy:180,r:f(p.r*scale),fill:paint.stroke,'fill-opacity':p.fill?.13:.055});
    for(const axis of [0,1,2]){
     const ring=Array.from({length:64},(_,i)=>{
      const v=[p.r*cos(i*PI/32),p.r*sin(i*PI/32)];v.splice(axis,0,0);return v;
     });
     path(ring,{...style(p,'muted',1),opacity:.5,'stroke-dasharray':'4 4'},true);
    }
    break;
   }
   case 'plane':{
    const c=p.moving?mul(p.n,h):p.center;
    const square=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>add(c,mul(add(mul(p.u,x),mul(p.v,y)),extent*(p.moving?1.02:.78))));
    path(square,{...paint,fill:paint.stroke,'fill-opacity':p.fill?.24:.12,...(p.moving?{'data-plane':'true'}:{})},true);
    if(p.moving)normal=delta(p.n);
    break;
   }
   case 'cut':{
    const {n,u,v}=p.plane,center=mul(n,h),radius=Math.sqrt(Math.max(0,p.r*p.r-h*h));
    section={center,radius,offset:h,normal:n,area:PI*radius*radius};
    const ring=Array.from({length:96},(_,i)=>add(center,mul(add(mul(u,cos(i*PI/48)),mul(v,sin(i*PI/48))),radius)));
    path(ring,{...style(p,'secondary',3),fill:colors[p.color||'secondary'],'fill-opacity':p.fill?.28:.14},true);
    if(p.mark)path([center,ring[0]],style({},'tertiary',2.3));
    break;
   }
   case 'wire':{
    if(p.fill)path(p.base,{stroke:'none',fill:paint.stroke,'fill-opacity':.17},true);
    for(const edge of p.edges){
     const back=edge.normals.every(n=>dot(n,view)<-1e-8);
     path(edge.path,{...paint,'stroke-dasharray':back||p.dashed?'5 4':'none',opacity:back?.5:1});
    }
    break;
   }
   case 'mesh':for(const row of p.paths)path(row,{...paint,'stroke-width':1.1});break;
   case 'vector':vec(...p.path,p);break;
   case 'line':{
    const v=mul(p.direction,extent*1.03);
    path([add(p.origin,mul(v,-1)),add(p.origin,v)],style(p,'secondary',2.3));
    break;
   }
   case 'point':{
    const [cx,cy]=screen(p.at);
    dots.push([cx,cy]);
    emit('circle',{cx,cy,r:3.3,fill:colors[p.color||'ink']});
    if(p.label){
     const [dx,dy]=model.offsets[p.labelSide||p.autoSide||'above'];
     const half=Math.min(210,8*p.label.length+3);
     const x=Math.max(half,Math.min(440-half,cx+dx));
     emit('text',{x:f(x),y:f(cy+dy),fill:colors[p.color||'ink'],'text-anchor':'middle','dominant-baseline':'central','font-size':16,'font-style':'italic'},p.label);
    }
    break;
   }
   default:path(p.path,p.fill?{...paint,fill:paint.stroke,'fill-opacity':.15}:paint,p.type==='face');
  }
 }
 return {nodes,normal,section,dots};
}

function interact(model,initial,project,limit,zoomable){
 const root=document.currentScript.ownerSVGElement;
 const state={...initial};
 let drag,normal=project(model,state).normal;
 function render(){
  const frame=project(model,state);normal=frame.normal;
  const group=root.querySelector('g');
  const elements=frame.nodes.map(({tag,attrs,text})=>{
   const el=document.createElementNS(root.namespaceURI,tag);
   for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);
   if(text)el.textContent=text;
   return el;
  });
  group.replaceChildren(...elements);
 }
 const clamp=(n,l)=>Math.max(-l,Math.min(l,n));
 root.onpointerdown=e=>{
  if(drag||e.button!==0)return;
  root.focus();e.preventDefault();root.setPointerCapture(e.pointerId);
  drag={...state,id:e.pointerId,x:e.clientX,y:e.clientY,scale:root.getScreenCTM().a,axis:!e.shiftKey&&e.target.closest('[data-plane]')&&normal};
 };
 root.onlostpointercapture=()=>{drag=null};
 root.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const x=e.clientX-drag.x,y=e.clientY-drag.y;
  if(drag.axis){
   const [u,v]=drag.axis,d=u*u+v*v;
   const shift=d*limit*limit<400?-y*limit/126:(x*u+y*v)/d;
   state.h=clamp(drag.h+shift/drag.scale,limit);
  }else{state.az=drag.az+x/110;state.el=drag.el+y/105}
  render();
 };
 function zoom(factor){if(zoomable){state.zoom=Math.max(.5,Math.min(4,state.zoom*factor));render()}}
 root.addEventListener('wheel',e=>{if(zoomable){e.preventDefault();zoom(Math.exp(-e.deltaY*.001))}},{passive:false});
 root.onkeydown=e=>{
  const direction=['ArrowUp','ArrowRight'].includes(e.key)?1:-1;
  if(e.key==='Home')Object.assign(state,initial);
  else if(e.key==='+'||e.key==='=')return zoom(1.2);
  else if(e.key==='-')return zoom(1/1.2);
  else if(['ArrowLeft','ArrowRight'].includes(e.key))state.az+=direction*Math.PI/12;
  else if(['ArrowUp','ArrowDown'].includes(e.key)){
   if(limit&&!e.shiftKey)state.h=clamp(state.h+direction*.05*limit,limit);
   else state.el+=direction*Math.PI/12;
  }else return;
  e.preventDefault();render();
 };
}
function spaceRenderer(drawing,colors,zoom=true){
 const {spec,seconds}=drawing;
 const layers={sphere:0,plane:1,face:2,point:5,cut:4};
 const parts=spec.parts.slice().sort((a,b)=>(layers[a.type]??3)-(layers[b.type]??3));
 const section=parts.find(p=>p.type==='cut');
 const limit=section?.r||0;
 const initial={az:.29,el:.42,zoom:1,h:section?Math.max(-limit,Math.min(limit,section.plane.offset)):0};
 // Budget for the farthest plane corner over the entire orbit.
 const size=section?92:parts.some(p=>p.type==='plane'&&p.visible!==false||p.type==='line')?108:134;
 const model=JSON.parse(JSON.stringify({parts,extent:spec.extent,colors,size,offsets:{above:[0,-16],below:[0,16],left:[-17,0],right:[17,0]}},(_,v)=>typeof v==='number'?+v.toFixed(12):v));
 // Choose a side once, so labels follow the point continuously through rotations.
 const occupied=project(model,initial).dots;
 let i=0;
 for(const p of model.parts){
  if(p.type!=='point'||p.visible===false)continue;
  const [x,y]=occupied[i++];
  if(!p.label)continue;
  const offsets=model.offsets;
  let best=-Infinity,position;
  for(const [side,[dx,dy]] of Object.entries(offsets)){
   if(p.labelSide&&side!==p.labelSide)continue;
   const a=x+dx,b=y+dy;
   const clearance=Math.min(40,...occupied.filter(([u,v])=>x!==u||y!==v).map(([u,v])=>Math.hypot(u-a,v-b)));
   const overflow=Math.max(0,8*p.label.length+3-Math.min(a,440-a));
   const score=clearance-overflow+((x-220)*dx+(y-180)*dy)/200;
   if(score>best){best=score;position=[a,b];p.autoSide=side}
  }
  if(position)occupied.push(position);
 }
 function frame(t){
  if(!Number.isFinite(t)||t<0||t>1)throw RangeError('Use phase 0 to 1');
  const state={...initial};
  if(t>0&&t<1){
   if(section)state.h=limit*Math.cos(Math.acos(initial.h/limit)+2*Math.PI*t);
   else state.az+=2*Math.PI*t;
  }
  return project(model,state);
 }
 const title='Spatial construction',id='spatial-drawing';
 function render(format,phase=0){
  const live=format==='interactive-svg';
  const header='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 440 360" role="'+(live?'group" tabindex="0" style="touch-action:none;cursor:grab':'img')+'"><title>'+title+'</title><g>';
  const {nodes,section:values}=frame(phase);
  const observations={...spec.observations,...values};
  if(format==='animated-svg')return {id,title,observations,svg:motionSVG({moving:true,spec,seconds},{header,frame,node,attrs,escape,depth:true})};
  const body=nodes.map(n=>node(n).replace(/^<polygon /,n.attrs['data-plane']?'<polygon data-plane="true" ':'<polygon ')).join('');
  const script=live?'<script>'+cdata(';('+interact+')('+json(model)+','+json(initial)+','+project+','+limit+','+zoom+')')+'</script>':'';
  return {id,title,observations,svg:header+body+'</g>'+script+'</svg>'};
 }
 return {render,seconds,moving:true,sample:t=>render('static-svg',t)};
}
module.exports={spaceRenderer};
