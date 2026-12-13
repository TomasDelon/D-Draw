// A real SVG document host: no HTML shell, no framework, no foreignObject.
// This adapter is shared by the retained study renderer and the native player.
function mountPortable(root,demo,config){
 const native=!!demo.native;
 const fallbackHeight=Number(root.querySelector('#md-poster > rect')?.getAttribute('height'));
 const priorStyle=root.getAttribute('style');
 const engine=native?mountScene(root,config,provider):null;
 const title=demo.title, w=native?520:640, stageHeight=native?300:360;
 const paper=svgEl('rect',{x:0,y:0,width:w,height:stageHeight,fill:colors.paper,'pointer-events':'none'});
 root.insertBefore(paper,root.firstChild);
 const stage=native?root.querySelector('#md-viewport'):svgEl('g',{id:'stage'});
 const readout=svgEl('g',{id:'md-readout','font-family':design?.fonts.math??'Georgia, serif','font-size':(native?14:17)*(design?.typography.scale??1),fill:colors.ink});
 const ruler=svgEl('text',{visibility:'hidden','pointer-events':'none','font-family':design?.fonts.math??'Georgia, serif','font-size':(native?14:17)*(design?.typography.scale??1),'aria-hidden':'true'});
 ruler.style.fontVariantNumeric='tabular-nums lining-nums';readout.append(ruler);
 if(!native)root.append(stage);root.append(readout);
 // Static insets live in the poster until the host mounts.
 const layers=root.querySelector('#md-poster > [data-md-hybrid]')?.cloneNode(true);
 if(layers)root.append(layers);
 const rowHeight=(native?21:26)*(design?.typography.scale??1), padding=native?12:15;
 const measureCache=new Map();let rows=[],links={},last='',player,dead=false,mode='idle',selected='',lastBox='';
 const controller=new AbortController(),listen=(el,k,fn,opts={})=>el.addEventListener(k,fn,{...opts,signal:controller.signal});
 const measure=text=>{if(measureCache.has(text))return measureCache.get(text);ruler.textContent=text;let n=ruler.getComputedTextLength();if(measureCache.size>512)measureCache.clear();measureCache.set(text,n);return n};
 const semantic=presentation.focusTimer((key,deep,interaction)=>{
  readout.toggleAttribute('data-md-focus',!!deep&&interaction!=='drag');
  for(const n of readout.querySelectorAll('[data-term]'))n.classList.toggle('active',n.dataset.term===key);
 });
 function describe(k,info,marker,m='idle'){mode=m;selected=(info??links)[k]?k:'';semantic.set(selected,m);semantic.refresh()}
 function geometryHeight(){return stageHeight+(native?Number(root.querySelector('#md-toolbar-bg')?.getAttribute('height')||0):0)}
 function layout(){
  // Native controls may exist only at a singular camera position. Their own
  // viewport is unchanged. Readouts sit below it, not over the slider.
  const h=geometryHeight(),total=h+rows.length*rowHeight+(rows.length?padding:0);
  readout.setAttribute('transform','translate(0 '+h+')');
  const box='0 0 '+w+' '+total;if(root.getAttribute('viewBox')!==box)root.setAttribute('viewBox',box);
  if(lastBox!==box){lastBox=box;root.setAttribute('width',String(w));root.setAttribute('height',String(total));paper.setAttribute('height',String(total));root.style.width='100%';root.style.height='100%';root.dispatchEvent(new CustomEvent('md-portable-layout',{detail:[w,total]}))}
 }
 function equations(next,info){
  rows=next;links=info;const sig=JSON.stringify([next,Object.keys(info)]);
  if(sig!==last){last=sig;
   for(const [i,row] of rows.entries()){
    const group=readout.children[i+1]||svgEl('g');if(!group.isConnected)readout.append(group);
    let x=0;
    for(const [j,term]of row.entries()){
     const [key,text,c,ranges]=Array.isArray(term)?term:['',String(term),'ink'];
     let n=group.children[j];if(!n){n=svgEl('text',{'dominant-baseline':'central'});group.append(n)}
     const enabled=!!key&&!!info[key];n.setAttribute('fill',color(c||'ink'));n.setAttribute('y',padding/2+(i+.5)*rowHeight);
     n.style.fontVariantNumeric='tabular-nums lining-nums';n.style.whiteSpace='pre';
     if(enabled){n.dataset.term=key;n.setAttribute('tabindex','0');n.setAttribute('role','button');n.setAttribute('aria-label',text+'. '+info[key].join('. '))}else{delete n.dataset.term;n.removeAttribute('tabindex');n.removeAttribute('role');n.removeAttribute('aria-label')}
     const tokens=presentation.numberTokens(text,ranges??quantityRanges(demo.id,key,text,i,j));let dx=x;
     for(const [k,t]of tokens.entries()){
      const a=n.children[k]||svgEl('tspan');if(!a.isConnected)n.append(a);
      if(a.textContent!==t.text)a.textContent=t.text;
      const reserved=measure(t.number?t.reserve:t.text),actual=measure(t.text);
      a.setAttribute('x',String(dx+(t.number?Math.max(0,reserved-actual):0)));dx+=Math.max(reserved,actual);
     }
     while(n.children.length>tokens.length)n.lastChild.remove();x=dx+5;
    }
    while(group.children.length>row.length)group.lastChild.remove();
    const width=Math.max(1,x-5),scale=Math.min(1,(w-18)/width);group.setAttribute('transform','translate('+((w-width*scale)/2)+' 0) scale('+scale+' 1)');
   }
   while(readout.children.length>rows.length+1)readout.lastChild.remove();semantic.refresh();
  }
  layout();
 }
 function link(key){
  if(mode==='drag'||design?.interaction.hover===false||design?.interaction.focus==='off')return;
  if(!links[key])key='';
  player.action('link',key);
  if(native)describe(key,links,'',key?'linked':'idle');
 }
 function term(e){return e.target.closest?.('[data-term]')}
 listen(readout,'pointerover',e=>{const t=term(e);if(t&&t!==e.relatedTarget?.closest?.('[data-term]')&&e.pointerType!=='touch')link(t.dataset.term)});
 listen(readout,'pointerout',e=>{const t=term(e);if(t&&t!==e.relatedTarget?.closest?.('[data-term]')&&e.pointerType!=='touch')link('')});
 listen(readout,'focusin',e=>link(term(e)?.dataset.term));listen(readout,'focusout',()=>link(''));
 listen(readout,'click',e=>{const t=term(e);if(t)link(t.dataset.term)});
 const staticReadout=()=>{const copy=readout.cloneNode(true);copy.firstChild.remove();copy.removeAttribute('data-md-focus');
  for(const n of copy.querySelectorAll('[data-term]')){n.removeAttribute('class');n.removeAttribute('tabindex');n.removeAttribute('role');n.removeAttribute('aria-label');n.removeAttribute('data-term')}
  return copy};
 function exportSVG(){
  if(dead)throw Error('Destroyed diagram');const xml=player.exportSVG(),node=new DOMParser().parseFromString(xml,'image/svg+xml').documentElement;
  const doc=svgEl('svg',{xmlns:ns,viewBox:'0 0 '+w+' '+(stageHeight+rows.length*rowHeight+(rows.length?padding:0)),width:w,height:stageHeight+rows.length*rowHeight+(rows.length?padding:0),role:'img'});
  const nested=document.importNode(node,true);nested.setAttribute('width',w);nested.setAttribute('height',stageHeight);
  const b=paper.cloneNode();b.removeAttribute('pointer-events');b.setAttribute('height',doc.getAttribute('height'));
  const terms=staticReadout();terms.setAttribute('transform','translate(0 '+stageHeight+')');doc.append(svgEl('title',{},title),b,nested,terms);
  if(layers)doc.append(layers.cloneNode(true));
  // Transient UI and measurements never leave a static export.
  for(const n of doc.querySelectorAll('script,[data-md-exiting]'))n.remove();return new XMLSerializer().serializeToString(doc);
 }
 const callbacks={stage,svg:true,listen,layout,equations,describe};
 player=native?mountOriginal(engine,demo,root,config,callbacks):mountStudy(demo,undefined,callbacks);
 function snapshot(){
  const s=player.snapshot();
  return {version:1,id:demo.id,theme:config.theme,dimensions:[w,geometryHeight()+rows.length*rowHeight+(rows.length?padding:0)],
   parameters:structuredClone(s.p),...(demo.observe?{observations:structuredClone(demo.observe(s.p))}:{}),
   viewport:{zoom:s.z,...(s.offset?{offset:[...s.offset]}:{center:[s.x,s.y]})}};
 }
 function action(name,value){
  if(dead)throw Error('Destroyed diagram');
  player.action(name,value);
  return snapshot();
 }
 // Theme belongs to the host. It must never add a mathematical history entry.
 function setTheme(theme){
  if(dead)throw Error('Destroyed diagram');
  if(theme!=='light'&&theme!=='dark')throw RangeError('Expected light or dark theme');
  if(config.theme===theme)return snapshot();
  if(player.busy?.())throw Error('Finish the current gesture before changing themes');
  config.theme=theme;
  root.dataset.theme=theme;
  root.style.colorScheme=theme;
  Object.assign(colors,theme==='dark'?darkColors:lightColors);
  if(design){design.theme=theme;Object.assign(design.colors,colors)}
  paper.setAttribute('fill',colors.paper);
  readout.setAttribute('fill',colors.ink);
  // Equal text and equal links can still need a different paint.
  last='';
  player.action('theme',theme);
  return snapshot();
 }
 const api=Object.freeze({version:1,id:demo.id,snapshot,exportSVG,setTheme,reset:()=>action('reset'),undo:()=>action('undo'),redo:()=>action('redo'),fit:()=>action('fit'),zoomIn:()=>action('in'),zoomOut:()=>action('out'),
  historyState:()=>player.historyState(),
  ...(native||demo.validate?{setParameters(patch){if(dead)throw Error('Destroyed diagram');player.setParameters(patch);return snapshot()}}:{}),
  applyPreset(name){const p=demo.presets?.find(x=>x[0]===name);if(!p)throw RangeError('Unknown preset '+name);return action('preset',p[1])},
  destroy(){if(dead)return;dead=true;root.dispatchEvent(new Event('md-portable-destroy'));controller.abort();semantic.destroy();player.destroy();layers?.remove();stage.remove();readout.remove();paper.remove();root.querySelector('#md-poster')?.removeAttribute('display');root.removeAttribute('data-md-portable');root.setAttribute('viewBox','0 0 '+w+' '+fallbackHeight);root.setAttribute('width',w);root.setAttribute('height',fallbackHeight);if(priorStyle===null)root.removeAttribute('style');else root.setAttribute('style',priorStyle);delete root.mathDiagram}
 });
 // Keep the keyboard scope inside this document. The host page never receives
 // an engine-wide shortcut listener or global style.
 listen(root,'keydown',e=>{if(e.defaultPrevented)return;const k=e.key.toLowerCase();const a=(e.ctrlKey||e.metaKey)?(k==='z'?(e.shiftKey?'redo':'undo'):k==='y'?'redo':null):({escape:'reset','+':'zoomIn','=':'zoomIn','-':'zoomOut','0':'fit'})[k];if(a){e.preventDefault();api[a]()}});
 root.querySelector('#md-poster')?.setAttribute('display','none');root.mathDiagram=api;root.setAttribute('data-md-portable','1');return api;
}
// Optional parent integration. A bounded command surface, no code evaluation,
// no host storage. Source window is checked on every message.
function installPortableBridge(root,api){
 if(window.parent===window)return;
 const controller=new AbortController();
 root.addEventListener('md-portable-destroy',()=>controller.abort(),{once:true});
 root.addEventListener('md-portable-layout',e=>window.parent.postMessage({channel:'math-diagrams/1',event:'layout',size:e.detail},'*'),{signal:controller.signal});
 const allowed=new Set(['snapshot','historyState','reset','undo','redo','fit','zoomIn','zoomOut','exportSVG','applyPreset','setParameters','setTheme']);
 window.addEventListener('message',e=>{
  const m=e.data;if(e.source!==window.parent||m?.channel!=='math-diagrams/1'||typeof m.request!=='string'||m.request.length>128||!allowed.has(m.method))return;
  try{const arg=m.method==='applyPreset'?String(m.argument??''):(m.method==='setParameters'||m.method==='setTheme')?m.argument:undefined;const value=api[m.method](arg);window.parent.postMessage({channel:'math-diagrams/1',request:m.request,value},'*')}
  catch(err){window.parent.postMessage({channel:'math-diagrams/1',request:m.request,error:String(err.message||err).slice(0,240)},'*')}
 },{signal:controller.signal});
}
