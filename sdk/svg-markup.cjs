// Shared by Node and the local editor. All labels and attributes are escaped.
const escape=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
const decode=s=>s.replace(/&(quot|apos|lt|gt|amp);/g,(_,k)=>({quot:'"',apos:"'",lt:'<',gt:'>',amp:'&'})[k]);
const json=s=>JSON.stringify(s).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
const cdata=s=>'<![CDATA['+s.replace(/\]\]>/g,']]]]><![CDATA[>')+']]>';
const attrs=a=>Object.entries(a).filter(([k,v])=>v!=null&&!k.startsWith('data-')).map(([k,v])=>' '+k+'="'+escape(v)+'"').join('');
function node({tag,attrs:a,text}){return '<'+tag+attrs(a)+'>'+escape(text??'')+'</'+tag+'>'}
function formulaPoster(rows,w,h,palette,font,design){
 const rh=(w===520?21:26)*(design?.typography.scale??1),pad=w===520?12:15;
 return rows.map((row,i)=>{
  const terms=row.map(t=>Array.isArray(t)?[String(t[1]),palette[t[2]||'ink']||palette[({primary:'blue',secondary:'green',tertiary:'gold',quaternary:'purple',warning:'red'})[t[2]]]||palette.ink]:[String(t),palette.ink]);
  const size=Math.min(font,(w-24)/Math.max(1,terms.reduce((n,[s])=>n+Array.from(s).length*.65,0)+terms.length*.24));
  return '<text x="'+w/2+'" y="'+(h+pad/2+(i+.5)*rh)+'" text-anchor="middle" dominant-baseline="central" font-size="'+size+'" font-family="'+escape(design?.fonts.math??'Georgia, serif')+'" style="font-variant-numeric:lining-nums tabular-nums;white-space:pre">'+terms.map(([s,c],j)=>'<tspan fill="'+escape(c)+'">'+escape((j?'  ':'')+s)+'</tspan>').join('')+'</text>';
 }).join('');
}
module.exports={escape,decode,json,cdata,attrs,node,formulaPoster};

// Different libm implementations can disagree in the last place. Keep full
// precision in the solver and stabilize only sampled plot data, in drawing units.
function stabilizeSamples(spec){
 if(spec.direction&&spec.vector){
  spec.radius=+spec.radius.toFixed(12);
  for(const axis of ['x','y'])spec.viewport[axis]=spec.viewport[axis].map(n=>+n.toFixed(12));
  if(Math.abs(spec.direction.initial)!==Math.PI/2)spec.direction.initial=+spec.direction.initial.toFixed(13);
 }
 if(spec.curve&&['sin','cos'].includes(spec.curve.type)){
  spec.samples=spec.samples.map(([x,y])=>[x,Number(y.toFixed(11))]);
 }
 return spec;
}
module.exports.stabilizeSamples=stabilizeSamples;

// Round the serialized drawing coordinates only. Keep the solver, readouts,
// text, font names, color values and historical JSON exports untouched.
function drawingAttrs(a){
 const result={...a};
 for(const k of ['cx','cy','x','y','x1','x2','y1','y2','r','points','d','transform']){
  if(result[k]!=null)result[k]=String(result[k]).replace(/-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/gi,v=>String(+Number(v).toFixed(8)));
 }
 return attrs(result);
}
function drawingNode({tag,attrs:a,text}){
 return '<'+tag+drawingAttrs(a)+'>'+escape(text??'')+'</'+tag+'>';
}
module.exports.drawingNode=drawingNode;
module.exports.drawingAttrs=drawingAttrs;
