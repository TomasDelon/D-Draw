// One successful model is retained. Failed edits leave its dependency keys intact.
exports.createModelSession=function createModelSession(options={}){
 const {resolveProfile,profileDescription,runtimeProfile}=require('./profiles.cjs')
 const profile=resolveProfile(options.profile,options.theme?{theme:options.theme}:undefined)
 const design=runtimeProfile(profile,profileDescription(profile,options.hostTheme).theme,true)
 let previous=new Map()
 return {update(input,phase=0){
  if(!Number.isFinite(phase)||phase<0||phase>1)throw RangeError('Expected phase in [0,1]')
  const source=require('./formulas.cjs')(require('./model-short.cjs')(input))
  if(typeof source!=='string'||!source.startsWith('model()'))throw TypeError('Expected a model drawing')
  const next=new Map(),fixed=new Map(),reused=[]
  const memo={fixed,dynamic:new Set(),consider(name,row,bounds,resolution){
   const key=JSON.stringify([row,bounds,resolution])
   const old=previous.get(name)
   // Only earlier declarations may be referenced. A removed or reordered
   // dependency must force normal parser validation again.
   const refs=row.slice(row.indexOf('=')+1).match(/[A-Za-z_]\w*/g)||[]
   if(old?.key===key&&refs.every(k=>!previous.has(k)||next.get(k)===previous.get(k))){
    fixed.set(name,old.object)
    next.set(name,old)
    reused.push(name)
   }else next.set(name,{key})
  }}
  const {parseFigure,figureRenderer}=require('./figure.cjs')
  const drawing=parseFigure(source,false,memo)
  const {svg}=figureRenderer(drawing,design).sample(phase)
  for(const [name,item] of next)item.object=fixed.get(name)
  previous=next
  return {svg,reused}
 }}
}
