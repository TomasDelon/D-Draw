const tools=require('./lab-api.cjs');
function factory(name){
 switch(name){
  case 'sweep3':return require('./lab-sweep.cjs');
  case 'sliceBox':case 'sliceCylinder':return require('./lab-solid.cjs');
  case 'polar':case 'oscillation':return require('./lab-signals.cjs');
  case 'gaussian':return require('./lab-gaussian.cjs');
  case 'derivative':return require('./lab-calculus.cjs');
  case 'proof':return require('./lab-proof.cjs');
  case 'locus':case 'envelope':return require('./lab-locus.cjs');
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
 const once=source.endsWith('.once()');
 if(once)source=source.slice(0,-7);
 const accessible=(name==='frenet'||name==='tangentPlane')&&source.endsWith('.accessible()');
 if(accessible)source=source.slice(0,-'.accessible()'.length);
 const suffix=name==='fn'?null:source.match(/\.(symbols|details)\(\)$/);
 const annotations=name==='fn'?'symbols':suffix?.[1]||'quiet';
 if(suffix)source=source.slice(0,-suffix[0].length);
 return {spec:{kind:'lab',source,name,annotations,...(once?{once}:{}),...(accessible?{accessible}:{})},seconds:6};
}
function interact(source,settings,make,tools){
 const root=document.currentScript.ownerSVGElement,view=root.querySelector('[data-lab]');
 const model=make(source,tools(...settings));
 const name=view.getAttribute('data-lab');
 const local=name==='tangentPlane'||name==='frenet';
 let frame=model.frame(0,{});
 // The renderer owns projected handle positions. A reader can restyle the
 // markers or hide their strokes without changing the editable geometry.
 root.mathDiagram={snapshot:()=>JSON.parse(JSON.stringify({
  observations:frame.observations,handles:frame.handles||[]
 }))};
 function pick(x,y){
  for(const handle of frame.handles||[]){
   if(handle.at&&Math.hypot(handle.at[0]-x,handle.at[1]-y)<=handle.hit)return handle.action;
   if(handle.polygon){
    const vertices=handle.polygon;
    let inside=false;
    for(let i=0,j=vertices.length-1;i<vertices.length;j=i++){
     const [a,b]=vertices[i],[c,d]=vertices[j];
     if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)inside=!inside;
    }
    if(inside)return handle.action;
   }
  }
  if(name==='tangentPlane'&&x>=460)return 'domain';
  if(name==='level3'&&x>350)return 'height';
  return local||name==='level3'?'orbit':'edit';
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
 const repeat=frame.observations.loopCloses!==false;
 let state={},t=0,start,request,stamp;
 function draw(){
  frame=model.frame(t,state);
  view.innerHTML=frame.svg;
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
  state=start.action==='phase'?phaseAt(x,y):model.drag(x,y,state,t,start);
  if(state.seekPhase!==undefined){t=state.seekPhase;delete state.seekPhase}
  if(name==='pendulum'&&state!==start.state){t=0;delete state.startPhase}
  draw();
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
function playback(model,initial,repeat,reverse){
 const seconds=model.seconds??6,frames=[initial],n=seconds*24;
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
   if(reverse){
    // Reuse every frame on the return trip, including one interval at each endpoint.
    const times=[0],values=[i?'hidden':'visible'];
    const change=(at,value)=>{times.push(time(at/2));values.push(value)};
    if(i)change(i,'visible');
    change(i+step,'hidden');
    if(i&&i<n){
     change(2*n-i,'visible');
     if(i>step)change(2*n-i+step,'hidden');
    }
    change(2*n,i?'hidden':'visible');
    return '<g visibility="'+values[0]+'">'+body+'<animate attributeName="visibility" dur="'+(seconds*2)+'s" repeatCount="indefinite" calcMode="discrete" keyTimes="'+times.join(';')+'" values="'+values.join(';')+'"/></g>';
   }
   if(i===n)return '<g visibility="hidden">'+body+'<set attributeName="visibility" to="visible" begin="'+seconds+'s" fill="freeze"/></g>';
   const first=i===0,last=i+step===n;
   const times=[0,...first?[]:[time(i)],...last?[]:[time(i+step)],1];
   const values=[...first?[]:['hidden'],'visible',...last?[]:['hidden'],'hidden'];
   return '<g visibility="'+(first?'visible':'hidden')+'">'+body+'<animate attributeName="visibility" dur="'+seconds+'s" '+(repeat?'repeatCount="indefinite"':'fill="freeze"')+' calcMode="discrete" keyTimes="'+times.join(';')+'" values="'+values.join(';')+'"/></g>';
  }).join('')+suffix;
 }
 for(const step of [1,2,3,4,6,8,12]){
  const body=emit(step);
  if(body.length<1950000)return '<g data-fps="'+24/step+'">'+body+'</g>';
 }
 throw RangeError('Animation exceeds portable size budget. Reduce detail.');
}
function renderer({name,source,annotations,accessible,once},design,previous=false,priorHandles=false,hints=true,priorScience=false,priorPlayback=false){
 const settings=[design.theme,design.palette[design.theme],design.geometry.strokeScale,design.typography.scale,annotations];
 const legacy=previous||priorHandles;
 if(annotations==='symbols'&&['optics','pendulum','region','frenet','tangentPlane'].includes(name))settings[3]*=name==='optics'?1.55:1.35;
 const make=name==='sweep3'&&priorScience?require('./prior-sweep.cjs'):name==='fn'&&(priorScience||legacy||!hints)?require('./prior-plot.cjs'):factory(name),api=tools(...settings);
 if(legacy)api.legacy=true;
 const symbolic=name==='sliceBox'?require('./solid-sections.cjs').boxPlaneSection:
  name==='sliceCylinder'?require('./solid-sections.cjs').cylinderHorizontalSection:
  name==='sweep3'&&/\b(?:path|band|field)\(/.test(source)?require('./sweep-paths.cjs'):
  name==='derivative'?require('./symbolic-engine.cjs'):null;
 const model=make(source,api,symbolic);
 function render(format,t=format==='static-svg'?model.poster??0:format==='interactive-svg'?model.initial??0:0){
  if(!(Number.isFinite(t)&&t>=0&&t<=1))throw RangeError('Expected phase in [0,1]');
  const frame=model.frame(t,{});
  const live=format==='interactive-svg',motion=format==='animated-svg';
  const title=name.replace(/[A-Z]/g,c=>' '+c.toLowerCase());
  if(motion&&model.moving===false)throw TypeError('Add a moving construction to animate this figure');
  const repeat=!once&&((legacy&&name==='pendulum')||frame.observations.loopCloses!==false);
  const body=motion?playback(model,model.frame(0,{}).svg,repeat,!repeat&&!once&&!priorPlayback):frame.svg;
  function finish(result){
   if(live&&(priorScience||legacy||!hints||!['sweep3','fn','flow','pendulum','optics','waves','implicit','region','level3'].includes(name))){
    result.svg=result.svg.replace(/<script><!\[CDATA\[([\s\S]*?)\]\]><\/script>/,(_,program)=>'<script><![CDATA['+require('./prior-science.cjs')(program)+']]></script>');
   }
   if(!live||legacy||!hints||design.interaction.hover===false||!frame.handles?.some(h=>h.at))return result;
   const program=';('+pointHints+')('+JSON.stringify(settings[1].ink)+');';
   return {...result,svg:result.svg.replace('</svg>',()=>'<script><![CDATA['+program+']]></script></svg>')};
  }
  // Unchanged expressions retain their historical standalone program bytes.
  const arithmetic=live&&!/\bsinc\s*\(/.test(source)?tools.toString().replace(/^   else if\(t==='sinc'\).*\n/m,''):tools;
  if(live&&accessible&&!legacy){
   return finish(require('./lab-access.cjs').render({name,title,body,frame,t,source,settings,make,tools:arithmetic,api}));
  }
  const controls=previous?require('./prior-lab.cjs'):priorHandles?require('./prior-handles.cjs'):interact;
  const factorySource=!live?null:symbolic?'(s,a)=>('+make+')(s,a,'+symbolic+')':legacy?require('./prior-handles.cjs').factory(make):make;
  // Older revisions serialize the exact original pointer handler.
  const runtime=model.seek?require('./lab-seek.cjs'):model.seekOnDrag?
   controls.toString().replace('/6000','/'+(1000*(model.seconds??6))).replace("const local=name===", "const local=model.seekOnDrag||name==="):
   controls.toString().replace(/^  if\(state.seekPhase!==undefined\).*\n/m,'');
  let emitter=live&&name==='gaussian'&&!source.endsWith('.ticks()')?
   factorySource.toString().replace(/^ +\/\/ BEGIN ticks[\s\S]*? +\/\/ END ticks\n/gm,''):live&&['region','implicit','level3'].includes(name)&&!/intersections|pin\(/.test(source)?
   factorySource.toString().replace(/^ +\/\/ BEGIN overlays[\s\S]*? +\/\/ END overlays\n/gm,''):factorySource;
  if(live&&annotations!=='symbols'&&['optics','pendulum','flow','waves','region','implicit','level3'].includes(name))
   emitter=emitter.toString().replace(/^ +\/\/ BEGIN local symbols[\s\S]*? +\/\/ END local symbols\n/gm,'').replace('let text = hide ?', 'const text = hide ?');
  const program=live?';('+runtime+')('+JSON.stringify(source)+','+JSON.stringify(settings)+','+emitter+','+arithmetic+');':'';
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 360" role="'+(live?'group':'img')+'"'+
   (live?' tabindex="0" style="touch-action:none;cursor:grab;user-select:none"':'')+'><title>'+title+'</title>'+
   '<rect width="720" height="360" fill="'+api.bg+'"/><g stroke-linecap="round" stroke-linejoin="round" data-lab="'+name+'">'+body+'</g>'+
   (live?'<desc>'+(previous?'':'Alt-drag to pan. '+(design.interaction.zoom?'Wheel or pinch to zoom. ':'')+(['frenet','tangentPlane','level3'].includes(name)?'Drag the background to orbit. ':''))+'Drag the geometry. Space plays or pauses. Arrow keys step through time. Home resets.</desc><script><![CDATA['+program.replaceAll(']]>',']]]]><![CDATA[>')+']]></script>':'')+'</svg>';
  return finish({svg,observations:frame.observations,id:'lab-'+name,title});
 }
 function inspect(){
  const {observations,handles=[]}=model.frame(model.initial??0,{})
  return {observations,handles}
 }
 return {inspect,moving:model.moving!==false,get loop(){return model.frame(0,{}).observations.loopCloses!==false},seconds:model.seconds??6,sample:t=>render('static-svg',t),render};
}
module.exports={parse,renderer};

// Labs redraw their artwork during playback and orbit. Keep rings outside it
// and use the same projected positions and hit radii as the geometry picker.
function pointHints(ink){
 const root=document.currentScript.ownerSVGElement;
 const layer=document.createElementNS(root.namespaceURI,'g');
 layer.setAttribute('data-point-hints','');
 layer.setAttribute('pointer-events','none');
 layer.setAttribute('aria-hidden','true');
 layer.setAttribute('stroke',ink);
 layer.setAttribute('fill','none');
 root.append(layer);
 let inside=false,held=null;
 const points=()=>root.mathDiagram.snapshot().handles.filter(h=>h.at);
 function refresh(){
  const scale=root.viewBox.baseVal.width/720;
  const list=inside||held?points():[];
  const show=held?list.filter((h,i)=>i===held.index&&h.action===held.action):list;
  while(layer.childElementCount>show.length)layer.lastChild.remove();
  layer.setAttribute('opacity',held?'.92':'.22');
  for(const [i,h] of show.entries()){
   const ring=layer.children[i]||layer.appendChild(document.createElementNS(root.namespaceURI,'circle'));
   ring.setAttribute('cx',h.at[0]);ring.setAttribute('cy',h.at[1]);
   ring.setAttribute('r',9*scale);ring.setAttribute('stroke-width',2*scale);
  }
 }
 const observer=new MutationObserver(refresh);
 function visible(value){
  inside=value;
  if(inside||held)observer.observe(root,{attributes:true,attributeFilter:['data-phase','viewBox']});
  else observer.disconnect();
  refresh();
 }
 root.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')visible(true)});
 root.addEventListener('pointerleave',()=>visible(false));
 root.addEventListener('pointerdown',e=>{
  if(!inside||held||e.button!==0||e.pointerType==='touch')return;
  const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(root.getScreenCTM().inverse());
  const list=points();
  const index=root.getAttribute('data-gesture')==='orbit'?-1:
   list.findIndex(h=>Math.hypot(p.x-h.at[0],p.y-h.at[1])<=h.hit);
  held={id:e.pointerId,index,action:list[index]?.action};
  refresh();
 });
 for(const type of ['pointerup','pointercancel','lostpointercapture'])root.addEventListener(type,e=>{
  if(held?.id!==e.pointerId)return;
  held=null;
  visible(type!=='pointercancel'&&root.contains(document.elementFromPoint(e.clientX,e.clientY)));
 });
}
