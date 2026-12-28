'use strict'
// Authoring only. A change to a source literal is a new D Draw program.
// A stale exercise cannot silently operate on a different target.
const variants=require('./examples/atelier/variations.json')
function recipe(id,source){
 if(!id.startsWith('lab-')||!Object.hasOwn(variants,id.slice(4)))return
 const [from,to,en,es]=variants[id.slice(4)]
 const at=source.indexOf(from)
 if(!from||!to||!en||!es||from===to||at<0||source.lastIndexOf(from)!==at)
  throw Error('Expected exactly one edit for '+id)
 return {at,from,to,en,es}
}
function vary(id,source){
 const edit=recipe(id,source)
 if(!edit)throw Error('Choose a lab example with a variant')
 return source.replace(edit.from,()=>edit.to)
}
module.exports={recipe,vary}
