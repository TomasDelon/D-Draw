'use strict'
// Instructions only refer backwards. The same linear pass can select the
// numerical outputs for a query or the DOM bindings for an SVG player.
// A scan plan has its own register space. Only its captures are outer edges.
function dependencies(code,outputs){
 const needed=new Uint8Array(code.length)
 const keep=v=>{if(v?.r>0)needed[v.r-1]=1}
 for(const v of outputs)keep(v)
 for(let i=code.length-1;i>=0;i--){
  const [op,args]=code[i]
  if(op==='camera')needed[i]=1 // Sets the basis for spatial projection.
  if(needed[i])args.forEach(keep)
 }
 return needed
}
exports.queryCode=({code,signals})=>{
 const live=dependencies(code,Object.values(signals).flat())
 // The kernel visits assigned slots only. Keep the original result IDs.
 const selected=new Array(code.length)
 for(let i=0;i<code.length;i++)if(live[i])selected[i]=code[i]
 return selected
}
exports.paintCode=({code,bindings,space})=>{
 const live=dependencies(code,[...bindings.map(b=>b[2]),...(space?.layers||[]).map(l=>l.gain)])
 const indices=new Int32Array(code.length+1),kept=[]
 const ref=v=>v?.r>0?{...v,r:indices[v.r]}:v
 for(let i=0;i<code.length;i++)if(live[i]){
  const [op,args,...extra]=code[i]
  indices[i+1]=kept.push([op,args.map(ref),...extra])
 }
 if(space)for(const layer of space.layers)layer.gain=ref(layer.gain)
 return {code:kept,bindings:bindings.map(([i,k,v])=>[i,k,ref(v)])}
}

// Pure expressions recur across tracers and sampled paths. Keep one register
// per identical instruction. Preserve scan plans, column identities and -0.
exports.compact=program=>{
 const {code,bindings,space}=program
 const seen=new Map(),index=[0],kept=[]
 const ref=v=>v?.r>0?{...v,r:index[v.r]}:v
 for(const [op,args,...more] of code){
  const row=[op,args.map(ref),...more]
  let id
  if(!more.length&&op!=='camera'&&op!=='column'&&args.length<16&&!args.some(a=>Object.is(a,-0))){
   const key=JSON.stringify(row)
   id=seen.get(key)
   if(!id)seen.set(key,id=kept.push(row))
  }else id=kept.push(row)
  index.push(id)
 }
 for(const layer of space?.layers||[])layer.gain=ref(layer.gain)
 return {code:kept,bindings:bindings.map(([i,k,v])=>[i,k,ref(v)])}
}
