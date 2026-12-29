// Versioned, JSON-only presentation contract. No caller expressions are executed.
const crypto = require('node:crypto');
const canonical = value => JSON.stringify(sort(value));
function sort(v) { return Array.isArray(v) ? v.map(sort) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, sort(v[k])])) : v; }
const digest = value => crypto.createHash('sha256').update(canonical(value)).digest('hex');
const plain = v => v && Object.getPrototypeOf(v) === Object.prototype;
const tokens = ['primary','secondary','tertiary','quaternary','warning','ink','paper','muted','grid'];
const palette = (a,b,c,d,e,f,g,h,i) => Object.fromEntries(tokens.map((k,j)=>[k,[a,b,c,d,e,f,g,h,i][j]]));
const defaults = {
  version: 1, theme: 'light',
  palette: {
    light:palette('#346ea5','#1c7969','#bd7431','#7959a1','#b34f42','#223238','#fcfcfc','#647478','#d9e2e1'),
    dark:palette('#82b7e5','#73c6af','#e4ae72','#b8a0e3','#e78d80','#e3e9e7','#101010','#a2b3b4','#344247')
  },
  typography:{text:'serif',math:'default',scale:1},
  grid:'auto', axes:'auto', ticks:'auto',
  geometry:{strokeScale:1,pointScale:1,dashScale:1},
  vectors:{arrowhead:'open',arrowSize:10},
  precision:{coordinates:2,lengths:2,slopes:2,areas:2,angles:1,integers:0},
  interaction:{snapping:'auto',zoom:true,hover:true,focus:'progressive',dimWhileDragging:false},
  animation:{appearMs:160,disappearMs:140,captionOutMs:75,captionInMs:110,labelMs:160,focusDelayMs:240,linkedFocusDelayMs:180,focusMs:190,unrelatedOpacity:.52,contextOpacity:.80,reducedMotion:'system'},
  rendering:{posterQuality:'full',curveSamples:256}
};
// Each validation predicate also describes its JSON shape for editors.
const field=(schema,validate)=>Object.assign(validate,{schema});
const choices=(...vs)=>field({enum:vs},v=>vs.includes(v));
const numeric=(a,b,int=false)=>field({type:int?'integer':'number',minimum:a,maximum:b},
  v=>typeof v==='number'&&Number.isFinite(v)&&v>=a&&v<=b&&(!int||Number.isInteger(v)));
const boolean=field({type:'boolean'},v=>typeof v==='boolean');
const hex=field({type:'string',pattern:'^#[0-9a-fA-F]{6}$'},v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v));
const flags = choices('auto','always','never');
const rules={
  version:choices(1),theme:choices('light','dark','auto'),
  palette:Object.fromEntries(['light','dark'].map(t=>[t,Object.fromEntries(tokens.map(k=>[k,hex]))])),
  typography:{text:choices('serif','sans','mono'),math:choices('default','serif','sans','mono'),scale:numeric(.85,1.15)},
  grid:flags,axes:flags,ticks:flags,
  geometry:{strokeScale:numeric(.65,1.6),pointScale:numeric(.7,1.5),dashScale:numeric(.6,1.8)},
  vectors:{arrowhead:choices('open','filled','none'),arrowSize:numeric(6,15)},
  precision:Object.fromEntries(Object.keys(defaults.precision).map(k=>[k,k==='integers'?choices(0):numeric(0,4,true)])),
  interaction:{snapping:flags,zoom:boolean,minZoom:numeric(.5,1),hover:boolean,focus:choices('progressive','local','off'),dimWhileDragging:choices(false)},
  animation:{appearMs:numeric(0,350,true),disappearMs:numeric(0,350,true),captionOutMs:numeric(0,250,true),captionInMs:numeric(0,250,true),labelMs:numeric(0,350,true),focusDelayMs:numeric(0,1000,true),linkedFocusDelayMs:numeric(0,1000,true),focusMs:numeric(0,400,true),unrelatedOpacity:numeric(.3,1),contextOpacity:numeric(.5,1),reducedMotion:choices('system','always')},
  rendering:{posterQuality:choices('full','preview'),curveSamples:numeric(128,1024,true)}
};
function profileSchema(){
 const describe=(rule,value)=>typeof rule==='function'
  ? {...structuredClone(rule.schema),default:value??(rule===rules.interaction.minZoom?1:undefined)}
  : {type:'object',additionalProperties:false,properties:Object.fromEntries(
     Object.entries(rule).map(([key,child])=>[key,describe(child,value[key])]))};
 return {$schema:'https://json-schema.org/draft/2020-12/schema',title:'Math Diagrams profile v1',
  description:'A complete profile or a partial override. Run resolveProfile to check contrast and relative opacity after merging.',
  ...describe(rules,defaults)};
}
function merge(out,patch,rule,prefix='profile') {
  if(!plain(patch))throw TypeError(prefix+' must be a plain object');
  for(const [k,v] of Object.entries(patch)) {
    if(!Object.hasOwn(rule,k))throw TypeError('Unknown setting '+prefix+'.'+k);
    const r=rule[k];
    if(typeof r==='function') {if(!r(v))throw RangeError('Invalid setting '+prefix+'.'+k);out[k]=typeof v==='string'&&hex(v)?v.toLowerCase():v;}
    else merge(out[k],v,r,prefix+'.'+k);
  }
  return out;
}
function resolveProfile(...layers) {
  const out=structuredClone(defaults);
  for(const layer of layers)if(layer!==undefined)merge(out,layer,rules);
  for(const theme of ['light','dark'])if(contrast(out.palette[theme].ink,out.palette[theme].paper)<4.5)throw RangeError('Ink and paper must have a contrast ratio of at least 4.5 in '+theme);
  if(out.animation.contextOpacity<out.animation.unrelatedOpacity)throw RangeError('contextOpacity must be at least unrelatedOpacity');
  return out;
}
function contrast(a,b){const lum=c=>{const [r,g,b]=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b};const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
const resolveTheme=(p,hostTheme)=>{if(hostTheme!==undefined&&!['light','dark'].includes(hostTheme))throw RangeError('Invalid hostTheme');return p.theme==='auto'?(hostTheme??'light'):p.theme};
// Keep absent optional settings out of historical profile hashes.
function changedPaths(p,d=defaults,prefix='') {
 const changed=Object.keys(d).flatMap(k=>plain(d[k])?changedPaths(p[k],d[k],prefix+k+'.'):p[k]===d[k]?[]:[prefix+k])
 if(d===defaults.interaction&&(p.minZoom??1)!==1)changed.push(prefix+'minZoom')
 return changed
}
class UnsupportedCapabilityError extends Error {constructor(message,fields=[]){super(message);this.name='UnsupportedCapabilityError';this.fields=fields}}
// Classify changed settings, so a global profile can contain irrelevant
// preferences without preventing a compatible mathematical construction.
function profileCoverage(entry,p){
 const result={applied:[],notApplicable:[],unsupported:[]};
 for(const k of changedPaths(p)){
  let bucket='applied';
  if(k!=='theme'){
   if(entry.native){
    if(k==='rendering.curveSamples'||k.startsWith('animation.caption'))bucket='notApplicable';
    else if(k==='rendering.posterQuality'&&entry.id!=='sphere')bucket='notApplicable';
    else if(k==='grid'||k==='axes'){
     if(entry.id!=='secant')bucket=k==='grid'&&p.grid==='never'||k==='axes'&&p.axes==='never'?'notApplicable':'unsupported';
    }else if(k==='ticks')bucket=p.ticks==='never'?'notApplicable':'unsupported';
    else if(k.startsWith('precision.'))bucket='unsupported';
    else if(k.startsWith('vectors.')&&entry.id!=='vector')bucket='notApplicable';
    else if(k==='geometry.pointScale'&&entry.id==='sphere')bucket='notApplicable';
    else if(k==='geometry.dashScale'&&entry.id==='sphere')bucket='notApplicable';
    else if(k==='typography.text'&&entry.id!=='sphere')bucket='notApplicable';
    else if(k.startsWith('palette.')&&(
      k.endsWith('.warning')||k.endsWith('.muted')||k.endsWith('.quaternary')||
      k.endsWith('.grid')&&entry.id!=='secant'||k.endsWith('.secondary')&&['triangle','sphere'].includes(entry.id)
    ))bucket='notApplicable';
   }
   else if(k==='rendering.posterQuality')bucket='notApplicable';
   else if(k==='rendering.curveSamples'&&!['curve','sphere-section'].includes(entry.specKind))bucket='notApplicable';
   else if((k==='grid'||k==='axes'||k==='ticks'||k.startsWith('precision.'))&&entry.kind!=='spec')bucket='unsupported';
   else if(k.startsWith('vectors.')){
    if(entry.kind!=='spec')bucket='unsupported';
    else if(entry.specKind!=='projection'&&!(entry.specKind==='construction'&&entry.spec.shapes.some(s=>s.type==='vector')))bucket='notApplicable';
   }else if(k==='interaction.snapping'&&p.interaction.snapping==='always'&&entry.kind!=='spec')bucket='unsupported';
  }
  result[bucket].push(k);
 }
 return result;
}
function assertCapabilities(entry,p){const report=profileCoverage(entry,p);if(report.unsupported.length)throw new UnsupportedCapabilityError('Unsupported profile settings for '+entry.id+': '+report.unsupported.join(', '),report.unsupported);return report}
function runtimeProfile(p,theme,portableFonts=false){
 const family=portableFonts?portableFont:font;
 const c=p.palette[theme];
 return {...p,theme,colors:{...c,blue:c.primary,green:c.secondary,gold:c.tertiary,purple:c.quaternary,red:c.warning,light:c.grid,none:'none'},fonts:{text:family(p.typography.text),math:family(p.typography.math==='default'?'serif':p.typography.math)}};
}
// Some standalone SVG viewers resolve generic serif to a zero-ink font.
function portableFont(s){
 return {serif:'Georgia, Times New Roman, Liberation Serif, serif',sans:'system-ui, Arial, Liberation Sans, sans-serif',mono:'ui-monospace, Courier New, Liberation Mono, monospace'}[s];
}
function font(s){return {serif:'Georgia, serif',sans:'system-ui, sans-serif',mono:'ui-monospace, monospace'}[s]}
function profileDescription(p,hostTheme){return {profile:structuredClone(p),profileHash:digest(p),theme:resolveTheme(p,hostTheme),themeResolution:p.theme==='auto'?(hostTheme?'host':'light-fallback'):'explicit'}}
module.exports={profileSchema,defaultProfile:()=>structuredClone(defaults),resolveProfile,resolveTheme,digest,canonical,changedPaths,profileCoverage,assertCapabilities,runtimeProfile,profileDescription,UnsupportedCapabilityError,tokens};
