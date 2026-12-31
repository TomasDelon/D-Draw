// A compiled revision retains data-only authoring input and the actual output digest.
const {canonical,clone,digest,plain,keysAre,sha,hex,own,reserved}=require('./json-data.cjs');
const {compatibleVersion,embed,unpack,fields:revisionFields}=require('./drawing-document.cjs');
const {generateDiagram}=require('./generation.cjs');
const sdkVersion=require('./package.json').version;
const formats=new Set(Object.keys(require('./formats.cjs').extensions));
function normalizeSource(input,options){
 const source=clone({input,options});
 if(typeof source.input!=='string'&&!plain(source.input)||source.input?.kind==='direct-svg')throw TypeError('Compiled revision requires a catalog ID or data-only specification');
 const mode=source.input?.kind==='composition'?'hybrid':'compiled';
 if(!plain(source.options)||source.options.mode!==undefined&&source.options.mode!=='auto'&&source.options.mode!==mode)throw TypeError('Revision options must use '+mode+' mode');
 source.options.mode=mode;return source;
}
function compileVersion(source,parentRevisionId,session,version=sdkVersion){
 const generate=session===undefined?generateDiagram:session.generateDiagram;
 const r=generate(source.input,source.options);
 if(r.status!=='ready'||r.mode!==source.options.mode)throw Error('Unexpected revision artifact');
 const artifact=r.module??r.html??r.svg;
 if(typeof artifact!=='string'||!formats.has(r.format))throw Error('Missing compiled artifact');
 return recordArtifact(source,parentRevisionId,version,r,artifact)
}
function recordArtifact(source,parentRevisionId,version,r,artifact){
 const fields=revisionFields(version,parentRevisionId,source,digest(source),{id:r.id,format:r.format,theme:r.theme,profileHash:r.profileHash,bytes:Buffer.byteLength(artifact),sha256:sha(artifact)});
 return {manifest:{...fields,revisionId:digest(fields)},artifact,...(r.timeline?{timeline:r.timeline}:{})};
}
function createRevision(input,options={},session){return compileVersion(normalizeSource(input,options),null,session)}
function validateManifest(manifest){
 const m=clone(manifest);
 if(!keysAre(m,['schemaVersion','sdkVersion','parentRevisionId','source','sourceSha256','artifact','revisionId'])||m.schemaVersion!==1||typeof m.sdkVersion!=='string'||m.sdkVersion.length===0||!(m.parentRevisionId===null||hex(m.parentRevisionId))||!hex(m.sourceSha256)||!hex(m.revisionId))throw TypeError('Invalid revision manifest');
 if(!keysAre(m.source,['input','options'])||canonical(normalizeSource(m.source.input,m.source.options))!==canonical(m.source))throw TypeError('Invalid revision source');
 const a=m.artifact;
 if(!keysAre(a,['id','format','theme','profileHash','bytes','sha256'])||typeof a.id!=='string'||!formats.has(a.format)||!['light','dark'].includes(a.theme)||!hex(a.profileHash)||!hex(a.sha256)||!Number.isSafeInteger(a.bytes)||a.bytes<1)throw TypeError('Invalid artifact metadata');
 const {revisionId,...fields}=m;
 if(digest(m.source)!==m.sourceSha256||digest(fields)!==revisionId)throw Error('Revision integrity mismatch');
 return m;
}
function verifyRevision(manifest,artifact){
 const m=validateManifest(manifest);
 if(artifact!==undefined){
  if(typeof artifact!=='string'&&!Buffer.isBuffer(artifact))throw TypeError('Expected artifact bytes');
  if(Buffer.byteLength(artifact)!==m.artifact.bytes||sha(artifact)!==m.artifact.sha256)throw Error('Artifact integrity mismatch');
 }
 return {revisionId:m.revisionId,manifestVerified:true,artifactVerified:artifact!==undefined};
}
function pointer(path){
 if(typeof path!=='string'||!path.startsWith('/')||/~(?![01])/.test(path))throw TypeError('Invalid JSON pointer');
 const parts=path.slice(1).split('/').map(k=>k.replace(/~1/g,'/').replace(/~0/g,'~'));
 if(!['input','options'].includes(parts[0])||parts.some(k=>reserved.has(k)))throw TypeError('Invalid revision patch path');
 return parts;
}
function slot(container,key,add=false){
 if(Array.isArray(container)){
  if(add&&key==='-')return container.length;
  if(!/^(0|[1-9][0-9]*)$/.test(key)||!Number.isSafeInteger(Number(key)))throw TypeError('Invalid array index');
  const i=Number(key);if(i>container.length||!add&&i===container.length)throw RangeError('Array index out of bounds');return i;
 }
 if(!plain(container))throw TypeError('Patch path crosses a non-container');
 if(!add&&!own(container,key))throw RangeError('Patch path does not exist: '+key);
 return key;
}
function applyPatch(source,operations){
 const patch=clone(operations),next=clone(source);
 if(!Array.isArray(patch)||!patch.length||patch.length>128)throw RangeError('Expected 1–128 patch operations');
 for(const op of patch){
  if(!plain(op)||!['add','remove','replace'].includes(op.op)||!keysAre(op,op.op==='remove'?['op','path']:['op','path','value']))throw TypeError('Invalid patch operation');
  const parts=pointer(op.path);let current=next;
  for(const key of parts.slice(0,-1))current=current[slot(current,key)];
  const k=slot(current,parts.at(-1),op.op==='add');
  if(Array.isArray(current)){if(op.op==='add')current.splice(k,0,op.value);else if(op.op==='remove')current.splice(k,1);else current[k]=op.value}
  else if(op.op==='remove')delete current[k];else current[k]=op.value;
 }
 if(!keysAre(next,['input','options']))throw TypeError('Patch must retain input and options');
 return normalizeSource(next.input,next.options);
}
function reviseRevision(previous,operations,session){
 const m=validateManifest(previous);
 if(!compatibleVersion(m.sdkVersion,sdkVersion))throw Error('SDK version mismatch; explicit migration required');
 const source=applyPatch(m.source,operations);
 if(digest(source)===m.sourceSha256)throw Error('Patch does not change the source');
 return compileVersion(source,m.revisionId,session);
}
function reproduce(source,parent,id,version){
 const format=source.options.format??'interactive-svg'
 if(['interactive-svg','inline-svg','html'].includes(format)){
  // Earlier renderers may be used with either viewport generation.
  const current=reproducePrior(source,parent,id,version)
  if(current.manifest.revisionId===id)return current
  return require('./viewport.cjs').previousZoom(()=>reproducePrior(source,parent,id,version))
 }
 return reproducePrior(source,parent,id,version)
}
function reproducePrior(source,parent,id,version){
 // Hash the original version when verifying. New edits use the installed version.
 const compile=(input,parentId,session)=>{
  const r=compileVersion(input,parentId,session,version)
  if(r.manifest.revisionId!==id&&r.artifact.includes('data-mathjax-label')){
   const prior=require('./live-math.cjs').previous(r.artifact)
   for(const svg of new Set([prior,prior.replace(require('./control-focus.cjs').style,'')])){
    const old=recordArtifact(input,parentId,version,{...r.manifest.artifact,timeline:r.timeline},svg)
    if(old.manifest.revisionId===id)return old
   }
  }
  if(r.manifest.revisionId!==id&&r.artifact.includes(require('./control-focus.cjs').style)){
   const old=recordArtifact(input,parentId,version,{...r.manifest.artifact,timeline:r.timeline},r.artifact.replace(require('./control-focus.cjs').style,''))
   if(old.manifest.revisionId===id)return old
  }
  if(r.manifest.revisionId!==id&&r.manifest.artifact.id==='scene'&&input.options.format==='interactive-svg'){
   const {formerPointer,formerCache}=require('./scene-renderer.cjs')
   const prior=formerCache(r.artifact)
   const candidates=[prior,formerPointer(prior),formerPointer(r.artifact)]
   for(const svg of new Set(candidates.flatMap(s=>[s,s.replace(require('./control-focus.cjs').style,'')]))){
    const old=recordArtifact(input,parentId,version,r.manifest.artifact,svg)
    if(old.manifest.revisionId===id)return old
   }
  }
  return r
 };
 let result;
 try{result=compile(source,parent)}
 catch(error){
  if(error.code!=='DD_FAMILY_CONFLICT')throw error;
  result=compile(source,parent,{generateDiagram:require('./generation.cjs').previousNotation});
 }
 if(result.manifest.revisionId!==id&&typeof source.input==='string'&&(source.options.profile?.palette||source.options.profiles)){
  const old=compile(source,parent,{generateDiagram:require('./generation.cjs').previousProjectionInks});
  if(old.manifest.revisionId===id)return old;
 }
 if(result.manifest.revisionId!==id&&source.options.format==='animated-svg'&&result.artifact.includes('<image data-dd-still="" display="none" x=')){
  const prior=compile(source,parent,{generateDiagram:require('./generation.cjs').priorPosterOrigin});
  if(prior.manifest.revisionId===id)return prior;
 }
 if(result.manifest.revisionId!==id&&typeof source.input==='string'&&source.input.trimStart().startsWith('scene(')&&/\btwoEnds\s*\(/.test(source.input)){
  const prior=compile(source,parent,{generateDiagram:(input,options)=>generateDiagram(input.replace(/\btwoEnds(?=\s*\()/g,'insetEnds'),options)});
  if(prior.manifest.revisionId===id)return prior;
 }
 if(result.manifest.revisionId!==id&&(typeof source.input==='string'?/\b(?:normal|tangent|secant)\s*\(/.test(source.input):!source.input.kind||source.input.kind==='curve')){
  const generation=require('./generation.cjs');
  for(const generateDiagram of source.options.format==='animated-svg'?[generation.priorAxis,generation.priorAxisPoster]:[generation.priorAxis]){
   const prior=compile(source,parent,{generateDiagram});
   if(prior.manifest.revisionId===id)return prior;
  }
 }
 if(result.manifest.revisionId!==id&&source.options.format==='animated-svg'){
  const prior=compile(source,parent,{generateDiagram:require('./generation.cjs').originalMotion});
  if(prior.manifest.revisionId===id)return prior;
 }
 if(result.manifest.revisionId!==id&&typeof source.input==='string'&&/(?:graph|data|molecule)\s*\(/.test(source.input)){
  if(/graph\s*\(/.test(source.input)){
   const generation=require('./generation.cjs');
   for(const generateDiagram of source.options.format==='animated-svg'?[generation.graphPorts,generation.graphPoster,generation.wideStates,generation.widePoster,generation.previousStateColors,generation.previousStatePoster]:[generation.graphPorts,generation.wideStates,generation.previousStateColors]){
    const prior=compile(source,parent,{generateDiagram});
    if(prior.manifest.revisionId===id)return prior;
   }
  }
  const markers=compile(source,parent,{generateDiagram:require('./generation.cjs').previousMarkers});
  if(markers.manifest.revisionId===id)return markers;
 }
 if(result.manifest.revisionId!==id&&result.manifest.artifact.id==='model'){
  if(typeof source.input==='string'&&source.input.includes('shaded')){
   const cameraLight=compile(source,parent,{generateDiagram:require('./generation.cjs').previousCameraLight});
   if(cameraLight.manifest.revisionId===id)return cameraLight;
   const mixed=compile(source,parent,{generateDiagram:require('./generation.cjs').previousMixedOrder});
   if(mixed.manifest.revisionId===id)return mixed;
  }
  if(source.options.format==='interactive-svg'||/paintOrder\s*\(\s*split/.test(source.input)){
   const facets=compile(source,parent,{generateDiagram:require('./generation.cjs').previousFacetVisibility});
   if(facets.manifest.revisionId===id)return facets;
  }
  const panels=compile(source,parent,{generateDiagram:require('./generation.cjs').previousPanelOffsets});
  if(panels.manifest.revisionId===id)return panels;
  const positions=compile(source,parent,{generateDiagram:require('./generation.cjs').previousPositions});
  if(positions.manifest.revisionId===id)return positions;
 }
 if(result.manifest.revisionId!==id&&typeof source.input==='string'&&(result.manifest.artifact.id==='model'||/\b(?:math|graph|circuit|truss)\(/.test(source.input))){
  const prior=compile(source,parent,{generateDiagram:require('./generation.cjs').previousNotation});
  if(prior.manifest.revisionId===id)return prior;
 }
 if(result.manifest.revisionId!==id&&(['model','circuit'].includes(result.manifest.artifact.id)||typeof source.input==='string'&&source.input.trimStart().startsWith('graph('))){
  if(result.manifest.artifact.id==='model'){
   const targets=compile(source,parent,{generateDiagram:require('./generation.cjs').previousTargets});
   if(targets.manifest.revisionId===id)return targets;
  }
  const spatial=compile(source,parent,{generateDiagram:require('./generation.cjs').previousSpatial});
  if(spatial.manifest.revisionId===id)return spatial;
  if(/\bintersect\s*\(/.test(source.input)){
   const sampled=compile(source,parent,{generateDiagram:require('./generation.cjs').previousSampled});
   if(sampled.manifest.revisionId===id)return sampled;
  }
  const prior=compile(source,parent,{generateDiagram:require('./generation.cjs').previousFrontier});
  if(prior.manifest.revisionId===id)return prior;
 }
 if(result.manifest.revisionId!==id&&typeof source.input==='string'&&source.input.includes('model()')){
  const orbit=compile(source,parent,{generateDiagram:require('./generation.cjs').previousOrbit});
  if(orbit.manifest.revisionId===id)return orbit;
 }
 if(result.manifest.revisionId!==id&&typeof source.input==='string'&&source.input.includes('model()')&&['interactive-svg','animated-svg'].includes(result.manifest.artifact.format)){
  const legacy=compile(source,parent,{generateDiagram:require('./generation.cjs').previousStage});
  if(legacy.manifest.revisionId===id)return legacy;
 }
 if(result.manifest.revisionId!==id&&typeof source.input==='string'&&(require('./lab.cjs').parse(source.input)||require('./drawing-family.cjs').equation(source.input)||require('./drawing-family.cjs').section(source.input))){
   if(result.manifest.artifact.format==='animated-svg'){
    const held=compile(source,parent,{generateDiagram:require('./generation.cjs').previousPlayback});
    if(held.manifest.revisionId===id)return held;
   }
   const science=compile(source,parent,{generateDiagram:require('./generation.cjs').previousScience});
   if(science.manifest.revisionId===id)return science;
  }
 if(result.manifest.revisionId!==id&&['interactive-svg','inline-svg','html'].includes(result.manifest.artifact.format)){
  const priorCues=compile(source,parent,{generateDiagram:require('./generation.cjs').previousCues});
  if(priorCues.manifest.revisionId===id)return priorCues;
  if(typeof source.input==='string'&&/[=(]/.test(source.input)){
   const full=compile(source,parent,{generateDiagram:require('./generation.cjs').fullDetail});
   if(full.manifest.revisionId===id)return full;
  }
  const prior=compile(source,parent,{generateDiagram:require('./generation.cjs').previousGestures});
  if(prior.manifest.revisionId===id)return prior;
 }
 if(result.manifest.revisionId!==id&&typeof source.input==='string'&&/[=(]/.test(source.input)){
  const old=compile(source,parent,{generateDiagram:require('./generation.cjs').previousView});
  if(old.manifest.revisionId===id)return old;
 }
 if(result.manifest.revisionId!==id&&result.manifest.artifact.format==='interactive-svg'){
  if(require('./lab.cjs').parse(typeof source.input==='string'?source.input:'')){
   const old=compile(source,parent,{generateDiagram:require('./generation.cjs').previousHandles});
   if(old.manifest.revisionId===id)return old;
  }
  const prior=compile(source,parent,{generateDiagram:require('./generation.cjs').previousCanvas});
  if(prior.manifest.revisionId===id)return prior;
 }
 if(result.manifest.revisionId!==id&&(typeof source.input==='object'||/[=(]/.test(source.input))){
  if(result.manifest.artifact.format==='interactive-svg'){
   const previous=compile(source,parent,{generateDiagram:require('./generation.cjs').priorBranches});
   if(previous.manifest.revisionId===id)return previous;
  }
  const prior=compile(source,parent,{generateDiagram:require('./generation.cjs').priorLayout});
  if(prior.manifest.revisionId===id)return prior;
 }
 if(result.manifest.revisionId!==id&&typeof source.input==='string'&&
    (result.manifest.artifact.format==='interactive-svg'||source.input.startsWith('space()')&&source.options.format==='animated-svg')){
  return compile(source,parent,{generateDiagram:require('./generation.cjs').legacyOutput});
 }
 return result;
}
function rebuildRevision(manifest){
 const m=validateManifest(manifest);
 if(!compatibleVersion(m.sdkVersion,sdkVersion))throw Error('SDK version mismatch; explicit migration required');
 const result=reproduce(m.source,m.parentRevisionId,m.revisionId,m.sdkVersion);
 if(result.manifest.revisionId!==m.revisionId)throw Error('Rebuild does not reproduce the recorded revision');
 verifyRevision(m,result.artifact);return result;
}
function assertPortable(source){
 if(typeof source?.input!=='string'||!require('./formats.cjs').sectionFormats.includes(source.options?.format??'interactive-svg'))throw TypeError('Expected a portable SVG drawing');
 if(require('./drawing-family.cjs').compactCut(source.input))require('./cut.cjs').parseCut(source.input);
 else require('./drawing.cjs').expandDrawing(source.input,false,false,true);
}
function shareRevision(manifest,artifact){
 if(artifact===undefined)throw TypeError('Expected original SVG');
 verifyRevision(manifest,artifact);
 assertPortable(manifest.source);
 const result=rebuildRevision(manifest);
 return embed(result.manifest,result.artifact);
}
function recoverRevision(svg){
 // Never load, evaluate or import the supplied document. Only recompile the bounded grammar.
 const {data:{source,parentRevisionId,revisionId,sdkVersion:version}}=unpack(svg,sdkVersion);
 assertPortable(source);
 const result=reproduce(normalizeSource(source.input,source.options),parentRevisionId,revisionId,version);
 if(embed(result.manifest,result.artifact)!==svg)throw Error('Portable SVG conflict: preserve the edited file and reconcile the source');
 return result;
}
module.exports={createRevision,reviseRevision,verifyRevision,rebuildRevision,shareRevision,recoverRevision};
