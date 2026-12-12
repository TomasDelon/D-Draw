// Trusted, build-time compiled SVGs only. Shadow DOM isolates artwork IDs and
// styles, not JavaScript privileges. This adapter does not weaken host CSP.
export function mountInline(container,{svg,css,initialize}){
 if(!container?.ownerDocument||typeof initialize!=='function'||typeof svg!=='string')throw TypeError('Expected a compiled inline diagram and a dedicated DOM container');
 const owner=container.ownerDocument,win=owner.defaultView;
 const parsed=new win.DOMParser().parseFromString(svg,'image/svg+xml');
 if(parsed.documentElement.localName!=='svg'||parsed.documentElement.namespaceURI!=='http://www.w3.org/2000/svg'||parsed.querySelector('parsererror,script,foreignObject'))throw Error('Expected script-free compiled SVG poster');
 const poster=()=>owner.importNode(parsed.documentElement,true);
 let root=poster(),api,shadow,error=null,dead=false;
 const prepare=n=>{n.setAttribute('data-md-inline-root','');n.style.display='block';n.style.width='100%';n.style.height='auto'};
 prepare(root);
 // The caller can supply a literal initial poster, visible even without JS.
 // Do not touch a shadow tree belonging to an unrelated component.
 if(container.shadowRoot)throw Error('Use a fresh dedicated container for each inline diagram');
 container.replaceChildren(root);
 try{
  shadow=container.attachShadow({mode:'open'});
  const style=owner.createElement('style');style.textContent=css+'\n:host{display:block;min-width:0}svg[data-md-inline-root]{display:block;width:100%!important;height:auto!important;max-width:100%}';
  shadow.append(style,root);
  api=initialize(root);
  if(!api||!root.hasAttribute('data-md-portable'))throw Error('SVG runtime did not initialize');
  prepare(root);
 }catch(e){
  error=String(e?.message||e);
  try{root.mathDiagram?.destroy()}catch{}
  try{root.mathDiagrams?.destroy()}catch{}
  root=poster();prepare(root);
  if(shadow)shadow.replaceChildren(root);else container.replaceChildren(root);
  container.setAttribute('data-md-inline-error',error.slice(0,200));
 }
 const mode=api&&!error?'interactive':'static';container.setAttribute('data-md-inline-mode',mode);
 return Object.freeze({element:root,mode,error,api:mode==='interactive'?api:null,
  destroy(){if(dead)return;dead=true;try{if(mode==='interactive')api.destroy()}finally{
   const still=poster();prepare(still);if(shadow)shadow.replaceChildren(still);else container.replaceChildren(still);
   container.setAttribute('data-md-inline-mode','static');container.removeAttribute('data-md-inline-error');
  }}});
}
