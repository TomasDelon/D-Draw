// One bounded parameter drives the drawing, pointer, keys and playback clock.
// Navigation runs in capture phase, so pan and pinch never change the sample.
module.exports=function seekTimeline(source,settings,make,tools){
 const root=document.currentScript.ownerSVGElement;
 const model=make(source,tools(...settings)),view=root.querySelector('[data-lab]');
 const desc=root.querySelector('desc'),hint=desc.textContent;
 let t=0,frame,start,request,stamp;
 function show(value){
  t=Math.min(1,Math.max(0,value));
  frame=model.frame(t);
  view.innerHTML=frame.svg;
  root.setAttribute('data-phase',t);
  desc.textContent=hint+' Shift for fine steps, Control and Shift for coarse steps. '+model.describe(frame.observations);
 }
 root.mathDiagram={snapshot:()=>JSON.parse(JSON.stringify({observations:frame.observations,handles:frame.handles}))};
 function stop(){cancelAnimationFrame(request);request=stamp=undefined}
 function tick(now){
  if(stamp!==undefined)show(t+Math.min(100,now-stamp)/6000);
  stamp=now;
  if(t===1)stop();else request=requestAnimationFrame(tick);
 }
 const point=e=>new DOMPoint(e.clientX,e.clientY).matrixTransform(root.getScreenCTM().inverse());
 root.onpointerdown=e=>{
  if(start||e.button!==0)return;
  stop();root.focus();root.setPointerCapture(e.pointerId);
  const {x,y}=point(e);
  start={id:e.pointerId,x,y};
 };
 root.onpointermove=e=>{
  if(start?.id!==e.pointerId)return;
  const {x,y}=point(e);
  show(model.seek(x,y,t,start));
 };
 root.onpointerup=root.onpointercancel=root.onlostpointercapture=e=>{
  if(start?.id===e.pointerId)start=null;
 };
 root.onkeydown=e=>{
  if(e.key===' '){
   if(request)stop();
   else {if(t===1)show(0);request=requestAnimationFrame(tick)}
  }else if(e.key==='Home'||e.key==='End'){
   stop();show(e.key==='Home'?(model.initial??0):1);
  }else if(['ArrowRight','ArrowLeft','ArrowUp','ArrowDown'].includes(e.key)){
   const step=e.shiftKey?(e.ctrlKey?1/12:1/1440):1/144;
   stop();show(t+(['ArrowRight','ArrowUp'].includes(e.key)?step:-step));
  }else return;
  e.preventDefault();
 };
 show(model.initial??0);
};
