// Canonical revision and portable envelope shared by the SDK and the offline editor.
const {canonical,hex}=require('./canonical.cjs');
const ordinaryBytes=2097152,maxBytes=6*1024*1024,maxMetadata=65536;
function budget(source,artifact){
 if(source?.options?.format==='animated-svg'&&/^scene\s*\(/.test(source.input?.trim())&&artifact.includes('<title>Scene</title>')&&!artifact.includes('<script'))return maxBytes;
 return source?.options?.format==='animated-svg'&&artifact.slice(0,4096).includes('<style id="dd-shade-palette">')&&!artifact.includes('<script')?maxBytes:ordinaryBytes;
}
const bytes=text=>new TextEncoder().encode(text);
const binary=data=>Uint8Array.from(atob(data),c=>c.charCodeAt(0));
function fields(sdkVersion,parentRevisionId,source,sourceSha256,artifact){
 return {schemaVersion:1,sdkVersion,parentRevisionId,source,sourceSha256,artifact};
}
function embed({sdkVersion,source,parentRevisionId,revisionId},artifact){
 const raw=bytes(canonical({sdkVersion,source,parentRevisionId,revisionId}));
 if(raw.length>maxMetadata*3/4)throw RangeError('Portable metadata too large');
 const data=btoa(String.fromCharCode(...raw));
 if(bytes(artifact).length+data.length+64>budget(source,artifact))throw RangeError('Portable drawing exceeds the recovery limit');
 return artifact.replace('>', '><metadata id="dd-source">'+data+'</metadata>');
}
// Archived revisions must still pass their original byte and manifest checks.
function compatibleVersion(saved,current){
 return saved===current||(current==='1.3.1'&&['1.3.0','1.3.0-dev.0'].includes(saved));
}
function unpack(svg,sdkVersion){
 if(typeof svg!=='string'||svg.length>maxBytes)throw TypeError('Invalid portable drawing');
 const match=/<metadata id="dd-source">([A-Za-z0-9+/=]+)<\/metadata>/.exec(svg);
 if(!match||match[1].length>maxMetadata)throw Error('Missing or invalid drawing metadata');
 let data;
 try{data=JSON.parse(new TextDecoder().decode(binary(match[1])))}
 catch{throw Error('Invalid drawing metadata')}
 if(!compatibleVersion(data?.sdkVersion,sdkVersion))throw Error('SDK version mismatch');
 if(data.parentRevisionId!==null&&!hex(data.parentRevisionId))throw Error('Invalid parent revision');
 const artifact=svg.replace(match[0],'');
 if(bytes(svg).length>budget(data.source,artifact))throw TypeError('Invalid portable drawing');
 return {data,artifact};
}
module.exports={compatibleVersion,embed,unpack,fields,bytes,binary,maxBytes};
module.exports.compressedBoot=payload=>`(async()=>{const r=document.documentElement;try{const bytes=Uint8Array.from(atob('${payload}'),c=>c.charCodeAt(0)),src=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text();const s=document.createElementNS(r.namespaceURI,'script');s.textContent=src;r.appendChild(s);s.remove()}catch(e){r.setAttribute('data-md-error',String(e.message||e));console.error(e)}})();`;
// Preserve intrinsic dimensions for embedding and print. In a narrow host,
// scale the standalone planar document using its original viewBox ratio.
module.exports.fitPlanar=svg=>svg.replace(/^<svg /,'<svg style="max-width:100%;height:auto" ');
