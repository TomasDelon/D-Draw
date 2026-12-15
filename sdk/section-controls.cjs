// Only validated numerical state and compiler-owned code enter this document.
function install({spec,theme,initial,allowZoom},sectionView,spatial,stable,solve){
 const root=document.currentScript.ownerSVGElement;
 const view=sectionView(spec,theme,spatial(),stable);
 const state={...initial};
 const desc=root.querySelector('desc'),hint=desc.textContent;
 const body=root.querySelector('[data-body]'),views=root.querySelector('[data-views]');
 const clamp=(x,lo,hi)=>Math.max(lo,Math.min(x,hi));
 let drag,dirty=false,frame=0,branch=Math.sign(state.h);
 const point=e=>{
  const p=root.createSVGPoint();
  p.x=e.clientX;p.y=e.clientY;
  return p.matrixTransform(root.getScreenCTM().inverse());
 };
 function replace(layer,markup){
  const xml=new DOMParser().parseFromString('<svg xmlns="http://www.w3.org/2000/svg">'+markup+'</svg>','image/svg+xml');
  if(xml.documentElement.localName!=='svg')throw Error('Invalid projected section');
  layer.replaceChildren(...Array.from(xml.documentElement.children,n=>document.importNode(n,true)));
 }
 function paint(){
  frame=0;
  if(dirty)replace(body,view.surface(state));
  dirty=false;
  const o=solve(spec,state.h);
  replace(views,view.views(state,o));
  root.setAttribute('data-height',state.h);
  root.setAttribute('data-section-type',o.type);
 }
 function schedule(camera=false){
  dirty=dirty||camera;
  if(!frame)frame=requestAnimationFrame(paint);
 }
 function height(h){
  state.h=clamp(h,spec.lo,spec.hi);
  if(state.h)branch=Math.sign(state.h);
  root.removeAttribute('data-warning');desc.textContent=hint;
  schedule();
 }
 function zoom(factor){
  if(allowZoom){state.zoom=clamp(state.zoom*factor,.5,2.4);schedule(true)}
 }
 root.onpointerdown=e=>{
  if(drag||e.button!==0)return;
  e.preventDefault();root.focus();root.setPointerCapture(e.pointerId);
  const inverse=spec.inverse&&!e.shiftKey&&e.target.closest('[data-inverse]');
  const plane=!e.shiftKey&&e.target.closest('[data-plane]');
  drag={id:e.pointerId,p:point(e),mode:inverse?'inverse':plane?'plane':'camera',...state,branch};
 };
 root.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const p=point(e),dx=p.x-drag.p.x,dy=p.y-drag.p.y;
  if(drag.mode==='inverse'){
   if(!drag.branch){
    root.setAttribute('data-warning','Choose a side of the equator by moving the plane first.');
    desc.textContent=root.getAttribute('data-warning');
    return;
   }
   const R=spec.solid.R;
   const radial=q=>Math.hypot(q.x-view.flat,q.y-180)/view.unitScale;
   const r=clamp(Math.sqrt(Math.max(0,R*R-drag.h*drag.h))+radial(p)-radial(drag.p),0,R);
   height(drag.branch*Math.sqrt((R-r)*(R+r)));
  }else if(drag.mode==='plane'){
   const {normal:[x,y],k}=view.camera(state);
   const length=x*x+y*y;
   height(drag.h+(length<.04*k*k?-dy/k:(dx*x+dy*y)/length));
  }else{
   state.az=drag.az-dx/110;state.el=drag.el+dy/110;
   schedule(true);
  }
 };
 root.onlostpointercapture=()=>{drag=null};
 root.addEventListener('wheel',e=>{
  if(!allowZoom)return;
  e.preventDefault();zoom(Math.exp(-e.deltaY*.001));
 },{passive:false});
 root.onkeydown=e=>{
  const sign=['ArrowUp','ArrowRight'].includes(e.key)?1:-1;
  if(e.key==='Home'){
   Object.assign(state,initial);branch=Math.sign(initial.h);
   root.removeAttribute('data-warning');desc.textContent=hint;schedule(true);
  }else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
   state.az-=sign*Math.PI/12;schedule(true);
  }else if(e.key==='ArrowUp'||e.key==='ArrowDown'){
   if(e.shiftKey){state.el+=sign*Math.PI/12;schedule(true)}
   else height(state.h+sign*(spec.hi-spec.lo)/40);
  }else if(e.key==='+'||e.key==='=')zoom(1.2);
  else if(e.key==='-')zoom(1/1.2);
  else return;
  e.preventDefault();
 };
 root.setAttribute('data-height',state.h);
 root.setAttribute('data-section-type',solve(spec,state.h).type);
}
module.exports=(options,...fns)=>{
 const hint='Drag the plane or use Up and Down. Shift-drag to orbit. Home resets.'+
  (options.spec.inverse?' Drag the planar rim to change radius. Choose a side of the equator first.':'');
 let runtime=options.spec.detail?String(install).replace(' const state={...initial};',s=>s+'('+require('./section-detail.cjs').controls+')(root,state,initial,schedule,allowZoom);'):install;
 if(options.spec.bearing!==undefined)runtime=String(runtime).replace(' function paint(){',s=>' ('+require('./section-marker.cjs').controls+')(root,state,initial,schedule,view,point);'+s);
 const program=';('+runtime+')('+JSON.stringify(options)+','+fns.join(',')+');';
 return '<desc>'+hint+'</desc><script><![CDATA['+program.replaceAll(']]>',']]]]><![CDATA[>')+']]></script>';
};
