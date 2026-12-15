const {args,expr}=require('./lab-api.cjs')()
const numeric=s=>{
 const x=expr(s,[])()
 if(!Number.isFinite(x)||Math.abs(x)>1e8)throw RangeError('Expected finite bounded value')
 return x
}
const named=/^[A-Z]\w*$/
function parse(source,sampled=false,memo){
 const rows=source.split(/[;\n]/).slice(1).map(s=>s.trim()).filter(Boolean)
 const body=[],panels=[],styles={},paint={},labels={},stages=[]
 const handles=Object.create(null)
 let other,driver,handle,camera,light,smooth=false
 const options={},traces=[]
 for(const row of rows){
  const m=/^([a-z]\w*)\s*=\s*(parameter|time|steps)\((.*)\)$/.exec(row)
  if(m){
   if(other||driver&&(m[2]!=='parameter'||driver.clock||options.discrete||m[1]===driver.name)||body.length||['x','y','z','e','pi'].includes(m[1]))throw TypeError('Use one leading driver or two distinct planar parameters')
   const values=args(m[3]).map(numeric),clock=m[2]==='time'
   const [start,lo,hi,seconds=6]=clock?[values[0],...values]:values
   if(values.length<3||values.length>(clock?3:4)||!(lo<hi&&start>=lo&&start<=hi&&seconds>=.1&&seconds<=120))throw RangeError('Check driver bounds and duration')
   if(m[2]==='steps'){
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
  if(row==='cycle()'){options.cycle=true;continue}
  if(row==='paintOrder(split)'){options.splitMesh=true;continue}
  if(row==='ease(smooth)'){smooth=true;continue}
  const action=/^(light|show|panel|inset|trace|handle|material|use|label|reveal|fade|orbitCamera)\((.*)\)$/.exec(row)
  if(!action){body.push(row);continue}
  const [,op,s]=action,a=args(s),[name,...rest]=a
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
   if(other){
    if(rest.length!==1||![driver.name,other.name].includes(rest[0])||handles[rest[0]])throw TypeError('Use one handle(point,control) per control')
    handles[rest[0]]=name
    continue
   }
   if(handle||rest.length)throw TypeError('Choose one handle')
   handle=name
  }else if(op==='material'){
   const [color,width='1.8',opacity='.16',fill='solid']=rest
   if(!/^(blue|gold|teal|purple|red|ink)$/.test(color)||!['solid','hatch','linear','radial','dash','wire','hidden','shaded','glass','highlight'].includes(fill)||rest.length>4)throw TypeError('Check material color and fill')
   const w=numeric(width),o=numeric(opacity)
   if(w<.1||w>12||o<0||o>1)throw RangeError('Invalid material width or opacity')
   styles[name]={color,width:w,opacity:o,fill}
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
 if(handle&&initial.layers.find(l=>l.name===handle)?.dots.length!==1)throw TypeError('Handle requires one visible point')
 return {spec:{...spec,...initial,kind:'model'},seconds:driver?.seconds||6}
}
function evaluate({driver,template,sampled,controls},value,memo,phase){
 if(controls){
  const d=controls.drivers[1]
  const x=phase===undefined?d.start:d.lo+phase*(d.hi-d.lo)
  template=template.replace(/[A-Za-z_]\w*/g,id=>id===d.name?'('+x.toFixed(12)+')':id)
 }
 const source=driver?template.replace(/[A-Za-z_]\w*/g,id=>id===driver.name?'('+value.toFixed(12)+')':id):template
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
 const seconds=driver?.seconds||6
 function render(format,phase){
  const state=phase===undefined?spec:frame(phase)
  const observations={objects:state.objects}
  const svg=require('./model-stage.cjs')(spec,design,format,phase,state,frame,prepared,memo.dynamic,legacy,observations)
  return {svg,observations,title:'Mathematical model',id:'model'}
 }
 return {seconds,moving:!!(driver||spec.stages.length||spec.camera||spec.equations?.length>1),render,sample:t=>render('static-svg',t)}
}
module.exports={parse,renderer}
