// The same bounded point expressions drive fitting and direct manipulation.
// Only the two-control export pays for this evaluator.
function compile(plan,expr){
 const variables=plan.drivers.map(d=>d.name)
 const ops=plan.ops.map(([name,op,args])=>{
  const numeric=args.slice(op==='dot'?0:op==='polarPoint'?1:2).map(s=>expr(s,variables))
  return {name,op,args,numeric}
 })
 return values=>{
  const state=Object.create(null)
  for(const {name,op,args,numeric} of ops){
   const lines=[],dots=[]
   if(op==='dot')dots.push([numeric[0](...values),numeric[1](...values),0])
   else if(op==='polarPoint'){
    const [x,y]=state[args[0]].dots[0],r=numeric[0](...values),a=numeric[1](...values)
    dots.push([x+r*Math.cos(a),y+r*Math.sin(a),0])
   }else lines.push(args.map(s=>state[s].dots[0]))
   if(dots.some(p=>!p.every(v=>Number.isFinite(v)&&Math.abs(v)<1e10)))throw RangeError('Control domain gives invalid coordinates')
   state[name]={dots,lines,faces:[],arrow:op==='vector'}
  }
  return state
 }
}
// Keep fixed plots out of the inverse search and reuse the drafting primitives.
function withMarks(compile,marks){
 return (plan,expr)=>{
  const vars=plan.drivers.map(d=>d.name)
  const run=compile(plan,expr)
  const draw=plan.marks.map(([name,op,args])=>{
   const offset=op==='interval'||op==='tag'?2:1
   const numbers=new Map(args.slice(offset,op==='interval'?3:undefined).map(s=>[s,expr(s,vars)]))
   return (state,values)=>{
    const shape=marks(op,args,{get:id=>({points:state[id].dots}),number:s=>numbers.get(s)(...values)})
    state[name]={dots:[],lines:shape.lines,faces:shape.faces||[],caption:shape.caption}
   }
  })
  return values=>{
   const state=run(values)
   Object.assign(state,plan.fixed)
   for(const render of draw)render(state,values)
   return state
  }
 }
}
function evaluator(model){
 const marks=require('./model-marks.cjs')
 return model.marks?withMarks(compile,marks.indexed(marks)):compile
}
function plan(rows,drivers,handles,selected){
 const {args,expr}=require('./lab-api.cjs')()
 const ops=[],points=new Set(),marks=[],fixed={}
 for(const row of rows){
  const extra=/^([A-Z]\w*)\s*=\s*(plot|tag|block|push|interval)\((.*)\)$/.exec(row)
  if(extra){
   const [,name,op,body]=extra,a=args(body)
   if(op==='plot'){
    const ids=body.match(/[a-zA-Z_]\w*/g)||[]
    if(drivers.some(d=>ids.includes(d.name)))throw TypeError('Use a fixed plot with two controls')
    const plot=require('./model.cjs').parse('model();'+row+';show('+name+')').spec.layers[0]
    fixed[name]={lines:plot.lines,dots:[],faces:[]}
   }else{
    if(!points.has(a[0])||op==='interval'&&!points.has(a[1]))throw TypeError('Reference earlier planar points')
    if(op==='tag'&&a.length!==4)throw TypeError('Use an always visible tag with two controls')
    marks.push([name,op,a])
   }
   continue
  }
  const m=/^([A-Z]\w*)\s*=\s*(dot|polarPoint|segment|vector)\((.*)\)$/.exec(row)
  if(!m)throw TypeError('Two controls support dot, polarPoint, segment, vector, fixed plot, tag, block, push and interval')
  const [,name,op,body]=m,a=args(body)
  if(a.length!==(op==='polarPoint'?3:2))throw TypeError('Use planar arguments for '+op)
  if(op!=='dot'&&!a.slice(0,op==='polarPoint'?1:2).every(p=>points.has(p)))throw TypeError('Reference earlier planar points')
  if(op==='dot'||op==='polarPoint')points.add(name)
  ops.push([name,op,a])
 }
 const names=drivers.map(d=>handles[d.name])
 if(new Set(names).size!==2||names.some(n=>!selected.includes(n)||!points.has(n)))throw TypeError('Choose a distinct visible point for each control')
 const model={ops,drivers,names}
 if(marks.length||Object.keys(fixed).length)Object.assign(model,{marks,fixed})
 const run=evaluator(model)(model,expr)
 for(const [i,d] of drivers.entries()){
  const at=v=>run(drivers.map((e,j)=>i===j?v:e.start))[names[i]].dots[0]
  const p=at(d.start)
  if([d.lo,d.hi,(d.lo+d.hi)/2].every(v=>at(v).every((x,j)=>Math.abs(x-p[j])<1e-10)))throw TypeError('Handle must move with its control')
 }
 return model
}
function fit(data,model,fitMarks){
 const run=evaluator(model)(model,require('./lab-api.cjs')().expr)
 const bounds=[Infinity,Infinity,-Infinity,-Infinity]
 for(let i=0;i<=24;i++)for(let j=0;j<=24;j++){
  const state=run(model.drivers.map((d,k)=>d.lo+(d.hi-d.lo)*(k?j:i)/24))
  for(const name of data.views[0].names){
   const layer=state[name]
   const anchors=fitMarks&&layer.caption?.point?[layer.caption.point]:[]
   for(const [x,y] of [...layer.dots,...layer.lines.flat(),...layer.faces.flat(),...anchors]){
    bounds[0]=Math.min(bounds[0],x);bounds[1]=Math.min(bounds[1],y)
    bounds[2]=Math.max(bounds[2],x);bounds[3]=Math.max(bounds[3],y)
   }
  }
 }
 const [l,b,r,t]=bounds,v=data.views[0]
 v.center=[(l+r)/2,(b+t)/2,0]
 v.scale=Math.min(560/(r-l||1e-8),300/(t-b||1e-8))
}
function targets(shapes,names){
 for(const [i,name] of names.entries()){
  const point=shapes.find(s=>s.tag==='circle'&&s.attrs['data-object']===name)
  shapes.push({tag:'circle',attrs:{...point.attrs,r:15,'pointer-events':'all','data-handle':0,'data-control':i,'fill-opacity':0,style:'cursor:grab'}})
 }
 return shapes
}
function live(model,compile,expr,data,project,targets,markup){
 const root=document.currentScript.ownerSVGElement,group=root.querySelector('[data-stage]')
 const run=compile(model,expr),initial=model.drivers.map(d=>d.start)
 let values=initial.slice(),drag,frame
 function draw(){
  frame=0
  const shapes=targets(project(data,run(values),[0,0],1,null),model.names)
  if(group.childElementCount!==shapes.length){group.innerHTML=markup(shapes);return}
  for(const [i,{attrs}] of shapes.entries()){
   const node=group.children[i]
   for(const key of ['cx','cy','d'])if(key in attrs)node.setAttribute(key,attrs[key])
  }
 }
 function update(i,value){
  const d=model.drivers[i],next=values.slice()
  next[i]=Math.max(d.lo,Math.min(d.hi,value))
  try{run(next)}catch{return}
  values=next
  if(!frame)frame=requestAnimationFrame(draw)
 }
 root.addEventListener('pointerdown',e=>{
  const id=e.target.getAttribute('data-control')
  if(id===null||e.button!==0||drag||e.altKey)return
  root.focus();root.setPointerCapture(e.pointerId)
  drag={id:e.pointerId,i:+id}
  root.setAttribute('data-drag','')
 })
 root.addEventListener('pointermove',e=>{
  if(e.pointerId!==drag?.id)return
  const {i}=drag,d=model.drivers[i],view=data.views[0]
  const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(root.getScreenCTM().inverse())
  const x=view.center[0]+(p.x-view.cx)/view.scale,y=view.center[1]+(190-p.y)/view.scale
  let best=Infinity,chosen=values[i]
  const probe=values.slice()
  function test(v){
   probe[i]=v
   let state
   try{state=run(probe)}catch{return}
   const [u,w]=state[model.names[i]].dots[0]
   const score=(u-x)**2+(w-y)**2
   if(score<best-1e-14||Math.abs(score-best)<1e-14&&Math.abs(v-values[i])<Math.abs(chosen-values[i])){best=score;chosen=v}
  }
  let step=(d.hi-d.lo)/48
  for(let j=0;j<=48;j++)test(d.lo+j*step)
  for(let k=0;k<12;k++){
   step/=2
   const c=chosen
   test(Math.max(d.lo,c-step));test(Math.min(d.hi,c+step))
  }
  update(i,chosen)
 })
 for(const key of ['pointerup','pointercancel','lostpointercapture'])root.addEventListener(key,e=>{
  if(e.pointerId===drag?.id){drag=null;root.removeAttribute('data-drag')}
 })
 root.addEventListener('keydown',e=>{
  if(e.key==='Home'){values=initial.slice();update(0,values[0])}
  else if(['ArrowLeft','ArrowRight','ArrowDown','ArrowUp'].includes(e.key)){
   const i=+(e.key==='ArrowDown'||e.key==='ArrowUp'),d=model.drivers[i]
   update(i,values[i]+(d.hi-d.lo)*(e.key==='ArrowRight'||e.key==='ArrowUp'?1:-1)/(e.shiftKey?200:40))
  }else return
  e.preventDefault()
 })
}
function focusCue(){
 const root=document.currentScript.ownerSVGElement
 root.addEventListener('pointerdown',e=>{
  if(!root.hasAttribute('data-drag')||!e.target.hasAttribute('data-control'))return
  root.querySelector('[data-active-control]')?.removeAttribute('data-active-control')
  e.target.setAttribute('data-active-control','')
 })
}
function script(model,data,project,markup,active){
 const json=v=>JSON.stringify(v).replaceAll('<','\\u003c')
 const marks=require('./model-marks.cjs')
 const shifted=model.marks?.some(([,op,args])=>op==='tag'&&/_[A-Za-z][+-]/.test(args[1]))
 const draw=shifted?'('+marks.indexed+')('+marks+')':marks
 const runner=model.marks?'('+withMarks+')('+compile+','+draw+')':compile
 const paint=data.pinned?'('+require('./model-mark-project.cjs')+')('+project+')':project
 const runtime=data.pinned?String(live).replace("'cx','cy','d'","'cx','cy','d','x','y'"):live
 const cue=active?'svg[data-drag] [data-active-control]{fill-opacity:.18}':''
 return '<style>'+cue+'svg:hover:not([data-drag]) [data-handle]{fill-opacity:.14}[data-handle]{transition:fill-opacity .12s}</style><script><![CDATA[;('+runtime+')('+[json(model),runner,'('+require('./lab-api.cjs')+')().expr',json(data),paint,targets,markup].join(',')+');'+(active?'('+focusCue+')();':'')+']]></script>'
}
module.exports={plan,fit,targets,script}
