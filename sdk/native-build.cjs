// The recovered factories are immutable. Specialize the four audited entries
// by source boundary, then follow only their remaining CommonJS imports.
const {defaultProfile,profileCoverage}=require('./profiles.cjs');
const DEFAULT=defaultProfile();
function originalDesign(entry,p,theme) {
 const diff=profileCoverage(entry,p).applied;
 // Keep the original MathJax artwork and ink tones for inherited values.
 const paint=Object.fromEntries(Object.entries(p.palette[theme]).filter(([k])=>diff.includes('palette.'+theme+'.'+k)));
 return {paint,style:diff.some(k=>k.startsWith('palette.'+theme+'.')||k.startsWith('geometry.')||k.startsWith('vectors.')||k==='grid'||k==='axes')};
}
function between(s,a,b){
 const start=s.indexOf(a),end=s.indexOf(b,start+a.length);
 if(start<0||end<0)throw Error('Unexpected original module boundary: '+a+' through '+b);
 return s.slice(start,end);
}
function replaceOnce(source,search,replacement) {
 if(!source.includes(search))throw Error('Unknown original module version at '+search);
 return source.replace(search,()=>replacement);
}
const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
function specialize(src,entry,inline,design,originalFrame){
 const id=entry.id,p=design?.original?.paint??{};
 // The archived light initial posters predate interactive fixed-frame options.
 // When recoloring those posters, select the same historical framing.
 if(originalFrame&&src.includes('exports.sectionOptions = sectionOptions;')){
  src=replaceOnce(src,'stable: true, fixedFrame: true','stable: false, fixedFrame: false');
  src=replaceOnce(src,'() => ({ interactive: true })','() => ({ interactive: false })');
 }
 if(src.includes('exports.VectorProjectionStudy = VectorProjectionStudy;')){
  const names=id==='triangle'?['triangleGeometry','RightAngle']:['VectorProjectionStudy','RightAngle'];
  const prelude=between(src,'function(require,module,exports){','exports.RightAngle =')+
   names.map(name=>'exports.'+name+' = '+name+';').join('\n')+'\n'+
   between(src,'const planar_mjs_1 =','function centroidLabel(').replace(/^const (?:spatial_mjs_1|compose_mjs_1|geometry3d_js_1) = require.*;\n/gm,'');
  return prelude+between(src,'function fitLabel(','function AngleMark(')+
    (id==='triangle'?between(src,'function triangleGeometry(','function TriangleStudy('):between(src,'function projectionData(','function binomialMass('))+'\n}';
 }
 if(src.includes('exports.NormalArea = NormalArea;')){
  return between(src,'function(require,module,exports){','const rounded = (value, precision').replace(/^exports\.(?:Tangent|RootsOfUnity|Fourier|NormalArea) = .*;\n/gm,'')+'\n}';
 }
 if(src.includes('exports.SphereSection = SphereSection;')){
  return between(src,'function(require,module,exports){','function TorusCycles(').replace(/^exports\.(?:TorusCycles|Helix) = .*;\n/gm,'')+
   between(src,'let cachedSphere;','function Helix(')+'\n}';
 }
 if(src.includes('exports.Scene3D = Scene3D;')){
  if(p.primary)src=replaceOnce(src,'blue: [62, 116, 146]','blue: '+JSON.stringify(rgb(p.primary)));
  if(p.tertiary)src=replaceOnce(src,'gold: [151, 109, 54]','gold: '+JSON.stringify(rgb(p.tertiary)));
  // The legacy material uses stepped lightness bands instead of the tone function.
  for(const [k,v] of [['blue',p.primary],['gold',p.tertiary]])if(v){
   const bands=[.62,.76,.9,1,1.12,1.26].map(t=>'#'+rgb(v).map(c=>Math.min(255,Math.round(t*c)).toString(16).padStart(2,'0')).join(''));
   src=src.replace(new RegExp(k+': \\["#[^\\]]+\\]'),k+': '+JSON.stringify(bands));
  }
  return between(src,'function(require,module,exports){','const torus =')+between(src,'const sphere =','const mobius =')+'\n}';
 }
 if(src.includes('exports.createTimeline = createTimeline;')){
  // None of these four documents has a timeline. Keep the upstream idle branch.
  return 'function(require,module,exports){exports.createTimeline=createTimeline;\n'+
    between(src,'function createTimeline(','const doc = controls.ownerDocument')+
    'throw Error("Unexpected timeline in original diagram");\n}}';
 }
 if(src.includes('exports.discovery = discovery;')){
  if(inline)src=src.replaceAll('doc.activeElement','(root.getRootNode().activeElement??doc.activeElement)').replaceAll('doc.elementFromPoint(','root.getRootNode().elementFromPoint(');
  if(design?.interaction.hover===false)src=replaceOnce(src,"function hover(e, target = e.target) {","function hover(e, target = e.target) { if(!busy())clear(); return;");
 }
 if(src.includes('exports.mountSvg = mountSvg;')){
  if(design?.interaction.zoom===false){
   src=replaceOnce(src,'function changeView(f, e) {','function changeView(f, e) { return;');
   src=replaceOnce(src,"bind(viewport, 'wheel', e => {","bind(viewport, 'wheel', e => { return;");
   src=replaceOnce(src,"if (e.pointerType === 'touch') {","if (e.pointerType === 'touch' && pointers.size) return;\nif (e.pointerType === 'touch') {");
   src=src.replace(', use plus and minus to zoom','').replace('Scroll or pinch to zoom. ','');
  }
  if(design&&design.typography.text!==DEFAULT.typography.text)src=replaceOnce(src,"'font-family': 'system-ui, sans-serif'","'font-family': "+JSON.stringify(design.fonts.text));
  if(p.tertiary)src=replaceOnce(src,"accent = '#cd9256'","accent = '"+p.tertiary+"'");
  // Validate host edits before preparing geometry or mutating status/history.
  src=replaceOnce(src,'const api = { ...cues?.api,','const api = { ...cues?.api, busy:()=>!!active,');
 }
 if(src.includes('exports.mountSvg = mountSvg;')||src.includes('exports.svg = svg;')){
  if(p.ink)src=replaceOnce(src,"dark ? '#ededed' : '#202020'","'"+p.ink+"'");
  if(p.paper)src=replaceOnce(src,"dark ? '#101010' : '#fcfcfc'","'"+p.paper+"'");
  if(p.muted)src=src.replace("dark ? '#a0a0a0' : '#737373'","'"+p.muted+"'");
 }
 return src;
}
function buildOriginal(entry,n,factory,design,inline,capture=false,originalFrame=false){
 const tail=n.tail.trim(),match=tail.match(/__load\("([^"]+)"\)\.boot\((.+)\);\s*$/s);
 if(!match)throw Error('Unsupported recovered native entry');
 const byId=new Map(n.modules.map(m=>[m.id,m]));
 const player=byId.get(byId.get(match[1]).deps['./player.mjs']);
 const renderer=player.deps['../render.mjs'],sources=new Map();
 function include(id){
  if(sources.has(id))return;
  const m=byId.get(id);
  if(!m)throw Error('Unknown module for original '+entry.id);
  const src=specialize(factory(m.key),entry,inline,design,capture&&originalFrame);
  const deps=Object.fromEntries(Object.entries(m.deps).filter(([k])=>src.includes('require("'+k+'")')||src.includes("require('"+k+"')")));
  sources.set(id,JSON.stringify(id)+':['+src+','+JSON.stringify(deps)+']');
  for(const child of Object.values(deps))include(child);
 }
 for(const [,id] of match[2].matchAll(/__load\("([^"]+)"\)/g))include(id);
 include(capture?renderer:player.id);
 const code='const __modules={\n'+[...sources.values()].join(',\n')+'\n};\n'+tail.slice(0,match.index)+
  'const provider='+match[2]+';\n'+
  (design?.original?.style?'styleOriginal(provider);\n':'')+
  (capture?'const renderNative=__load('+JSON.stringify(renderer)+').svg;\n':'const mountScene=__load('+JSON.stringify(player.id)+').mountSvg;\n');
 return {code,modules:sources.size};
}
// Remove only metadata and paint attributes with no visual effect on filled
// faces. Keep every coordinate, opacity, color and primitive in painter order.
function compactMesh(markup){
 return markup.replace(/<path d="([^"]+)" data-material="translucent" fill="(#[a-f\d]{6})" fill-opacity="([^"]+)" stroke="none" stroke-opacity="[^"]+" stroke-width="0"><\/path>/g,
  '<path d="$1" fill="$2" fill-opacity="$3" stroke="none"/>')
  .replace(/<line data-mesh="true" ([^>]+)><\/line>/g,'<line $1/>');
}
module.exports={originalDesign,buildOriginal,compactMesh};
