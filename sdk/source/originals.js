// Four independently compiled documents. A narrow message bridge shares the controls
// with the inline studies. Only the four trusted build-time SVGs are loaded.
{
const group='Essentials';
add({id:'triangle',group,native:true,title:'Three altitudes',
 hint:'Click a side to draw its altitude. Move C until the perpendicular lands outside the triangle.',
 note:'The area stays the same when C moves horizontally. For an obtuse triangle, two altitudes meet extensions of the opposite sides.',
 presets:[['Base AB',{side:'AB'}],['Isosceles',{x:2,side:'BC'}],['Right angle',{x:2,y:2,side:'CA'}],['Exterior foot',{x:1.5,y:1.3,side:'BC'}]],
 snaps:{x:[1,1.5,2,2.5,3],y:[1.5,2,2.5,3]},
 mapping:{x:{handle:'x'},AB:{object:'side-AB'},BC:{object:'side-BC'},CA:{object:'side-CA'}},
 read({x,y,side},z){
  const b={AB:4,BC:Math.hypot(4-x,y),CA:Math.hypot(x,y)},k=side==='none'?'AB':side;
  const terms=Object.keys(b).map(a=>[a,a+' ≈ '+f(b[a],2),a===side?'blue':'ink']);
  const lines=[[['x','C = ('+f(x)+', '+f(y)+')','ink'],...terms]];
  if(z>=1.5)lines.push([[k,'Base ≈ '+f(b[k],3),'blue'],'×',['x','height ≈ '+f(4*y/b[k],3),'gold'],'÷ 2 ≈ '+f(2*y,3)]);
  if(z>=2.5)lines.push(['∠C ≈ '+f(Math.atan2(4*y,x*x-4*x+y*y)*180/Math.PI,1)+'°']);
  return [lines,{x:['Apex C','Its vertical coordinate is the altitude to AB.'],...Object.fromEntries(Object.keys(b).map(a=>[a,['Side '+a,'The perpendicular height to '+a+' is about '+f(4*y/b[a],3)+'.']]))}];
 }});
add({id:'vector',group,native:true,title:'Orthogonal projection',
 hint:'Drag the blue arrow or rotate the line. Follow the dashed residual back to its formula.',
 note:'The projection is parallel to the line. The residual is perpendicular to it and disappears when the vector lies on the line.',
 presets:[['Parallel',{angle:0,vectorY:0}],['Perpendicular',{angle:0,vectorX:0}],['Zero vector',{vectorX:0,vectorY:0}],['Negative component',{vectorX:-2.5}]],
 snaps:{angle:[-Math.PI/3,-Math.PI/4,0,Math.PI/4,Math.PI/3],vectorX:[-3,-2,-1,0,1,2,3],vectorY:[-2,-1,0,1,2]},
 mapping:{vector:{object:'vector',handle:'vectorX'},direction:{object:'direction',handle:'angle'},residual:{object:'residual'}},
 read({angle:a,vectorX:x,vectorY:y},z){
  const c=Math.cos(a),s=Math.sin(a),d=x*c+y*s,l=Math.abs(y*c-x*s),v=Math.hypot(x,y),r=2;
  const lines=[[['vector','‖v‖ ≈ '+f(v,r),'blue'],['direction','θ ≈ '+f(a*180/Math.PI,1)+'°','green'],['residual','‖v − p‖ ≈ '+f(l,r),'gold']]];
  if(z>=1.5)lines.push([['direction','p ≈ ('+f(c*d,3)+', '+f(s*d,3)+')','green']]);
  if(z>=2.5)lines.push(['‖v‖² = ‖p‖² + ‖v − p‖² ≈ '+f(v*v,4)]);
  return [lines,{vector:['Vector v','Coordinates ('+f(x)+', '+f(y)+').'],direction:['Projection line','The signed component is about '+f(d,3)+'.'],residual:['Residual',l<1e-7?'It is zero. The projection equals v.':'The shortest displacement from the line to v.']}];
 }});
add({id:'secant',group,native:true,title:'From secant to tangent',
 hint:'Slide Q or the orange line toward P. Compare the slope with the dashed tangent as the two points approach.',
 note:'Here f(x) = x² and P has x-coordinate 0.4. The secant slope is 0.8 + h, so its error is exactly h. The smallest gap is 0.05.',
 presets:[['Wide gap',{h:1.5}],['Half unit',{h:.5}],['Near P',{h:.1}],['Closest points',{h:.05}]],
 snaps:{h:[.05,.1,.25,.5,1,1.5]},mapping:{h:{handle:'h',object:'secant'}},
 read({h},z){
  const lines=[[['h','h = '+f(h),'gold'],'m = 0.8 + h = '+f(.8+h)]];
  if(z>=1.5)lines.push([['h','Q = ('+f(.4+h)+', '+f((.4+h)**2,4)+')','gold']]);
  if(z>=2.5)lines.push(['Δy = '+f(h*(.8+h),4),'Δy / Δx = '+f(.8+h)]);
  return [lines,{h:['Horizontal gap','Q stays on the parabola. The error in the slope is '+f(h)+'.']}];
 }});
add({id:'sphere',group,native:true,title:'A slice of the sphere',
 hint:'Drag the edge of the plane. Rotate the sphere on empty space, then hover over h in the equation.',
 note:'For a unit sphere, the section has radius √(1 − h²). Opposite heights give identical areas. Near a pole, a slider takes over because the height projects to a point.',
 presets:[['Equator',{height:0}],['Below center',{height:-.5}],['Above center',{height:.5}],['Near the pole',{height:.95}],['Top view',{elevation:1.55}]],
 snaps:{height:[-.95,-Math.SQRT1_2,-.5,0,.5,Math.SQRT1_2,.95]},mapping:{height:{handle:'height',object:'cutting-plane'}},
 read({height:h,elevation},z){
  const rr=1-h*h;
  const lines=[['A(h) = π(1 −',['height','h²','gold'],') ≈ '+f(Math.PI*rr,2),['height','h ≈ '+f(h,2),'gold']]];
  if(z>=1.5)lines.push(['r ≈ '+f(Math.sqrt(rr),4),'Diameter ≈ '+f(2*Math.sqrt(rr),4)]);
  if(z>=2.5)lines.push(['dA / dh = −2πh ≈ '+f(-2*Math.PI*h,4)]);
  return [lines,{height:['Plane height',Math.abs(elevation)>1.48?'Adjust the height with the slider below the sphere.':'Move the plane toward zero to maximize the area.']}];
 }});
}
function frameBridge(){
 const root=document.documentElement;
 const send=(type,data)=>parent.postMessage({channel:'md8',type,data},'*');
 let api,initial,polish;
 let scheduled=false;
 function publish(view){const vp=document.getElementById('md-viewport');send('state',{view,history:api.historyState(),available:polish?.available(),box:root.getAttribute('viewBox'),snap:vp?.getAttribute('data-md-snap'),error:root.getAttribute('data-md-status')})}
 function refresh(){if(scheduled)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;publish(api.snapshot())})}
 function ready(){
  if(root.hasAttribute('data-md-error')){send('error',root.getAttribute('data-md-error'));return}
  if(!root.mathDiagrams)return;
  observer.disconnect();api=root.mathDiagrams;initial=api.snapshot();
  polish=parent.mdPresentation.native(frameElement.id,root);
  root.addEventListener('md-polish-target',e=>send('target',e.detail));
  root.addEventListener('md-change',e=>publish(e.detail));
  for(const name of ['pointerup','pointercancel','keydown'])root.addEventListener(name,refresh);
  root.addEventListener('keydown',e=>{
   if(e.key==='PageUp'||e.key==='PageDown'){e.preventDefault();send('navigate',e.key==='PageUp'?-1:1)}
   else if(e.shiftKey&&e.key.toLowerCase()==='s'&&!e.ctrlKey&&!e.metaKey){e.preventDefault();send('save',api.exportSVG())}
  });
  new MutationObserver(refresh).observe(root,{attributes:true,attributeFilter:['viewBox','data-md-status']});
  addEventListener('message',e=>{
   if(e.source!==parent||e.data?.channel!=='md8')return;
   const {type,value}=e.data;
   try{
    // Chromium can route a captured release outside an SVG frame to its parent.
    if(type==='outside'){
     const vp=document.getElementById('md-viewport');
     if(vp.getAttribute('data-md-discovery')==='drag'){
      vp.dispatchEvent(new PointerEvent(value.event,{bubbles:true,...value}));
     }
     return;
    }
    if(type==='link'){
      polish?.focus(value?.term||'','linked');
      if(value&&value.object&&!document.getElementById('md-object-'+value.object)){
        if(value.handle&&document.getElementById('md-handle-'+value.handle))api.highlight({handle:value.handle});
        else api.highlight({});
      }else api.highlight(value||{});
      return;
    }
    if(type==='init'){api.setHints(value.tips);api.setSnapPoints(value.snaps);if(value.stored)api.restore({...value.stored,theme:initial.theme})}
    if(type==='tips')api.setHints(value);
    if(type==='snap')api.setSnapPoints(value);
    if(type==='reset'||type==='undo'||type==='redo')api[type]();
    if(type==='preset')api.restore({...initial,params:{...initial.params,...value}});
    if(type==='save'){send('save',api.exportSVG());return}
    if(['in','out','fit'].includes(type)){
      const v=api.snapshot(),z=type==='fit'?1:Math.max(1,Math.min(6,v.zoom*(type==='in'?1.6:1/1.6)));
      api.restore({...v,zoom:z,offset:z===1?[0,0]:v.offset});
    }
    refresh();
   }catch(err){send('error',err.message)}
  });
  send('ready');
 }
 const observer=new MutationObserver(ready);observer.observe(root,{attributes:true,attributeFilter:['data-md-error','data-md-ready']});ready();
}
function mountNative(demo,stored){
 const frame=document.createElement('iframe');frame.title=demo.title;frame.id=demo.id;frame.style.opacity='0';frame.setAttribute('scrolling','no');stage.replaceChildren(frame);
 let view=stored,links={},key='',ready=false,pending=[],marker='',mode='idle';
 const snaps=()=>preferences.snap?demo.snaps:{};
 function send(type,value){
  if(!ready){pending.push([type,value]);return}
  frame.contentWindow?.postMessage({channel:'md8',type,value},'*');
 }
 function action(type,value){
  if(type==='presentation'){send('link',{});send('tips',preferences.tips&&!preferences.reading);return}
  if(type==='link'){if(mode==='drag')return;key=links[value]?value:'';mode=key?'linked':'idle';describe(key,links,'',mode);send('link',key?{...demo.mapping[key],term:key}:{});return}
  send(type,type==='snap'?snaps():type==='tips'?value&&!preferences.reading:value);
 }
 function receive(e){
  if(e.source!==frame.contentWindow||e.data?.channel!=='md8')return;
  const {type,data}=e.data;
  if(type==='ready'){
   ready=true;frame.style.opacity='1';send('init',{tips:preferences.tips&&!preferences.reading,snaps:snaps(),stored});for(const args of pending)send(...args);pending=[];
  }else if(type==='state'){
   view=data.view;
   const b=data.box.split(/\s+/).map(Number);if(b.length===4&&b[2]>0&&b[3]>0){const ratio=b[2]+' / '+b[3];if(frame.style.aspectRatio!==ratio)frame.style.aspectRatio=ratio;}
   const [rows,info]=demo.read(view.params,view.zoom);links=Object.fromEntries(Object.entries(info).filter(([k])=>!data.available||data.available.includes(k)));if(!links[key])key='';
   marker=data.snap?'Snap · '+f(view.params[data.snap],3):data.error||'';
   status(view.zoom,view.params,data.history.undo,data.history.redo);equations(rows,links);describe(key,links,marker,mode);
  }else if(type==='target'){
   key=data.key&&links[data.key]?data.key:'';mode=data.mode||'idle';
   describe(key,links,marker,mode);
  }else if(type==='save')download(data);
  else if(type==='navigate')go(current+data);
  else if(type==='error')showError(data);
 }
 function outside(e){
  if(!ready||e.pointerType==='touch')return;
  const r=frame.getBoundingClientRect();
  if(e.clientX>=r.x&&e.clientX<=r.right&&e.clientY>=r.y&&e.clientY<=r.bottom)return;
  if(e.type==='pointermove'&&!e.buttons)return;
  send('outside',{event:e.type,clientX:e.clientX-r.x,clientY:e.clientY-r.y,pointerId:e.pointerId,pointerType:e.pointerType,buttons:e.buttons,altKey:e.altKey});
 }
 const events=['pointerup','pointercancel','pointermove'];
 events.forEach(name=>addEventListener(name,outside,true));
 addEventListener('message',receive);
 (async()=>{
  const raw=Uint8Array.from(atob(embedded[demo.id].gzip),c=>c.charCodeAt(0));
  const doc=await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
  if(!frame.isConnected)return;
  // Use a same-origin document for the trusted embedded exports. This avoids
  // double translation of touch coordinates in Chromium's separate SVG frames.
  const win=frame.contentWindow,owner=win.document;
  const node=new win.DOMParser().parseFromString(doc,'image/svg+xml').documentElement;
  const cfg=node.querySelector('#md-config'),config=JSON.parse(cfg.textContent);config.theme=resolvedTheme;config.continuousDrag=true;const preset=demo.presets.find(p=>p[0]===requestPresets[demo.id]);if(preset)config.params={...config.params,...preset[1]};cfg.textContent=JSON.stringify(config);
  node.querySelector('#md-poster')?.setAttribute('visibility','hidden');
  const scripts=Array.from(node.querySelectorAll('script'),n=>{n.remove();return n.textContent});
  const root=owner.importNode(node,true);
  owner.replaceChild(root,owner.documentElement);
  for(const code of [...scripts,'('+frameBridge.toString()+')();']){
   const el=owner.createElementNS(ns,'script');el.textContent=code;root.appendChild(el);el.remove();
  }
 })().catch(e=>{if(frame.isConnected)showError(e.message)});
 return {action,exportSVG:()=>{const api=frame.contentDocument?.documentElement?.mathDiagrams;if(!api)throw Error('Diagram not ready');return api.exportSVG()},snapshot:()=>view,destroy(){events.forEach(name=>removeEventListener(name,outside,true));removeEventListener('message',receive);}};
}
