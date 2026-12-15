// Report authored coordinates and domains. Inequalities can reduce the
// feasible set further, so this is not a numerical rank calculation.
module.exports=function motion(spec,family,objects,declarations,drawing){
 const variables=[],constraints={},dependents={},panels={}
 function dependentsOf(id){
  const reached=new Set([id])
  for(const item of objects){
   if(item.parents.some(parent=>reached.has(parent)))reached.add(item.id)
  }
  reached.delete(id)
  dependents[id]=[...reached]
 }
 if(family==='model'){
  const views=spec.panels??[spec.layers.map(l=>l.name)]
  const cameraPanels=views.flatMap((ids,i)=>spec.layers.some(l=>ids.includes(l.name)&&!l.flat)?[i]:[])
  const drivers=spec.grid?.axes??spec.controls?.drivers??(spec.driver?[spec.driver]:[])
  // Use the same expanded declarations as the renderer, including each and
  // inline layers. A recurrence may pass a value across several rounds.
  const inputs=new Map()
  const label=require('./model-values.cjs').isLabel
  const {args}=require('./lab-api.cjs')()
  const sources=new Map(drivers.map(d=>[d.name,new Set([d.name])]))
  const refs=row=>[...row.matchAll(/[A-Za-z_]\w*/g)]
   .filter(m=>row[m.index+m[0].length]!=='('&&!label(row,m.index)).map(m=>m[0])
  const resolve=names=>new Set(names.flatMap(name=>[...(sources.get(name)||[])]))
  for(const row of (spec.template||'').split(';')){
   const declaration=/^(\w+)\s*=/.exec(row)
   if(declaration){
    const value=resolve(refs(row.slice(declaration[0].length)))
    inputs.set(declaration[1],value)
    sources.set(declaration[1],value)
   }else if(row.startsWith('advance(')){
    const [count,...actions]=args(row.slice(8,-1))
    const countInputs=resolve(refs(count))
    const fixed=/^\d+$/.test(count)
    const operations=actions.map(action=>{
     const op=action.slice(0,action.indexOf('('))
     const [name,...values]=args(action.slice(op.length+1,-1))
     const names=values.flatMap(refs)
     if(op!=='let'&&op!=='set')names.push(name)
     return {op,name,names}
    })
    // Locals are sequential, writes simultaneous. For a varying count, keep
    // the zero-step path and the union of possible preceding rounds.
    const rounds=fixed?Math.min(256,Number(count)):operations.length
    for(let i=0;i<rounds;i++){
     const next=new Map()
     for(const {op,name,names} of operations){
      const value=resolve(names)
      if(op==='let')sources.set(name,value)
      else{
       if(!fixed)for(const d of [...sources.get(name),...countInputs])value.add(d)
       next.set(name,value)
      }
     }
     for(const [name,value] of next){
      sources.set(name,value)
      inputs.set(name,value)
     }
    }
    for(const {name,op} of operations)if(op==='let')sources.delete(name)
   }
  }
  for(const [i,d] of drivers.entries()){
   const handle=spec.grid?.names[i]??spec.controls?.names[i]??spec.handle??null
   variables.push({name:d.name,bounds:[d.lo,d.hi],initial:d.start,handle,
    ...(d.clock?{clock:true}:{}),...(spec.discrete?{discrete:true}:{})})
   if(!inputs.size){dependentsOf(d.name);continue}
   dependents[d.name]=[...inputs.keys()].filter(id=>inputs.get(id).has(d.name))
   const affected=new Set(dependents[d.name])
   panels[d.name]=views.flatMap((ids,j)=>ids.some(id=>affected.has(id))?[j]:[])
  }
  for(const o of objects)if(o.kind==='solvePoint')constraints[o.id]=o.args.slice(1)
  return {variables,constraints,dependents,panels,camera:cameraPanels.length>0,cameraPanels}
 }else if(family==='construction'){
  if(drawing.locked){
   const tracks=drawing.tracks,affected=new Set(tracks.map(t=>t.id))
   const handles=spec.points.filter(p=>p.visible&&(affected.has(p.id)||p.draggable&&affected.has(p.point))).map(p=>p.id)
   for(const o of objects){
    if(o.parents.some(p=>affected.has(p)))affected.add(o.id)
    if(o.editable?.initial)o.editable.initial.interactive=handles.includes(o.id)
    if(o.editable?.fraction)o.editable.fraction.interactive=handles.includes(o.id)
   }
   return {variables:[{name:'phase',bounds:[0,1],initial:0,handle:handles[0]??null,handles}],
    constraints:{phase:{tracks}},dependents:{phase:[...affected]}}
  }
  for(const p of spec.points){
   const item=declarations.get(p.id)
   if(!item||(!p.domain&&p.type!=='slider'))continue
   const d=p.domain??{type:'segment',limits:p.limits,points:p.points}
   constraints[p.id]=d
   const add=(axis,initial,bounds)=>{
    if(!bounds||bounds[0]!==bounds[1])variables.push({name:p.id+'.'+axis,initial,bounds,handle:p.visible?p.id:null})
   }
   if(d.type==='segment')add('fraction',Number(item.args[2]??.5),item.args.length===5?item.args.slice(3).map(Number):[0,1])
   else if(d.type==='circle'||d.type==='arc'){
    add('angle',Number(item.args[4]??item.args[2]),d.type==='arc'?[d.start,d.end]:null)
   }else if(d.type==='annulus'){
    add('angle',Number(item.args[2]),null)
    add('radius',Number(item.args[1]),[d.min,d.max])
   }else if(d.type==='box'){
    add('x',p.initial[0],d.x)
    add('y',p.initial[1],d.y)
   }
   dependentsOf(p.id)
   for(const v of variables)if(v.name.startsWith(p.id+'.'))dependents[v.name]=dependents[p.id]
  }
 }else if(family==='graph'){
  const walk=spec.walk
  if(!walk)return {variables,constraints,dependents,scope:'no walk'}
  const states=walk.steps??walk.vertices.map((id,i)=>({states:[id],edges:i?[walk.edges[i-1]]:[]}))
  variables.push({name:'step',initial:0,bounds:[0,states.length-1],handle:null,discrete:true})
  constraints.step={wrap:true,states}
  dependents.step=[...new Set(states.flatMap(s=>[...s.states,...s.edges]))]
  if(typeof walk.word==='string')return {variables,constraints,dependents,word:walk.word}
 }else if(family==='schematic'){
  if(spec.family==='molecule'&&spec.views){
   const keys=[...spec.sites.map(p=>'atom:'+p.id),...spec.bonds.map(b=>'bond:'+b.id)]
   return {variables,constraints,dependents,selection:{keys,panels:[0,1,2]}}
  }
  return {variables,constraints,dependents,scope:'authored geometry'}
 }else return
 return {variables,constraints,dependents}
}
