const {json,drawingNode:node,drawingAttrs:attrs,escape,cdata}=require('./svg-markup.cjs');
const {labelGlyphs,labelLayout}=require('./smart-labels.cjs');
const {motionSVG}=require('./motion-svg.cjs');
// Self-contained projection shared by offline interaction and captured frames.
function project(model,camera,placeLabels){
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
 // BEGIN space symbols
 const anchors=Object.create(null);
 // END space symbols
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
  // BEGIN space symbols
  const start=nodes.length;
  // END space symbols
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
    emit('circle',{cx,cy,r:p.adjustable?6:3.3,fill:colors[p.color||'ink'],...(p.adjustable?{'data-adjust':'true'}:{})});
    if(p.label&&!p.symbol){
     const [dx,dy]=model.offsets[p.labelSide||p.autoSide||'above'];
     const half=Math.min(210,8*p.label.length+3);
     const x=Math.max(half,Math.min(440-half,cx+dx));
     emit('text',{x:f(x),y:f(cy+dy),fill:colors[p.color||'ink'],'text-anchor':'middle','dominant-baseline':'central','font-size':16,'font-style':'italic'},p.label);
    }
    break;
   }
   default:path(p.path,p.fill?{...paint,fill:paint.stroke,'fill-opacity':.15}:paint,p.type==='face');
  }
  // BEGIN space symbols
  const gatePosition=p.gate&&p.gate.t+(h-model.startOffset)*p.gate.slope;
  if(p.symbol&&nodes.length>start&&!(gatePosition< -1e-10||gatePosition>1+1e-10)){
   const attrs=nodes[start].attrs;
   if(p.type==='point')anchors[p.symbol.id]=[attrs.cx,attrs.cy];
   else{
    const path=attrs.points.split(' ').map(pair=>pair.split(',').map(Number));
    anchors[p.symbol.id]=p.type==='cut'||p.type==='face'?path[0]:path[0].map((x,i)=>(x+path[1][i])/2);
   }
  }
  // END space symbols
 }
 // BEGIN space symbols
 if(placeLabels)return placeLabels(model,{nodes,normal,section,dots},anchors);
 // END space symbols
 return {nodes,normal,section,dots};
}

// Remove the opt-in code from historical embedded programs.
const legacyProject=project.toString().replace(',placeLabels','')
 .replace(/^ +\/\/ BEGIN space symbols[\s\S]*? +\/\/ END space symbols\n/gm,'')
 .replace('if(p.label&&!p.symbol)', 'if(p.label)');

function placeSpaceLabels(model,frame,anchors){
 if(!model.symbolOffsets){
  const marks=[];
  for(const {tag,attrs} of frame.nodes){
   if(tag==='circle')marks.push({circle:[attrs.cx,attrs.cy,attrs.r],dot:!attrs.stroke});
   if(tag==='polygon'||tag==='polyline'){
    const points=attrs.points.split(' ').map(pair=>pair.split(',').map(Number));
    for(let i=1;i<points.length;i++)marks.push({segment:[points[i-1],points[i]]});
    if(tag==='polygon')marks.push({segment:[points.at(-1),points[0]]});
   }
  }
  return {...frame,labelGeometry:{anchors,marks}};
 }
 for(const p of model.parts){
  const label=p.symbol,anchor=label&&anchors[label.id];
  if(!anchor)continue;
  const [dx,dy]=model.symbolOffsets[label.id],w=label.width/2+2,h=label.height/2+2;
  const x=Math.max(4+w,Math.min(436-w,anchor[0]+dx)),y=Math.max(4+h,Math.min(356-h,anchor[1]+dy));
  const color=model.colors[p.color||'ink'];
  label.glyphs.forEach((glyph,i)=>{
   const a=x+glyph.x,b=y+glyph.y,key='symbol-'+label.id+'-'+i;
   const common={'data-link':key};
   if(glyph.rule){
    frame.nodes.push({tag:'line',attrs:{...common,x1:a-glyph.width/2,x2:a+glyph.width/2,y1:b,y2:b,stroke:color,'stroke-width':1}});
   }else frame.nodes.push({tag:'text',text:glyph.text,attrs:{...common,x:a,y:b,fill:color,'text-anchor':'middle','dominant-baseline':'central','font-size':glyph.size,'font-style':'italic','font-family':'Georgia, serif','data-label-id':key}});
  });
 }
 return frame;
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
  drag={...state,id:e.pointerId,x:e.clientX,y:e.clientY,scale:root.getScreenCTM().a,axis:!e.shiftKey&&e.target.closest('[data-plane], [data-adjust]')&&normal};
 };
 root.onlostpointercapture=()=>{drag=null};
 root.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const x=e.clientX-drag.x,y=e.clientY-drag.y;
  if(drag.axis){
   const [u,v]=drag.axis,d=u*u+v*v;
   const shift=d*limit*limit<400?-y*limit/126:(x*u+y*v)/d;
   state.h=clamp(drag.h+shift/drag.scale,limit);
  }else{state.az=drag.az-x/110;state.el=drag.el+y/105}
  render();
 };
 function zoom(factor){if(zoomable){state.zoom=Math.max(.5,Math.min(4,state.zoom*factor));render()}}
 root.addEventListener('wheel',e=>{if(zoomable){e.preventDefault();zoom(Math.exp(-e.deltaY*.001))}},{passive:false});
 root.onkeydown=e=>{
  const direction=['ArrowUp','ArrowRight'].includes(e.key)?1:-1;
  if(e.key==='Home')Object.assign(state,initial);
  else if(e.key==='+'||e.key==='=')return zoom(1.2);
  else if(e.key==='-')return zoom(1/1.2);
  else if(['ArrowLeft','ArrowRight'].includes(e.key))state.az-=direction*Math.PI/12;
  else if(['ArrowUp','ArrowDown'].includes(e.key)){
   if(limit&&!e.shiftKey)state.h=clamp(state.h+direction*.05*limit,limit);
   else state.el+=direction*Math.PI/12;
  }else return;
  e.preventDefault();render();
 };
}
// Keep the projection shared by previous exports byte-for-byte identical.
// New sections and dependencies adapt the geometry before projection.
function spatialProjection(model,state,project){
 state={...state,h:state.h+model.offsetCenter};
 const shift=state.h-model.startOffset;
 const move=(at,slope)=>at.map((v,i)=>v+shift*slope[i]);
 const points={...model.points},colors={...model.colors},paintOverrides=new Map();
 let square;
 const dynamicPoints={...points};
 if(model.adjust){
  const {target,direction}=model.adjust;dynamicPoints[target]=move(points[target],direction);points[target]=dynamicPoints[target];
  for(const p of model.parts){
   if(p.dynamicFoot){
    const [a,b]=p.dynamicFoot.line.map(n=>dynamicPoints[n]),q=dynamicPoints[p.dynamicFoot.point];
    const v=b.map((x,i)=>x-a[i]),den=v.reduce((sum,x)=>sum+x*x,0),t=v.reduce((sum,x,i)=>sum+x*(q[i]-a[i]),0)/den;
    dynamicPoints[p.pointName]=a.map((x,i)=>x+t*v[i]);points[p.pointName]=dynamicPoints[p.pointName];
   }else if(p.dynamicMid){
    const [a,b]=p.dynamicMid.map(n=>dynamicPoints[n]);dynamicPoints[p.pointName]=a.map((x,i)=>(x+b[i])/2);points[p.pointName]=dynamicPoints[p.pointName];
   }
  }
 }
 const parts=model.parts.flatMap((p,i)=>{
  if(p.adjustable||p.dynamicFoot||p.dynamicMid)return {...p,at:dynamicPoints[p.pointName]};
  if(p.dynamicPath){
   const path=p.dynamicPath.map(n=>dynamicPoints[n]);
   if(p.type==='line'){const v=path[1].map((x,i)=>x-path[0][i]),len=Math.hypot(...v),direction=v.map(x=>x/len),t=direction.reduce((s,x,i)=>s+x*path[0][i],0);return {...p,direction,origin:path[0].map((x,i)=>x-t*direction[i])}}
   return {...p,path};
  }
  if(p.gate){
   const paint='segmentGate'+i,t=p.gate.t+shift*p.gate.slope;
   paintOverrides.set(paint,{opacity:Number(t>=-1e-10&&t<=1+1e-10),stroke:colors[p.color||'primary']});
   colors[paint]=paint;
   p={...p,color:paint};
  }
  if(p.slope){
   const at=move(p.at,p.slope);
   points[p.pointName]=at;
   return {...p,at};
  }
  if(p.pathSlopes)return {...p,path:p.path.map((v,i)=>move(v,p.pathSlopes[i]))};
  if(p.square){
   const {n}=p.plane,{h}=state,{half,height}=p.square;
   const center=n.map(v=>v*h);
   const u=height?half*Math.max(0,1-center[2]/height):half;
   const vertices=[[-u,-u],[u,-u],[u,u],[-u,u]].map(([x,y])=>[x,y,center[2]]);
   square={center,offset:h,normal:n,vertices,area:4*u*u};
   return {...p,type:'face',path:vertices,color:p.color||'secondary'};
  }
  if(p.depth&&p.visible!==false){
   const {cos,sin,acos,atan2,PI}=Math,{az,el,h}=state,{n,u,v}=p.plane;
   const eye=[cos(az)*cos(el),sin(az)*cos(el),sin(el)];
   const dot=(a,b)=>a.reduce((sum,x,j)=>sum+x*b[j],0);
   const r=Math.sqrt(Math.max(0,p.r*p.r-h*h)),a=dot(u,eye),b=dot(v,eye);
   const theta=atan2(b,a),amplitude=r*Math.hypot(a,b),centerDepth=h*dot(n,eye);
   const split=amplitude<1e-10?(centerDepth>=0?PI:0):acos(Math.max(-1,Math.min(1,-centerDepth/amplitude)));
   const accent=colors[p.color||'secondary'];
   colors.sectionFill='sectionFill';
   paintOverrides.set('sectionFill',{fill:accent,stroke:'none'});
   const arc=(start,end,hidden)=>{
    const color=hidden?'sectionBack':'sectionFront';
    colors[color]=color;
    const visible=r>0&&end-start>1e-10;
    paintOverrides.set(color,{stroke:accent,opacity:visible?(hidden?.65:1):0});
    const path=Array.from({length:49},(_,j)=>{
     const t=start+(end-start)*j/48;
     return n.map((x,k)=>x*h+r*(u[k]*cos(t)+v[k]*sin(t)));
    });
    return {type:'curve',path,color,dashed:hidden||p.dashed};
   };
   return [{...p,color:'sectionFill'},arc(theta+split,theta+2*PI-split,true),arc(theta-split,theta+split,false)];
  }
  return p;
 });
 const frame=project({...model,parts,colors},state);
 if(model.adjust){const {direction}=model.adjust,{az,el,zoom}=state,scale=model.size*zoom/model.extent;frame.normal=[scale*(direction[1]*Math.cos(az)-direction[0]*Math.sin(az)),scale*((direction[0]*Math.cos(az)+direction[1]*Math.sin(az))*Math.sin(el)-direction[2]*Math.cos(el))]}
 for(const {attrs} of frame.nodes){
  const paint=paintOverrides.get(attrs.stroke);
  if(paint)Object.assign(attrs,paint);
 }
 if(square)frame.section=square;
 else if(!frame.section&&model.section){
  const {n,r}=model.section,{h}=state;
  const radius=Math.sqrt(Math.max(0,r*r-h*h));
  frame.section={center:n.map(v=>v*h),radius,offset:h,normal:n,area:Math.PI*radius*radius};
 }
 if(model.slide)frame.section={offset:state.h,normal:model.slide};
 return {...frame,points};
}

// Capture the rendered state for standalone SVG consumers.
function interactSpatial(model,initial,project,limit,zoomable,move,interact){
 const root=document.currentScript.ownerSVGElement;
 let observations;
 interact(model,initial,(m,state)=>{
  const frame=move(m,state,project);
  const plane=frame.nodes.find(n=>n.attrs['data-plane']);
  if(plane)frame.nodes.push({
   tag:'polygon',
   attrs:{points:plane.attrs.points,'data-plane':'true','data-plane-hit':'true',fill:'none',stroke:'transparent','stroke-width':12,'pointer-events':'stroke'}
  });
  observations={points:frame.points,...frame.section};
  return frame;
 },limit,zoomable);
 root.mathDiagram={snapshot:()=>({observations:JSON.parse(JSON.stringify(observations))})};
}

function spaceRenderer(drawing,colors,zoom=true){
 const {spec,seconds}=drawing;
 const layers={sphere:0,plane:1,face:2,point:5,cut:4};
 const parts=spec.parts.slice().sort((a,b)=>(layers[a.type]??3)-(layers[b.type]??3)||(Number(!!a.adjustable)-Number(!!b.adjustable)));
 const section=parts.find(p=>p.type==='cut');
 const controller=section||spec.slide||(spec.adjust?{bounds:spec.adjust.bounds,plane:{offset:0}}:null);
 const [lo,hi]=controller?.bounds||[-(section?.r||0),section?.r||0];
 const limit=(hi-lo)/2,offsetCenter=(lo+hi)/2;
 const initial={az:.29,el:.42,zoom:1,h:controller?Math.max(lo,Math.min(hi,controller.plane.offset))-offsetCenter:0,...spec.view};
 // Budget for the farthest plane corner over the entire orbit.
 const size=controller?92:parts.some(p=>p.type==='plane'&&p.visible!==false||p.type==='line')?108:134;
 const model=JSON.parse(JSON.stringify({parts,extent:spec.extent,colors,size,offsets:{above:[0,-16],below:[0,16],left:[-17,0],right:[17,0]}},(_,v)=>typeof v==='number'?+v.toFixed(12):v));
 // Choose a side once, so labels follow the point continuously through rotations.
 const extended=parts.some(p=>p.slope||p.gate)||!!(spec.view||spec.slide||spec.adjust||section?.square||section?.bounds||section?.depth);
 if(extended){
  model.startOffset=controller?.plane.offset||0;
  model.offsetCenter=offsetCenter;
  model.points=spec.observations.points;
  if(section)model.section={n:section.plane.n,r:section.r};
  if(spec.slide)model.slide=spec.slide.plane.n;
  if(spec.adjust)model.adjust=spec.adjust;
 }
 const smart=parts.some(p=>p.symbol);
 const projector=smart?((m,state)=>project(m,state,placeSpaceLabels)):project;
 const capture=extended?(state=>spatialProjection(model,state,projector)):(state=>projector(model,state));
 if(smart){
  const frames=[];
  for(let i=0;i<48;i++)frames.push(capture({...initial,az:initial.az+2*Math.PI*i/48}).labelGeometry);
  if(controller)for(let i=0;i<=24;i++)frames.push(capture({...initial,h:limit*(i/12-1)}).labelGeometry);
  const labels=model.parts.filter(p=>p.symbol).map(p=>Object.assign(p.symbol,labelGlyphs(p.symbol.text)));
  model.symbolOffsets=labelLayout(labels,frames,[4,4,436,356]);
 }
 const occupied=capture(initial).dots;
 let i=0;
 for(const p of model.parts){
  if(p.type!=='point'||p.visible===false)continue;
  const [x,y]=occupied[i++];
  if(!p.label||p.symbol)continue;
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
   if(controller)state.h=limit*Math.cos(Math.acos(initial.h/limit)+2*Math.PI*t);
   else state.az+=2*Math.PI*t;
  }
  return capture(state);
 }
 const title='Spatial construction',id='spatial-drawing';
 function render(format,phase=0){
  const live=format==='interactive-svg';
  const header='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 440 360" role="'+(live?'group" tabindex="0" style="touch-action:none;cursor:grab':'img')+'"><title>'+title+'</title><g>';
  const {nodes,section:values,points}=frame(phase);
  const observations={...spec.observations,...values,...(points?{points}:{})};
  if(format==='animated-svg')return {id,title,observations,svg:motionSVG({moving:true,spec,seconds},{header,frame,node,attrs,escape,depth:true})};
  const plane=live&&extended&&nodes.find(n=>n.attrs['data-plane']);
  const hit=plane?'<polygon data-plane="true" data-plane-hit="true" fill="none" stroke="transparent" stroke-width="12" pointer-events="stroke" points="'+plane.attrs.points+'"/>':'';
  const body=nodes.map(n=>{
   const markup=node(n);
   const id=n.attrs['data-label-id'];
   if(n.attrs['data-adjust'])return markup.replace('<circle ','<circle data-adjust="true" ');
   if(id)return markup.replace('<text ','<text data-label-id="'+escape(id)+'" ');
   return markup.replace(/^<polygon /,n.attrs['data-plane']?'<polygon data-plane="true" ':'<polygon ');
  }).join('');
  let script='';
  if(live){
   const program=smart?'((project,place)=>(model,state)=>project(model,state,place))('+project+','+placeSpaceLabels+')':legacyProject;
   const args=json(model)+','+json(initial)+','+program+','+limit+','+zoom;
   let setup=extended?'('+interactSpatial+')('+args+','+spatialProjection+','+interact+')':'('+interact+')('+args+')';
   // Keep the original program bytes for revisions without adjustable points.
   if(!spec.adjust)setup=setup
    .replace("r:p.adjustable?6:3.3,fill:colors[p.color||'ink'],...(p.adjustable?{'data-adjust':'true'}:{})","r:3.3,fill:colors[p.color||'ink']")
    .replace('[data-plane], [data-adjust]','[data-plane]')
    .replace(/ const dynamicPoints=[\s\S]*?(?= const parts=model.parts.flatMap)/,'')
    .replace(/  if\(p.adjustable\|\|[\s\S]*?(?=  if\(p.gate\))/,'')
    .replace(/ if\(model.adjust\)\{const \{direction\}=model.adjust,.*\n/,'');
   script='<script>'+cdata(';'+setup)+'</script>';
  }
  return {id,title,observations,svg:header+body+hit+'</g>'+script+'</svg>'};
 }
 return {render,seconds,moving:true,sample:t=>render('static-svg',t)};
}
module.exports={spaceRenderer};
