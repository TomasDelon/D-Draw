import {buildConstruction} from '../studio/constructions.mjs';
import {renderMath} from '../src/mathjax.js';
import {label,renderNode} from '../src/core.js';

const unescape = text => text.replace(/&(amp|lt|gt|quot|apos|#39);/g,(_,name)=>({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'","#39":"'"}[name]));
export function renderPreview(spec,theme,props,staticLayers) {
  const {svg,diagnostics,spatial}=buildConstruction(spec,props, {width:640,height:360,idPrefix:spec.id+'-'+theme,theme,staticLayers});
  const errors=diagnostics.filter(d=>d.level==='error');
  if(errors.length) throw Error(spec.id+': '+errors.map(d=>d.message).join(', '));
  const document=svg.replace(/<text\b([^>]*\bdata-tex="[^"]*"[^>]*)>[^<]*<\/text>/g,(_,attrs)=>{
    const a=Object.fromEntries([...attrs.matchAll(/([\w-]+)="([^"]*)"/g)].map(([,k,v])=>[k,unescape(v)]));
    return renderNode(label(a['data-tex'],Number(a.x),Number(a.y),{fontSize:Number(a['font-size']||13),anchor:a['text-anchor']||'start',attrs:{color:a.fill,opacity:a.opacity,stroke:'none'}}),renderMath);
  });
  return {document,dimension:spatial?3:2};
}
