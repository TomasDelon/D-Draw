const calls=require('./model-calls.cjs')
const {args,expr}=require('./lab-api.cjs')()
const numeric=s=>{
 const x=/\b(?:floor|ceil|least|greatest)\(/.test(s)?require('./model-values.cjs')('bound=calc('+s+')').values.bound:expr(s,[])()
 if(!Number.isFinite(x)||Math.abs(x)>1e8)throw RangeError('Expected finite bounded value')
 return x
}
const named=/^[A-Z]\w*$/
function parse(source,sampled=false,memo){
 const rows=source.split(/[;\n]/).slice(1).map(s=>s.trim()).filter(Boolean)
 const body=[],panels=[],styles={},paint={},labels={},stages=[]
 const handles=Object.create(null),extra=[]
 let other,driver,handle,camera,light,smooth=false
 const options={},traces=[]
 for(const row of rows){
  const axis=/^([a-z]\w*)\s*=\s*choice\((.*)\)$/.exec(row)
  if(axis&&driver){
   const [start,lo,hi,...rest]=args(axis[2]).map(numeric),name=axis[1]
   if(!options.discrete||body.length||extra.length>=2||rest.length||[driver.name,'x','y','z','e','pi',...extra.map(d=>d.name)].includes(name)||![start,lo,hi].every(Number.isSafeInteger)||!(lo<hi&&start>=lo&&start<=hi))throw TypeError('Use distinct integer choice(start,lo,hi) after steps')
   extra.push({name,start,lo,hi})
   continue
  }
  const m=/^([a-z]\w*)\s*=\s*(parameter|time|steps|choice)\((.*)\)$/.exec(row)
  if(m){
   if(other||driver&&(m[2]!=='parameter'||driver.clock||options.discrete||m[1]===driver.name)||body.length||['x','y','z','e','pi'].includes(m[1]))throw TypeError('Use one leading driver or two distinct planar parameters')
   const values=args(m[3]).map(numeric),clock=m[2]==='time'
   const [start,lo,hi,seconds=6]=clock?[values[0],...values]:values
   if(values.length<3||values.length>(clock?3:4)||!(lo<hi&&start>=lo&&start<=hi&&seconds>=.1&&seconds<=120))throw RangeError('Check driver bounds and duration')
   if(m[2]==='steps'||m[2]==='choice'){
    if(![start,lo,hi].every(Number.isSafeInteger)||hi-lo>256)throw RangeError('Choose integer driver values spanning at most 256 steps')
    options.discrete=true
   }
   if(driver){
    if(values.length===4)throw TypeError('Set duration on the first control')
    other={name:m[1],start,lo,hi}
   }else driver={name:m[1],clock,start,lo,hi,seconds}
   continue
  }
  const derivation=/^derive\((.*)\)$/.exec(row)
  if(derivation){
   const rows=(options.equations??=[])
   if(rows.length>=12)throw RangeError('Use at most 12 equation stages')
   rows.push(require('./model-derivation.cjs').parse(args(derivation[1])))
   continue
  }
  if(row==='layout()'){options.layout=true;continue}
  if(/^reverse\(/.test(row)){
   if(!other||row!=='reverse('+other.name+')'||options.reverseSecond)throw TypeError('Use reverse(name) once with the second continuous parameter')
   options.reverseSecond=true
   continue
  }
  if(row==='fitMarks()'){
   if(options.fitMarks)throw TypeError('Use fitMarks() once')
   options.fitMarks=true
   continue
  }
  const cycle=/^cycle\((.*)\)$/.exec(row)
  if(cycle){
   options.cycle=true
   if(cycle[1].trim()){
    const n=Number(cycle[1])
    if(!/^\d+$/.test(cycle[1].trim())||n<48||n>288)throw RangeError('Use cycle() or cycle(samples) with an integer from 48 to 288')
    options.cycleSamples=n
   }
   continue
  }
  if(row==='paintOrder(split)'){options.splitMesh=true;continue}
  if(row==='ease(smooth)'){smooth=true;continue}
  const action=calls.call(row)
  if(!action||action.binding||!calls.actions.has(action.op)||!row.endsWith(')')){body.push(row);continue}
  const {op,body:s}=action,a=args(s),[name,...rest]=a
  if(op==='light'){
   const v=a.map(numeric),length=Math.hypot(...v)
   if(v.length!==3||!length)throw RangeError('Use light(x,y,z) with a nonzero direction')
   light=v.map(x=>x/length)
   continue
  }
  if(op==='orbitCamera'){
   if(a.length!==3)throw TypeError('Use orbitCamera(startDegrees,endDegrees,elevation)')
   camera=a.map(numeric);continue
  }
  if(!['show','panel'].includes(op)&&!named.test(name))throw TypeError('Expected an object or material name')
  if(op==='inset'){
   const [r,...names]=rest,radius=numeric(r)
   if(!(radius>=1e-6&&radius<=1e8))throw RangeError('Use a positive inset radius from 1e-6 to 1e8')
   if(!panels.length||panels.length>=3||!panels.flat().includes(name)||!names.length||!names.every(id=>panels.flat().includes(id)))
    throw TypeError('Use inset(point,radius,objects...) after showing the original objects')
   const index=panels.length
   ;(options.insets??={})[index]={focus:name,radius,clip:'detail-'+index}
   panels.push([...new Set(names)])
  }else if(op==='show'||op==='panel'){
   for(let i=0;i<a.length;i++)if(/^[a-z]\w*\(.*\)$/.test(a[i])){
    const id='View'+panels.length+'Item'+i
    body.push(id+'='+a[i])
    a[i]=id
   }
   if(!a.every(v=>named.test(v))||panels.length>=3)throw TypeError('Use up to three views of named objects')
   panels.push(a)
  }else if(op==='trace'){
   if(!driver||rest.length)throw TypeError('Trace one point with a driver')
   traces.push(name)
  }else if(op==='handle'){
   if(other||extra.length){
    if(rest.length!==1||![driver.name,other?.name,...extra.map(d=>d.name)].includes(rest[0])||handles[rest[0]])throw TypeError('Use one handle(point,control) per control')
    handles[rest[0]]=name
    continue
   }
   if(handle||rest.length)throw TypeError('Choose one handle')
   handle=name
  }else if(op==='material'){
   const [color,width='1.8',opacity='.16',fill='solid',finish]=rest
   if(!/^(blue|gold|teal|purple|red|ink)$/.test(color)||!['solid','hatch','linear','radial','dash','wire','hidden','shaded','glass','highlight'].includes(fill)||rest.length>5||finish!==undefined&&(fill!=='shaded'||!['metal','satin'].includes(finish)))throw TypeError('Check material color and fill. Use metal or satin only after shaded.')
   const w=numeric(width),o=numeric(opacity)
   if(w<.1||w>12||o<0||o>1)throw RangeError('Invalid material width or opacity')
   styles[name]={color,width:w,opacity:o,fill,...finish?{finish}:{}}
  }else if(op==='use'){
   if(rest.length!==1||!Object.hasOwn(styles,rest[0]))throw TypeError('Expected a declared material')
   paint[name]=styles[rest[0]]
  }else if(op==='label'){
   if(rest.length!==1||!/^[-\wα-ωΑ-Ωπ+^= .]{1,24}$/u.test(rest[0]))throw TypeError('Expected a short mathematical label')
   labels[name]=rest[0]
  }else{
   const [a,b]=rest.map(numeric)
   if(rest.length!==2||!(a>=0&&a<b&&b<=1))throw TypeError('Use a stage interval within [0,1]')
   stages.push({name,op,a,b})
  }
 }
 if(!panels.length||handle&&!driver)throw TypeError('Declare a driver for a handle and select objects with show')
 if(options.discrete&&(smooth||options.cycle||camera||stages.length))throw TypeError('Use reversible steps without easing, stages or camera sweeps')
 const selected=[...new Set(panels.flat())]
 for(const key of [...traces,...Object.keys(labels),...Object.keys(paint),...stages.map(s=>s.name),...handle?[handle]:[]])
  if(!selected.includes(key))throw TypeError('Show the target '+key)
 if(other){
  if(panels.length!==1||handle||camera||stages.length||traces.length||options.insets||Object.keys(labels).length||options.layout)throw TypeError('Use two handles in one planar view without labels or stages')
  options.controls=require('./model-independent.cjs').plan(body,[driver,other],handles,selected)
 }
 if(extra.length){
  const axes=[driver,...extra].map(d=>({...d,count:d.hi-d.lo+1}))
  const names=axes.map(d=>handles[d.name])
  const size=axes.reduce((n,d)=>n*d.count,1)
  if(size>512||panels.length!==1||traces.length||new Set(names).size!==names.length||names.some(n=>!selected.includes(n)))throw TypeError('Use one distinct shown handle per axis in one view with at most 512 combinations')
  options.grid={axes,names,size}
 }
 const template='model();'+body.join(';')+';show('+selected.join(',')+')'
 const spec={...options,kind:'model',scene:true,...(sampled?{sampled}:{}),traces,smooth,template,panels,driver,handle,camera,light,paint,labels,stages}
 for(const row of spec.equations||[])for(const {object} of row){
  if(object&&!selected.includes(object))throw TypeError('Show the geometry linked to equation term '+object)
 }
 const initial=evaluate(spec,driver?.start,memo)
 for(const name of selected){
  const link=initial.objects[name]
  if(link.terminals&&["control","execution"].includes(link.portType))paint[name]={color:"purple",...paint[name],fill:"dash"}
 }
 if(options.grid&&(initial.layers.some(l=>!l.flat)||options.grid.names.some(n=>initial.objects[n].points?.length!==1)))throw TypeError('Choose planar points for discrete handles')
 if(handle&&initial.layers.find(l=>l.name===handle)?.dots.length!==1)throw TypeError('Handle requires one visible point')
 return {spec:{...spec,...initial,kind:'model'},seconds:driver?.seconds||6}
}
// A tag's second argument is a literal symbol even if a driver shares its name.
function bind(template,name,value){
 return template.replace(/[A-Za-z_]\w*/g,(id,i)=>id===name&&template[i+id.length]!=='('&&!require('./model-values.cjs').isLabel(template,i)?'('+value+')':id)
}
// A rounded substitution can escape a closed interval (for example ±pi).
// Retry only failed domain checks. Changing successful substitutions would
// invalidate previously exported SVG revisions.
function boundedLiteral(d,x){
 const literal=x.toFixed(12)
 return +literal<d.lo||+literal>d.hi?String(Math.max(d.lo,Math.min(d.hi,x))):literal
}
function evaluate(spec,value,memo,phase,indices){
 try{return substitute(spec,value,memo,phase,indices,false)}
 catch(error){
  if(!spec.driver||!error.message.endsWith('point must lie in the domain'))throw error
  return substitute(spec,value,memo,phase,indices,true)
 }
}
function substitute({driver,template,sampled,controls,grid,reverseSecond},value,memo,phase,indices,retry){
 if(grid)for(const [i,d] of grid.axes.entries())if(i)template=bind(template,d.name,indices?indices[i]:d.start)
 if(controls){
  const d=controls.drivers[1]
  const x=phase===undefined?d.start:d.lo+(reverseSecond?1-phase:phase)*(d.hi-d.lo)
  template=bind(template,d.name,retry?boundedLiteral(d,x):x.toFixed(12))
 }
 const source=driver?bind(template,driver.name,retry?boundedLiteral(driver,value):value.toFixed(12)):template
 if(/;(?:ensure|[a-z]\w*\s*=\s*(?:calc|list|root))\(/.test(source)){
  const result=require('./model-values.cjs')(source)
  return {...require('./model.cjs').parse(result.source,memo,sampled).spec,values:result.values}
 }
 return require('./model.cjs').parse(source,memo,sampled).spec
}
function renderer(spec,design,legacy){
 const {driver}=spec
 const cache=new Map()
 const memo={dynamic:new Set(spec.controls?spec.controls.drivers.map(d=>d.name):[driver?.name]),fixed:new Map()}
 // A changed sampling box invalidates every mesh. Otherwise propagate only
 // through declarations that actually read a changing name.
 let boxChanges=false
 for(const row of spec.template.split(';')){
  const tokens=row.match(/[A-Za-z_]\w*/g)||[]
  if(spec.grid)for(const d of spec.grid.axes)memo.dynamic.add(d.name)
  if(tokens[0]==='advance'){
   for(const m of row.matchAll(/(?:set|swap|put|replace)\(\s*(\w+)/g))memo.dynamic.add(m[1])
  }
  if(boxChanges||tokens.some(id=>memo.dynamic.has(id))){
   if(tokens[0]==='box')boxChanges=true
   memo.dynamic.add(tokens[0])
  }
 }
 const frame=t=>{
  if(spec.discrete){
   const count=driver.hi-driver.lo
   const i=Math.floor(t*count*2+1e-10)
   const k=Math.min(i,2*count-i)
   if(!cache.has(k))cache.set(k,evaluate(spec,driver.lo+k,memo))
   return cache.get(k)
  }
  const phase=spec.cycle?t:1-Math.abs(1-2*t)
  const u=spec.smooth?phase*phase*(3-2*phase):phase
  if(!driver)return spec
  if(cache.has(u))return cache.get(u)
  const result=evaluate(spec,driver.lo+u*(driver.hi-driver.lo),memo,u)
  if(cache.size<50&&Math.abs(48*phase-Math.round(48*phase))<1e-8)cache.set(u,result)
  return result
 }
 const prepared={}
 if(spec.grid)prepared.combination=index=>{
  const values=spec.grid.axes.map(d=>{const v=d.lo+index%d.count;index=Math.floor(index/d.count);return v})
  return evaluate(spec,values[0],memo,undefined,values)
 }
 const seconds=driver?.seconds||6
 function render(format,phase){
  const state=phase===undefined?spec:frame(phase)
  const observations={objects:state.objects,...state.values&&{values:state.values}}
  const svg=require('./model-stage.cjs')(spec,design,format,phase,state,frame,prepared,memo.dynamic,legacy,observations)
  return {svg,observations,title:'Mathematical model',id:'model'}
 }
 return {seconds,moving:!!(driver||spec.stages.length||spec.camera||spec.equations?.length>1),render,sample:t=>render('static-svg',t)}
}
module.exports={parse,renderer}
