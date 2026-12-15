// The same plane basis maps a bearing to both views. The planar handle
// keeps its angle at tangency, where longitude becomes indeterminate.
function decorate(base){
 return function(spec,...args){
  const view=base(spec,...args),render=view.views;
  const [a,b,c]=spec.normal,[x,y,z]=spec.axis;
  const v=[b*z-c*y,c*x-a*z,a*y-b*x];
  view.views=(state,o,frames)=>{
   const q=state.bearing??spec.bearing,C=Math.cos(q),S=Math.sin(q);
   const {project}=view.camera(state);
   function marker(flat){
    function at(p){
     const r=p.radius??0;
     return flat?[view.flat+view.unitScale*r*C,180-view.unitScale*r*S]:
      project(p.center.map((d,i)=>d+r*(C*spec.axis[i]+S*v[i])));
    }
    const attrs=['cx','cy'].map((key,i)=>key+'="'+at(o)[i]+'"').join(' ');
    const motion=frames?['cx','cy'].map((key,i)=>'<animate attributeName="'+key+'" dur="6s" repeatCount="indefinite" keyTimes="'+frames.times+'" values="'+frames.states.map(p=>at(p)[i]).join(';')+'"/>').join(''):'';
    const handle=flat?'<circle data-bearing="" '+attrs+' r="14" fill="transparent" style="cursor:grab">'+motion+'</circle>':'';
    return '<circle data-longitude="'+(flat?'flat':'space')+'" '+attrs+' r="4" fill="#ce7523" pointer-events="none">'+motion+'</circle>'+handle;
   }
   return render(state,o,frames)+'<svg width="412" height="360" overflow="hidden"><g transform="translate(206 180)">'+marker(false)+'</g></svg>'+marker(true);
  };
  return view;
 };
}
function controls(root,state,initial,schedule,view,point){
 let pointer;
 root.addEventListener('pointerdown',e=>{
  if(e.button||!e.target.hasAttribute('data-bearing')||e.shiftKey)return;
  pointer=e.pointerId;root.setPointerCapture(pointer);root.focus();
  e.stopImmediatePropagation();e.preventDefault();
 },true);
 root.addEventListener('pointermove',e=>{
  if(pointer!==e.pointerId)return;
  const p=point(e),x=p.x-view.flat,y=180-p.y;
  if(Math.hypot(x,y)>2){state.bearing=Math.atan2(y,x);schedule()}
  e.stopImmediatePropagation();
 },true);
 root.addEventListener('lostpointercapture',e=>{if(pointer===e.pointerId)pointer=undefined});
 root.addEventListener('keydown',e=>{
  if(!e.shiftKey||!['ArrowLeft','ArrowRight'].includes(e.key))return;
  state.bearing+=(e.key==='ArrowRight'?1:-1)*Math.PI/36;schedule();
  e.preventDefault();e.stopImmediatePropagation();
 },true);
}
module.exports={decorate,controls};
