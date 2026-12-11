// Only the build's own player is compressed. All diagram data stays in XML metadata.
import {gzipSync} from 'node:zlib';
let previous,packed;
export function packRuntime(runtime,mode='compact'){
  if(mode==='inline')return runtime;
  if(mode!=='compact'){
    if(typeof mode!=='string'||! /^(?:\.\/)?(?:[\w-]+\/)*[\w.-]+\.js$/.test(mode))
      throw RangeError('Expected compact, inline, or a relative runtime .js path');
    return {href:mode};
  }
  if(previous===runtime&&packed)return packed;
  const payload=gzipSync(runtime,{level:9}).toString('base64');
  // Use a classic SVG script to support file: documents. No network, eval or Blob URL.
  packed=`(async()=>{
    const root=document.documentElement;
    try {
      const bytes=Uint8Array.from(atob('${payload}'),c=>c.charCodeAt(0));
      const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
      const script=document.createElementNS('http://www.w3.org/2000/svg','script');
      script.textContent=await new Response(stream).text();
      root.appendChild(script);
      script.remove();
    } catch(error) {
      root.setAttribute('data-md-error',String(error.message||error));
      console.error('Math Diagrams runtime:',error);
    }
  })();`;
  previous=runtime;
  return packed;
}
