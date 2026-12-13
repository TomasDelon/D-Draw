// Build the same validated study in the page and in the exported document.
// The concatenated declarations below are fixed SDK code, never editor input.
const dd=(()=>{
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
 function camera(spec,kind,designProfile,theme){
  const cases=[],add=demo=>cases.push(demo);
  /*STUDY*/
  Object.assign(colors,theme==='dark'?darkColors:lightColors);
  const register={construction:registerConstruction,projection:registerProjectionStudy,curve:registerCurveStudy};
  register[kind](spec,{});
  const demo=cases[0];
  if(spec.traces)installTraces(demo,coordinateFrame);
  return phaseParams=>{
   const params=phaseParams(demo.initial);
   demo.validate(params);
   return {...captureStudy(demo,params),observations:demo.observe(params)};
  };
 }
 function render(input,format,theme,phase=0){
  if(!['static-svg','animated-svg','interactive-svg'].includes(format)||!['light','dark'].includes(theme))throw Error('Unknown output settings');
  const {design,programs}=data.themes[theme];
  if(input.startsWith('cut(')){
   const {cut,observations}=sectionAt(input,phase);
   return {...cutSVG(cut,{format,theme,profile:design}),observations};
  }
  const drawing=expandDrawing(input);
  const {kind,...raw}=drawing.spec;
  const spec=validators[kind](raw,design,format==='static-svg',true);
  stabilizeSamples(spec);
  const capture=camera(spec,kind,design,theme);
  const frame=followLabels(drawing,t=>capture(initial=>parameters(drawing,initial,t)));
  const {nodes,rows,observations}=frame(phase);
  const total=360+(rows.length?15+26*rows.length:0);
  const title=escape(spec.title);
  const header='<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 640 '+total+'" width="640" height="'+total+'" role="img" aria-label="'+title+'"><title>'+title+'</title><g id="md-poster"><rect width="640" height="'+total+'" fill="'+design.colors.paper+'"/>';
  let svg;
  if(format==='animated-svg')svg=motionSVG(drawing,{header,frame,node,attrs,escape});
  else{
   const poster=nodes.map(node).join('')+formulaPoster(rows,640,360,design.colors,17,design);
   const [start,end]=programs[spec.traces?'trace':kind];
   const script=format==='interactive-svg'?start+json(spec)+end:'';
   svg=header+poster+'</g>'+script+'</svg>';
  }
  return {svg,observations,id:spec.id,warnings:spec.warnings||[]};
 }
 const bytes=text=>new TextEncoder().encode(text);
 async function hash(text){
  const digest=await crypto.subtle.digest('SHA-256',bytes(text));
  return Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('');
 }
 async function compile(input,format,theme){
  const {svg,id,warnings=[]}=render(input,format,theme);
  const options={format,theme,mode:'compiled'};
  if(!input.startsWith('cut(')&&format==='interactive-svg')options.compress=false;
  const source={input,options},parentRevisionId=null,sdkVersion=data.version;
  if(!globalThis.crypto?.subtle)return {svg,options,warnings,portable:null};
  const artifact={id,format,theme,profileHash:data.themes[theme].profileHash,bytes:bytes(svg).length,sha256:await hash(svg)};
  const sourceSha256=await hash(canonical(source));
  const revisionId=await hash(canonical({schemaVersion:1,sdkVersion,parentRevisionId,source,sourceSha256,artifact}));
  const metadata=btoa(String.fromCharCode(...bytes(canonical({sdkVersion,source,parentRevisionId,revisionId}))));
  const portable=svg.replace('>', '><metadata id="dd-source">'+metadata+'</metadata>');
  return {svg,options,warnings,portable};
 }
 return {compile,sample:(input,phase,theme)=>render(input,'static-svg',theme,phase)};
})();
window.dd=dd;
