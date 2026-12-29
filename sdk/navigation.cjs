const focusStyle=require('./control-focus.cjs').style
// Serialized after a figure's controls. Camera gestures must never reach the
// construction as parameter edits. Existing pickers use the inverse screen CTM.
function navigate(zoom,flat,isBackground){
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
  const w=Math.min(width/minZoom,Math.max(width/4,box.width/factor));
  if(minZoom===1&&w===width){root.setAttribute('viewBox',initial);return true}
  camera(anchor.x+(box.x-anchor.x)*w/box.width,anchor.y+(box.y-anchor.y)*w/box.width,w);
 }
 function consume(e){e.stopImmediatePropagation();e.preventDefault()}
 function listen(type,handler){root.addEventListener(type,handler,{capture:true,passive:false})}
 listen('dblclick',e=>{
  if(e.button!==0||!isBackground(root,e))return;
  consume(e);
  root.setAttribute('viewBox',initial);
 });
 listen('wheel',e=>{
  if(!zoom||points.size||pan)return;
  consume(e);
  scale(here(e),Math.exp(-e.deltaY*(e.deltaMode===1 ? .04 : e.deltaMode===2 ? .5 : .0015)));
 });
 listen('keydown',e=>{
  if(e.key==='Home'){root.setAttribute('viewBox',initial);return}
  if(zoom&&['+','=','-'].includes(e.key)){
   consume(e);scale({x:box.x+box.width/2,y:box.y+box.height/2},e.key==='-'?1/1.2:1.2);
  }
  if((flat||e.altKey)&&e.key.startsWith('Arrow')){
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
   if(points.size===1){
    if(flat){
     root.setPointerCapture(e.pointerId);
     pan={id:e.pointerId,anchor:here(e)};
    }
    return;
   }
   pan=null;
   consume(e);
   root.setPointerCapture(e.pointerId);
   if(points.size===2){
    // End the one-finger edit before switching to a two-finger camera.
    const first=points.keys().next().value;
    root.dispatchEvent(new PointerEvent('lostpointercapture',{pointerId:first}));
    const p=pair();
    pinch={anchor:here(p),distance:p.distance,w:box.width};
   }
  }else if(e.button===1||(flat||e.altKey)&&e.button===0){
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
   if(zoom&&scale(q,box.width/pinch.w*p.distance/pinch.distance))return;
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
// Only during revision verification, restore the historical emitted controls.
// Static output, animation and the mathematical projection are unchanged.
function previousOrbit(svg){
 return svg
  .replaceAll("azimuth-(event.clientX-x)/110","azimuth+(event.clientX-x)/110")
  .replaceAll("azimuth-(event.key==='ArrowLeft'?-1:1)","azimuth+(event.key==='ArrowLeft'?-1:1)")
  .replaceAll("drag.az-dx/110","drag.az+dx/110")
  .replaceAll("state.az-=sign*Math.PI/12","state.az+=sign*Math.PI/12")
  .replaceAll("drag.az-x/110","drag.az+x/110")
  .replaceAll("state.az-=direction*Math.PI/12","state.az+=direction*Math.PI/12")
  .replaceAll("azimuth-dx/110","azimuth+dx/110")
  .replaceAll(":'azimuth']+=(vertical?sign:-sign)*Math.PI/12",":'azimuth']+=sign*Math.PI/12")
  .replaceAll("?? -0.57) - (x - start.x) / 115","?? -0.57) + (x - start.x) / 115")
  .replaceAll("?? -.66) - (x - start.x) / 95","?? -.66) + (x - start.x) / 95");
}
function attach(result,format,zoom,keys=false,previous=false,previousCanvas=false,old=false,flat=false,interaction){
 if(format!=='interactive-svg')return result;
 if(previous||previousCanvas)result={...result,svg:previousOrbit(result.svg)};
 if(previous)return result;
 const legacy=old===true||previousCanvas;
 // Flat originals have no handles. The shared viewport owns ordinary pan.
 if(flat){
  const at=result.svg.indexOf('<script>');
  if(at<0)throw Error('Missing original controls');
  result={...result,svg:result.svg.slice(0,at)+'</svg>'};
 }
 // The object can cover the entire viewport at maximum zoom.
 const current=old==='detail'?String(navigate):String(navigate).replace(/if\s*\(e\.key\s*===\s*'Home'\)/,
  "if(e.key==='0'&&!e.ctrlKey&&!e.metaKey&&!e.altKey){consume(e);root.setAttribute('viewBox',initial);return}\n  if(e.key==='Home')");
 const min=require('./viewport.cjs').minimumExpression(interaction,'root')
 const bounded=min==='.5'?current
  .replace('width/minZoom','width*2')
  .replace(/\n  if\(minZoom===1[^\n]+/,'')
  .replace('if(zoom&&scale(q','if(zoom)scale(q').replace('pinch.distance))return;', 'pinch.distance);')
  :current.replace(/const width\s*=\s*box\.width/,'const minZoom='+min+';\n const width=box.width')
 const program=legacy?';('+require('./navigation-v1.cjs')+')('+!!zoom+','+keys+');':
  ';('+bounded+')('+!!zoom+','+flat+','+require('./viewport.cjs').background+');';
 if(!legacy)result={...result,svg:result.svg.replace('moving:!!drag','moving:false')};
 const focus=!old&&!previousCanvas&&/ (?:data-control|data-span|data-handle|data-point)="| role="slider"/.test(result.svg)?focusStyle:''
 return {...result,svg:result.svg.replace(/<\/svg>$/,()=>focus+'<script><![CDATA['+program+']]></script></svg>')};
}
module.exports={attach};
