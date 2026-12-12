// Host negotiation is explicit. Only the application's trusted source may run.
import {mountInline} from './inline-host.mjs';
import {mountDiagram} from './host.mjs';
export function mountCompatible(container,artifact,{mode='auto',trusted=false,allowInline=false,allowDocument=false,timeout=3000}={}){
 if(!container?.ownerDocument||!artifact||typeof artifact.staticSVG!=='string')throw TypeError('Expected container and static SVG fallback');
 if(!['auto','inline','document','static'].includes(mode))throw RangeError('Unknown integration mode');
 const doc=container.ownerDocument,win=doc.defaultView;
 const parsed=new win.DOMParser().parseFromString(artifact.staticSVG,'image/svg+xml');
 // This is a trusted-content adapter, not an untrusted SVG sanitizer.
 if(!trusted)throw Error('Use reviewed, trusted artifacts only');
 if(parsed.documentElement.localName!=='svg'||parsed.documentElement.namespaceURI!=='http://www.w3.org/2000/svg'||parsed.querySelector('parsererror,script,foreignObject,animate,animateMotion,animateTransform,set'))throw Error('Expected static SVG');
 for(const el of parsed.querySelectorAll('*'))for(const attr of el.attributes)if(/^on/i.test(attr.localName)||(['href','src'].includes(attr.localName)&&!attr.value.startsWith('#')))throw Error('Unexpected active or external resource');
 const poster=()=>{const el=doc.importNode(parsed.documentElement,true);el.style.display='block';el.style.width='100%';el.style.height='auto';return el};
 const slot=doc.createElement('div');let el=poster(),instance=null,selected='static',error=null,dead=false;
 container.replaceChildren(slot);slot.append(el);
 async function start(){
  const desired=mode==='auto'?(allowInline&&artifact.inline?'inline':allowDocument&&artifact.interactiveSVG?'document':'static'):mode;
  try{
   if(desired==='inline'&&allowInline&&artifact.inline){const child=doc.createElement('div');child.style.visibility='hidden';child.style.position='absolute';child.style.width='100%';slot.append(child);instance=mountInline(child,artifact.inline);if(instance.mode!=='interactive')throw Error(instance.error||'Inline initialization failed');child.style.removeProperty('visibility');child.style.removeProperty('position');child.style.removeProperty('width');slot.replaceChildren(child);el=instance.element;selected='inline';return instance.api}
   if(desired==='document'&&allowDocument&&artifact.interactiveSVG){const child=doc.createElement('div');child.style.visibility='hidden';child.style.position='absolute';child.style.width='1px';slot.append(child);instance=mountDiagram(child,artifact.interactiveSVG,{timeout});await instance.ready;if(dead)return null;child.style.removeProperty('visibility');child.style.removeProperty('position');child.style.removeProperty('width');slot.replaceChildren(child);el=instance.element;selected='document';return instance}
   if(desired!=='static')error='Requested execution mode is not permitted by this host or is unavailable';
  }catch(e){error=String(e?.message||e);instance?.destroy();instance=null;if(!dead){el=poster();slot.replaceChildren(el)}}
  return null;
 }
 const ready=start();return Object.freeze({ready,get mode(){return selected},get error(){return error},get element(){return el},destroy(){if(dead)return;dead=true;instance?.destroy();selected='static';el=poster();slot.replaceChildren(el)}});
}
