// A compiled revision retains data-only authoring input and the actual output digest.
const {createHash}=require('node:crypto');
const {generateDiagram}=require('./generation.cjs');
const sdkVersion=require('./package.json').version;
const sha=value=>createHash('sha256').update(value).digest('hex');
const hex=value=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value);
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const plain=o=>o!==null&&typeof o==='object'&&Object.getPrototypeOf(o)===Object.prototype;
const reserved=new Set(['__proto__','prototype','constructor']);
const formats=new Set(['interactive-svg','static-svg','inline-svg','html']);
// Strict JSON, no getters, hidden fields, sparse arrays, cycles or prototype keys.
function canonical(value,ancestors=new Set()){
 if(value===null||typeof value==='boolean'||typeof value==='string'||typeof value==='number'&&Number.isFinite(value))return JSON.stringify(value);
 if(!Array.isArray(value)&&!plain(value))throw TypeError('Expected JSON data');
 if(ancestors.has(value))throw TypeError('Cyclic JSON data');
 ancestors.add(value);
 const desc=Object.getOwnPropertyDescriptors(value),keys=Reflect.ownKeys(desc);
 const get=k=>{const d=desc[k];if(!d||!d.enumerable||!own(d,'value'))throw TypeError('Expected enumerable JSON data');return canonical(d.value,ancestors)};
 let result;
 if(Array.isArray(value)){
  if(keys.length!==value.length+1)throw TypeError('Expected a dense JSON array');
  result='['+Array.from({length:value.length},(_,i)=>get(String(i))).join(',')+']';
 }else{
  if(keys.some(k=>typeof k!=='string'||reserved.has(k)))throw TypeError('Invalid JSON key');
  result='{'+keys.sort().map(k=>JSON.stringify(k)+':'+get(k)).join(',')+'}';
 }
 ancestors.delete(value);return result;
}
const clone=value=>JSON.parse(canonical(value));
const digest=value=>sha(canonical(value));
const keysAre=(obj,keys)=>plain(obj)&&Object.keys(obj).length===keys.length&&keys.every(k=>own(obj,k));
function normalizeSource(input,options){
 const source=clone({input,options});
 if(typeof source.input!=='string'&&!plain(source.input)||source.input?.kind==='direct-svg')throw TypeError('Compiled revision requires a catalog ID or data-only specification');
 if(!plain(source.options)||source.options.mode!==undefined&&source.options.mode!=='compiled')throw TypeError('Revision options must use compiled mode');
 source.options.mode='compiled';return source;
}
function compile(source,parentRevisionId){
 const r=generateDiagram(source.input,source.options);
 if(r.status!=='ready'||r.mode!=='compiled')throw Error('Expected compiled artifact');
 const artifact=r.module??r.html??r.svg;
 if(typeof artifact!=='string'||!formats.has(r.format))throw Error('Missing compiled artifact');
 const fields={schemaVersion:1,sdkVersion,parentRevisionId,source,sourceSha256:digest(source),artifact:{id:r.id,format:r.format,theme:r.theme,profileHash:r.profileHash,bytes:Buffer.byteLength(artifact),sha256:sha(artifact)}};
 return {manifest:{...fields,revisionId:digest(fields)},artifact};
}
function createRevision(input,options={}){return compile(normalizeSource(input,options),null)}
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
function reviseRevision(previous,operations){
 const m=validateManifest(previous);
 if(m.sdkVersion!==sdkVersion)throw Error('SDK version mismatch; explicit migration required');
 const source=applyPatch(m.source,operations);
 if(digest(source)===m.sourceSha256)throw Error('Patch does not change the source');
 return compile(source,m.revisionId);
}
function rebuildRevision(manifest){
 const m=validateManifest(manifest);
 if(m.sdkVersion!==sdkVersion)throw Error('SDK version mismatch; explicit migration required');
 const result=compile(m.source,m.parentRevisionId);
 if(result.manifest.revisionId!==m.revisionId)throw Error('Rebuild does not reproduce the recorded revision');
 verifyRevision(m,result.artifact);return result;
}
module.exports={createRevision,reviseRevision,verifyRevision,rebuildRevision};
