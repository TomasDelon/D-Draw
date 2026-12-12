const $=id=>document.getElementById(id), ns='http://www.w3.org/2000/svg';
const colors={ink:'#223238',paper:'#fcfcfc',muted:'#647478',light:'#d9e2e1',blue:'#346ea5',green:'#1c7969',gold:'#bd7431',red:'#b34f42',purple:'#7959a1',none:'none'};
const color=v=>colors[v]||v, clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),f=presentation.decimal;
window.mdPresentation=presentation;
const cases=[], add=demo=>cases.push(demo);
const stage=$('stage'),eq=$('equations'),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function svgEl(tag,attrs={},str){
 const e=document.createElementNS(ns,tag);
 for(const [key,val] of Object.entries(attrs))if(val!=null)e.setAttribute(key,val);
 if(str!=null)e.textContent=str;
 return e;
}
function dist(p,q){return Math.hypot(p[0]-q[0],p[1]-q[1])}
function lineDistance([x,y],[a,b],[c,d]){
 const u=c-a,v=d-b,t=clamp(((x-a)*u+(y-b)*v)/(u*u+v*v||1),0,1);
 return Math.hypot(x-a-t*u,y-b-t*v);
}
function mountStudy(demo,stored){
 const initial={p:{...demo.initial},z:1,x:320,y:180};
 let view=stored||initial,undo=[],redo=[],targets=[],links={},active=null,key='',deepKey='',focused=false,touch,delay,marker,alt=false,hovered=false;
 const pointer=new Map(), controller=new AbortController();
 const listen=(el,type,fn,options={})=>el.addEventListener(type,fn,{...options,signal:controller.signal});
 const svg=svgEl('svg',{id:'canvas',role:'group','aria-label':demo.title,tabindex:0}),art=svgEl('g'),fx=svgEl('g',{'aria-hidden':'true'}),focus=svgEl('g');
 const tip=document.createElement('div');tip.className='tip';tip.hidden=true;
 svg.append(art,fx,focus);stage.replaceChildren(svg,tip);
 const stopSmoothing=presentation.pointerFilter(svg);
 const semanticFocus=presentation.focusTimer((k,d)=>{key=k;deepKey=d;inform(k)});
 const pos=e=>{const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());return [p.x,p.y]};
 function bound(v){
  const z=clamp(v.z,1,4);
  return {...v,z,x:clamp(v.x,320/z,640-320/z),y:clamp(v.y,180/z,360-180/z)};
 }
 function hide(){clearTimeout(delay);tip.hidden=true}
 function inform(k){
  key=k||'';
  for(const n of svg.querySelectorAll('[data-link], .md-structure')){
   if(n.hasAttribute('data-md-exiting'))continue;
   const lit=!!key&&n.dataset.link===key;
   n.classList.toggle('lit',lit);
   n.classList.toggle('subdued',!!deepKey&&!!links[deepKey]&&!lit&&n.parentNode===art&&!!n.dataset.link);
   n.classList.toggle('context-dim',!!deepKey&&!!links[deepKey]&&n.parentNode===art&&!n.dataset.link);
  }
  describe(key,links,marker);
 }
 function highlight(k,mode){
  hide();clearTimeout(touch);
  svg.classList.toggle('reveal',!!mode&&mode!=='linked');
  semanticFocus.set(k||'',mode||'idle');
 }
 function stop(){marker='';hovered=false;highlight('','');svg.style.cursor=demo.orbit||view.z>1?'grab':'default'}
 function hit(p,touch){
  const unit=1/(svg.getScreenCTM()?.a||1);
  let nearest,score=Infinity;
  for(const t of targets){
   if(!t.move&&!t.click&&!links[t.key])continue;
   let delta=Infinity;
   if(t.handle)delta=dist(t.pts[0],p);
   else for(let i=1;i<t.pts.length;i++)delta=Math.min(delta,lineDistance(p,t.pts[i-1],t.pts[i]));
   const limit=Math.max((touch?23:t.handle?14:9)*unit,t.radius||0);
   if(delta>limit)continue;
   const a=delta+(t.handle?0:1000);
   if(a<score){score=a;nearest=t}
  }
  return nearest;
 }
 function showTip(t,x,y){
  hide();if(!t||!$('tips').checked)return;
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
  if(active||e.pointerType==='touch')return;
  const t=hit(pos(e),false)||inspect(e);
  const r=t?.key||'';
  if(!hovered||r!==key){
   highlight(r,'hover');
   const b=svg.getBoundingClientRect();showTip(t,e.clientX-b.x,e.clientY-b.y);
  }
  hovered=true;focused=false;
  svg.style.cursor=t?.cursor||(demo.orbit||view.z>1?'grab':'default');
 }
 function render(){
  const {z,x,y,p}=view;
  svg.setAttribute('viewBox',[x-320/z,y-180/z,640/z,360/z].join(' '));
  const fragment=document.createDocumentFragment(),front=document.createDocumentFragment(),formulas=[];
  links={};targets=[];
  const draw=(tag,attrs,c='ink',o={},text)=>{
   const isText=tag==='text';
   const el=svgEl(tag,{...attrs,stroke:isText?'none':color(c),fill:color(isText?c:o.fill||'none'),
    'fill-opacity':o.fillOpacity,opacity:o.opacity,'stroke-width':(o.w??1.9)/z**.72,'stroke-dasharray':o.dash,
    'stroke-linecap':'round','stroke-linejoin':'round','data-link':o.key},text);
   if(!o.key)el.classList.add('md-structure');
   fragment.append(el);
  };
  const g={zoom:z,clamp,f,
   line:([x1,y1],[x2,y2],c,o)=>draw('line',{x1,y1,x2,y2},c,o),
   circle:([cx,cy],r,c,o)=>draw('circle',{cx,cy,r},c,o),
   dot:([cx,cy],c='ink',o={})=>draw('circle',{cx,cy,r:(o.r??4)/z**.72},'none',{...o,fill:c}),
   poly:(pts,c,o={})=>draw(o.closed?'polygon':'polyline',{points:pts.map(q=>q.join(',')).join(' ')},c,o),
   path:(d,c,o)=>draw('path',{d},c,o),
   text:([x,y],str,c,o={})=>draw('text',{x:0,y:0,transform:'translate('+x+' '+y+')','font-size':(o.size||17)/z**.65,'text-anchor':o.anchor||'middle','dominant-baseline':'central','font-style':o.italic?'italic':'normal','font-family':'Georgia, serif'},c,o,str),
   link:(k,label,description)=>links[k]=[label,description],formula:(...parts)=>formulas.push(parts),
   snap:(v,values,delta,label)=>{
    if(alt||!$('snap').checked)return v;
    let nearest;
    for(const x of values)if(Math.abs(v-x)<=delta){nearest=x;delta=Math.abs(v-x)}
    if(nearest===undefined)return v;
    marker='Snap · '+(label||f(nearest,3));return nearest;
   },
   handle:(k,pt,t,m,o)=>control(true,k,[pt],t,m,o),
   target:(k,pts,t,m,o)=>control(false,k,pts,t,m,o)
  };
  function control(handle,k,pts,title,move,o={}){
   if(!pts.length)return;
   const t={step:o.step,radius:o.radius,key:k,pts,handle,title,move,click:o.click,cursor:o.cursor||(move?'grab':o.click?'pointer':'help')};
   targets.push(t);
   const attrs={'data-link':k,fill:'none',stroke:colors.ink,'stroke-linecap':'round','stroke-linejoin':'round'};
   const [cx,cy]=pts[0];
   front.append(handle?svgEl('circle',{...attrs,class:'halo',cx,cy,r:8.1/z,'stroke-width':1.9/z}):
    svgEl('polyline',{...attrs,class:'hot',points:pts.map(p=>p.join(',')).join(' '),'stroke-width':3/z}));
  }
  demo.draw(p,g);
  const painted=new Map();
  for(const n of fragment.children){const k=n.dataset.link,c=presentation.semanticColor(n);if(k&&(!painted.has(k)||painted.get(k)===colors.ink||painted.get(k)===colors.muted))painted.set(k,c)}
  const available=new Set([...Array.from(fragment.children).filter(n=>n.localName!=='text'&&n.dataset.link).map(n=>n.dataset.link),...targets.filter(t=>t.move||t.click).map(t=>t.key)]);
  for(const k of Object.keys(links))if(!available.has(k))delete links[k];
  for(const n of front.children)n.setAttribute('stroke',painted.get(n.dataset.link)||colors.ink);
  presentation.reconcile(art,fragment);presentation.reconcile(fx,front,{animate:false});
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
 function zoom(z,point=[view.x,view.y],base=view){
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
  e.preventDefault();focused=false;hovered=false;clearTimeout(touch);svg.focus({preventScroll:true});
  svg.setPointerCapture(e.pointerId);pointer.set(e.pointerId,coords(e));marker='';
  if(pointer.size===2){
   const q=pair();active={pinch:q,initial:active?.initial||view,base:view,anchor:pos({clientX:q.point[0],clientY:q.point[1]})};
   highlight('','touch');return;
  }
  const start=pos(e),t=hit(start,e.pointerType==='touch')||inspect(e);
  active={initial:view,base:view,t,start,from:coords(e),pan:e.shiftKey||!demo.orbit,id:e.pointerId};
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
   active.moved=true;marker='';alt=e.altKey;
   const unit=640/svg.getBoundingClientRect().width,dx=(e.clientX-from[0])*unit,dy=(e.clientY-from[1])*unit;
   if(t?.move){
    const [u,v]=t.handle?t.pts[0]:start;
    patch(t.move([u+dx/base.z,v+dy/base.z],t.handle?t.pts[0]:start,base.p));
   }else if(active.pan){
    view=bound({...base,x:base.x-dx/base.z,y:base.y-dy/base.z});
   }else patch({az:base.p.az-dx*.012,el:clamp(base.p.el+dy*.012,-1.54,1.54)});
  }
  render();
 }
 listen(svg,'pointermove',move);
 function end(e,cancel){
  if(!active||!pointer.has(e.pointerId))return;
  if(!cancel&&!active.pinch)move(e);
  pointer.delete(e.pointerId);
  if(active.pinch&&pointer.size&&!cancel)return;
  if(cancel){view=active.initial;pointer.clear()}
  else{
   if(!active.moved&&!active.pinch&&active.t?.click)patch(active.t.click(view.p));
   record(active.initial);
  }
  active=null;marker='';render();
  if(!cancel&&e.pointerType==='touch'){highlight(key,'touch');touch=setTimeout(stop,1500)}
  else if(!cancel&&svg.contains(document.elementFromPoint(e.clientX,e.clientY)))hover(e);
  else stop();
 }
 listen(svg,'pointerup',e=>end(e,false));listen(svg,'pointercancel',e=>end(e,true));
 listen(svg,'lostpointercapture',e=>{if(pointer.has(e.pointerId))end(e,true)});
 listen(window,'blur',()=>{if(active){view=active.initial;pointer.clear();active=null;render()}stop()});
 listen(svg,'wheel',e=>{
  if(active)return;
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
  if(type==='snap')return;
  if(type==='save'){
   const doc=svgEl('svg',{viewBox:svg.getAttribute('viewBox'),width:960,height:540}),copy=art.cloneNode(true);
   for(const n of copy.querySelectorAll('[data-md-exiting]'))n.remove();
   for(const n of copy.children){n.removeAttribute('data-link');n.removeAttribute('class');n.removeAttribute('style')}
   doc.append(svgEl('title',{},demo.title),svgEl('rect',{width:640,height:360,fill:colors.paper}),copy);
   download(new XMLSerializer().serializeToString(doc));return;
  }
  if(active){pointer.clear();view=active.initial;active=null}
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
 render();
 return {action,snapshot:()=>view,destroy(){controller.abort();stopSmoothing();semanticFocus.destroy();clearTimeout(touch);hide()}};
}
