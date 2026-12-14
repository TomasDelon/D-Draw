// Frozen interactive emitter for byte-exact revision recovery.
module.exports=function interact(source,settings,make,tools){
 const root=document.currentScript.ownerSVGElement,view=root.querySelector('[data-lab]');
 const model=make(source,tools(...settings));
 const repeat=model.frame(0,{}).observations.loopCloses!==false;
 let state={},t=0,start,request,stamp;
 function draw(){
  view.innerHTML=model.frame(t,state).svg;
  root.setAttribute('data-phase',t);
 }
 function tick(now){
  if(stamp)t+=Math.min(100,now-stamp)/6000;
  if(!repeat&&t>=1){t=1;draw();stop();return}
  t%=1;
  stamp=now;draw();request=requestAnimationFrame(tick);
 }
 function stop(){cancelAnimationFrame(request);request=stamp=undefined}
 const point=e=>new DOMPoint(e.clientX,e.clientY).matrixTransform(root.getScreenCTM().inverse());
 root.onpointerdown=e=>{
  if(start||e.button!==0)return;
  e.preventDefault();stop();root.focus();root.setPointerCapture(e.pointerId);
  const {x,y}=point(e);
  start={x,y,state,t,shift:e.shiftKey,id:e.pointerId};
 };
 root.onpointermove=e=>{
  if(start?.id!==e.pointerId)return;
  const {x,y}=point(e);
  state=model.drag(x,y,state,t,start);draw();
 };
 root.onlostpointercapture=()=>{start=null};
 root.onkeydown=e=>{
  if(e.key===' '){e.preventDefault();if(request)stop();else {if(t===1)t=0;request=requestAnimationFrame(tick)}return}
  if(e.key.toLowerCase()==='g'&&model.advance){stop();state=model.advance(state,t);draw();return}
  if(e.key==='Home'){state={};t=0}
  else if(['ArrowRight','ArrowLeft','ArrowUp','ArrowDown'].includes(e.key))
  {
   const next=t+(['ArrowRight','ArrowUp'].includes(e.key)?1:-1)/144;
   t=repeat?(next+1)%1:Math.max(0,Math.min(1,next));
  }
  else return;
  stop();e.preventDefault();draw();
 };
};
