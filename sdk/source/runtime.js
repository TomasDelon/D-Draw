const preferences={snap:typeof designProfile==='undefined'||!designProfile||designProfile.interaction.snapping!=='never',tips:false,reading:false};
const $=id=>document.getElementById(id), ns='http://www.w3.org/2000/svg';
window.mdPresentation=presentation;
const cases=[], add=demo=>cases.push(demo);
const stage=$('stage'),eq=$('equations'),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function svgEl(tag,attrs={},str){
 const e=document.createElementNS(ns,tag);
 for(const [key,val] of Object.entries(attrs))if(val!=null)e.setAttribute(key,val);
 if(str!=null)e.textContent=str;
 return e;
}
function mountStudy(demo,stored,host={}){
 const stage=host.stage??globalThis.document.getElementById('stage');
 const describe=host.describe??(()=>{});
 const equations=host.equations??(()=>{});
 const status=host.status??(()=>{});
 const download=host.download??(()=>{});
 const initial={p:{...demo.initial},z:1,x:320,y:180};
 let view=stored||initial,undo=[],redo=[],targets=[],links={},active=null,key='',deepKey='',focused=false,touch,delay,marker,alt=false,hovered=false;
 const pointer=new Map(), controller=new AbortController();
 const snapLocks=new Map();let snapIndex=0,hoverPoint=null,activeTarget=null;
 const labelTracks=new Map();
 const listen=(el,type,fn,options={})=>el.addEventListener(type,fn,{...options,signal:controller.signal});
 const svg=svgEl('svg',{id:'canvas',role:'group','aria-label':demo.title,tabindex:0}),art=svgEl('g'),staticArt=svgEl('g',{'data-md-static':''}),fx=svgEl('g',{'aria-hidden':'true'}),focus=svgEl('g');let staticSignature='';
 const tip=host.svg?null:document.createElement('div');if(tip){tip.className='tip';tip.hidden=true}
 if(host.svg){svg.setAttribute('width','640');svg.setAttribute('height','360');svg.setAttribute('overflow','hidden')}
 svg.append(staticArt,art,fx,focus);stage.replaceChildren(svg,...(tip?[tip]:[]));
 let focusMode='idle',moveFrame=0,pendingMove=null;
 const semanticFocus=presentation.focusTimer((k,d,m)=>{key=k;deepKey=d;focusMode=m;inform(k)});
 const pos=e=>{const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(art.getScreenCTM().inverse());return [p.x,p.y]};
 function bound(v){
  const z=clamp(v.z,1,4);
  return {...v,z,x:clamp(v.x,320/z,640-320/z),y:clamp(v.y,180/z,360-180/z)};
 }
 function hide(){clearTimeout(delay);if(tip)tip.hidden=true}
 function inform(k){
  key=k||'';
  const dragging=!!active,screenScale=art.getScreenCTM()?.a||1;
  svg.toggleAttribute('data-md-dragging',dragging);
  for(const n of svg.querySelectorAll('[data-link], .md-structure')){
   if(n.hasAttribute('data-md-exiting'))continue;
   const lit=!!key&&n.dataset.link===key;
   if(n.parentNode===fx){const t=targets[+n.dataset.target];const near=hoverPoint&&t?.handle?Math.max(0,1-dist(t.pts[0],hoverPoint)*screenScale/34)*.36:0;const reading=document.documentElement.dataset.presentation==='reading';n.style.setProperty('--cue',t===activeTarget||lit&&(active||focused||!hoverPoint)?(t?.handle?.92:.58):!reading?near:0);n.classList.toggle('snapped',!!marker&&t===activeTarget)}
   n.classList.toggle('lit',lit);
   n.classList.toggle('subdued',!dragging&&!!deepKey&&!!links[deepKey]&&!lit&&(n.parentNode===art||n.parentNode===staticArt)&&!!n.dataset.link);
   n.classList.toggle('context-dim',!dragging&&!!deepKey&&!!links[deepKey]&&(n.parentNode===art||n.parentNode===staticArt)&&!n.dataset.link);
  }
  describe(key,links,marker,dragging?'drag':focusMode);
 }
 function highlight(k,mode){
  hide();clearTimeout(touch);
  svg.classList.toggle('reveal',!!mode&&mode!=='linked');
  semanticFocus.set(k||'',mode||'idle');
 }
 function stop(){marker='';hovered=false;hoverPoint=null;activeTarget=null;highlight('','');inform('');svg.style.cursor=demo.orbit||view.z>1?'grab':'default'}
 function hit(p,touch){
  const unit=1/(art.getScreenCTM()?.a||1);
  let nearest,score=Infinity;
  for(const t of targets){
   if(!t.move&&!t.click&&!links[t.key])continue;
   let delta=Infinity;
   if(t.handle)delta=dist(t.pts[0],p);
   else for(let i=1;i<t.pts.length;i++)delta=Math.min(delta,lineDistance(p,t.pts[i-1],t.pts[i]));
   const limit=touch?Math.max(23*unit,t.radius||0):(t.handle?12:7)*unit;
   if(delta>limit)continue;
   const a=delta+(t.handle?0:1000);
   if(a<score){score=a;nearest=t}
  }
  return nearest;
 }
 function showTip(t,x,y){
  hide();if(!tip||!t||!preferences.tips||document.documentElement.dataset.presentation==='reading')return;
  delay=setTimeout(()=>{
   if(active||!svg.isConnected)return;
   tip.textContent=t.title;tip.hidden=false;
   tip.style.left=clamp(x-tip.offsetWidth/2,6,stage.clientWidth-tip.offsetWidth-6)+'px';
   tip.style.top=(y<45?y+18:y-tip.offsetHeight-14)+'px';
  },430);
 }
 function inspect(e){
  const n=e.target?.closest?.('[data-link]'),k=n?.dataset?.link;
  if(k&&links[k]&&!n.hasAttribute('data-md-exiting'))return {key:k,cursor:'help',title:links[k][0]};
 }
 function hover(e){
  if(active||e.pointerType==='touch'||design?.interaction.hover===false)return;
  hoverPoint=pos(e);const t=hit(hoverPoint,false)||inspect(e);activeTarget=targets.includes(t)?t:null;
  const r=t?.key||'';
  if(!hovered||r!==key){
   highlight(r,'hover');
   const b=svg.getBoundingClientRect();showTip(t,e.clientX-b.x,e.clientY-b.y);
  }
  hovered=true;focused=false;inform(r);
  svg.style.cursor=t?.cursor||(demo.orbit||view.z>1?'grab':'default');
 }
 function render(){
  const {z,x,y,p}=view;
  svg.setAttribute('viewBox',[x-320/z,y-180/z,640/z,360/z].join(' '));
  let fragment=document.createDocumentFragment();const front=document.createDocumentFragment(),formulas=[];
  links={};targets=[];
  const draw=(tag,attrs,c='ink',o={},text)=>{
   const node=studyNode(tag,attrs,c,o,text,z),el=svgEl(node.tag,node.attrs,node.text);
   if(!o.key)el.classList.add('md-structure');
   el.style.setProperty('--md-width',node.attrs['stroke-width']+'px');
   fragment.append(el);
  };
  const g=studyPrimitives(z,draw,{
   link:(k,label,description)=>links[k]=[label,description],formula:(...parts)=>formulas.push(parts),
   snap:(v,values,delta,label)=>{
    const index=snapIndex++,signature=values.join(',');
    if(alt||!preferences.snap){snapLocks.clear();return v}
    if(demo.smoothSnap){let nearest,d=delta;for(const x of values)if(Math.abs(v-x)<=d){nearest=x;d=Math.abs(v-x)}if(nearest===undefined)return v;const t=Math.max(0,(d/delta-.35)/.65);if(t===0)marker='Snap';return nearest+(v-nearest)*t*t*(3-2*t)}
    const locked=snapLocks.get(index);if(locked?.signature===signature&&Math.abs(v-locked.value)<=delta*1.35){marker='Snap';return locked.value}
    snapLocks.delete(index);let nearest;
    for(const x of values)if(Math.abs(v-x)<=delta){nearest=x;delta=Math.abs(v-x)}
    if(nearest===undefined)return v;
    snapLocks.set(index,{signature,value:nearest});marker='Snap';return nearest;
   },
   handle:(k,pt,t,m,o)=>control(true,k,[pt],t,m,o),
   target:(k,pts,t,m,o)=>control(false,k,pts,t,m,o)
  });
  function control(handle,k,pts,title,move,o={}){
   if(!pts.length)return;
   const t={step:o.step,radius:o.radius,key:k,pts,handle,title,move,click:o.click,cursor:o.cursor||(move?'grab':o.click?'pointer':'help')};
   targets.push(t);
   const attrs={'data-target':targets.length-1,'data-link':k,fill:'none',stroke:colors.ink,'stroke-linecap':'round','stroke-linejoin':'round'};
   const [cx,cy]=pts[0];
   front.append(handle?svgEl('circle',{...attrs,class:'halo',cx,cy,r:8.1/z,'stroke-width':1.9/z}):
    svgEl('polyline',{...attrs,class:'hot',points:pts.map(p=>p.join(',')).join(' '),'stroke-width':3/z}));
  }
  if(demo.staticDraw){const signature=z+"|"+document.documentElement.dataset.theme+"|"+(demo.staticKey?.(p)??'');if(signature!==staticSignature){demo.staticDraw(g,p);presentation.reconcile(staticArt,fragment,{animate:false});fragment=document.createDocumentFragment();staticSignature=signature}}
  demo.draw(p,g);
  const allArtwork=[...staticArt.children,...fragment.children];
  const painted=new Map();
  for(const n of allArtwork){const k=n.dataset.link,c=presentation.semanticColor(n);if(k&&(!painted.has(k)||painted.get(k)===colors.ink||painted.get(k)===colors.muted))painted.set(k,c)}
  const available=new Set([...allArtwork.filter(n=>n.localName!=='text'&&n.dataset.link).map(n=>n.dataset.link),...targets.filter(t=>t.move||t.click).map(t=>t.key)]);
  for(const k of Object.keys(links))if(!available.has(k))delete links[k];
  for(const n of front.children)n.setAttribute('stroke',painted.get(n.dataset.link)||colors.ink);
  presentation.reconcile(art,fragment);presentation.reconcile(fx,front,{animate:false});
  // The SVG transform always holds the export position. Animate only the
  // residual translation, retaining progress on release and on repeated renders.
  const nextTracks=new Map(),duration=presentation.labelDuration;
  const motion=duration>0&&design?.animation.reducedMotion!=='always'&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
  for(const n of art.querySelectorAll('text[data-label-anchor]:not([data-md-exiting]):not([data-label-fixed])')){
   const xy=n.transform.baseVal.getItem(0).matrix;
   const anchor=n.getAttribute('data-label-anchor').split(' ').map(Number);
   const offset=[xy.e-anchor[0],xy.f-anchor[1]],old=labelTracks.get(n._mdKey);
   let animation=old?.animation,delta=old?.delta;
   if(!motion){animation?.cancel();animation=null}
   else if(old){
    const shift=offset.map((v,i)=>old.offset[i]-v);
    if(!active)for(let i=0;i<2;i++)shift[i]+=old.anchor[i]-anchor[i];
    if(Math.hypot(...shift)>.2){
     const progress=animation?.effect.getComputedTiming().progress??1;
     delta=shift.map((v,i)=>v+(delta?.[i]??0)*(1-progress));
     animation?.cancel();animation=null;
     if(Math.hypot(...delta)>2){
      animation=n.animate([{translate:delta[0]+'px '+delta[1]+'px'},{translate:'0px 0px'}],
       {duration,easing:'cubic-bezier(.25,.1,.25,1)'});
      animation.id='label-placement';
     }
    }
   }
   nextTracks.set(n._mdKey,{offset,anchor,animation,delta});
  }
  labelTracks.clear();for(const [k,v]of nextTracks)labelTracks.set(k,v);
  if(activeTarget)activeTarget=targets.find(t=>t.key===activeTarget.key&&t.handle===activeTarget.handle&&t.title===activeTarget.title)||null;
  // Keep focus stable while replacing mathematical paths.
  const unique=[...new Map(targets.filter(t=>t.handle||t.click).map(t=>[t.key+(t.handle?'/handle':'/click'),t])).values()];
  for(let i=0;i<unique.length;i++){
   const t=unique[i],n=focus.children[i]||svgEl('circle',{tabindex:0,r:8,'pointer-events':'none',fill:'transparent',role:'button'});
   n.dataset.control=t.key;n.dataset.kind=t.handle?"handle":"click";n.setAttribute('aria-label',t.title+(t.handle?'. Use arrow keys.':''));
   n.setAttribute('cx',t.pts[0][0]);n.setAttribute('cy',t.pts[0][1]);if(!n.isConnected)focus.append(n);
  }
  while(focus.children.length>unique.length)focus.lastChild.remove();
  status(view.z,p,undo.length>0,redo.length>0);equations(formulas,links);semanticFocus.refresh();
 }
 function record(old){if(same(old,view))return;undo.push(old);if(undo.length>80)undo.shift();redo=[]}
 function patch(values){if(values)view={...view,p:{...view.p,...values}}}
 function setParameters(values){if(!demo.validate)throw Error('This historical recipe does not expose host parameter edits');if(active)throw Error('Finish the current gesture before changing parameters');if(!values||typeof values!=='object'||Array.isArray(values))throw TypeError('Expected parameter record');const proto=Object.getPrototypeOf(values);if((proto&&Object.getPrototypeOf(proto)!==null)||Reflect.ownKeys(values).some(k=>typeof k!=='string'||!Object.hasOwn(view.p,k)||!Object.hasOwn(Object.getOwnPropertyDescriptor(values,k),'value')))throw TypeError('Unknown parameter');const next={...view.p,...values};demo.validate(next);stop();edit(()=>{view={...view,p:next}})}
 function zoom(z,point=[view.x,view.y],base=view){
  if(design?.interaction.zoom===false)return;
  z=clamp(z,1,4);
  view=bound({...base,z,x:point[0]+(base.x-point[0])*base.z/z,y:point[1]+(base.y-point[1])*base.z/z});
 }
 function edit(fn){const old=view;fn();record(old);render()}
 const coords=e=>[e.clientX,e.clientY];
 const pair=()=>{const [a,b]=pointer.values();return {distance:Math.max(1,dist(a,b)),point:[(a[0]+b[0])/2,(a[1]+b[1])/2]}};
 listen(svg,'pointerenter',hover);
 listen(svg,'pointerleave',e=>{if(!active&&e.pointerType!=='touch')stop()});
 listen(svg,'pointerdown',e=>{
  if(e.button!==0||pointer.size>=2)return;
  flushMove();e.preventDefault();focused=false;hovered=false;clearTimeout(touch);svg.focus({preventScroll:true});
  svg.setPointerCapture(e.pointerId);pointer.set(e.pointerId,coords(e));marker='';snapLocks.clear();snapIndex=0;
  if(pointer.size===2){
   if(design?.interaction.zoom===false){pointer.delete(e.pointerId);if(svg.hasPointerCapture(e.pointerId))svg.releasePointerCapture(e.pointerId);return}
   const q=pair();active={pinch:q,initial:active?.initial||view,base:view,anchor:pos({clientX:q.point[0],clientY:q.point[1]})};
   highlight('','touch');return;
  }
  const start=pos(e),t=hit(start,e.pointerType==='touch')||inspect(e);
  active={initial:view,base:view,t,start,from:coords(e),pan:e.shiftKey||!demo.orbit,id:e.pointerId};activeTarget=targets.includes(t)?t:null;hoverPoint=start;
  highlight(t?.key,'drag');svg.style.cursor=t?.cursor==='grab'||!t?'grabbing':t?.cursor;
 });
 function move(e){
  if(!active){hover(e);return}
  if(!pointer.has(e.pointerId))return;
  pointer.set(e.pointerId,coords(e));
  const {base,t,pinch,from,start}=active;
  if(pinch){
   if(pointer.size<2)return;
   const q=pair();zoom(base.z*q.distance/pinch.distance,active.anchor,base);
   const unit=640/(svg.getBoundingClientRect().width*view.z);
   view=bound({...view,x:view.x+(pinch.point[0]-q.point[0])*unit,y:view.y+(pinch.point[1]-q.point[1])*unit});
  }else{
   if(!active.moved&&dist(from,coords(e))<(e.pointerType==='touch'?6:3))return;
   active.moved=true;marker='';alt=e.altKey;snapIndex=0;
   const unit=1/(Math.abs(art.getScreenCTM()?.a)||1)*base.z,dx=(e.clientX-from[0])*unit,dy=(e.clientY-from[1])*unit;
   if(t?.move){
    const [u,v]=t.handle?t.pts[0]:start;
    patch(t.move([u+dx/base.z,v+dy/base.z],t.handle?t.pts[0]:start,base.p));
   }else if(active.pan){
    view=bound({...base,x:base.x-dx/base.z,y:base.y-dy/base.z});
   }else patch({az:base.p.az-dx*.012,el:clamp(base.p.el+dy*.012,-1.54,1.54)});
  }
  render();
 }
 // Respond immediately after an idle frame. During a burst, consume only
 // the newest sample at the next paint. Release still owns the exact endpoint.
 function cancelMove(){if(moveFrame)cancelAnimationFrame(moveFrame);moveFrame=0;pendingMove=null}
 function flushMove(){const e=pendingMove;cancelMove();if(e)move(e)}
 function nextFrame(){
  moveFrame=0;
  if(!pendingMove)return;
  const e=pendingMove;pendingMove=null;
  moveFrame=requestAnimationFrame(nextFrame);
  move(e);
 }
 listen(svg,'pointermove',e=>{
  if(!active){hover(e);return}if(!pointer.has(e.pointerId))return;
  pointer.set(e.pointerId,coords(e));
  if(moveFrame){pendingMove=e;return}
  moveFrame=requestAnimationFrame(nextFrame);
  move(e);
 });
 function end(e,cancel){
  if(!active||!pointer.has(e.pointerId))return;
  if(cancel)cancelMove();else if(active.pinch)flushMove();else{cancelMove();move(e)}
  pointer.delete(e.pointerId);
  if(active.pinch&&pointer.size&&!cancel)return;
  if(cancel){view=active.initial;pointer.clear()}
  else{
   if(!active.moved&&!active.pinch&&active.t?.click)patch(active.t.click(view.p));
   record(active.initial);
  }
  active=null;marker='';snapLocks.clear();render();
  if(!cancel&&e.pointerType==='touch'){highlight(key,'touch');touch=setTimeout(stop,1500)}
  else if(!cancel&&design?.interaction.hover!==false&&svg.contains(document.elementFromPoint(e.clientX,e.clientY)))hover(e);
  else stop();
 }
 listen(svg,'pointerup',e=>end(e,false));listen(svg,'pointercancel',e=>end(e,true));
 listen(svg,'lostpointercapture',e=>{if(pointer.has(e.pointerId))end(e,true)});
 listen(window,'blur',()=>{cancelMove();if(active){view=active.initial;pointer.clear();active=null;render()}stop()});
 listen(svg,'wheel',e=>{
  if(active||design?.interaction.zoom===false)return;
  const z=clamp(view.z*Math.exp(-clamp(e.deltaY*(e.deltaMode?16:1)*.002,-.5,.5)),1,4);
  if(z===view.z)return;
  e.preventDefault();hide();edit(()=>zoom(z,pos(e)));
 },{passive:false});
 listen(svg,'dblclick',e=>{if(!hit(pos(e),false))action('fit')});
 listen(svg,'focusin',e=>{if(e.target.matches(':focus-visible')){focused=true;highlight(e.target.dataset.control,'keyboard')}});
 listen(svg,'focusout',()=>{if(focused&&!active)stop()});
 listen(svg,'keydown',e=>{
  if(active)return;
  const k=e.target.dataset.control,t=targets.find(t=>t.key===k&&(e.target.dataset.kind==='handle'?t.handle:t.click&&!t.handle));
  const v={ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
  if(v){
   e.preventDefault();focused=true;marker='';alt=true;highlight(k,'keyboard');
   const dx=v[0]*(t?.step??(e.shiftKey?14:4)),dy=v[1]*(t?.step??(e.shiftKey?14:4));
   if(t?.move){const [a,b]=t.pts[0];edit(()=>patch(t.move([a+dx,b+dy],[a,b],view.p)))}
   else if(demo.orbit)edit(()=>patch({az:view.p.az-dx*.012,el:clamp(view.p.el+dy*.012,-1.54,1.54)}));
   else if(view.z>1)edit(()=>{view=bound({...view,x:view.x+3*dx,y:view.y+3*dy})});
  }else if(t?.click&&['Enter',' '].includes(e.key)){e.preventDefault();if(!e.repeat)edit(()=>patch(t.click(view.p)))}
 });
 function action(type,value){
  if(type==='link'){if(!active)highlight(value,value?'linked':'');return}
  if(type==='tips'){hide();return}
  if(type==='theme'){stop();render();return}
  if(type==='presentation'){stop();return}
  if(type==='snap')return;
  if(type==='save'){download(exportSVG());return}
  if(active){cancelMove();pointer.clear();view=active.initial;active=null}
  stop();
  if(type==='undo'||type==='redo'){
   const [a,b]=type==='undo'?[undo,redo]:[redo,undo];
   if(a.length){b.push(view);view=a.pop()}render();return;
  }
  edit(()=>{
   if(type==='reset')view=initial;
   else if(type==='preset')view={...initial,p:{...demo.initial,...value}};
   else if(type==='fit')zoom(1);
   else if(type==='in'||type==='out')zoom(view.z*(type==='in'?1.6:1/1.6));
  });
 }
 function exportSVG(){
   const doc=svgEl('svg',{viewBox:svg.getAttribute('viewBox'),width:960,height:540}),copy=art.cloneNode(true);copy.prepend(...Array.from(staticArt.cloneNode(true).children));
   for(const n of copy.querySelectorAll('[data-md-exiting]'))n.remove();
   const captions=new Map([...art.children].filter(n=>n.hasAttribute('data-md-caption')).map(n=>[n.getAttribute('data-label-id'),n._mdCaptionWanted??n.textContent]));
   for(const n of copy.children){if(n.hasAttribute('data-md-caption'))n.textContent=captions.get(n.getAttribute('data-label-id'))??n.textContent;n.removeAttribute('data-md-caption');n.removeAttribute('data-link');n.removeAttribute('class');n.removeAttribute('style')}
   for(const n of copy.querySelectorAll('*'))for(const a of Array.from(n.attributes))if(a.name.startsWith('data-'))n.removeAttribute(a.name);
   doc.append(svgEl('title',{},demo.title),svgEl('rect',{width:640,height:360,fill:colors.paper}),copy);
   return new XMLSerializer().serializeToString(doc);
  }

 render();
 return {action,exportSVG,setParameters,busy:()=>!!active,snapshot:()=>structuredClone(view),historyState:()=>({undo:undo.length,redo:redo.length}),destroy(){controller.abort();cancelMove();semanticFocus.destroy();clearTimeout(touch);hide()}};
}
