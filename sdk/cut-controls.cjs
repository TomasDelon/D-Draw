// Serialized into compiled SVG. No user expressions enter the script.
function controls(initial,scene,allowZoom){
 const root=document.currentScript.ownerSVGElement;
 const state={...initial};
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
 let drag;
 function update(values){
  Object.assign(state,values);
  const template=new DOMParser().parseFromString('<svg xmlns="http://www.w3.org/2000/svg">'+scene(state)+'</svg>','image/svg+xml');
  root.querySelector('g').replaceWith(document.importNode(template.documentElement.firstElementChild,true));
 }
 function zoom(factor){
  if(allowZoom)update({magnification:clamp(state.magnification*factor,.6,3)});
 }
 root.onpointerdown=event=>{
  if(drag||event.button!==0)return;
  event.preventDefault();
  root.focus();
  root.setPointerCapture(event.pointerId);
  const plane=!event.shiftKey&&event.target.closest('[data-plane]');
  drag={...state,id:event.pointerId,x:event.clientX,y:event.clientY,plane,scale:root.getScreenCTM().a};
 };
 root.onlostpointercapture=()=>{drag=null};
 root.onpointermove=event=>{
  if(!drag||drag.id!==event.pointerId)return;
  const {x,y,h,azimuth,elevation,magnification,plane,scale}=drag;
  const dy=event.clientY-y;
  if(plane){
   // At the poles height has no screen projection. Use a vertical slider there.
   const vertical=Math.cos(elevation);
   const sensitivity=Math.abs(vertical)<.2?1:vertical;
   update({h:clamp(h-dy/(100*sensitivity*magnification*scale),-1,1)});
  }else update({azimuth:azimuth+(event.clientX-x)/110,elevation:elevation+dy/105});
 };
 root.addEventListener('wheel',event=>{
  if(allowZoom){event.preventDefault();zoom(Math.exp(-event.deltaY*.001))}
 },{passive:false});
 root.onkeydown=event=>{
  const {h,azimuth,elevation}=state;
  switch(event.key){
   case 'ArrowUp':case 'ArrowDown':{
    const d=event.key==='ArrowUp'?1:-1;
    update(event.shiftKey?{elevation:elevation+d*Math.PI/12}:{h:clamp(h+d*.05,-1,1)});
    break;
   }
   case 'ArrowLeft':case 'ArrowRight':update({azimuth:azimuth+(event.key==='ArrowLeft'?-1:1)*Math.PI/12});break;
   case '+':case '=':zoom(1.2);break;
   case '-':zoom(1/1.2);break;
   case 'Home':update(initial);break;
   default:return;
  }
  event.preventDefault();
 };
}
module.exports=(state,scene,zoom)=>`<desc>Drag the plane to move it. Shift-drag anywhere to orbit. Up and down change height, Shift with up and down tilts the view, left and right rotate. Plus and minus zoom. Home resets.</desc>
<script><![CDATA[;(${controls})(${JSON.stringify(state)},${scene},${zoom})]]></script>`;
