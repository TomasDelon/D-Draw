// Serialized with a trusted gallery factory. Only validated scene parameters
// and the TeX glyphs belonging to this figure travel with the SVG.
function orbit(factory,stable,math,item,initial,theme,allowZoom){
 const root=document.currentScript.ownerSVGElement;
 const render=factory?.(tex=>math[tex]);
 const keys=Object.keys(item.params||{});
 const spatial=!!initial.camera,linked=keys.length>0;
 const clone=()=>JSON.parse(JSON.stringify(initial));
 const clamp=(v,l,h)=>Math.max(l,Math.min(v,h));
 let state=clone(),drag,frame;
 const viewport=root.viewBox.baseVal;
 const {width:w,height:h}=viewport;
 let x=0,y=0;
 function paint(){
  frame=0;
  if(!render){
   const u=w/state.zoom,v=h/state.zoom;
   root.setAttribute('viewBox',[x+(w-u)/2,y+(h-v)/2,u,v].join(' '));
   return;
  }
  const xml=stable(render(item.id,{...state,moving:!!drag},theme));
  const scene=new DOMParser().parseFromString(xml,'image/svg+xml').documentElement;
  if(scene.localName!=='svg')throw Error('Invalid original scene');
  const layer=root.querySelector('[data-original]');
  layer.replaceChildren(...Array.from(scene.children,n=>document.importNode(n,true)));
  if(spatial)layer.setAttribute('data-material-mode',state.material);
 }
 function schedule(){
  if(!frame)frame=requestAnimationFrame(paint);
 }
 function parameter(index,value){
  const k=keys[index],p=item.params[k];
  state.params[k]=clamp(value,p.min,p.max);
 }
 root.onpointerdown=event=>{
  if(drag||event.button!==0)return;
  event.preventDefault();root.focus();root.setPointerCapture(event.pointerId);
  drag={id:event.pointerId,x:event.clientX,y:event.clientY,state:JSON.parse(JSON.stringify(state)),left:x,top:y};
 };
 root.onpointermove=event=>{
  if(!drag||drag.id!==event.pointerId)return;
  const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
  if(spatial){
   state.camera.azimuth=drag.state.camera.azimuth-dx/110;
   state.camera.elevation=drag.state.camera.elevation+dy/105;
  }else if(linked){
   keys.forEach((key,i)=>{
    const p=item.params[key];
    parameter(i,drag.state.params[key]+(i?-dy:dx)*(p.max-p.min)/root.getBoundingClientRect().width);
   });
  }else{
   const scale=root.getScreenCTM().a;
   x=drag.left-dx/scale;y=drag.top-dy/scale;
  }
  schedule();
 };
 root.onlostpointercapture=()=>{drag=null;schedule()};
 function zoom(factor){
  if(allowZoom&&!linked){state.zoom=clamp(state.zoom*factor,.6,3);schedule()}
 }
 root.addEventListener('wheel',event=>{
  if(!allowZoom||linked)return;
  event.preventDefault();zoom(Math.exp(-event.deltaY*.001));
 },{passive:false});
 root.onkeydown=event=>{
  const {key}=event;
  const sign=key==='ArrowLeft'||key==='ArrowDown'?-1:1;
  const vertical=key==='ArrowDown'||key==='ArrowUp';
  if(key==='Home'){state=clone();x=y=0}
  else if(key==='+'||key==='=')zoom(1.2);
  else if(key==='-')zoom(1/1.2);
  else if(spatial&&key.toLowerCase()==='m'){
   const materials=['translucent','wireframe','shaded'];
   state.material=materials[(materials.indexOf(state.material)+1)%3];
  }else if(key.startsWith('Arrow')){
   if(spatial)state.camera[vertical?'elevation':'azimuth']+=(vertical?sign:-sign)*Math.PI/12;
   else if(linked){
    const i=vertical&&keys.length>1?1:0,k=keys[i];
    parameter(i,state.params[k]+sign*item.params[k].step);
   }else if(vertical)y-=sign*10;else x+=sign*10;
  }else return;
  event.preventDefault();schedule();
 };
}
module.exports=function interactive(svg,library,item,state,theme,zoom,stable,previous){
 const spatial=item.type==='spatial',linked=Object.keys(item.params||{}).length>0;
 const surface=!previous&&['sphere-slice','torus-slice','helicoid'].includes(item.id);
 let factory=spatial||linked?library[item.type]:null;
 if(surface){
  // Adapt the frozen preset factory without changing previously signed scenes.
  const call='items.find(i=>i.id===id)';
  if(!String(factory).includes(call))throw Error('Missing linked scene lookup');
  factory=String(factory).replace(call,'('+withCamera+')('+call+',state.camera)');
  state={...state,camera:{azimuth:.65,elevation:.45}};
 }
 const math=Object.fromEntries((factory?item.labels:[]).map(tex=>[tex,library.math[tex]]));
 const args=[math,{id:item.id,params:item.params,surface:surface||undefined},state,theme,zoom].map(v=>JSON.stringify(v)).join(',');
 const program=';('+(surface?linkedOrbit:orbit)+')('+factory+','+stable+','+args+')';
 const hint=surface?'Drag the surface to orbit or drag the section to change the parameter.':spatial?'Drag to orbit. Press M to change material.':linked?'Drag horizontally to change the parameter. Use arrows for fine adjustments.':'Drag to pan.';
 return svg.replace('<svg ','<svg tabindex="0" style="touch-action:none;cursor:grab;user-select:none" ')
  .replace(/^(<svg [^>]+><rect [^>]+>)/,s=>s+'<desc>'+hint+' Home resets the view.</desc><g data-original="">')
  .slice(0,-6)+'</g><script><![CDATA['+program.replaceAll(']]>',']]]]><![CDATA[>')+']]></script></svg>';
};

function withCamera(item,camera){
 return {...item,panels:item.panels.map(panel=>({...panel,objects:panel.objects.map(o=>
  o.type==='isosurface'||o.type==='parametricSurface'?{...o,yaw:camera.azimuth,pitch:camera.elevation}:o)}))};
}

// A surface and its linked planar section share parameters, but only the
// spatial pane has a camera. Determine the pane in drawing coordinates.
function linkedOrbit(factory,stable,math,item,initial,theme){
 const root=document.currentScript.ownerSVGElement,layer=root.querySelector('[data-original]');
 const render=factory(tex=>math[tex]),keys=Object.keys(item.params);
 let state=initial,drag,frame;
 function schedule(){
  if(frame)return;
  frame=requestAnimationFrame(()=>{
   frame=0;
   const xml=stable(render(item.id,state,theme));
   const scene=new DOMParser().parseFromString(xml,'image/svg+xml').documentElement;
   layer.replaceChildren(...Array.from(scene.children,n=>document.importNode(n,true)));
  });
 }
 function set(i,value){
  const key=keys[i],p=item.params[key];
  state={...state,params:{...state.params,[key]:Math.max(p.min,Math.min(p.max,value))}};
 }
 root.onpointerdown=e=>{
  if(drag||e.button!==0)return;
  e.preventDefault();root.focus();root.setPointerCapture(e.pointerId);
  const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(root.getScreenCTM().inverse());
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,state,orbit:e.shiftKey||p.x<320};
 };
 root.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(drag.orbit){
   const {azimuth,elevation}=drag.state.camera;
   state={...state,camera:{azimuth:azimuth-dx/110,elevation:elevation+dy/105}};
  }else keys.forEach((key,i)=>{
   const p=item.params[key];
   set(i,drag.state.params[key]+(i?-dy:dx)*(p.max-p.min)/(640*root.getScreenCTM().a));
  });
  schedule();
 };
 root.onlostpointercapture=()=>{drag=null};
 root.onkeydown=e=>{
  if(e.key==='Home')state=initial;
  else if(e.key.startsWith('Arrow')){
   const i=keys.length>1&&['ArrowUp','ArrowDown'].includes(e.key)?1:0,key=keys[i];
   set(i,state.params[key]+(['ArrowUp','ArrowRight'].includes(e.key)?1:-1)*item.params[key].step);
  }else return;
  e.preventDefault();schedule();
 };
}
