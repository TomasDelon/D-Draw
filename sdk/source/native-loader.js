// Lazy once per document. The shared payload carries factory source once;
// each native diagram still receives its isolated module cache and math state.
let nativeArchive;
const nativePrograms=new Map();
async function decodeNative(id){
 nativeArchive??=(async()=>JSON.parse(await new Response(new Blob([Uint8Array.from(atob(packedNative),c=>c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).text()))();
 const {pool,records}=await nativeArchive,n=records[id];if(!n)throw Error('Missing native recipe '+id);
 if(!nativePrograms.has(id))nativePrograms.set(id,'const __modules={\n'+n.modules.map(([k,i,d])=>JSON.stringify(k)+':['+pool[i]+','+JSON.stringify(d)+']').join(',\n')+'\n};\n'+n.tail);
 return {shell:n.shell,program:nativePrograms.get(id)};
}
