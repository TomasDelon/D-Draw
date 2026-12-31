const isDrawing=input=>typeof input==='string'&&/[=(]/.test(input);
const isCut=require('./drawing-family.cjs').compactCut;
// Public dual-mode API. The author, not the compiler, owns direct SVG code.
const crypto=require('node:crypto'),path=require('node:path'),vm=require('node:vm'),fs=require('node:fs'),os=require('node:os');
const {spawnSync}=require('node:child_process');
const {Worker,isMainThread,parentPort,workerData}=require('node:worker_threads');
const {resolveProfile,profileDescription,UnsupportedCapabilityError}=require('./profiles.cjs');
// The direct path never imports the compiler or TypeScript.
const compiler=()=>require('./compiler.cjs');
let cachedIds;
const registeredIds=()=>cachedIds??=new Set(compiler().listDiagrams().map(d=>d.id));
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const modes=['auto','compiled','direct','hybrid'];
const formats=['interactive-svg','static-svg','inline-svg','html'];
const knownOptions=['mode','profiles','profile','theme','hostTheme','posterQuality','format','compress','preset','variant'];
function context(options={},allowAnimation=false){
 if(!options||Object.getPrototypeOf(options)!==Object.prototype||Object.keys(options).some(k=>!knownOptions.includes(k)))throw TypeError('Unknown generation option');
 const mode=options.mode??'auto',format=options.format??'interactive-svg';if(options.variant!==undefined&&!['original','configured'].includes(options.variant))throw RangeError('Invalid variant');
 if(!modes.includes(mode)||(!formats.includes(format)&&!(allowAnimation&&format==='animated-svg')))throw RangeError('Unknown generation mode or format');
 const layers=options.profiles??{};
 if(!layers||Object.getPrototypeOf(layers)!==Object.prototype||Object.keys(layers).some(k=>!['application','project','illustration'].includes(k)))throw TypeError('Invalid profile layers');
 const profile=resolveProfile(options.profile,layers.application,layers.project,layers.illustration,options.theme!==undefined?{theme:options.theme}:undefined,options.posterQuality!==undefined?{rendering:{posterQuality:options.posterQuality}}:undefined);
 return {mode,format,...profileDescription(profile,options.hostTheme)};
}
function prepareDirect(options={}){
 const c=context({...options,mode:'direct'});
 if(!['interactive-svg','static-svg'].includes(c.format))throw new UnsupportedCapabilityError('Direct mode accepts complete SVG documents; package them in a compatible host separately');
 return {...c,status:'needs-direct-authoring',reason:'Author a complete SVG with the resolved profile. Submit it with the same profileHash and resolved theme.'};
}
function validateDirectSVG(svg,{format='interactive-svg'}={}){
 if(typeof svg!=='string'||Buffer.byteLength(svg)>5*1024*1024)throw TypeError('Expected a direct SVG document of at most 5 MiB');
 // A regular file supplies EOF reliably in restricted Node subprocess hosts.
 // Keep the validator protocol, validation limits and executable unchanged.
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'math-diagrams-validator-'));
 let fd,run;
 try{
  const file=path.join(dir,'source.svg');
  fs.writeFileSync(file,svg,{encoding:'utf8',mode:0o600,flag:'wx'});
  fd=fs.openSync(file,'r');
  run=spawnSync(process.env.PYTHON||'python3',[path.join(__dirname,'direct-validator.py'),format],{stdio:[fd,'pipe','pipe'],encoding:'utf8',timeout:12000,maxBuffer:6*1024*1024});
 }finally{
  try{if(fd!==undefined)fs.closeSync(fd)}finally{fs.rmSync(dir,{recursive:true,force:true})}
 }
 if(run.error)throw Error('Direct structural validator unavailable: '+run.error.message);
 let result;try{result=JSON.parse(run.stdout)}catch{throw Error('Direct structural validator failed: '+run.stderr)}
 if(run.status!==0||result.error)throw Error('Direct SVG validation failed: '+(result.error??run.stderr));
 // Compilation into a vm.Script is syntax validation only. It never runs code.
 for(const source of result.scripts)new vm.Script(source,{filename:'authored-svg.js'});
 const count=result.scripts.length;const warnings=[];for(const source of result.scripts){for(const [name,re] of [['network APIs',/\b(?:fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon)\b/],['storage or cookie access',/\b(?:localStorage|sessionStorage|indexedDB|cookie)\b/],['dynamic code construction',/\beval\s*\(|\b(?:new\s+)?Function\s*\(/],['navigation or new windows',/\bwindow\.open\b|\blocation\s*(?:=|\.assign|\.replace)/]])if(re.test(source)&&!warnings.includes(name))warnings.push(name)}delete result.scripts;
 return {...result,scriptCount:count,structuralValidation:'passed',javascript:'syntax-checked, not executed',profileConformance:'author-declared; not inferred from arbitrary artwork',reviewWarnings:warnings};
}
function acceptDirect(input,options={}){
 const c=prepareDirect(options);
 const allowed=['kind','id','svg','profileHash','theme','format'];
 if(!input||Object.getPrototypeOf(input)!==Object.prototype||Object.keys(input).some(k=>!allowed.includes(k))||input.kind!=='direct-svg'||typeof input.id!=='string'||!(/^[A-Za-z][A-Za-z0-9_-]{0,47}$/).test(input.id))throw TypeError('Invalid direct SVG submission');
 if(input.profileHash!==c.profileHash||input.theme!==c.theme||input.format!==c.format)throw Error('Direct SVG does not attest the requested profile, theme and format; regenerate or explicitly submit against the matching profile');
 const validation=validateDirectSVG(input.svg,{format:c.format});
 return {status:'ready',mode:'direct',id:input.id,title:validation.title,format:c.format,theme:c.theme,profileHash:c.profileHash,themeResolution:c.themeResolution,svg:input.svg,validation,metrics:{bytes:Buffer.byteLength(input.svg),sha256:hash(input.svg)}};
}
function generateDiagram(input,options={}){return withPoster(input,options,originalMotion,false)}
function withPoster(input,options,generate,legacy=true){
 const result=generate(input,options);
 if(result.format==='animated-svg'&&result.svg&&result.mode==='compiled'&&typeof input==='string'){
  const still=generate(input,{...options,compress:undefined,format:'static-svg'});
  const svg=require('./motion-preference.cjs')(result.svg,still.svg,legacy);
  return {...result,svg,metrics:{...result.metrics,bytes:Buffer.byteLength(svg),sha256:hash(svg)}};
 }
 return result;
}
function originalMotion(input,options){
 const result=generateWith(input,options,originalMotion);
 if(result.format==='animated-svg'&&result.svg&&!result.timeline)
  result.timeline={meaning:result.mode==='compiled'?'construction':'unspecified',clock:'playback'};
 return result;
}
// Playback seconds describe presentation. Simulation time belongs to the sampled model.
function animationMeaning(spec){
 if(spec.kind==='graph'&&spec.walk)return ['proof','parse','expand'].includes(spec.walk.algorithm)?'derivation':'execution';
 if(spec.kind==='schematic')return 'selection';
 if(spec.kind==='lab'&&spec.name==='pendulum')return 'simulation';
 if(spec.kind==='lab'&&spec.name==='proof')return 'derivation';
 if(spec.kind==='gallery')return 'unspecified';
 return 'construction';
}
function generateWith(input,options,generatePart,legacyOutput=false,priorBranches=false,previousCanvas=false,previousView=false,old=!!(legacyOutput||priorBranches||previousCanvas||previousView),priorCues=false,priorAxis=false){
 const cut=isCut(input);
 const c=context(options,isDrawing(input));
 if(typeof input==='string'&&/^\s*(style|paint|math|describe|liveMath)\(/.test(input)&&c.mode!=='direct'){
  const paint=require('./paint.cjs')(input,require('./profiles.cjs').runtimeProfile(c.profile,c.theme).colors);
  const result=generatePart(paint.source,options);
  if(!result.svg)throw TypeError('Paint requires SVG output');
  const svg=paint.apply(result.svg,!!(old||priorCues&&priorCues!=='cameraLight'&&priorCues!=='mixedOrder'&&priorCues!=='facetVisibility'&&priorCues!=='panelOffsets'&&priorCues!=='positions'&&priorCues!=='markers'&&priorCues!=='stateColors'&&priorCues!=='wideStates'&&priorCues!=='graphPorts'));
  return {...result,svg,metrics:{...result.metrics,bytes:Buffer.byteLength(svg),sha256:hash(svg)}};
 }
 if(cut&&['compiled','auto'].includes(c.mode)){
  if(options.variant!==undefined||options.preset!==undefined||options.compress!==undefined)throw TypeError('Section expressions do not accept variants, presets or compression');
  return require('./cut.cjs').renderCut(input,{...c,previous:priorBranches||legacyOutput,previousCanvas,old});
 }
 if(c.mode==='hybrid' && input?.kind!=='composition')throw TypeError('Hybrid mode requires a composition');
 if(input?.kind==='direct-svg'){
  if(c.mode==='compiled')throw TypeError('Direct artifact cannot enter compiled mode');
  return acceptDirect(input,options);
 }
 if(c.mode==='direct')return {...prepareDirect(options),intent:input};
 try{
  if(input?.kind==='composition'){
   if(c.mode==='compiled')throw TypeError('Use auto or hybrid mode for a composition');
   return require('./composition.cjs').buildComposition(input,options,generatePart);
  }
  let lockedTracks;
  const compact=isDrawing(input);
  if(compact){
   if(options.preset!==undefined||options.variant!==undefined)throw TypeError('Drawing expressions have no preset or variant');
   const drawing=require('./drawing.cjs').expandDrawing(input,!!legacyOutput,['sampled','frontier','orbit','stage'].includes(priorCues),!!(old||priorCues&&priorCues!=='cameraLight'&&priorCues!=='mixedOrder'&&priorCues!=='facetVisibility'&&priorCues!=='panelOffsets'));
   if(legacyOutput===true&&drawing.spec.kind==='space')drawing.spec.legacyAnimation=true;
   const renderer=require('./figure.cjs').figureRenderer(drawing,require('./profiles.cjs').runtimeProfile(c.profile,c.theme,!legacyOutput),
    source=>require('./motion.cjs').sampleDrawing(source,0,{profile:c.profile,theme:c.theme,classic:!!legacyOutput,formerGraph:priorCues==='graphPorts',formerProjection:priorCues==='projectionInks'}),priorBranches||legacyOutput,previousCanvas,previousView,old,priorCues);
   if(renderer){
    if(!require('./formats.cjs').sectionFormats.includes(c.format))throw TypeError('This figure requires SVG');
    const compactPaths=options.compress===true&&drawing.spec.kind==='model'&&c.format==='animated-svg';
    if(options.compress===true&&!compactPaths)throw TypeError('This figure does not support script compression');
    const {svg:original,id,title}=renderer.render(c.format);
    const svg=compactPaths?require('./compact-motion.cjs')(original):original;
    const {format,theme,profileHash,themeResolution}=c;
    return {svg,id,title,format,theme,profileHash,themeResolution,status:'ready',mode:'compiled',
     ...(format==='animated-svg'?{timeline:{meaning:animationMeaning(drawing.spec),clock:'playback'}}:{}),
     profileCoverage:require('./profiles.cjs').changedPaths(c.profile).reduce((report,key)=>{
      const styling=['graph','data','panels'].includes(drawing.spec.kind)&&['typography.scale','typography.text','geometry.strokeScale'].includes(key);
      const vector=key==='vectors.arrowhead'?svg.includes('data-tip='):key==='vectors.arrowSize'&&svg.includes('<path data-tip=');
      const used=vector||styling||key==='geometry.strokeScale'&&['lab','equation','section','schematic','model'].includes(drawing.spec.kind)||key==='typography.scale'&&['lab','schematic'].includes(drawing.spec.kind)&&svg.includes('<text ')||key==='theme'||(key==='interaction.zoom'||key==='interaction.minZoom'&&c.profile.interaction.zoom)&&['field3','space','equation','section','lab','gallery','model','graph','schematic','scene'].includes(drawing.spec.kind)&&c.format==='interactive-svg'||key.startsWith('palette.'+c.theme+'.')&&svg.includes(c.profile.palette[c.theme][key.split('.')[2]]);
      report[used?'applied':'notApplicable'].push(key);
      return report;
     },{applied:[],notApplicable:[],unsupported:[]}),metrics:{bytes:Buffer.byteLength(svg),sha256:hash(svg)}};
   }
   if(c.format==='animated-svg')return require('./motion.cjs').animateDrawing(drawing,c,!!legacyOutput,previousView,old||priorCues||priorAxis);
   if(drawing.locked)lockedTracks=drawing.tracks;
   input=drawing.spec;
  }
  const {renderDiagram}=compiler();
  if(typeof input==='string'&&!registeredIds().has(input))throw RangeError('Unknown registered diagram: '+input);
  const artifact=renderDiagram(input,{lockedTracks,priorBranches,previousCanvas,previousView,old,priorCues,priorAxis:priorAxis||old||priorCues,classic:!!legacyOutput,legacyOutput:legacyOutput===true,drawing:compact,profile:c.profile,hostTheme:c.theme,format:c.format,preset:options.preset,compress:options.compress,variant:options.variant});
  return {...artifact,status:'ready',mode:'compiled',theme:c.theme,profileHash:c.profileHash,themeResolution:c.themeResolution};
 }catch(error){
  if(c.mode!=='auto'||!(error instanceof UnsupportedCapabilityError))throw error;
  if(!['interactive-svg','static-svg'].includes(c.format))return {...c,status:'needs-direct-authoring',mode:'direct',requiredFormat:'interactive-svg',reason:error.message,unsupported:error.fields,intent:input};
  return {...prepareDirect(options),intent:input,reason:error.message,unsupported:error.fields};
 }
}
function createBuildSession(options){
 return require('./composition.cjs').createBuildSession(options,generateWith);
}
async function generateBatch(inputs,{parallel=false,concurrency=2,...options}={}){
 if(!Array.isArray(inputs)||!inputs.length||inputs.length>64)throw RangeError('Expected 1–64 independent diagrams');
 context(options,inputs.every(isDrawing));
 if(!parallel)return inputs.map(input=>generateDiagram(input,options));
 const count=Math.max(1,Math.min(4,Math.floor(concurrency)||1,inputs.length)),results=new Array(inputs.length),workers=[];let next=0;
 try{await Promise.all(Array.from({length:count},()=>new Promise((resolve,reject)=>{
  const w=new Worker(__filename,{workerData:{generationPool:true}});workers.push(w);
  function dispatch(){if(next===inputs.length){resolve();return}const index=next++;w.postMessage({index,input:inputs[index],options})}
  w.on('message',m=>{if(m.error){reject(Error(m.error));return}results[m.index]=m.result;dispatch()});w.on('error',reject);w.on('exit',c=>{if(c)reject(Error('Generation worker '+c))});dispatch();
 })));return results}finally{await Promise.all(workers.map(w=>w.terminate()))}
}
function capabilities(){return {version:1,drawings:{extension:'.dd',examples:'studies [key | --find query | --best query]',syntax:'A=drag(1,2);B=(0,0);vector(B,A);move(A,2,1)',guide:'skills/math-diagrams/references/drawings.md'},sections:{syntax:'cut(sphere(R),h)[.gallery][.radius]',solids:[...require('./surface.cjs').solids],formats:[...require('./formats.cjs').sectionFormats]},modes:[...modes],hybrid:{kind:'composition',schemaVersion:1,formats:['interactive-svg','static-svg'],layers:'static SVG with shared profile and theme',maxLayers:64},revisions:{schemaVersion:1,modes:['compiled','hybrid']},compiledFamilies:['curve','projection','construction','sphere-section'],configuredAlternatives:require('./configured.cjs').configuredAlternatives(),registered:compiler().listDiagrams().map(d=>({id:d.id,native:d.native,profile:d.native?'original artwork, palette, geometry, interaction, timing and readout typography. Check profileCoverage for recipe-specific fields':'shared styles and interaction settings; coordinate topology and precision locked'})),direct:{format:['interactive-svg','static-svg'],validation:'XML, local resource references, script syntax; no execution',requiresAuthor:true},profileSchema:'profile.schema.json',defaultFormat:'interactive-svg',defaultBatch:'sequential'}}
const validateStaticSubset=svg=>validateDirectSVG(svg,{format:'static-subset'});
module.exports={generateDiagram,generateBatch,createBuildSession,prepareDirect,acceptDirect,validateDirectSVG,validateStaticSubset,capabilities,resolveProfile};
Object.defineProperty(module.exports,'priorBranches',{value:(input,options)=>generateWith(input,options,generateDiagram,false,true)});
// Only used to verify prior SVG bytes. Never selected by drawing input.
Object.defineProperty(module.exports,'priorLayout',{value:(input,options)=>generateWith(input,options,generateDiagram,'layout')});
Object.defineProperty(module.exports,'legacyOutput',{value:(input,options)=>generateWith(input,options,generateDiagram,true)});
if(!isMainThread&&workerData?.generationPool)parentPort.on('message',({index,input,options})=>{try{parentPort.postMessage({index,result:generateDiagram(input,options)})}catch(e){parentPort.postMessage({index,error:e.message})}});
Object.defineProperty(module.exports,'previousScience',{value:(input,options)=>generateWith(input,options,generateDiagram,false,false,false,false,false,'science')});
Object.defineProperty(module.exports,'previousCues',{value:(input,options)=>generateWith(input,options,generateDiagram,false,false,false,false,false,true)});
Object.defineProperty(module.exports,'fullDetail',{value:(input,options)=>generateWith(input,options,generateDiagram,false,false,false,false,'detail')});
Object.defineProperty(module.exports,'previousGestures',{value:(input,options)=>generateWith(input,options,generateDiagram,false,false,false,false,true)});
Object.defineProperty(module.exports,'previousView',{value:(input,options)=>generateWith(input,options,generateDiagram,false,false,false,true)});
Object.defineProperty(module.exports,'previousHandles',{value:(input,options)=>generateWith(input,options,generateDiagram,false,false,'handles')});
Object.defineProperty(module.exports,'previousCanvas',{value:(input,options)=>generateWith(input,options,generateDiagram,false,false,true)});

Object.defineProperty(module.exports,'previousPlayback',{value:(input,options)=>generateWith(input,options,generateDiagram,false,false,false,false,false,'playback')});

Object.defineProperty(module.exports,'previousTargets',{value:(input,options)=>generateWith(input,options,generateDiagram,false,false,false,false,false,'targets')});
Object.defineProperty(module.exports,'previousSpatial',{value:(input,options)=>generateWith(input,options,generateDiagram,false,false,false,false,false,'spatial')});
Object.defineProperty(module.exports,'previousSampled',{value:(input,options)=>generateWith(input,options,generateDiagram,false,false,false,false,false,'sampled')});
Object.defineProperty(module.exports,'previousFrontier',{value:(input,options)=>generateWith(input,options,generateDiagram,false,false,false,false,false,'frontier')});
Object.defineProperty(module.exports,'previousOrbit',{value:(input,options)=>generateWith(input,options,generateDiagram,false,false,false,false,false,'orbit')});
Object.defineProperty(module.exports,'previousStage',{value:(input,options)=>generateWith(input,options,generateDiagram,false,false,false,false,false,'stage')});

Object.defineProperty(module.exports,'previousNotation',{value:function notation(input,options){return generateWith(input,options,notation,false,false,false,false,false,'notation')}});
Object.defineProperty(module.exports,'previousProjectionInks',{value:(input,options)=>withPoster(input,options,function projected(source,settings){
 return generateWith(source,settings,projected,false,false,false,false,false,'projectionInks')
},false)});
Object.defineProperty(module.exports,'previousCameraLight',{value:(input,options)=>withPoster(input,options,function cameraLight(source,settings){return generateWith(source,settings,cameraLight,false,false,false,false,false,'cameraLight')})});
Object.defineProperty(module.exports,'previousMixedOrder',{value:(input,options)=>withPoster(input,options,function mixedOrder(source,settings){return generateWith(source,settings,mixedOrder,false,false,false,false,false,'mixedOrder')})});
Object.defineProperty(module.exports,'previousFacetVisibility',{value:(input,options)=>withPoster(input,options,function facetVisibility(source,settings){return generateWith(source,settings,facetVisibility,false,false,false,false,false,'facetVisibility')})});
Object.defineProperty(module.exports,'previousPanelOffsets',{value:(input,options)=>withPoster(input,options,function panelOffsets(source,settings){return generateWith(source,settings,panelOffsets,false,false,false,false,false,'panelOffsets')})});
Object.defineProperty(module.exports,'previousPositions',{value:function positions(input,options){return generateWith(input,options,positions,false,false,false,false,false,'positions')}});
Object.defineProperty(module.exports,'wideStates',{value:function wide(input,options){return generateWith(input,options,wide,false,false,false,false,false,'wideStates')}});
Object.defineProperty(module.exports,'widePoster',{value:(input,options)=>withPoster(input,options,module.exports.wideStates)});
Object.defineProperty(module.exports,'previousStatePoster',{value:(input,options)=>withPoster(input,options,module.exports.previousStateColors)});
Object.defineProperty(module.exports,'previousStateColors',{value:function markers(input,options){return generateWith(input,options,markers,false,false,false,false,false,'stateColors')}});
Object.defineProperty(module.exports,'previousMarkers',{value:function markers(input,options){return generateWith(input,options,markers,false,false,false,false,false,'markers')}});

Object.defineProperty(module.exports,'originalMotion',{value:originalMotion});

// Image documents can use the browser's default media preferences. Let
// the enclosing HTML document select the animation, with a still fallback.
module.exports.motionPicture=function motionPicture(input,{alt,...options}={}){
 if(typeof alt!=='string')throw TypeError('Provide alternative text for the illustration')
 if(typeof input!=='string')throw TypeError('Expected drawing source')
 const animated=originalMotion(input,{...options,format:'animated-svg'})
 const still=originalMotion(input,{...options,format:'static-svg',compress:undefined})
 if(!animated.svg||!still.svg)throw Error('Expected animated and static SVG output')
 const url=svg=>'data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64')
 const text=alt.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
 return '<picture><source media="(prefers-reduced-motion: no-preference)" srcset="'+url(animated.svg)+'"><img style="max-width:100%;height:auto" width="100%" alt="'+text+'" src="'+url(still.svg)+'"></picture>'
}

function priorAxis(input,options){
 return generateWith(input,options,priorAxis,false,false,false,false,false,false,true);
}
Object.defineProperties(module.exports,{
 priorPosterOrigin:{value:(input,options)=>withPoster(input,options,originalMotion)},
 priorAxis:{value:priorAxis},
 priorAxisPoster:{value:(input,options)=>withPoster(input,options,priorAxis)}
});
Object.defineProperty(module.exports,'graphPorts',{value:function wide(input,options){return generateWith(input,options,wide,false,false,false,false,false,'graphPorts')}});
Object.defineProperty(module.exports,'graphPoster',{value:(input,options)=>withPoster(input,options,module.exports.graphPorts)});
