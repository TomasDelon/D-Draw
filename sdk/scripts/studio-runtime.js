// Build the same validated study in the page and in the exported document.
// The concatenated declarations below are fixed SDK code, never editor input.
// A customized palette belongs to one compile. Keep it out of the shared
// tables so concurrent previews and previous revision checks stay isolated.
function studioCompiler(data,custom){
 let lastPalette,lastCompiler;
 function forPalette(theme,colors){
  if(!colors)return dd;
  const base=data.themes[theme];
  if(!base||!['dark','light'].includes(theme)||Object.getPrototypeOf(colors)!==Object.prototype)throw TypeError('Invalid palette');
  const current=base.design,roles=Object.keys(current.palette[theme]);
  if(Object.keys(colors).length!==roles.length||roles.some(k=>!Object.hasOwn(colors,k)||typeof colors[k]!=='string'||!/^#[0-9a-f]{6}$/.test(colors[k])))
   throw TypeError('Provide nine lowercase RGB palette colors');
  const c=Object.fromEntries(roles.map(role=>[role,colors[role]]));
  if(contrast(c.ink,c.paper)<4.5)throw RangeError('Ink and paper must have a contrast ratio of at least 4.5');
  const key=theme+json(c);
  if(lastPalette===key)return lastCompiler;
  const design={...current,palette:{...current.palette,[theme]:c},colors:{...c,blue:c.primary,green:c.secondary,gold:c.tertiary,purple:c.quaternary,red:c.warning,light:c.grid,none:'none'}};
  const {fonts,colors:aliases,...profile}=design;
  // Planar interactive programs serialize the validated design before the
  // drawing slot. Rebind that one constant, never substitute in authored text.
  const programs=Object.fromEntries(Object.entries(base.programs).map(([name,[start,end]])=>
   [name,[start.replace(json(current),()=>json(design)),end]]));
  lastCompiler=studioCompiler({...data,themes:{...data.themes,[theme]:{...base,design,programs}}},{profile,options:{palette:{[theme]:c}}});
  lastPalette=key;
  return lastCompiler;
 }
 /*CONTRAST*/
 const family=__load('sdk/drawing-family.cjs');
 const {expandDrawing}=__load('sdk/drawing.cjs');
 const {parameters}=__load('sdk/trajectory.cjs');
 const {canonical}=__load('sdk/canonical.cjs');
 const {cutSVG,sectionAt}=__load('sdk/cut-svg.cjs');
 const {motionSVG,followLabels}=__load('sdk/motion-svg.cjs');
 const constructionMath=__load('sdk/source/construction-model.js');
 const installTraces=__load('sdk/trace-layer.cjs');
 const {drawingNode:node,drawingAttrs:attrs,escape,formulaPoster,json,stabilizeSamples}=__load('sdk/svg-markup.cjs');
 const validators={
  construction:__load('sdk/validate-construction.cjs').validateConstruction,
  projection:__load('sdk/validate-projection.cjs').validateProjection,
  curve:__load('sdk/validate.cjs').validateCurveStudy
 };
 function camera(spec,kind,designProfile,theme,priorAxis){
  const cases=[],add=demo=>cases.push(demo);
  /*STUDY*/
  Object.assign(colors,theme==='dark'?darkColors:lightColors);
  const register={construction:spec.symbols?.length?registerSymbols:registerConstruction,projection:registerProjectionStudy,curve:registerCurveStudy};
  register[kind](spec,{},kind==='curve'&&priorAxis);
  const demo=cases[0];
  if(spec.traces)installTraces(demo,coordinateFrame);
  return phaseParams=>{
   const params=phaseParams(demo.initial);
   demo.validate(params);
   return {...captureStudy(demo,params),observations:demo.observe(params)};
  };
 }
 function render(input,format,theme,phase=undefined,legacyOutput=false,priorBranches=false,previousCanvas=false,previousView=false,old=!!(previousView||previousCanvas||legacyOutput||priorBranches),priorCues=false,priorAxis=old||priorCues){
  const authored=phase===undefined;phase??=0;
  if(!['static-svg','animated-svg','interactive-svg'].includes(format)||!['light','dark'].includes(theme))throw Error('Unknown output settings');
  const {design:current,priorFonts,programs}=data.themes[theme];
  const design=legacyOutput?{...current,fonts:priorFonts}:current;
  const paint=__load('sdk/paint.cjs')(input,design.colors);
  if(paint){
   const result=render(paint.source,format,theme,authored?undefined:phase,legacyOutput,priorBranches,previousCanvas,previousView,old,priorCues,priorAxis);
   return {...result,svg:paint.apply(result.svg,!!(old||priorCues&&priorCues!=='cameraLight'&&priorCues!=='mixedOrder'&&priorCues!=='facetVisibility'&&priorCues!=='panelOffsets'&&priorCues!=='positions'&&priorCues!=='markers'&&priorCues!=='stateColors'&&priorCues!=='wideStates'&&priorCues!=='graphPorts'))};
  }
  if(family.compactCut(input)){
   const {cut,observations}=sectionAt(input,phase);
   const result=cutSVG(cut,{format,theme,profile:design});
   return {...(__load('sdk/navigation.cjs').attach(result,format,design.interaction.zoom,false,legacyOutput||priorBranches,previousCanvas,old)),observations};
  }
  const drawing=expandDrawing(input,!!legacyOutput,['sampled','frontier','orbit','stage'].includes(priorCues),!!(old||priorCues&&priorCues!=='cameraLight'&&priorCues!=='mixedOrder'&&priorCues!=='facetVisibility'&&priorCues!=='panelOffsets'));
  if(legacyOutput===true&&drawing.spec.kind==='space')drawing.spec.legacyAnimation=true;
  const renderer=__load('sdk/figure.cjs').figureRenderer(drawing,design,
   source=>render(source,'static-svg',theme,0,legacyOutput,false,false,false,!!legacyOutput,['graphPorts','projectionInks'].includes(priorCues)?priorCues:false),legacyOutput||priorBranches,previousCanvas,previousView,old,priorCues);
  if(renderer)return !authored&&format==='static-svg'?renderer.sample(phase):renderer.render(format,authored?undefined:phase);
  const {kind,...raw}=drawing.spec;
  const spec=validators[kind](raw,design,format!=='interactive-svg',true);
  stabilizeSamples(spec);
  const capture=camera(spec,kind,design,theme,priorAxis);
  const frame=followLabels(drawing,t=>capture(initial=>parameters(drawing,initial,t)));
  const {nodes,rows,observations}=frame(phase);
  const total=360+(rows.length?15+26*rows.length:0);
  const title=escape(spec.title);
  const header='<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 640 '+total+'" width="640" height="'+total+'" role="img" aria-label="'+title+'"><title>'+title+'</title><g id="md-poster"><rect width="640" height="'+total+'" fill="'+design.colors.paper+'"/>';
  let svg;
  if(format==='animated-svg')svg=motionSVG(drawing,{header,frame,node,attrs,escape});
  else{
   const poster=nodes.map(node).join('')+formulaPoster(rows,640,360,design.colors,17,design);
   const [start,end]=programs[spec.traces?.some(p=>p.closed)?'copies':spec.traces?'trace':kind];
   let program=kind==='construction'?__load('sdk/layout-drawing.cjs').legacyProgram(start,spec):start;
   if(kind==='curve'&&priorAxis)program=__load('sdk/layout-drawing.cjs').priorAxis(program);
   if(kind==='construction')program=__load('sdk/layout-drawing.cjs').modelProgram(program,spec);
   if(previousCanvas||legacyOutput||priorBranches)program=__load('sdk/layout-drawing.cjs').canvasBackground(program,false);
   if(priorBranches)program=__load('sdk/layout-drawing.cjs').priorBranches(program);
   if(legacyOutput)program=program.replace(json(current.fonts),json(priorFonts));
   if(legacyOutput===true)program=program.replaceAll('art.getScreenCTM()', 'svg.getScreenCTM()');
   let suffix=end;
   if(drawing.locked&&format==='interactive-svg'){
    const marker='\n;\nfunction quantityRanges';
    if(!end.includes(marker))throw Error('Missing study program boundary');
    suffix=end.replace(marker,()=>__load('sdk/path-lock.cjs').lockProgram(kind,drawing.tracks)+marker);
   }
   const script=format==='interactive-svg'?program+json(spec)+suffix:'';
   svg=header+poster+'</g>'+(old?script:__load('sdk/viewport.cjs').controls(script,false,priorCues==='notation'?false:priorCues))+'</svg>';
  }
  if(!previousView&&!legacyOutput&&!previousCanvas&&!priorBranches)svg=__load('sdk/drawing-document.cjs').fitPlanar(svg);
  return {svg,observations,id:spec.id,locked:!!drawing.locked,warnings:spec.warnings||[]};
 }
 const {fields,embed,unpack,binary,bytes,compressedBoot,maxBytes}=__load('sdk/drawing-document.cjs');
 async function hash(text){
  const digest=await crypto.subtle.digest('SHA-256',bytes(text));
  return Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('');
 }
 async function share(svg,id,source,parentRevisionId,version=data.version){
  const {format='interactive-svg',theme='light'}=source.options;
  const artifact={id,format,theme,profileHash:custom?await hash(canonical(custom.profile)):data.themes[theme].profileHash,bytes:bytes(svg).length,sha256:await hash(svg)};
  const manifest=fields(version,parentRevisionId,source,await hash(canonical(source)),artifact);
  const revisionId=await hash(canonical(manifest));
  return embed({...manifest,revisionId},svg);
 }
 function preferred(input,format,theme,svg,legacy=false){
  return format==='animated-svg'?__load('sdk/motion-preference.cjs')(svg,render(input,'static-svg',theme).svg,legacy):svg;
 }
 async function compile(input,format,theme,parentRevisionId=null,colors=null,preview=false){
  if(colors)return forPalette(theme,colors).compile(input,format,theme,parentRevisionId,null,preview);
  let result;
  try{result=render(input,format,theme)}
  catch(error){
   if(typeof input==='string'&&input.length<=8192){
    const detail={code:'DRAWING_ERROR',message:error.message,line:null,span:null};
    __load('sdk/model-calls.cjs').diagnose(input,detail,source=>render(source,'static-svg',theme));
    if(detail.code!=='DRAWING_ERROR')error.diagnostic=detail;
   }
   throw error;
  }
  const {svg:original,id,locked=false,warnings=[]}=result;
  const svg=preferred(input,format,theme,original);
  const options={format,theme,mode:'compiled'};
  if(custom)options.profile=custom.options;
  if(!family.compactCut(input)&&format==='interactive-svg')options.compress=false;
  const portable=!preview&&globalThis.crypto?.subtle?await share(svg,id,{input,options},parentRevisionId):null;
  return {svg,options,warnings,portable,locked};
 }
 // Browsers need not reproduce Node's exact gzip encoding. Verify the wrapper
 // and compare decompressed bytes with the compiler-owned program, never run it.
 async function matchesCompressed(artifact,expected){
  const payload=/atob\('([A-Za-z0-9+/=]+)'\)/.exec(artifact)?.[1];
  if(!payload)return false;
  const tag='<script type="application/ecmascript"><![CDATA[';
  // Only the geometry player is compressed. A MathJax player can follow it.
  const start=expected.indexOf(tag)+tag.length,end=expected.indexOf(']]></script>',start);
  if(start<tag.length||end<start||artifact!==expected.slice(0,start)+compressedBoot(payload)+expected.slice(end))return false;
  const program=bytes(expected.slice(start,end));
  const reader=new Blob([binary(payload)]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
  let i=0;
  try{
   while(true){
    const {value,done}=await reader.read();
    if(done)return i===program.length;
    for(const byte of value)if(byte!==program[i++])return false;
   }
  }finally{await reader.cancel()}
 }
 const renderCurrent=render;
 async function recover(text,priorZoom=false){
  const render=priorZoom?(...args)=>__load('sdk/viewport.cjs').previousZoom(()=>renderCurrent(...args)):renderCurrent;
  const {data:record,artifact}=unpack(text,data.version);
  const {source,parentRevisionId,revisionId}=record;
  const {input,options}=source;
  const {format='interactive-svg',theme='light'}=options;
  if(!custom&&options.profile?.palette?.[theme])
   return forPalette(theme,options.profile.palette[theme]).recover(text,priorZoom);
  if(custom&&canonical(custom.options)!==canonical(options.profile))throw Error('Unsupported palette profile');
  if(options.mode!=='compiled'||Object.keys(options).some(k=>!['mode','format','theme','compress',...(custom?['profile']:[])].includes(k)))
   throw Error('Use the SDK to recover custom settings and export .dd source.');
  let result;
  try{result=renderCurrent(input,format,theme)}
  catch(e){
   if(e.code!=='DD_FAMILY_CONFLICT')throw e;
   result=render(input,format,theme,undefined,false,false,false,false,false,'notation');
  }
  if(options.compress&&format==='animated-svg'&&result.id==='model')result.svg=__load('sdk/compact-motion.cjs')(result.svg);
  const compressed=format==='interactive-svg'&&!__load('sdk/lab.cjs').parse(input)&&!family.section(input)&&!family.equation(input)&&!input.startsWith('gallery(')&&!input.startsWith('space()')&&!family.compactCut(input)&&options.compress!==false;
  const matchPresentation=async svg=>{
   if(artifact===svg||compressed&&await matchesCompressed(artifact,svg))return true;
   const prior=svg.replace(__load('sdk/control-focus.cjs').style,'');
   return prior!==svg&&(artifact===prior||compressed&&matchesCompressed(artifact,prior));
  };
  async function matches(svg){
   if(await matchPresentation(svg))return true;
   const prior=__load('sdk/live-math.cjs').previous(svg);
   return prior!==svg&&matchPresentation(prior);
  }
  async function formerContours(){
   const former=__load('sdk/scene-renderer.cjs').formerPointer;
   if(format==='interactive-svg'&&result.id==='scene'){
    const prior=__load('sdk/scene-renderer.cjs').formerCache(result.svg);
    if(await matches(former(result.svg))||prior!==result.svg&&(await matches(prior)||await matches(former(prior))))return true;
   }
   if(typeof input!=='string'||!input.trimStart().startsWith('scene('))return false;
   const prior=input.replace(/\btwoEnds(?=\s*\()/g,'insetEnds');
   if(input===prior)return false;
   const svg=render(prior,format,theme).svg;
   return await matches(svg)||format==="interactive-svg"&&await matches(former(svg))||format==="animated-svg"&&matches(preferred(prior,format,theme,svg));
  }
  async function formerPresentation(colors=false){
   if(!colors&&!/\b(?:tangent|normal|secant)\s*\(/.test(input))return false;
   const prior=f=>render(input,f,theme,undefined,false,false,false,false,false,colors,!colors).svg;
   const svg=prior(format);
   return await matches(svg)||format==='animated-svg'&&matches(__load('sdk/motion-preference.cjs')(svg,prior('static-svg')));
  }
  if(await share(artifact,result.id,source,parentRevisionId,record.sdkVersion)!==text)throw Error('Cannot reproduce this SVG. The drawing or its revision metadata has changed. Open the unmodified export.');
  if(
     !await matches(result.svg)&&
     !(format==='interactive-svg'&&await matches((result=render(input,format,theme)).svg))&&
     !(format==='animated-svg'&&await matches(preferred(input,format,theme,result.svg)))&&
     !(format==='animated-svg'&&artifact.includes('<image data-dd-still="" display="none" width=')&&await matches(preferred(input,format,theme,result.svg,true)))&&
     !(custom&&await formerPresentation('projectionInks'))&&
     !await formerContours()&&
     !await formerPresentation()&&
     !(result.id==='model'&&await formerPresentation('cameraLight'))&&
     !(result.id==='model'&&await formerPresentation('mixedOrder'))&&
     !(result.id==='model'&&await formerPresentation('facetVisibility'))&&
     !(result.id==='model'&&await formerPresentation('panelOffsets'))&&
     !(result.id==='model'&&await matches(render(input,format,theme,undefined,false,false,false,false,false,'positions').svg))&&
     !(typeof input==='string'&&/(?:graph)\s*\(/.test(input)&&(await formerPresentation('graphPorts')||await formerPresentation('wideStates')||await formerPresentation('stateColors')))&&
     !(typeof input==='string'&&/(?:graph|data|molecule)\s*\(/.test(input)&&await matches(render(input,format,theme,undefined,false,false,false,false,false,'markers').svg))&&
     !(format==='static-svg'&&['graph','circuit','truss','molecule'].includes(result.id)&&await matches(render(input,format,theme,0,false,false,false,false,false,'notation').svg))&&
     !(typeof input==='string'&&/\b(?:math|graph|circuit|truss)\(/.test(input)&&await matches(render(input,format,theme,undefined,false,false,false,false,false,'notation').svg))&&
     !(result.id==='model'&&await matches(render(input,format,theme,undefined,false,false,false,false,false,'targets').svg))&&
     !((['model','circuit'].includes(result.id)||input.trimStart().startsWith('graph('))&&await matches(render(input,format,theme,undefined,false,false,false,false,false,'spatial').svg))&&
     !(result.id==='model'&&/\bintersect\s*\(/.test(input)&&await matches(render(input,format,theme,undefined,false,false,false,false,false,'sampled').svg))&&
     !(result.id==='model'&&await matches(render(input,format,theme,undefined,false,false,false,false,false,'frontier').svg))&&
     !(typeof input==='string'&&input.includes('model()')&&await matches(render(input,format,theme,undefined,false,false,false,false,false,'orbit').svg))&&
     !(typeof input==='string'&&input.includes('model()')&&['interactive-svg','animated-svg'].includes(format)&&await matches(render(input,format,theme,undefined,false,false,false,false,false,'stage').svg))&&
     !(typeof input==='string'&&input.includes('model()')&&await matches(render(input,format,theme,0).svg))&&
     !(format==='animated-svg'&&(__load('sdk/lab.cjs').parse(input)||family.section(input))&&await matches(render(input,format,theme,undefined,false,false,false,false,false,'playback').svg))&&
     !((__load('sdk/lab.cjs').parse(input)||family.equation(input))&&await matches(render(input,format,theme,undefined,false,false,false,false,false,'science').svg))&&
     !(format==='interactive-svg'&&await matches(render(input,format,theme,0,false,false,false,false,false,true).svg))&&
     !(format==='interactive-svg'&&await matches(render(input,format,theme,0,false,false,false,false,'detail').svg))&&
     !(format==='interactive-svg'&&await matches(render(input,format,theme,0,false,false,false,false,true).svg))&&
     !await matches(render(input,format,theme,0,false,false,false,true).svg)&&
     !(format==='interactive-svg'&&__load('sdk/lab.cjs').parse(input)&&await matches(render(input,format,theme,0,false,false,'handles').svg))&&
     !(format==='interactive-svg'&&await matches(render(input,format,theme,0,false,false,true).svg))&&
     !(format==='interactive-svg'&&await matches(render(input,format,theme,0,false,true).svg))&&
     !await matches(render(input,format,theme,0,'layout').svg)&&
     !(['interactive-svg','animated-svg'].includes(format)&&await matches(render(input,format,theme,0,true).svg)))
   {
    if(!priorZoom&&format==='interactive-svg')return recover(text,true);
    throw Error('Cannot reproduce this SVG. Preserve it and verify with the original SDK.');
   }
  return {input,format,theme,revisionId,...(custom?{palette:custom.options.palette}:{})};
 }
 return {...__load('sdk/scene-program.cjs'),...__load('sdk/machine-program.cjs'),compile,recover,maxBytes,sample:(input,phase,theme,colors)=>colors?forPalette(theme,colors).sample(input,phase,theme):render(input,'static-svg',theme,phase)};
}
const dd=studioCompiler(data);
globalThis.dd=dd;
