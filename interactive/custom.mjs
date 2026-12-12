// Node-only compiler. Importing a local recipe executes it with the author's privileges.
// Never accept a module path from card data, a viewer or a remote request.
import {fileURLToPath} from 'node:url';
import {relative,resolve,sep} from 'node:path';
import {Script} from 'node:vm';
import modules from '../scripts/modules.cjs';
import * as math from '../engine/src/mathjax.js';
import {precompileLabels} from './precompile.mjs';
import {customProvider} from './definition.mjs';
import {packRuntime,createInteractiveSVG} from './export.mjs';
const {collect,loader,root}=modules;

export async function compileRecipe(file,{labels}={}){
  const path=file instanceof URL?fileURLToPath(file):resolve(file);
  if(!/\.m?js$/.test(path))throw TypeError('Expected a local JavaScript recipe module');
  const entry=relative(root,path).split(sep).join('/');
  return compileEntry(entry,{labels});
}

// Internal entry compiler for trusted virtual registered definitions.
export async function compileEntry(entry,{labels,sourceOverrides=new Map(),exportProvider=p=>p}={}){
  // Load the exact same source snapshot for the poster and the player. A fresh
  // module graph also picks up edits to imported helpers during a watch session.
  const mathId='engine/src/mathjax.js';
  const graph=collect(['interactive/boot.mjs','interactive/definition.mjs',entry],true,
    {sources:new Map([...sourceOverrides,[mathId,'module.exports=__math;']])});
  const code='(function(__math){'+loader(graph,true)+'return __load('+JSON.stringify(entry)+');})';
  const factory=new Script(code,{filename:'trusted-recipe.js'}).runInThisContext();
  const {default:definition}=factory(math);
  const provider=customProvider(definition);
  const requestedMode=labels??definition.labelMode??'dynamic';
  let labelMode=requestedMode==='auto'?(definition.numericLabels?.length?'numeric':'dynamic'):requestedMode;
  let sources,fallback;
  try{sources=precompileLabels(definition,provider,labelMode)}catch(error){
    if(requestedMode!=='auto')throw error;
    fallback=String(error.message||error);labelMode='dynamic';sources=new Map();
  }
  for(const [id,module] of collect([mathId],true,{sources}))graph.set(id,module);
  // Never leak the author's checkout path in the generated loader.
  const ids=new Map([...graph.keys()].map((k,i)=>[k,String(i)]));
  const modules=new Map([...graph].map(([key,{out,deps}])=>[ids.get(key),{out,
    deps:Object.fromEntries(Object.entries(deps).map(([specifier,target])=>[specifier,ids.get(target)]))}]));
  const ref=k=>'__load('+JSON.stringify(ids.get(k))+')';
  const runtime=loader(modules,true)+ref('interactive/boot.mjs')+'.boot('+
    ref('interactive/definition.mjs')+'.customProvider('+ref(entry)+'.default));';
  // Reject e.g. top-level await in a classic SVG script before writing the file.
  new Script(runtime,{filename:'diagram-runtime.js'});
  return {
    describe:()=>({...provider.describe(),labelMode,...(fallback?{labelFallback:fallback}:{})}),
    sharedRuntime:()=>runtime,
    scene:(params={},options={})=>provider.recipe(definition.id,params,options.theme,options),
    svg:(params={},options={})=>createInteractiveSVG(definition.id,params,options,packRuntime(runtime,options.runtime),exportProvider(provider))
  };
}

export async function customSVG(file,params={},options={}){
  return (await compileRecipe(file)).svg(params,options);
}
