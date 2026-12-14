// Serialized after a figure's controls. Camera gestures must never reach the
// construction as parameter edits. Existing pickers use the inverse screen CTM.
function navigate(zoom,keys){
 const root=document.currentScript.ownerSVGElement;
 const initial=root.getAttribute('viewBox'),box=root.viewBox.baseVal;
 const width=box.width,height=box.height;
 const background=root.querySelector(':scope > rect[fill]');
 if(background)root.style.backgroundColor=background.getAttribute('fill');
 const points=new Map();
 let pan,pinch;
 const here=e=>new DOMPoint(e.clientX,e.clientY).matrixTransform(root.getScreenCTM().inverse());
 function camera(x,y,w){
  root.setAttribute('viewBox',[x,y,w,height*w/width].join(' '));
 }
 function scale(anchor,factor){
  const w=Math.min(width*2,Math.max(width/8,box.width/factor));
  camera(anchor.x+(box.x-anchor.x)*w/box.width,anchor.y+(box.y-anchor.y)*w/box.width,w);
 }
 function consume(e){e.stopImmediatePropagation();e.preventDefault()}
 function listen(type,handler){root.addEventListener(type,handler,{capture:true,passive:false})}
 listen('wheel',e=>{
  if(!zoom||points.size||pan)return;
  consume(e);
  scale(here(e),Math.exp(-e.deltaY*(e.deltaMode===1 ? .04 : e.deltaMode===2 ? .5 : .0015)));
 });
 listen('keydown',e=>{
  if(e.key==='Home'){root.setAttribute('viewBox',initial);return}
  if(keys&&zoom&&['+','=','-'].includes(e.key)){
   consume(e);scale({x:box.x+box.width/2,y:box.y+box.height/2},e.key==='-'?1/1.2:1.2);
  }
  if(e.altKey&&e.key.startsWith('Arrow')){
   consume(e);
   camera(box.x+box.width*.08*((e.key==='ArrowRight')-(e.key==='ArrowLeft')),
    box.y+box.height*.08*((e.key==='ArrowDown')-(e.key==='ArrowUp')),box.width);
  }
 });
 function pair(){
  const [a,b]=points.values();
  return {clientX:(a.clientX+b.clientX)/2,clientY:(a.clientY+b.clientY)/2,
   distance:Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))};
 }
 listen('pointerdown',e=>{
  if(e.pointerType==='touch'){
   points.set(e.pointerId,e);
   if(points.size===1)return;
   consume(e);
   root.setPointerCapture(e.pointerId);
   if(points.size===2){
    // End the one-finger edit before switching to a two-finger camera.
    const first=points.keys().next().value;
    root.dispatchEvent(new PointerEvent('lostpointercapture',{pointerId:first}));
    const p=pair();
    pinch={anchor:here(p),distance:p.distance,w:box.width};
   }
  }else if(e.button===1||e.altKey&&e.button===0){
   consume(e);root.focus();root.setPointerCapture(e.pointerId);
   pan={id:e.pointerId,anchor:here(e)};
  }
 });
 listen('pointermove',e=>{
  if(points.has(e.pointerId))points.set(e.pointerId,e);
  if(pinch&&points.has(e.pointerId)){
   consume(e);
   if(points.size!==2)return;
   const p=pair(),q=here(p);
   if(zoom)scale(q,box.width/pinch.w*p.distance/pinch.distance);
   camera(box.x+pinch.anchor.x-q.x,box.y+pinch.anchor.y-q.y,box.width);
  }else if(pan?.id===e.pointerId){
   consume(e);
   const p=here(e);
   camera(box.x+pan.anchor.x-p.x,box.y+pan.anchor.y-p.y,box.width);
  }
 });
 function release(e){
  points.delete(e.pointerId);
  if(!points.size)pinch=null;
  if(pan?.id===e.pointerId)pan=null;
 }
 listen('pointerup',release);listen('pointercancel',release);
 root.addEventListener('lostpointercapture',e=>{if(pan?.id===e.pointerId)pan=null});
}
function attach(result,format,zoom,keys=false){
 if(format!=='interactive-svg')return result;
 const program=';('+navigate+')('+!!zoom+','+keys+');';
 return {...result,svg:result.svg.replace(/<\/svg>$/,()=>'<script><![CDATA['+program+']]></script></svg>')};
}
module.exports={attach};
