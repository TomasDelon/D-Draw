// One successful model is retained. Failed edits leave its dependency keys intact.
exports.createModelSession=function createModelSession(options={}){
 const {resolveProfile,profileDescription,runtimeProfile}=require('./profiles.cjs')
 const profile=resolveProfile(options.profile,options.theme?{theme:options.theme}:undefined)
 const design=runtimeProfile(profile,profileDescription(profile,options.hostTheme).theme,true)
 let previous=new Map(),active
 return {update(input,phase=0){
  if(!Number.isFinite(phase)||phase<0||phase>1)throw RangeError('Expected phase in [0,1]')
  // A new playback position changes neither the declarations nor the fitted
  // camera. Keep the renderer and its bounded samples for this source only.
  if(active&&active.input===input){
   const {svg}=active.renderer.sample(phase)
   return {svg,reused:[...previous.keys()]}
  }
  const source=require('./formulas.cjs')(require('./model-short.cjs')(input))
  if(typeof source!=='string'||!source.startsWith('model()'))throw TypeError('Expected a model drawing')
  const next=new Map(),fixed=new Map(),reused=[]
  const memo={fixed,dynamic:new Set(),consider(name,row,bounds,resolution){
   const key=JSON.stringify([row,bounds,resolution])
   const old=previous.get(name)
   // Only earlier declarations may be referenced. A removed or reordered
   // dependency must force normal parser validation again.
   if(old?.key===key&&old.parents.every(k=>next.get(k)===previous.get(k))){
    fixed.set(name,old.object)
    next.set(name,old)
    reused.push(name)
   }else next.set(name,{key,parents:[]})
  },read(owner,parent){
   const refs=next.get(owner).parents
   if(!refs.includes(parent))refs.push(parent)
  }}
  const {parseFigure,figureRenderer}=require('./figure.cjs')
  const drawing=parseFigure(source,false,memo)
  const renderer=figureRenderer(drawing,design)
  const {svg}=renderer.sample(phase)
  for(const [name,item] of next)item.object=fixed.get(name)
  active={input,renderer}
  previous=next
  return {svg,reused}
 }}
}
