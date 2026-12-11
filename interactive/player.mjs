// SVG-native player. No foreignObject, HTML wrapper, external resources or eval.
// Stable controls and handles are separate from the artwork, which the original renderer computes.
import {svg} from '../render.mjs';
import {recipe,descriptor,snap,supportsPreview} from './recipe.mjs';
const NS='http://www.w3.org/2000/svg';
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
export function mountSvg(root,config){
  const spec=descriptor(config.id),props=spec.props;
  const initial=Object.fromEntries(Object.entries(props).map(([k,p])=>[k,p.default]));
  Object.assign(initial,config.params);
  let state={params:initial,zoom:1,offset:[0,0]},scene,displayedPreview=false;
  const original=JSON.stringify(state);
  let selected=0,active=null,pending=null,raf=0,disposed=false;
  const pointers=new Map(),history=[],future=[];
  const cleanups=[];
  const doc=root.ownerDocument;
  const [x0,y0,w,h]=config.viewBox;
  const scale=w/520;
  let bar=100*scale,sliderRight=260;
  const dark=config.theme==='dark',ink=dark?'#ededed':'#202020',paper=dark?'#101010':'#fcfcfc',accent='#cd9256';
  const ns=(tag,attrs={},label)=>{const e=doc.createElementNS(NS,tag);for(const [k,v]of Object.entries(attrs))e.setAttribute(k,String(v));if(label!=null)e.textContent=label;return e};
  const bind=(e,t,fn,opts)=>{e.addEventListener(t,fn,opts);cleanups.push(()=>e.removeEventListener(t,fn,opts));};
  const attr=(e,a)=>{for(const[k,v]of Object.entries(a))e.setAttribute(k,String(v))};
  const viewport=ns('svg',{id:'md-viewport',x:x0,y:y0,width:w,height:h,viewBox:config.viewBox.join(' '),overflow:'hidden',tabindex:0,role:'group','aria-label':'Diagram. Drag to rotate or pan, use plus and minus to zoom.'});
  viewport.style.touchAction='none';viewport.style.userSelect='none';
  const art=ns('g',{id:'md-art','pointer-events':'none'}),handles=ns('g',{id:'md-handles'});
  const hit=ns('rect',{id:'md-hit',fill:'transparent','pointer-events':'all'});
  viewport.append(hit,art,handles);
  const controls=ns('g',{id:'md-controls',transform:'translate('+x0+' '+(y0+h)+') scale('+scale+')',color:ink,fill:ink,'font-family':'system-ui, sans-serif','font-size':15});
  controls.append(ns('rect',{id:'md-toolbar-bg',width:520,height:100,fill:paper}),ns('path',{d:'M12 0H508',stroke:ink,'stroke-opacity':.14,fill:'none'}));
  const controlsNames=config.controls;
  const label=ns('text',{x:105,y:23,'font-size':16,'font-weight':500});
  const value=ns('text',{x:505,y:23,'text-anchor':'end','font-size':15});
  const status=ns('text',{x:16,y:95,'font-size':11,opacity:.75,role:'status','aria-live':'polite'});
  const buttons={};
  function button(id,text,x,y,width,fn,name=text){
    const g=ns('g',{id:'md-'+id,transform:'translate('+x+' '+y+')',tabindex:0,role:'button','aria-label':name,cursor:'pointer'});
    g.append(ns('rect',{width,height:32,rx:5,fill:ink,'fill-opacity':.045,stroke:ink,'stroke-opacity':.22}),ns('text',{x:width/2,y:21,'text-anchor':'middle','pointer-events':'none'},text));
    bind(g,'click',e=>{e.stopPropagation();fn()});
    bind(g,'keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();fn()}});
    bind(g,'focus',()=>g.firstChild.setAttribute('stroke-opacity','1'));
    bind(g,'blur',()=>g.firstChild.setAttribute('stroke-opacity','.22'));
    controls.append(g);buttons[id]=g;return g;
  }
  const track=ns('g',{id:'md-slider',role:'slider',tabindex:0,cursor:'ew-resize'});
  track.style.touchAction='none';
  track.append(ns('rect',{x:12,y:32,width:264,height:48,fill:'transparent'}),ns('path',{d:'M28 52H260',stroke:ink,'stroke-width':3,'stroke-opacity':.24}),ns('path',{id:'md-fill',stroke:accent,'stroke-width':3}),ns('circle',{id:'md-knob',cy:52,r:7,fill:accent,stroke:paper,'stroke-width':1.5}));
  controls.append(label,value,track,status);
  function cycle(d){if(!controlsNames.length)return;selected=(selected+d+controlsNames.length)%controlsNames.length;showControls()}
  button('previous','‹',12,4,36,()=>cycle(-1),'Previous parameter');
  button('next','›',53,4,36,()=>cycle(1),'Next parameter');
  button('minus','−',280,36,35,()=>changeView(.8),'Zoom out');
  button('plus','+',320,36,35,()=>changeView(1.25),'Zoom in');
  button('undo','↶',360,36,35,()=>undo(),'Undo');
  button('redo','↷',400,36,35,()=>redo(),'Redo');
  button('reset','Reset',440,36,68,()=>reset(),'Reset figure');
  let error='';
  function report(message){error=message;status.textContent=message||((canOrbit?'Drag to rotate':'Drag a handle or pan')+'  ·  '+state.zoom.toFixed(2)+'×');}
  const canOrbit=spec.dimension===3&&props.azimuth&&props.elevation;
  function showControls(){
    const k=controlsNames[selected],p=props[k],v=state.params[k];
    const visible=!!p;track.setAttribute('visibility',visible?'visible':'hidden');
    for(const id of ['previous','next'])buttons[id].setAttribute('visibility',controlsNames.length>1?'visible':'hidden');
    label.setAttribute('x',controlsNames.length>1?(sliderRight>260?'155':'105'):'16');
    label.textContent=p?.label??'View controls';value.textContent=p?String(v):'';
    if(p){const min=p.enum?0:p.minimum,max=p.enum?p.enum.length-1:p.maximum,n=p.enum?p.enum.indexOf(v):v;
      const pos=28+(sliderRight-28)*(max===min?0:(n-min)/(max-min));
      attr(track,{'aria-label':p.label,'aria-valuemin':min,'aria-valuemax':max,'aria-valuenow':n,'aria-valuetext':String(v)});
      const cy=track.lastChild.getAttribute('cy');
      attr(track.lastChild,{cx:pos});attr(track.children[2],{d:'M28 '+cy+'H'+pos});
    }
    for(const id of ['undo','redo']){const ok=id==='undo'?history.length:future.length;buttons[id].setAttribute('aria-disabled',String(!ok));buttons[id].setAttribute('opacity',ok?'1':'.45')}
    report(error);
  }
  function geometry(p,preview){
    const s=recipe(config.id,p,config.theme,{preview});
    const xml=svg(s,{theme:config.theme,prefix:'live'});
    const parsed=new DOMParser().parseFromString(xml,'image/svg+xml');
    if(parsed.querySelector('parsererror'))throw Error('Invalid generated SVG');
    const el=doc.importNode(parsed.documentElement,true);
    attr(el,{x:x0,y:y0,width:w,height:h});
    return {scene:s,el};
  }
  const handleElements=new Map(),hitElements=new Map();
  function showHandles(){
    const current=new Set();
    for(const hnd of scene.handles??[]){
      const k=hnd.parameter,p=props[k];if(!p)continue;current.add(k);
      let el=handleElements.get(k);
      if(!el){
        el=ns('circle',{id:'md-handle-'+k,'data-handle':k,role:'slider',tabindex:0,fill:accent,'fill-opacity':.85,stroke:paper,'stroke-width':1.5,cursor:'grab','aria-label':p.label});
        const target=ns('circle',{'data-handle':k,fill:'transparent','pointer-events':'all',cursor:'grab','aria-hidden':'true'});
        handles.append(target,el);handleElements.set(k,el);hitElements.set(k,target);
      }
      attr(el,{cx:hnd.at[0],cy:hnd.at[1],r:6/state.zoom,'stroke-width':1.5/state.zoom,'aria-valuemin':p.minimum,'aria-valuemax':p.maximum,'aria-valuenow':state.params[k]});
      attr(hitElements.get(k),{cx:hnd.at[0],cy:hnd.at[1],r:18/state.zoom});
    }
    for(const [k,el]of handleElements)if(!current.has(k)){el.remove();handleElements.delete(k);hitElements.get(k).remove();hitElements.delete(k)}
  }
  function viewBox(){
    const z=state.zoom,[ox,oy]=state.offset;
    return [x0+w/2+ox-w/(2*z),y0+h/2+oy-h/(2*z),w/z,h/z];
  }
  function displayView(){
    const box=viewBox();
    viewport.setAttribute('viewBox',box.join(' '));
    attr(hit,{x:box[0],y:box[1],width:box[2],height:box[3]});
    showHandles();
  }
  function snapshot(){return {id:config.id,version:config.version,theme:config.theme,...structuredClone(state)}}
  const copy=()=>structuredClone(state),equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  function record(before){if(equal(before,state))return;history.push(before);if(history.length>60)history.shift();future.length=0;showControls()}
  function apply(next,{recordChange=false,force=false,preview=false}={}){
    const before=copy();
    try {
      const fast=preview&&supportsPreview(config.id);
      const redraw=force||!scene||fast!==displayedPreview||!equal(next.params,state.params);
      if(redraw){const fresh=geometry(next.params,fast);scene=fresh.scene;art.replaceChildren(fresh.el);displayedPreview=fast}
      root.setAttribute('data-md-quality',displayedPreview?'preview':'full');
      state=next;error='';displayView();
      if(recordChange)record(before);
      showControls();root.setAttribute('data-md-state',JSON.stringify(state));return true;
    } catch(e){report(String(e.message||e).slice(0,92));return false}
  }
  function set(patch,recordChange=true){
    if(!patch||typeof patch!=='object'||Array.isArray(patch))throw TypeError('Expected parameter object');
    const next=copy();
    for(const [k,v]of Object.entries(patch)){if(!Object.hasOwn(props,k)){report('Unknown parameter '+k);return false}next.params[k]=v}
    return apply(next,{recordChange});
  }
  function flush(preview=active?.type==='orbit'||active?.type==='slider'){if(raf){cancelAnimationFrame(raf);raf=0}if(pending){const n=pending;pending=null;apply(n,{preview})}}
  function queue(n){pending=n;if(!raf)raf=requestAnimationFrame(()=>{raf=0;flush()})}
  function reset(){flush();apply(JSON.parse(original),{recordChange:true})}
  function undo(){flush();if(!history.length)return;const before=copy();if(apply(history.at(-1))){future.push(before);history.pop();showControls()}}
  function redo(){flush();if(!future.length)return;const before=copy();if(apply(future.at(-1))){history.push(before);future.pop();showControls()}}
  function coords(e,el=viewport){const m=el.getScreenCTM();if(!m)return [0,0];const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(m.inverse());return [p.x,p.y]}
  function zoomed(factor,anchor=[x0+w/2,y0+h/2],base=state){
    const n=structuredClone(base),z=clamp(base.zoom*factor,1,6),ratio=base.zoom/z;
    n.zoom=z;n.offset=base.offset.map((v,i)=>{const c=(i?y0+h/2:x0+w/2)+v;return clamp(anchor[i]+(c-anchor[i])*ratio-(i?y0+h/2:x0+w/2),-(i?h:w)/2,(i?h:w)/2)});
    if(z===1)n.offset=[0,0];return n;
  }
  function changeView(f,e){flush();apply(zoomed(f,e?coords(e):[x0+w/2+state.offset[0],y0+h/2+state.offset[1]]),{recordChange:true})}
  function slider(e){
    const k=controlsNames[selected],p=props[k];if(!p)return;
    const t=clamp((coords(e,controls)[0]-28)/(sliderRight-28),0,1),n=copy();
    n.params[k]=snap(p.enum?t*(p.enum.length-1):p.minimum+t*(p.maximum-p.minimum),p);queue(n);
  }
  function begin(e,type,key){
    if(disposed||active||e.button>0)return;
    flush();const pointer=coords(e),hnd=scene.handles?.find(h=>h.parameter===key);
    active={type,key,id:e.pointerId,before:copy(),start:coords(e,root),pointer,offset:hnd?pointer.map((v,i)=>v-hnd.at[i]):[0,0]};
    (type==='slider'?track:viewport).setPointerCapture(e.pointerId);
    if(type==='slider')slider(e);
    e.preventDefault();
  }
  bind(track,'pointerdown',e=>begin(e,'slider'));
  bind(track,'pointermove',e=>{if(active?.type==='slider'&&active.id===e.pointerId)slider(e)});
  function finish(e,cancel=false){
    const isPinch=active?.type==='pinch'&&pointers.has(e.pointerId);
    pointers.delete(e.pointerId);
    if(!active||(!isPinch&&active.id!==e.pointerId))return;
    const a=active;active=null;flush();
    for(const id of pointers.keys())if(viewport.hasPointerCapture(id))viewport.releasePointerCapture(id);
    pointers.clear();
    if(cancel)apply(a.before);else {if(displayedPreview)apply(copy());record(a.before)}
  }
  for(const el of [track,viewport]){
    bind(el,'pointerup',e=>finish(e));
    bind(el,'pointercancel',e=>finish(e,true));
    bind(el,'lostpointercapture',e=>{if(e.target===el)finish(e,true)});
  }
  function pair(){const [a,b]=[...pointers.values()];if(!a||!b)return null;return {distance:Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)),center:{clientX:(a.clientX+b.clientX)/2,clientY:(a.clientY+b.clientY)/2}}}
  bind(viewport,'pointerdown',e=>{
    if(active?.type==='slider'||e.button>0)return;
    if(e.pointerType==='touch'){
      pointers.set(e.pointerId,{clientX:e.clientX,clientY:e.clientY});
      if(pointers.size===2){flush();const p=pair();active={type:'pinch',id:e.pointerId,before:active?.before??copy(),base:copy(),distance:p.distance,anchor:coords(p.center)};viewport.setPointerCapture(e.pointerId);e.preventDefault();return}
      if(pointers.size>2){e.preventDefault();return}
    }
    const key=e.target.getAttribute?.('data-handle');
    begin(e,key?'handle':canOrbit?'orbit':'pan',key);
  });
  bind(viewport,'pointermove',e=>{
    if(pointers.has(e.pointerId))pointers.set(e.pointerId,{clientX:e.clientX,clientY:e.clientY});
    if(active?.type==='pinch'){const p=pair();if(p)queue(zoomed(p.distance/active.distance,active.anchor,active.base));return}
    if(!active||active.id!==e.pointerId||active.type==='slider')return;
    const a=active,n=copy(),[px,py]=coords(e,root),dx=px-a.start[0],dy=py-a.start[1];
    if(a.type==='handle'){const hnd=scene.handles?.find(h=>h.parameter===a.key);if(!hnd)return;n.params[a.key]=snap(hnd.fromPoint(coords(e).map((v,i)=>v-a.offset[i])),props[a.key])}
    else if(a.type==='orbit'){n.params.azimuth=snap(((a.before.params.azimuth-dx*.012+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI,props.azimuth);n.params.elevation=snap(a.before.params.elevation+dy*.01,props.elevation)}
    else if(n.zoom>1)n.offset=a.before.offset.map((v,i)=>clamp(v-(i?dy:dx)/n.zoom,-(i?h:w)/2,(i?h:w)/2));
    queue(n);
  });
  bind(viewport,'wheel',e=>{e.preventDefault();changeView(Math.exp(clamp(-e.deltaY*.002,-.5,.5)),e)},{passive:false});
  function step(k,d){const p=props[k];if(!p)return;set({[k]:snap((p.enum?p.enum.indexOf(state.params[k]):state.params[k])+d*(p.enum?1:p.step),p)})}
  bind(track,'keydown',e=>{const k=controlsNames[selected];if(!k)return;
    if(['ArrowLeft','ArrowDown','ArrowRight','ArrowUp'].includes(e.key)){step(k,e.key==='ArrowLeft'||e.key==='ArrowDown'?-1:1);e.preventDefault()}
    else if(e.key==='Home'||e.key==='End'){const p=props[k];set({[k]:snap(p.enum?(e.key==='Home'?0:p.enum.length-1):e.key==='Home'?p.minimum:p.maximum,p)});e.preventDefault()}
  });
  bind(viewport,'keydown',e=>{
    const k=e.target.getAttribute?.('data-handle'),d=e.key==='ArrowLeft'||e.key==='ArrowDown'?-1:e.key==='ArrowRight'||e.key==='ArrowUp'?1:0;
    if(k&&d){step(k,d);e.preventDefault()}
    else if(canOrbit&&d){step(e.key==='ArrowLeft'||e.key==='ArrowRight'?'azimuth':'elevation',d*5);e.preventDefault()}
    else if(e.key==='+'||e.key==='='){changeView(1.25);e.preventDefault()}
    else if(e.key==='-'){changeView(.8);e.preventDefault()}
    else if(e.key==='Escape'){reset();e.preventDefault()}
  });
  // Only install controls if the initial live render succeeds. Otherwise retain the poster.
  if(!apply(copy(),{force:true})){for(const f of cleanups)f();throw Error(error)}
  const poster=root.querySelector('#md-poster');poster.setAttribute('display','none');
  root.setAttribute('viewBox',[x0,y0,w,h+bar].join(' '));root.setAttribute('width','100%');root.setAttribute('height','100%');
  root.append(viewport,controls);
  root.style.touchAction='none';
  function layoutControls(){
    const narrow=root.getBoundingClientRect().width<480;
    sliderRight=narrow?492:260;bar=(narrow?194:100)*scale;
    attr(root,{viewBox:[x0,y0,w,h+bar].join(' ')});attr(controls.firstChild,{height:bar/scale});
    const buttonLayout=(id,x,y,width,height,font)=>{const b=buttons[id];attr(b,{transform:'translate('+x+' '+y+')','font-size':font});attr(b.firstChild,{width,height});attr(b.lastChild,{x:width/2,y:height/2+font*.35})};
    buttonLayout('previous',12,4,narrow?64:36,narrow?58:32,narrow?23:15);
    buttonLayout('next',narrow?81:53,4,narrow?64:36,narrow?58:32,narrow?23:15);
    attr(label,{y:narrow?40:23,'font-size':narrow?18:16});attr(value,{y:narrow?40:23,'font-size':narrow?18:15});
    const cy=narrow?86:52;attr(track.firstChild,{x:12,y:narrow?64:32,width:narrow?496:264,height:narrow?44:48});attr(track.children[1],{d:'M28 '+cy+'H'+sliderRight});attr(track.lastChild,{cy,r:narrow?9:7});
    const row=narrow?111:36;
    [['minus',280,35,12,76],['plus',320,35,93,76],['undo',360,35,174,76],['redo',400,35,255,76],['reset',440,68,336,172]].forEach(([id,x,bw,nx,nw])=>buttonLayout(id,narrow?nx:x,row,narrow?nw:bw,narrow?60:32,narrow?20:15));
    attr(status,{y:narrow?188:95,'font-size':narrow?14:11});showControls();
  }
  bind(doc.defaultView,'resize',layoutControls);layoutControls();
  function exportSVG({view=true}={}){
    flush();
    const xml=svg(recipe(config.id,state.params,config.theme),{theme:config.theme,prefix:'export'});
    if(!view)return xml;
    const box=viewBox(),[x,y,width,height]=box;
    const parsed=new DOMParser().parseFromString(xml,'image/svg+xml');
    if(parsed.querySelector('parsererror'))throw Error('Invalid generated SVG');
    const nested=doc.importNode(parsed.documentElement,true);
    attr(nested,{x:x0,y:y0,width:w,height:h});
    const outer=ns('svg',{role:'img',width:w,height:h,viewBox:box.join(' ')});
    outer.append(ns('title',{},spec.title),ns('desc',{},spec.description),
      ns('rect',{x,y,width,height,fill:paper}),nested);
    return new XMLSerializer().serializeToString(outer);
  }
  const api={snapshot:()=>{flush();return snapshot()},set,reset,undo,redo,exportSVG,restore(saved){
    flush();if(!saved||saved.id!==config.id||saved.version!==config.version||saved.theme!==config.theme||!Number.isFinite(saved.zoom)||saved.zoom<1||saved.zoom>6||!Array.isArray(saved.offset)||saved.offset.length!==2||!saved.offset.every(Number.isFinite)||!saved.params||typeof saved.params!=='object'||Array.isArray(saved.params))return false;
    if(saved.offset.some((v,i)=>Math.abs(v)>(i?h:w)/2)||Object.keys(saved.params).sort().join()!==Object.keys(initial).sort().join())return false;
    return apply({params:structuredClone(saved.params),zoom:saved.zoom,offset:[...saved.offset]},{recordChange:true});
  },destroy(){
    if(disposed)return;disposed=true;flush();for(const f of cleanups)f();viewport.remove();controls.remove();poster.removeAttribute('display');
    attr(root,{viewBox:config.viewBox.join(' '),width:w,height:h});root.removeAttribute('data-md-ready');root.removeAttribute('data-md-state');root.removeAttribute('data-md-quality');delete root.mathDiagrams;
  }};
  root.mathDiagrams=api;root.setAttribute('data-md-ready','1');return api;
}
