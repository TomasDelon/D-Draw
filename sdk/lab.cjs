const tools=require('./lab-api.cjs');
function factory(name){
 switch(name){
  case 'fn':return require('./lab-plot.cjs');
  case 'linearMap':case 'complexMap':return require('./lab-map.cjs');
  case 'frenet':case 'tangentPlane':return require('./lab-local.cjs');
  case 'implicit':case 'region':case 'level3':return require('./lab-level.cjs');
  case 'flow':case 'pendulum':case 'optics':case 'waves':return require('./lab-physics.cjs');
 }
}
function parse(source){
 const name=source.slice(0,source.indexOf('('));
 if(!factory(name))return;
 if(source.length>1024||/[<>&\[\]{}"'\\]/.test(source))throw TypeError('Expected a mathematical expression within 1024 characters');
 const suffix=name==='fn'?null:source.match(/\.(symbols|details)\(\)$/);
 const annotations=name==='fn'?'symbols':suffix?.[1]||'quiet';
 if(suffix)source=source.slice(0,-suffix[0].length);
 return {spec:{kind:'lab',source,name,annotations},seconds:6};
}
function interact(source,settings,make,tools){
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
}
// Share identical leading and trailing primitives. Keep each changing frame
// atomic so a discontinuous branch never morphs into an unrelated one.
function playback(model,initial,repeat){
 const frames=[initial],n=144;
 // The fragments contain only compiler-generated SVG primitives and groups.
 // Compare whole siblings to avoid pulling an unmatched group out of a frame.
 function parts(svg){
  const list=[];
  let depth=0,from=0;
  for(const match of svg.matchAll(/<[^>]+>/g)){
   const tag=match[0];
   if(tag.startsWith('</'))depth--;
   else if(!tag.endsWith('/>'))depth++;
   if(!depth){
    const end=match.index+tag.length;
    list.push(svg.slice(from,end));from=end;
   }
  }
  return list;
 }
 const ends=parts(initial);
 let left=ends.length,right=ends.length;
 for(let i=1;i<(repeat?n:n+1);i++){
  const svg=model.frame(i/n,{}).svg,p=parts(svg);
  let k=0;
  while(k<left&&p[k]===ends[k])k++;left=k;
  k=0;
  while(k<right&&p[p.length-1-k]===ends[ends.length-1-k])k++;right=k;
  frames.push(svg);
 }
 if(left===ends.length&&frames.every(f=>f===initial))
  throw TypeError('This construction is stationary. Set a different target or use a time-dependent expression.');
 right=Math.min(right,ends.length-left);
 const prefix=ends.slice(0,left).join(''),suffix=ends.slice(ends.length-right).join('');
 const time=i=>+(i/n).toFixed(8);
 function emit(step){
  return prefix+frames.map((s,i)=>{
   if(i%step)return '';
   const body=s.slice(prefix.length,s.length-suffix.length);
   if(!body)return '';
   if(i===n)return '<g visibility="hidden">'+body+'<set attributeName="visibility" to="visible" begin="6s" fill="freeze"/></g>';
   const first=i===0,last=i+step===n;
   const times=[0,...first?[]:[time(i)],...last?[]:[time(i+step)],1];
   const values=[...first?[]:['hidden'],'visible',...last?[]:['hidden'],'hidden'];
   return '<g visibility="'+(first?'visible':'hidden')+'">'+body+'<animate attributeName="visibility" dur="6s" '+(repeat?'repeatCount="indefinite"':'fill="freeze"')+' calcMode="discrete" keyTimes="'+times.join(';')+'" values="'+values.join(';')+'"/></g>';
  }).join('')+suffix;
 }
 for(const step of [1,2,3,4,6,8,12]){
  const body=emit(step);
  if(body.length<1950000)return '<g data-fps="'+24/step+'">'+body+'</g>';
 }
 throw RangeError('Animation exceeds portable size budget. Reduce detail.');
}
function renderer({name,source,annotations},design,previous=false){
 const settings=[design.theme,design.palette[design.theme],design.geometry.strokeScale,design.typography.scale,annotations];
 const make=factory(name),api=tools(...settings),model=make(source,api);
 function render(format,t=format==='static-svg'?model.poster??0:0){
  if(!(Number.isFinite(t)&&t>=0&&t<=1))throw RangeError('Expected phase in [0,1]');
  const frame=model.frame(t,{});
  const live=format==='interactive-svg',motion=format==='animated-svg';
  const title=name.replace(/[A-Z]/g,c=>' '+c.toLowerCase());
  if(motion&&model.moving===false)throw TypeError('Add a moving construction to animate this figure');
  const body=motion?playback(model,model.frame(0,{}).svg,frame.observations.loopCloses!==false):frame.svg;
  const program=live?';('+(previous?require('./prior-lab.cjs'):interact)+')('+JSON.stringify(source)+','+JSON.stringify(settings)+','+make+','+tools+');':'';
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 360" role="'+(live?'group':'img')+'"'+
   (live?' tabindex="0" style="touch-action:none;cursor:grab;user-select:none"':'')+'><title>'+title+'</title>'+
   '<rect width="720" height="360" fill="'+api.bg+'"/><g stroke-linecap="round" stroke-linejoin="round" data-lab="'+name+'">'+body+'</g>'+
   (live?'<desc>'+(previous?'':'Alt-drag to pan. '+(design.interaction.zoom?'Wheel or pinch to zoom. ':'')+(['frenet','tangentPlane','level3'].includes(name)?'Drag the background to orbit. ':''))+'Drag the geometry. Space plays or pauses. Arrow keys step through time. Home resets.</desc><script><![CDATA['+program.replaceAll(']]>',']]]]><![CDATA[>')+']]></script>':'')+'</svg>';
  return {svg,observations:frame.observations,id:'lab-'+name,title};
 }
 return {moving:model.moving!==false,seconds:6,sample:t=>render('static-svg',t),render};
}
module.exports={parse,renderer};
