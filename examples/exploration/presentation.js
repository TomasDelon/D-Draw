// Presentation is independent of mathematical state and SVG serialization.
const presentation=(()=>{
 const ease='cubic-bezier(.25,.65,.35,1)', reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
 const decimal=(v,d=2)=>{const s=Number(v).toFixed(d);return (+s===0?s.replace(/^-/,''):s).replace('-','−')};
 const textKey=s=>String(s??'').replace(/[−-]?\d+(?:\.\d+)?(?:e[+−-]?\d+)?/gi,'#');
 function focusTimer(paint,wait=240){
  let timer,key='',mode='',deep='';
  const set=(k='',m='hover')=>{
   if(k===key&&m===mode)return;
   clearTimeout(timer);key=k;mode=m;deep='';paint(key,deep);
   if(!key)return;
   if(document.documentElement.dataset.presentation==='reading')return;
   if(['drag','keyboard','touch'].includes(mode)){deep=key;paint(key,deep)}
   else timer=setTimeout(()=>{deep=key;paint(key,deep)},mode==='linked'?180:wait);
  };
  return {set,refresh:()=>paint(key,deep),clear:()=>set('','idle'),destroy:()=>clearTimeout(timer)};
 }
 // Frame-rate independent filtering of pointer coordinates, not model values.
 // Constraints are evaluated by the existing player after each filtered sample.
 // The actual final pointer position is committed before pointerup.
 function pointerFilter(root){
  const win=root.ownerDocument.defaultView, pointers=new Map(),controller=new win.AbortController();
  let raf=0,last=0,multiple=false,dispatching=false;
  const listen=(el,k,fn)=>el.addEventListener(k,fn,{capture:true,signal:controller.signal});
  const stop=()=>{if(raf)win.cancelAnimationFrame(raf);raf=0;last=0};
  function emit(p,x,y){
   const e=p.event;if(!e)return;dispatching=true;
   try{root.dispatchEvent(new win.PointerEvent('pointermove',{bubbles:true,cancelable:true,pointerId:e.pointerId,pointerType:e.pointerType,
    clientX:x,clientY:y,buttons:e.buttons,button:-1,isPrimary:e.isPrimary,pressure:e.pressure,
    altKey:e.altKey,shiftKey:e.shiftKey,ctrlKey:e.ctrlKey,metaKey:e.metaKey}))}finally{dispatching=false}
  }
  function tick(now){
   raf=0;const dt=last?Math.min(50,Math.max(1,now-last)):16.7;last=now;
   let more=false;
   for(const p of pointers.values()){
    const e=p.event;if(!e)continue;
    const k=1-Math.exp(-dt/9),dx=e.clientX-p.x,dy=e.clientY-p.y;
    if(Math.hypot(dx,dy)<.15){p.x=e.clientX;p.y=e.clientY;emit(p,p.x,p.y);p.event=null}
    else{p.x+=dx*k;p.y+=dy*k;emit(p,p.x,p.y);more=true}
   }
   if(more)raf=win.requestAnimationFrame(tick);else last=0;
  }
  listen(root,'pointerdown',e=>{
   if(e.button!==0||win.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
   if(pointers.size){for(const p of pointers.values())if(p.event){emit(p,p.event.clientX,p.event.clientY);p.event=null}stop();multiple=true}
   pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,event:null});
  });
  listen(root,'pointermove',e=>{
   const p=pointers.get(e.pointerId);if(!p||multiple||dispatching)return;
   e.stopImmediatePropagation();if(e.cancelable)e.preventDefault();p.event=e;
   if(!raf){const k=1-Math.exp(-16.7/9);p.x+=(e.clientX-p.x)*k;p.y+=(e.clientY-p.y)*k;emit(p,p.x,p.y);raf=win.requestAnimationFrame(tick)}
  });
  function release(e,commit){
   const p=pointers.get(e.pointerId);if(!p)return;
   if(commit&&!multiple&&p.event)emit(p,e.clientX,e.clientY);
   pointers.delete(e.pointerId);if(!pointers.size){stop();multiple=false}
  }
  listen(root,'pointerup',e=>release(e,true));listen(root,'pointercancel',e=>release(e,false));listen(root,'lostpointercapture',e=>release(e,false));
  listen(win,'blur',()=>{pointers.clear();multiple=false;stop()});
  return ()=>{controller.abort();pointers.clear();stop()};
 }
 function assignIds(nodes){
  const counts=new Map();
  for(const n of nodes){const base=[n.localName,n.getAttribute('data-link')||'',n.localName==='text'?textKey(n.textContent):''].join('|');
   const i=counts.get(base)||0;counts.set(base,i+1);n._mdKey=base+'|'+i}
 }
 function semanticColor(n){
  const vals=[n.getAttribute('color'),n.getAttribute('stroke'),n.getAttribute('fill')];
  return vals.find(v=>v&&v!=='none'&&v!=='transparent')||'#223238';
 }
 // Keep actual nodes and their transition state rather than destroying them
 // whenever a coordinate or number changes. Exiting nodes cannot receive input.
 function reconcile(parent,fragment,{animate=true}={}){
  const next=Array.from(fragment.children);assignIds(next);
  const old=new Map(Array.from(parent.children).map(n=>[n._mdKey,n]));let cursor=parent.firstChild;
  const motion=animate&&!reduced(),initial=!parent.hasChildNodes();
  for(const item of next){
   let n=old.get(item._mdKey);if(n){old.delete(item._mdKey);clearTimeout(n._mdExit);
    if(n.hasAttribute('data-md-exiting')){n.getAnimations().forEach(a=>a.cancel());n.style.removeProperty('pointer-events');n.removeAttribute('data-md-exiting');}
    for(const a of Array.from(n.attributes))if(!['class','style','data-md-exiting'].includes(a.name)&&!item.hasAttribute(a.name))n.removeAttribute(a.name);
    for(const a of item.attributes)if(a.name!=='class'&&a.name!=='style'&&n.getAttribute(a.name)!==a.value)n.setAttribute(a.name,a.value);
    if(n.localName==='text'&&n.textContent!==item.textContent)n.textContent=item.textContent;
   }else{n=item;if(motion&&!initial)n.animate([{opacity:0},{opacity:n.getAttribute('opacity')??1}],{duration:160,easing:ease})}
   n.style.setProperty('--md-base',n.getAttribute('opacity')??1);n.style.color=semanticColor(n);n.style.setProperty('--md-width',(n.getAttribute('stroke-width')||1.9)+'px');
   if(n!==cursor)parent.insertBefore(n,cursor);cursor=n.nextSibling;
  }
  for(const n of old.values()){
   if(n.hasAttribute('data-md-exiting'))continue;
   if(!motion){n.remove();continue}
   n.setAttribute('data-md-exiting','');n.style.pointerEvents='none';n.animate([{opacity:getComputedStyle(n).opacity},{opacity:0}],{duration:140,easing:ease,fill:'forwards'});
   n._mdExit=setTimeout(()=>n.remove(),150);
  }
 }
 // Formula quantities declare their mathematical ranges. Fixed constants
 // need no reserved sign/integer column. The invisible sizer uses the exact
 // font and punctuation, not an estimate in ch units.
 function numberTokens(text,ranges=[]){
  const re=/[−-]?\d+\.\d+(?:e[+−-]?\d+)?|[−-]?\d+(?=\s+(?:nodes?|common points?|solutions?))|(?<=\bn\s=\s)\d+/gi;
  const parts=[];let start=0,i=0;
  for(const m of text.matchAll(re)){
   if(m.index>start)parts.push({text:text.slice(start,m.index)});
   const value=m[0],range=ranges[i++],decimals=value.match(/\.(\d+)/)?.[1].length||0;
   let reserve=value;
   if(range&&!/e/i.test(value)){
    const [lo,hi]=range,abs=Math.max(Math.abs(lo),Math.abs(hi));
    const maxDigits=Math.max(String(Math.floor(abs+.5*10**-decimals)).length,value.replace(/^[−-]/,'').split('.')[0].length);
    reserve=(lo<0?'−':'')+'8'.repeat(maxDigits)+(decimals?'.'+'8'.repeat(decimals):'');
   }else if(!/e/i.test(value))reserve=value.replace(/\d/g,'8');
   parts.push({text:value,number:true,reserve,range});start=m.index+value.length;
  }
  if(start<text.length)parts.push({text:text.slice(start)});
  return parts;
 }
 function setTerm(n,text,ranges=[]){
  const signature=JSON.stringify([text,ranges]);if(n._mdText===signature)return;n._mdText=signature;
  const tokens=numberTokens(text,ranges);
  for(let i=0;i<tokens.length;i++){
   const t=tokens[i],s=n.children[i]||document.createElement('span');
   s.className=t.number?'numeric':'';s.style.removeProperty('width');
   if(t.number){
    s.dataset.reserve=t.reserve;
    if(t.range)s.dataset.range=t.range.join(',');else delete s.dataset.range;
    let v=s.firstElementChild;if(!v||s.children.length!==1){v=document.createElement('span');v.className='digits';s.replaceChildren(v)}
    if(v.textContent!==t.text)v.textContent=t.text;
   }else{s.removeAttribute('data-reserve');delete s.dataset.range;if(s.textContent!==t.text||s.children.length)s.textContent=t.text}
   if(!s.isConnected)n.append(s);
  }
  while(n.children.length>tokens.length)n.lastChild.remove();
 }
 // Interpolate an offset relative to the moving mathematical anchor, never
 // the anchor itself. Only a genuine label-placement change is animated.
 const labelDuration=65;
 function labelOffset(old,target,now,animate){
  const current=old?old.from.map((v,i)=>{const a=Math.min(1,Math.max(0,(now-old.time)/labelDuration));return v+(old.to[i]-v)*(1-(1-a)**3)}):target;
  if(!old||!animate)return {from:target,to:target,time:now};
  if(Math.hypot(target[0]-old.to[0],target[1]-old.to[1])<.2)return old;
  if(Math.hypot(target[0]-current[0],target[1]-current[1])<4)return {from:target,to:target,time:now};
  return {from:current,to:target,time:now};
 }
 function sampleOffset(s,now){const a=Math.min(1,Math.max(0,(now-s.time)/labelDuration)),t=1-(1-a)**3;return s.from.map((v,i)=>v+(s.to[i]-v)*t)}
 function screenDistance(p,a,b=a){
  const u=b[0]-a[0],v=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*u+(p[1]-a[1])*v)/(u*u+v*v||1)));
  return Math.hypot(p[0]-a[0]-t*u,p[1]-a[1]-t*v);
 }
 function native(id,root){
  const doc=root.ownerDocument,win=doc.defaultView,vp=root.querySelector('#md-viewport'),art=root.querySelector('#md-art');
  if(!vp||!art)return null;
  const neutral=root.mathDiagrams.snapshot().theme==='dark'?'#ededed':'#202020';
  const palette={triangle:{x:neutral,'side-AB':neutral,'side-BC':neutral,'side-CA':neutral},vector:{vector:'#528ebc',vectorX:'#528ebc',direction:neutral,angle:neutral,residual:'#cd9256'},secant:{h:'#cd9256',secant:'#cd9256'},sphere:{height:'#ce934e','cutting-plane':'#ce934e'}}[id]||{};
  const keyFor=(o,h)=>id==='triangle'?(o?.startsWith('side-')?o.slice(5):h==='x'?'x':''):id==='vector'?(o||({vectorX:'vector',angle:'direction'}[h])):id==='secant'?(o||h?'h':''):id==='sphere'?(o||h?'height':''):'';
  const normKey=k=>k?.startsWith('side-')?k.slice(5):k;
  const style=doc.createElementNS(ns,'style');style.textContent=`
   #md-art [data-polish-role]{transition:opacity 190ms ${ease},stroke-width 130ms ${ease}}
   #md-art [data-polish-dim="context"]{opacity:calc(var(--md-base,1)*.80)}
   #md-art [data-polish-dim="unrelated"]{opacity:calc(var(--md-base,1)*.52)}
   #md-art [data-polish-hot]:not([data-tex]){stroke-width:calc(var(--md-width,1.9px)*1.10)}
   #md-viewport #md-handles > circle,#md-viewport #md-objects > g > :first-child{opacity:var(--polish-cue,0)!important;transition:opacity 150ms ${ease}!important}
   #md-viewport #md-objects > g > :first-child{stroke-opacity:1!important;fill-opacity:.035!important}
   #md-viewport[data-md-snap] #md-handles > [data-md-highlight]{fill-opacity:.20!important}
   #md-tooltip{visibility:visible!important;opacity:1;transition:opacity 140ms;pointer-events:none}
   #md-tooltip rect{fill:${root.mathDiagrams.snapshot().theme==='dark'?'#252d30':'#fcfcfc'};stroke:${neutral};stroke-opacity:.18;opacity:.97}
   #md-tooltip text{fill:${neutral}}
   #md-viewport:not([data-polish-target]) #md-tooltip,#md-tooltip[visibility="hidden"]{opacity:0!important}
   @media(prefers-reduced-motion:reduce){#md-art [data-polish-role],#md-tooltip,#md-viewport #md-handles > circle,#md-viewport #md-objects > g > :first-child{transition:none!important}}`;
  vp.append(style);
  const cleanup=pointerFilter(vp);
  let previous=new Map(),previousArtwork=new Map(),artRoot,focusKey='',deepKey='',lastNativeFormula;
  const ghosts=doc.createElementNS(ns,'g');ghosts.setAttribute('pointer-events','none');ghosts.setAttribute('aria-hidden','true');vp.insertBefore(ghosts,art.nextSibling);
  const related=(n,k)=>String(n.dataset.polishRole||'').split(' ').includes(k);
  function classify(n,index){
   const tag=n.localName,tex=n.getAttribute('data-tex')||'',stroke=n.getAttribute('stroke'),fill=n.getAttribute('fill'),c=semanticColor(n);
   if(['defs','title','desc'].includes(tag)||tag==='rect'&&fill==='#fcfcfc'||tag==='rect'&&fill==='#101010'||fill==='none'&&stroke==='none'&&tag==='circle')return '';
   if(id==='triangle'){
    if(tex==='C')return 'x AB BC CA';if(tex==='A')return 'AB CA';if(tex==='B')return 'AB BC';
    if(n.hasAttribute('data-altitude'))return n.getAttribute('data-altitude')+' x';
    const side= root.mathDiagrams.snapshot().params.side;
    if(tex.startsWith('H_')||c==='#cd9256'||c==='#528ebc')return side!=='none'?side+' x':'context';
    if(tag==='circle'){const x=+n.getAttribute('cx');return Math.abs(x-130)<.1?'AB CA':Math.abs(x-390)<.1?'AB BC':'x BC CA AB'}
    return 'context';
   }
   if(id==='vector'){
    if(tex==='v'||tex.includes('v=p')||c==='#528ebc')return 'vector';
    if(tex==='p'||tex==='p=0'||c==='#58a398'||tex.startsWith('D='))return 'direction residual';
    if(c==='#cd9256')return 'residual';
    if(tag==='line'&&stroke==='currentColor')return 'direction';return 'context';
   }
   if(id==='secant'){
    if(tex==='Q'||c==='#cd9256'||tex.startsWith('m_{PQ}\\approx'))return 'h';
    if(tag==='circle'){
     const h=vp.querySelector('#md-handle-h');
     if(h&&Math.hypot(+n.getAttribute('cx')-+h.getAttribute('cx'),+n.getAttribute('cy')-+h.getAttribute('cy'))<1)return 'h';
     return 'context';
    }
    if(c==='#528ebc')return 'curve';if(c==='#58a398'||tex.startsWith("f'("))return 'tangent';
    return 'context';
   }
   if(id==='sphere'){
    const rgb=c.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
    if(rgb){const [r,g,b]=rgb.slice(1).map(x=>parseInt(x,16));return r>g&&g>b?'height':'surface'}
    return 'context';
   }
   return 'context';
  }
  function paint(k,d){
   focusKey=k||'';deepKey=d||'';
   for(const n of artRoot?.querySelectorAll('[data-polish-role]')||[]){
    const role=n.dataset.polishRole;if(!role)continue;
    const hit=related(n,focusKey);if(hit&&focusKey&&id!=='sphere'&&role!=='context'&&!n.hasAttribute('data-tex')&&n.hasAttribute('stroke-width'))n.setAttribute('data-polish-hot','');else n.removeAttribute('data-polish-hot');
    if(!deepKey||related(n,deepKey))n.removeAttribute('data-polish-dim');
    else n.setAttribute('data-polish-dim',role==='context'?'context':'unrelated');
   }
  }
  const timer=focusTimer(paint);
  let hoverPoint=null,interactionMode='idle',chosen={},lastNotice='';
  function screenPoint(node,x,y){const m=node.getScreenCTM();if(!m)return [Infinity,Infinity];const p=new win.DOMPoint(x,y).matrixTransform(m);return [p.x,p.y]}
  function geometryTargets(){
   const out=[];
   for(const n of vp.querySelectorAll('#md-handles > [data-handle]'))out.push({node:n,handle:n.dataset.handle,points:[screenPoint(n,+n.getAttribute('cx'),+n.getAttribute('cy'))]});
   for(const n of vp.querySelectorAll('[data-md-object]')){
    if(!n.points?.length)continue;const pts=Array.from(n.points,p=>screenPoint(n,p.x,p.y));if(n.localName==='polygon')pts.push(pts[0]);
    out.push({node:n.previousElementSibling,object:n.dataset.mdObject,points:pts});
   }
   return out;
  }
  function distance(t,p){if(!p)return Infinity;return t.points.length===1?screenDistance(p,t.points[0]):Math.min(...t.points.slice(1).map((b,i)=>screenDistance(p,t.points[i],b)))}
  function cue(){
   const targets=geometryTargets(),hover=interactionMode==='hover',reading=document.documentElement.dataset.presentation==='reading';
   for(const t of targets){
    const selected=t.handle?chosen.handle===t.handle:chosen.object===t.object;
    const d=distance(t,hoverPoint),near=hover&&t.handle&&!reading?Math.max(0,1-d/34)*.36:0;
    t.node.style.setProperty('--polish-cue',selected?(t.handle?.92:.58):near);
   }
   vp.toggleAttribute('data-polish-target',!!(chosen.handle||chosen.object));
  }
  function select(detail={},notify=true){
   interactionMode=detail.mode||'idle';
   chosen={handle:detail.handle,object:detail.object};
   if(interactionMode==='hover'){
    const all=geometryTargets().map(t=>({...t,d:distance(t,hoverPoint)})).filter(t=>t.d<=(t.handle?12:7));
    all.sort((a,b)=>(a.d+(a.handle?0:100))-(b.d+(b.handle?0:100)));
    chosen=all[0]||{};
   }else if(interactionMode==='idle')chosen={};
   const k=keyFor(chosen.object,chosen.handle)||'';
   timer.set(k,interactionMode);cue();
   const detailOut={key:k,mode:interactionMode,handle:chosen.handle,object:chosen.object},notice=JSON.stringify(detailOut);
   if(notify&&notice!==lastNotice){lastNotice=notice;root.dispatchEvent(new win.CustomEvent('md-polish-target',{detail:detailOut}))}
  }
  function hoverAt(e){
   if(e.pointerType==='touch'||e.buttons||interactionMode==='drag')return;
   hoverPoint=[e.clientX,e.clientY];select({mode:'hover'});
  }
  vp.addEventListener('pointerenter',hoverAt,true);vp.addEventListener('pointermove',hoverAt,true);
  vp.addEventListener('pointerleave',()=>{hoverPoint=null;if(interactionMode==='hover')select({mode:'idle'})});
  function overlays(){
   for(const n of vp.querySelectorAll('#md-handles > [data-handle]')){const c=palette[n.getAttribute('data-handle')]||neutral;n.setAttribute('stroke',c);n.setAttribute('fill',c)}
   for(const g of vp.querySelectorAll('#md-objects > g')){const target=g.lastElementChild,k=target?.getAttribute('data-md-object'),n=g.firstElementChild;if(!n||!k)continue;
    const c=id==='triangle'&&root.mathDiagrams.snapshot().params.side===normKey(k)?'#528ebc':palette[k]||neutral;n.setAttribute('stroke',c);if(n.getAttribute('fill')!=='none')n.setAttribute('fill',c)}
  }
  function update(){
   overlays();cue();const next=art.firstElementChild;if(!next||next===artRoot)return;
   const oldRoot=artRoot;artRoot=next;const list=Array.from(next.children),seen=new Map(),current=new Map(),now=win.performance.now(),animated=!win.matchMedia('(prefers-reduced-motion: reduce)').matches;
   const oldArtwork=previousArtwork;previousArtwork=new Map();const counts=new Map();
   // The symbolic sphere equation is invariant. Its measured height is shown
   // in the fixed-precision gallery readout rather than an intermittently appended suffix.
   if(id==='sphere'){
    const n=list.find(n=>n.getAttribute('data-tex')?.startsWith('x^2+y^2=1-h^2'));
    if(n&&!lastNativeFormula)lastNativeFormula=n.cloneNode(true);
    if(n&&lastNativeFormula&&n.getAttribute('data-tex')!==lastNativeFormula.getAttribute('data-tex')){const m=lastNativeFormula.cloneNode(true);n.replaceWith(m);list[list.indexOf(n)]=m}
   }
   // The plot clip group contains all three curves. Classify its leaves,
   // never the entire group as the secant: the other curves must stay distinct.
   if(id==='secant')for(const n of list.filter(n=>n.localName==='g'&&!n.hasAttribute('data-tex'))){
    for(const child of n.querySelectorAll('path,line,polyline,circle')){
     child.dataset.polishRole=classify(child,0);child.style.setProperty('--md-base',child.getAttribute('opacity')??1);child.style.setProperty('--md-width',(child.getAttribute('stroke-width')||1.9)+'px');
    }
   }
   for(const [index,n] of list.entries()){
    if(id==='secant'&&n.localName==='g'&&!n.hasAttribute('data-tex'))continue;
    const role=classify(n,index);if(!role)continue;n.dataset.polishRole=role;
    n.style.setProperty('--md-base',n.getAttribute('opacity')??1);n.style.setProperty('--md-ink',semanticColor(n));n.style.setProperty('--md-width',(n.getAttribute('stroke-width')||1.9)+'px');
    const tex=n.getAttribute('data-tex');
    if(id!=='sphere'){
     const base=[n.localName,role,tex?textKey(tex):'',n.getAttribute('stroke')||'',n.getAttribute('data-altitude')||''].join('|'),i=counts.get(base)||0;counts.set(base,i+1);const k=base+'|'+i;previousArtwork.set(k,n);
     if(animated&&oldRoot&&!tex&&!oldArtwork.has(k))n.animate([{opacity:0},{opacity:n.getAttribute('opacity')??1}],{duration:160,easing:ease});
     oldArtwork.delete(k);
    }
    if(tex){
     const svg=n.querySelector('svg'),x=Number(svg?.getAttribute('x')),y=Number(svg?.getAttribute('y'));
     if(!Number.isFinite(x)||!Number.isFinite(y))continue;
     const base=textKey(tex),i=seen.get(base)||0;seen.set(base,i+1);const k=base+'|'+i,old=previous.get(k);
     const hk=id==='triangle'&&tex==='C'?'x':id==='secant'&&tex==='Q'?'h':id==='vector'?(tex==='v'||tex.includes('v=p')?'vectorX':tex.startsWith('D=')?'angle':''):'',h=hk&&vp.querySelector('#md-handle-'+hk);
     let anchor=h?[+h.getAttribute('cx'),+h.getAttribute('cy')]:null;
     if(id==='triangle'&&tex.startsWith('H_')){const a=next.querySelector('[data-altitude]');if(a)anchor=[+a.getAttribute('x2'),+a.getAttribute('y2')]}
     const dragging=vp.getAttribute('data-md-discovery')==='drag';
     if(anchor){
      const target=[x-anchor[0],y-anchor[1]],track=labelOffset(old?.track,target,now,animated&&dragging),from=sampleOffset(track,now),remaining=Math.max(0,labelDuration-(now-track.time));
      const dx=from[0]-target[0],dy=from[1]-target[1];
      if(animated&&remaining>0&&Math.hypot(dx,dy)>.2)n.animate([{transform:'translate('+dx+'px,'+dy+'px)'},{transform:'translate(0px,0px)'}],{duration:remaining,easing:'cubic-bezier(.16,1,.3,1)'});
      current.set(k,{track,x,y});
     }else{
      // A label without a known anchor follows the updated geometry directly
      // during drag; preset-driven repositioning may use a short ease-out.
      if(animated&&old&&!dragging&&Math.hypot(old.x-x,old.y-y)>4)n.animate([{transform:'translate('+(old.x-x)+'px,'+(old.y-y)+'px)'},{transform:'translate(0px,0px)'}],{duration:65,easing:'cubic-bezier(.16,1,.3,1)'});
      else if(animated&&!old&&previous.size)n.animate([{opacity:0},{opacity:1}],{duration:160,easing:ease});
      current.set(k,{x,y});
     }
    }
   }
   if(animated&&oldRoot&&oldArtwork.size&&id!=='sphere'){
    const leaving=oldRoot.cloneNode(false);leaving.removeAttribute('id');leaving.setAttribute('aria-hidden','true');
    for(const n of oldArtwork.values()){const copy=n.cloneNode(true);copy.removeAttribute('data-polish-hot');copy.removeAttribute('data-polish-dim');leaving.append(copy)}
    ghosts.append(leaving);const a=leaving.animate([{opacity:1},{opacity:0}],{duration:140,easing:ease,fill:'forwards'});a.onfinish=()=>leaving.remove();
   }
   previous=current;timer.refresh();
  }
  function focus(k,mode){
   if(mode==='linked'){interactionMode=k?'linked':'idle';hoverPoint=null;chosen={};if(k){const candidates=geometryTargets().filter(t=>keyFor(t.object,t.handle)===k);chosen={handle:candidates.find(t=>t.handle)?.handle,object:candidates.find(t=>t.object)?.object}}cue()}
   timer.set(k,mode);
  }
  root.addEventListener('md-target',e=>select(e.detail));root.addEventListener('md-change',update);
  root.addEventListener('pointerup',()=>{for(const n of art.querySelectorAll('[data-tex]'))n.getAnimations().forEach(a=>a.cancel())});
  update();
  const destroy=()=>{timer.destroy();cleanup();ghosts.remove()};win.addEventListener('pagehide',destroy,{once:true});
  return {focus,available:()=>{
   if(id==='triangle')return ['x','AB','BC','CA'];if(id==='sphere')return ['height'];if(id==='secant')return ['h'];
   return ['vector','direction',...(vp.querySelector('#md-object-residual')?['residual']:[])];
  },destroy};
 }
 return {decimal,focusTimer,pointerFilter,reconcile,semanticColor,numberTokens,setTerm,native,labelOffset,sampleOffset};
})();
