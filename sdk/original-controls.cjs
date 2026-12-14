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
   state.camera.azimuth=drag.state.camera.azimuth+dx/110;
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
   if(spatial)state.camera[vertical?'elevation':'azimuth']+=sign*Math.PI/12;
   else if(linked){
    const i=vertical&&keys.length>1?1:0,k=keys[i];
    parameter(i,state.params[k]+sign*item.params[k].step);
   }else if(vertical)y-=sign*10;else x+=sign*10;
  }else return;
  event.preventDefault();schedule();
 };
}
module.exports=function interactive(svg,library,item,state,theme,zoom,stable){
 const spatial=item.type==='spatial',linked=Object.keys(item.params||{}).length>0;
 const factory=spatial||linked?library[item.type]:null;
 const math=Object.fromEntries((factory?item.labels:[]).map(tex=>[tex,library.math[tex]]));
 const args=[math,{id:item.id,params:item.params},state,theme,zoom].map(v=>JSON.stringify(v)).join(',');
 const program=';('+orbit+')('+factory+','+stable+','+args+')';
 const hint=spatial?'Drag to orbit. Press M to change material.':linked?'Drag horizontally to change the parameter. Use arrows for fine adjustments.':'Drag to pan.';
 return svg.replace('<svg ','<svg tabindex="0" style="touch-action:none;cursor:grab;user-select:none" ')
  .replace(/^(<svg [^>]+><rect [^>]+>)/,s=>s+'<desc>'+hint+' Home resets the view.</desc><g data-original="">')
  .slice(0,-6)+'</g><script><![CDATA['+program.replaceAll(']]>',']]]]><![CDATA[>')+']]></script></svg>';
};
