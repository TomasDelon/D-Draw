// Historical SVG program for signed revision recovery only.
module.exports=function interact(source,settings,make,tools){
 const root=document.currentScript.ownerSVGElement,view=root.querySelector('[data-lab]');
 const model=make(source,tools(...settings));
 const name=view.getAttribute('data-lab');
 const local=name==='tangentPlane'||name==='frenet';
 const near=(p,x,y,r)=>p&&Math.hypot(p.cx.baseVal.value-x,p.cy.baseVal.value-y)<r;
 function pick(x,y){
  if(local){
   if(name==='tangentPlane'&&x>=460)return 'domain';
   return near(view.querySelector('circle[r="7"]'),x,y,20)?'point':'orbit';
  }
  if(name==='level3'){
   const plane=view.querySelector('path[stroke-width="0"][fill]:not([fill="none"])');
   return x>350||plane?.isPointInFill(new DOMPoint(x,y))?'height':'orbit';
  }
  if(name==='waves'&&near(view.querySelector('circle[r="4.5"]'),x,y,19))return 'phase';
  return 'edit';
 }
 // Follow the local branch of the phasor locus. The same forward evaluation
 // supplies both the displayed tip and the inverse search, including staging.
 function phaseAt(x,y){
  let phase=start.phase;
  const score=q=>{
   const {endpoint,magnitudes}=model.frame(q,{}).observations;
   const scale=96/(magnitudes.reduce((a,b)=>a+b,0)||1);
   return Math.hypot(143+scale*endpoint[0]-x,169-scale*endpoint[1]-y);
  };
  let best=score(phase);
  for(let step=1/32;step>1/8192;step/=2){
   for(const direction of [-1,1]){
    let q=phase+step*direction;
    q=repeat?(q+1)%1:Math.max(0,Math.min(1-1e-12,q));
    const distance=score(q);
    if(distance<best){phase=q;best=distance}
   }
  }
  start.phase=phase;
  return {offset:phase-t};
 }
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
  const action=e.shiftKey&&(local||name==='level3')?'orbit':pick(x,y);
  start={x,y,state,t,shift:e.shiftKey||action==='orbit',action,id:e.pointerId,phase:(t+(state.offset||0)+1)%1};
  root.setAttribute('data-gesture',action);root.style.cursor='grabbing';
 };
 root.onpointermove=e=>{
  const {x,y}=point(e);
  if(!start){
   if(local||name==='level3'||name==='waves'){
    const action=pick(x,y);
    root.style.cursor=action==='orbit'?'grab':action==='height'?'ns-resize':action==='edit'?'default':'move';
   }
   return;
  }
  if(start.id!==e.pointerId)return;
  state=start.action==='phase'?phaseAt(x,y):model.drag(x,y,state,t,start);draw();
 };
 root.onlostpointercapture=root.onpointercancel=e=>{
  if(start?.id===e.pointerId){start=null;root.style.cursor='grab';root.removeAttribute('data-gesture')}
 };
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

// Only the old compiler path needs the pre-handle factory bodies.
module.exports.factory=make=>String(make)
 .replace(/^ +handles:.*\n/gm,'')
 .replace(/return \{ svg,\n +observations: \{/g,'return { svg, observations: {')
 .replace(/^ +const bar = api.legacy .*\n/m,'')
 .replaceAll('+ bar(', '+ line(')
 .replace('        loopCloses: false,\n','')
 .replace(/      if \(!api.legacy && boundary.length[^]*?\n      }\n/,'');
