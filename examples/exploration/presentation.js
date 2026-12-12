// Presentation is independent of mathematical state and SVG serialization.
const presentation=(()=>{
 const ease='cubic-bezier(.22,.61,.36,1)', reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
 const decimal=(v,d=2)=>{const s=Number(v).toFixed(d);return (+s===0?s.replace(/^-/,''):s).replace('-','−')};
 const textKey=s=>String(s??'').replace(/[−-]?\d+(?:\.\d+)?(?:e[+−-]?\d+)?/gi,'#');
 function focusTimer(paint,wait=250){
  let timer,key='',mode='',deep='';
  const set=(k='',m='hover')=>{
   if(k===key&&m===mode)return;
   clearTimeout(timer);key=k;mode=m;deep='';paint(key,deep);
   if(!key)return;
   if(['drag','keyboard','touch'].includes(mode)){deep=key;paint(key,deep)}
   else timer=setTimeout(()=>{deep=key;paint(key,deep)},wait);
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
    const k=1-Math.exp(-dt/19),dx=e.clientX-p.x,dy=e.clientY-p.y;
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
   if(!raf)raf=win.requestAnimationFrame(tick);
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
   n.style.setProperty('--md-base',n.getAttribute('opacity')??1);n.style.color=semanticColor(n);
   if(n!==cursor)parent.insertBefore(n,cursor);cursor=n.nextSibling;
  }
  for(const n of old.values()){
   if(n.hasAttribute('data-md-exiting'))continue;
   if(!motion){n.remove();continue}
   n.setAttribute('data-md-exiting','');n.style.pointerEvents='none';n.animate([{opacity:getComputedStyle(n).opacity},{opacity:0}],{duration:140,easing:ease,fill:'forwards'});
   n._mdExit=setTimeout(()=>n.remove(),150);
  }
 }
 // Numbers have fixed sign and integer columns. CSS tabular numerals keep the
 // decimal column and surrounding expression stable; scientific readouts are
 // kept distinct rather than rounding tiny nonzero values to an exact zero.
 function numberTokens(text){
  const re=/[−-]?\d+\.\d+(?:e[+−-]?\d+)?|[−-]?\d+(?=\s+(?:nodes?|common points?|solutions?))|(?<=\bn\s=\s)\d+/gi;
  const parts=[];let start=0;
  for(const m of text.matchAll(re)){
   if(m.index>start)parts.push({text:text.slice(start,m.index)});
   const value=m[0],digits=value.replace(/^[−-]/,'').split(/[.e]/i)[0].length;
   const decimals=value.match(/\.(\d+)/)?.[1].length||0,exp=/e/i.test(value);
   const capacity=Math.max(digits,/[°%]/.test(text)?3:2);
   parts.push({text:value,number:true,width:capacity+decimals+(decimals?.5:0)+.85+(exp?4:0)});start=m.index+value.length;
  }
  if(start<text.length)parts.push({text:text.slice(start)});
  return parts;
 }
 function setTerm(n,text){
  if(n._mdText===text)return;n._mdText=text;
  const tokens=numberTokens(text);
  for(let i=0;i<tokens.length;i++){
   const t=tokens[i],s=n.children[i]||document.createElement('span');
   s.className=t.number?'numeric':'';s.textContent=t.text;s.style.width=t.number?t.width+'ch':'';
   if(!s.isConnected)n.append(s);
  }
  while(n.children.length>tokens.length)n.lastChild.remove();
 }
 function native(id,root){
  const doc=root.ownerDocument,win=doc.defaultView,vp=root.querySelector('#md-viewport'),art=root.querySelector('#md-art');
  if(!vp||!art)return null;
  const palette={triangle:{x:'#202020','side-AB':'#202020','side-BC':'#202020','side-CA':'#202020'},vector:{vector:'#528ebc',vectorX:'#528ebc',direction:'#202020',angle:'#202020',residual:'#cd9256'},secant:{h:'#cd9256',secant:'#cd9256'},sphere:{height:'#ce934e','cutting-plane':'#ce934e'}}[id]||{};
  const keyFor=(o,h)=>id==='triangle'?(o?.startsWith('side-')?o.slice(5):h==='x'?'x':''):id==='vector'?(o||({vectorX:'vector',angle:'direction'}[h])):id==='secant'?(o||h?'h':''):id==='sphere'?(o||h?'height':''):'';
  const normKey=k=>k?.startsWith('side-')?k.slice(5):k;
  const style=doc.createElementNS(ns,'style');style.textContent=`#md-art [data-polish-role]{transition:opacity 180ms ${ease},filter 120ms ${ease}} #md-art [data-polish-dim="context"]{opacity:calc(var(--md-base,1)*.65)} #md-art [data-polish-dim="unrelated"]{opacity:calc(var(--md-base,1)*.30)} #md-art [data-polish-hot]{filter:drop-shadow(0 0 1.4px var(--md-ink,currentColor))} #md-tooltip{visibility:visible!important;opacity:1;transition:opacity 140ms} #md-tooltip[visibility="hidden"]{opacity:0;pointer-events:none} @media(prefers-reduced-motion:reduce){#md-art [data-polish-role],#md-tooltip{transition:none!important}}`;vp.append(style);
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
    if(tex==='Q'||c==='#cd9256'||n.querySelector('[stroke="#cd9256"]'))return 'h';
    if(tex.startsWith('m_{PQ}'))return 'h';
    if(tex==='P'||n.querySelector('[stroke="#528ebc"]')||tex.startsWith('f\'('))return 'context';return 'context';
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
   for(const n of artRoot?.children||[]){
    const role=n.dataset.polishRole;if(!role)continue;
    const hit=related(n,focusKey);if(hit&&focusKey&&id!=='sphere')n.setAttribute('data-polish-hot','');else n.removeAttribute('data-polish-hot');
    if(!deepKey||related(n,deepKey))n.removeAttribute('data-polish-dim');
    else n.setAttribute('data-polish-dim',role==='context'?'context':'unrelated');
   }
  }
  const timer=focusTimer(paint);
  function overlays(){
   for(const n of vp.querySelectorAll('#md-handles > [data-handle]')){const c=palette[n.getAttribute('data-handle')]||'#202020';n.setAttribute('stroke',c);n.setAttribute('fill',c)}
   for(const g of vp.querySelectorAll('#md-objects > g')){const target=g.lastElementChild,k=target?.getAttribute('data-md-object'),n=g.firstElementChild;if(!n||!k)continue;
    const c=id==='triangle'&&root.mathDiagrams.snapshot().params.side===normKey(k)?'#528ebc':palette[k]||'#202020';n.setAttribute('stroke',c);if(n.getAttribute('fill')!=='none')n.setAttribute('fill',c)}
  }
  function update(){
   overlays();const next=art.firstElementChild;if(!next||next===artRoot)return;
   const oldRoot=artRoot;artRoot=next;const list=Array.from(next.children),seen=new Map(),current=new Map(),now=win.performance.now(),animated=!win.matchMedia('(prefers-reduced-motion: reduce)').matches;
   const oldArtwork=previousArtwork;previousArtwork=new Map();const counts=new Map();
   // The symbolic sphere equation is invariant. Its measured height is shown
   // in the fixed-precision gallery readout rather than an intermittently appended suffix.
   if(id==='sphere'){
    const n=list.find(n=>n.getAttribute('data-tex')?.startsWith('x^2+y^2=1-h^2'));
    if(n&&!lastNativeFormula)lastNativeFormula=n.cloneNode(true);
    if(n&&lastNativeFormula&&n.getAttribute('data-tex')!==lastNativeFormula.getAttribute('data-tex')){const m=lastNativeFormula.cloneNode(true);n.replaceWith(m);list[list.indexOf(n)]=m}
   }
   for(const [index,n] of list.entries()){
    const role=classify(n,index);if(!role)continue;n.dataset.polishRole=role;
    n.style.setProperty('--md-base',n.getAttribute('opacity')??1);n.style.setProperty('--md-ink',semanticColor(n));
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
     let from=[x,y];if(old){const a=Math.min(1,Math.max(0,(now-old.time)/150)),q=1-(1-a)**3;from=old.from.map((v,j)=>v+(old.to[j]-v)*q)}
     if(animated&&old&&Math.hypot(from[0]-x,from[1]-y)>.2)n.animate([{transform:'translate('+(from[0]-x)+'px,'+(from[1]-y)+'px)'},{transform:'translate(0px,0px)'}],{duration:150,easing:'cubic-bezier(.16,1,.3,1)'});
     else if(animated&&!old&&previous.size)n.animate([{opacity:0},{opacity:1}],{duration:160,easing:ease});
     current.set(k,{from,to:[x,y],time:now});
    }
   }
   if(animated&&oldRoot&&oldArtwork.size&&id!=='sphere'){
    const leaving=oldRoot.cloneNode(false);leaving.removeAttribute('id');leaving.setAttribute('aria-hidden','true');
    for(const n of oldArtwork.values()){const copy=n.cloneNode(true);copy.removeAttribute('data-polish-hot');copy.removeAttribute('data-polish-dim');leaving.append(copy)}
    ghosts.append(leaving);const a=leaving.animate([{opacity:1},{opacity:0}],{duration:140,easing:ease,fill:'forwards'});a.onfinish=()=>leaving.remove();
   }
   previous=current;timer.refresh();
  }
  function focus(k,mode){timer.set(k,mode)}
  root.addEventListener('md-target',e=>focus(keyFor(e.detail.object,e.detail.handle),e.detail.mode));root.addEventListener('md-change',update);
  update();
  const destroy=()=>{timer.destroy();cleanup();ghosts.remove()};win.addEventListener('pagehide',destroy,{once:true});
  return {focus,available:()=>{
   if(id==='triangle')return ['x','AB','BC','CA'];if(id==='sphere')return ['height'];if(id==='secant')return ['h'];
   return ['vector','direction',...(vp.querySelector('#md-object-residual')?['residual']:[])];
  },destroy};
 }
 return {decimal,focusTimer,pointerFilter,reconcile,semanticColor,numberTokens,setTerm,native};
})();
