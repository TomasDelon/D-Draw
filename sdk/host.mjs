// Framework-free integration for trusted, compiled Math Diagrams SVGs.
// A sandboxed SVG document receives only a small, versioned message protocol.
// The core SVG does not depend on this module or on any particular host.
const channel='math-diagrams/1';
const commands=new Set(['snapshot','historyState','reset','undo','redo','fit','zoomIn','zoomOut','exportSVG','applyPreset','setParameters','setTheme']);
let sequence=0;
export function mountDiagram(container,artifact,{timeout=12000,title,autoSize=true}={}){
 if(!container?.ownerDocument||typeof container.append!=='function')throw TypeError('Expected a DOM container');
 const svg=typeof artifact==='string'?artifact:artifact?.svg;
 if(typeof svg!=='string'||!svg.startsWith('<svg '))throw TypeError('Expected a trusted interactive SVG export');
 if(!Number.isFinite(timeout)||timeout<100||timeout>60000)throw RangeError('Invalid timeout');
 const doc=container.ownerDocument,win=doc.defaultView;
 const parsed=new win.DOMParser().parseFromString(svg,'image/svg+xml');
 const root=parsed.documentElement;
 if(root.localName!=='svg'||root.namespaceURI!=='http://www.w3.org/2000/svg'||parsed.querySelector('parsererror'))throw Error('Invalid SVG document');
 const size=root.getAttribute('viewBox')?.trim().split(/\s+/).map(Number);
 if(!size||size.length!==4||!size.every(Number.isFinite)||size[2]<=0||size[3]<=0)throw Error('Invalid viewBox');
 const frame=doc.createElement('iframe');frame.title=title||artifact?.title||root.querySelector('title')?.textContent||'Interactive mathematical illustration';
 frame.setAttribute('sandbox','allow-scripts');frame.setAttribute('referrerpolicy','no-referrer');
 Object.assign(frame.style,{display:'block',width:'100%',border:'0',aspectRatio:size[2]+' / '+size[3]});
 const url=win.URL.createObjectURL(new win.Blob([svg],{type:'image/svg+xml'}));
 let disposed=false,connected=false,resolveReady,rejectReady,poll,deadline;
 const prefix='md-'+(++sequence)+'-',pending=new Map();let next=0;
 const ready=new Promise((resolve,reject)=>{resolveReady=resolve;rejectReady=reject});
 // The readiness probe has one ID and does not accumulate unresolved requests.
 const probe=()=>{if(!disposed&&!connected)frame.contentWindow?.postMessage({channel,request:prefix+'ready',method:'snapshot'},'*')};
 function resize(v){if(autoSize&&Array.isArray(v)&&v.length===2&&v.every(n=>Number.isFinite(n)&&n>0&&n<=10000))frame.style.aspectRatio=v[0]+' / '+v[1]}
 function receive(e){
  if(disposed||e.source!==frame.contentWindow||e.data?.channel!==channel)return;
  const m=e.data;if(m.event==='layout'){resize(m.size);return}
  if(m.request===prefix+'ready'&&!connected){
   if(m.error||m.value?.version!==1||typeof m.value.id!=='string')return;
   connected=true;win.clearInterval(poll);win.clearTimeout(deadline);resize(m.value.dimensions);resolveReady(m.value);return;
  }
  const p=pending.get(m.request);if(!p)return;
  pending.delete(m.request);win.clearTimeout(p.timer);
  if(m.error)p.reject(Error(String(m.error)));else{resize(m.value?.dimensions);p.resolve(m.value)}
 }
 function destroy(){if(disposed)return;disposed=true;win.clearInterval(poll);win.clearTimeout(deadline);win.removeEventListener('message',receive);if(!connected)rejectReady(Error('Diagram disposed before initialization'));for(const p of pending.values()){win.clearTimeout(p.timer);p.reject(Error('Diagram disposed'))}pending.clear();frame.remove();win.URL.revokeObjectURL(url)}
 async function call(method,argument){
  if(!commands.has(method))throw RangeError('Unsupported diagram operation');
  await ready;if(disposed)throw Error('Diagram disposed');
  return new Promise((resolve,reject)=>{const request=prefix+(++next),timer=win.setTimeout(()=>{pending.delete(request);reject(Error('Diagram response timed out'))},timeout);
   pending.set(request,{resolve,reject,timer});frame.contentWindow.postMessage({channel,request,method,argument},'*');});
 }
 win.addEventListener('message',receive);frame.src=url;container.append(frame);
 poll=win.setInterval(probe,60);deadline=win.setTimeout(()=>{win.clearInterval(poll);rejectReady(Error('SVG scripting is unavailable in this host or initialization timed out. Use the static SVG fallback.'));},timeout);probe();
 return Object.freeze({element:frame,ready,call,destroy,
  snapshot:()=>call('snapshot'),historyState:()=>call('historyState'),reset:()=>call('reset'),undo:()=>call('undo'),redo:()=>call('redo'),fit:()=>call('fit'),zoomIn:()=>call('zoomIn'),zoomOut:()=>call('zoomOut'),exportSVG:()=>call('exportSVG'),applyPreset:name=>call('applyPreset',name),setParameters:patch=>call('setParameters',patch),setTheme:theme=>call('setTheme',theme)});
}
