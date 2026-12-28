// The compiler samples each driver once. Every panel projects the same state.
// Split paint draws triangles when at least two meshes share this view.
// Query those same triangles. In a single-mesh view optics still paints
// a smooth glass sphere, even if a different panel uses split paint.
function splitVisibility(visibility){
 return (depth,meshes,balls,project)=>visibility(depth,meshes,meshes.length>1?null:balls,project)
}
// Keep partition vertices exact. Local indices repeat across driver poses,
// which preserves compression even when every vertex changes position.
function packGeometry(value,json,compact,spatial){
 const frames=[],rows=Array.isArray(value)?value:[value]
 const packed=rows.map(row=>{
  const points=[],ids=new Map()
  frames.push(points)
  const encode=p=>{
   const key=p.join(',')
   if(!ids.has(key)){ids.set(key,points.length);points.push(p)}
   return ids.get(key)
  }
  return Object.fromEntries(Object.entries(row).map(([id,l])=>
   [id,l.faces?.length&&spatial.has(id)?{...l,faces:l.faces.map(f=>f.map(encode))}:l]))
 })
 if(frames.every(points=>!points.length))return compact(value)
 function expand(rows,frames){
  for(const [k,row] of rows.entries())for(const layer of Object.values(row))
   if(typeof layer.faces?.[0]?.[0]==='number')layer.faces=layer.faces.map(face=>face.map(i=>frames[k][i]))
  return rows
 }
 const encoded='('+expand+')('+compact(packed)+','+json(frames)+')'+(Array.isArray(value)?'':'[0]')
 const literal=json(value)
 return encoded.length<literal.length?encoded:literal
}
function projectCurrent(data,state,camera,phase,depth){
 const shapes=[]
 const round=v=>+v.toFixed(2)
 const path=ps=>'M'+ps.map(p=>p.join(' ')).join('L')
 for(const [index,view] of data.views.entries()){
  const {center,scale,flat,names}=view
  const [a,b]=camera,c=Math.cos(a),s=Math.sin(a),C=Math.cos(b),S=Math.sin(b)
  function pos(p){
   const x=p[0]-center[0],y=p[1]-center[1],z=p[2]-center[2]
   return [round(view.cx+scale*(flat?x:c*y-s*x)),round(190+scale*(flat?-y:S*(c*x+s*y)-C*z))]
  }
  for(const [name,track] of Object.entries(data.tracks||{}))if(names.includes(name)){
   const last=Math.floor(phase*(track.length-1)+1e-9)
   const points=track.map((p,i)=>pos(data.revealTrack||i<=last?p:state[name].dots[0]))
   // Reveal by projected arc length. The point and stroke use the same samples.
   let reveal={}
   if(data.revealTrack){
    let total=0,drawn=0
    for(let i=1;i<points.length;i++){
     total+=Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1])
     if(i<=last)drawn=total
    }
    reveal={pathLength:1,'stroke-dasharray':'1 1','stroke-dashoffset':+(1-drawn/(total||1)).toFixed(7)}
   }
   shapes.push({tag:'path',attrs:{'data-trace':name,...reveal,d:path(points),fill:'none',stroke:data.styles[name].color,'stroke-width':1.5}})
  }
  const hidden=names.filter(name=>data.styles[name].fill==='hidden')
  const visible=hidden.length&&depth(hidden.map(name=>[name,state[name].faces]),p=>{
   const x=p[0]-center[0],y=p[1]-center[1],z=p[2]-center[2],u=c*x+s*y
   return [view.cx+scale*(c*y-s*x),190+scale*(S*u-C*z),scale*(C*u+S*z)]
  })
  // Paint translucent facets back to front, leaving vectors and labels on top.
  const surfaces=names.filter(name=>state[name].faces.length&&data.styles[name].fill!=='hidden')
  const facets=[],insert=shapes.length
  for(const name of names){
   const layer=state[name],style=data.styles[name]
   const {color,width,fill,opacity}=style
   const add=(tag,attrs,text)=>shapes.push({tag,attrs:{'data-object':name,...attrs},text})
   let alpha=1,progress=1
   for(const stage of data.stages)if(stage.name===name){
    const t=Math.max(0,Math.min(1,(phase-stage.a)/(stage.b-stage.a)))
    if(stage.op==='fade')alpha*=1-t
    else progress=t
   }
   if(fill==='hidden'&&layer.faces.length){
    const paths=visible(name)
    for(const key of ['rear','front'])if(paths[key])add('path',{'data-depth':key,d:paths[key],fill:'none',stroke:color,'stroke-width':width,...key==='rear'?{'stroke-dasharray':'3 4','stroke-opacity':.27}:{},opacity:alpha*progress})
   }else if(layer.faces.length){
    const paint=['linear','radial','hatch'].includes(fill)?'url(#paint-'+name+')':color
    const attrs={fill:fill==='wire'?'none':paint,'fill-opacity':opacity,stroke:color,'stroke-width':width*.36,'stroke-opacity':.58,opacity:alpha*progress}
    if(flat||fill==='wire'||paint!==color){
     add('path',{d:layer.faces.map(face=>path(face.map(pos))+'Z').join(''),...attrs})
    }else{
     for(const face of layer.faces){
      const ps=face.map(pos)
      const z=face.reduce((v,p)=>v+C*(c*p[0]+s*p[1])+S*p[2],0)/face.length
      // Adjacent faces with opposite winding must not cancel in a compound fill.
      const back=ps.reduce((v,[x,y],i)=>{const q=ps[(i+1)%ps.length];return v+x*q[1]-y*q[0]},0)<0
      facets.push({name,z,back,d:path(ps)+'Z',attrs})
     }
    }
   }
   if(layer.lines.length){
    const d=layer.lines.map(line=>path(line.map(pos))).join('')
    const attrs={d,stroke:color,'stroke-width':layer.arrow&&layer.lines.length>6?width*.68:width,opacity:alpha,fill:'none'}
    if(layer.arrow)attrs['stroke-linecap']='butt'
    if(fill==='dash')attrs['stroke-dasharray']='6 5'
    if(data.stages.some(st=>st.name===name&&st.op==='reveal'))
     Object.assign(attrs,{pathLength:1,'stroke-dasharray':'1 1','stroke-dashoffset':round(1-progress)})
    add('path',attrs)
    if(layer.arrow)for(const line of layer.lines){
     const [[x,y],[u,v]]=line.map(pos)
     const length=Math.hypot(u-x,v-y),dx=(u-x)/(length||1),dy=(v-y)/(length||1)
     const h=Math.min(9,length*.30),w=h*.45
     add('path',{d:path([[u,v],[round(u-h*dx+w*dy),round(v-h*dy-w*dx)],[round(u-h*dx-w*dy),round(v-h*dy+w*dx)]])+'Z',fill:color,opacity:progress===1?alpha:0})
    }
   }
   for(const p of layer.dots){
    const [cx,cy]=pos(p)
    add('circle',{cx,cy,r:4,fill:color,opacity:alpha*progress,'pointer-events':'none'})
    if(name===data.handle)add('circle',{cx,cy,r:15,'data-handle':index,fill:color,'fill-opacity':0,style:'cursor:grab'})
   }
   const label=data.labels[name]||layer.caption?.text
   if(label){
    const first=layer.lines[0]
    const anchor=layer.caption?.point||layer.dots[0]||(first?.length===2?first[0].map((x,i)=>(x+first[1][i])/2):first?.[Math.floor(first.length/2)])
    if(!anchor)throw TypeError('Label a point or path')
    const [x,y]=pos(anchor),key=index+'-'+name
    data.offsets??={}
    if(!data.offsets[key]){
     const w=label.length*5+2
     const segments=[]
     for(const id of names)for(const line of state[id].lines){
      const ps=line.map(pos)
      for(let j=1;j<ps.length&&segments.length<8192;j++)segments.push([ps[j-1],ps[j]])
     }
     let best=Infinity
     for(const [dx,dy] of [[w+6,-10],[-w-6,-10],[0,20],[0,-20],[w+7,11],[-w-7,11],[0,29],[0,-29]]){
      const u=x+dx,v=y+dy
      let cost=Math.hypot(dx,dy)
      if(Math.abs(view.cx-u)+w>data.width/data.views.length/2-2||v<12||v>368)cost+=1000
      for(const other of shapes)if(other.tag==='text'&&Math.abs(u-other.attrs.x)<w+other.text.length*5+4&&Math.abs(v-other.attrs.y)<20)cost+=500
      for(const [[a,b],[c,d]] of segments){
       const l=c-a,h=d-b
       const t=Math.max(0,Math.min(1,((u-a)*l+(v-b)*h)/(l*l+h*h||1)))
       if(Math.abs(u-a-l*t)<w+3&&Math.abs(v-b-h*t)<12)cost+=100
      }
      if(cost<best){best=cost;data.offsets[key]=[dx,dy]}
     }
    }
    const [dx,dy]=data.offsets[key]
    add('text',{x:x+dx,y:y+dy,'text-anchor':'middle','dominant-baseline':'central',fill:color,'font-size':17,'font-family':'Georgia,serif','font-style':'italic',opacity:alpha*progress},label)

   }
  }
  if(facets.length){
   // A single shell needs only two passes. Interleaved materials need depth runs.
   facets.sort(surfaces.length===1?(a,b)=>a.back-b.back:(a,b)=>a.z-b.z)
   const runs=[]
   for(const face of facets){
    const prev=runs.at(-1)
    if(prev&&prev.name===face.name&&prev.back===face.back)prev.d+=face.d
    else runs.push(face)
   }
   const layers=runs.map(({name,d,attrs})=>({tag:'path',attrs:{'data-object':name,d,...attrs}}))
   shapes.splice(insert,0,...layers)
  }
 }
 return shapes
}
function markup(shapes,frames,seconds){
 return shapes.map(({tag,attrs,text},i)=>{
  let result='<'+tag
  let animations=''
  for(const [key,value] of Object.entries(attrs)){
   result+=' '+key+'="'+value+'"'
   if(frames){
    const values=frames.map(frame=>frame[i].attrs[key])
    if(values.some(v=>v!==value))animations+='<animate attributeName="'+key+'" values="'+values.join(';')+'" dur="'+seconds+'s" repeatCount="indefinite"/>'
   }
  }
  return result+'>'+(text||'')+animations+'</'+tag+'>'
 }).join('')
}
function prepare(spec,states,design){
 const palette=require('./lab-api.cjs')(design.theme,design.palette[design.theme])
 const colors=['blue','gold','teal','purple'],styles={}
 let defs=''
 for(const [i,{name}] of spec.layers.entries()){
  const style={color:colors[i%4],width:1.8,opacity:.18,fill:'solid',...spec.paint[name]}
  const color=palette[style.color]
  styles[name]={...style,color}
  if(spec.objects[name]?.endpoints)styles[name].endpoints=spec.objects[name].endpoints
  if(style.fill==='hatch')defs+='<pattern id="paint-'+name+'" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M0 7L7 0" stroke="'+color+'"/></pattern>'
  if(['linear','radial'].includes(style.fill)){
   const tag=style.fill+'Gradient'
   defs+='<'+tag+' id="paint-'+name+'"><stop stop-color="'+color+'"/><stop offset="1" stop-color="'+color+'" stop-opacity=".12"/></'+tag+'>'
  }
 }
 const width=spec.panels.length===1?640:400
 const views=spec.panels.map((names,i)=>{
  const flat=spec.layers.every(l=>!names.includes(l.name)||l.flat)
  const seen=new Set()
  const min=[Infinity,Infinity,Infinity],max=min.map(()=>-Infinity)
  for(const state of states)for(const name of names){
   const l=state[name]
   if(seen.has(l))continue
   seen.add(l)
   // Fit the union once so changing a label position never pans the view.
   const anchors=flat&&spec.fitMarks&&l.caption?.point?[l.caption.point]:[]
   for(const line of [...l.faces,...l.lines,l.dots,anchors])for(const p of line)
    p.forEach((v,j)=>{if(!Number.isFinite(v))throw RangeError('Undefined view coordinate');min[j]=Math.min(min[j],v);max[j]=Math.max(max[j],v)})
  }
  if(!Number.isFinite(min[0]))throw RangeError('Empty view')
  const center=min.map((v,j)=>(v+max[j])/2),half=max.map((v,j)=>v-center[j])
  let scale=flat?Math.min((width/2-36)/(half[0]||1e-8),154/(half[1]||1e-8)):162/(Math.hypot(...half)||1)
  if(!flat&&names.some(name=>['glass','shaded'].includes(styles[name].fill))){
   // Bound the actual vertices across the entire driver, not empty box corners.
   let radius=0
   for(const l of seen)for(const row of [...l.faces,...l.lines,l.dots])for(const p of row)
    radius=Math.max(radius,(p[0]-center[0])**2+(p[1]-center[1])**2+(p[2]-center[2])**2)
   if(radius)scale=174/Math.sqrt(radius)
  }
  const detail=spec.insets?.[i]
  if(detail){
   if(!flat||!spec.objects[detail.focus]?.flat||spec.objects[detail.focus].points?.length!==1||!spec.objects[detail.focus].dots)
    throw TypeError('An inset needs a planar focus point and planar objects')
   defs+='<clipPath id="'+detail.clip+'"><rect x="'+(width*i+38)+'" y="28" width="324" height="324"/></clipPath>'
  }
  return {names,flat,center,scale,cx:width*(i+.5),...detail?{detail}:{}}
 })
 return {views,styles,defs,width:width*views.length,bg:palette.bg,labels:spec.labels,stages:spec.stages,handle:spec.handle}
}
// Move MathJax outlines after camera projection, including in linked views.
function screenLabels(project){
 return (data,state,...args)=>{
  const shapes=project(data,state,...args)
  for(const {tag,attrs} of shapes){
   const offset=state[attrs['data-object']]?.caption?.screenOffset
   if(tag==='use'&&offset){
    attrs.x+=offset[0]
    attrs.y+=offset[1]
   }
  }
  return shapes
 }
}
// Keep the original screenLabels source stable for portable revisions.
function integerLabels(project){
 return (data,state,...args)=>{
  const shapes=project(data,state,...args)
  for(const {tag,attrs} of shapes){
   const caption=state[attrs['data-object']]?.caption
   if(tag==='use'&&caption?.integer){
    attrs.href='#dd-mark-Number-'+caption.text
    if(caption.hidden)attrs.opacity=0
   }
  }
  return shapes
 }
}
function arrange(project,layout){
 const offsets={}
 return (data,...args)=>layout(project(data,...args),data.width,offsets)
}
// Pointer navigation listens in capture phase. Only a declared handle can edit
// a flat panel with handles. Background scrubbing remains available on timelines
// without handles, and spatial panels keep their orbit gesture.
function restrictEdits(panels,width){
 const root=document.currentScript.ownerSVGElement
 root.addEventListener('pointerdown',e=>{
  if(e.target.hasAttribute('data-handle')||e.altKey||e.button!==0)return
  const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(root.getScreenCTM().inverse())
  if(panels.some(cx=>Math.abs(p.x-cx)<=width/2))e.stopImmediatePropagation()
 })
}
// A discrete sample can move across an entire plot in one step. Reuse
// offsets while orbiting a state, and refit them when its index changes.
function stepLayout(track,project){
 let phase,render
 return (data,state,camera,t,depth)=>{
  if(!render||t!==phase){phase=t;render=track(project)}
  return render(data,state,camera,t,depth)
 }
}
module.exports=function stage(spec,design,format,phase,current,frame,prepared,dynamic,previous,observations){
 const priorDepth=previous==='targets'
 if(priorDepth)previous=false
 const currentDepth=!previous
 if(previous==='spatial'||previous==='sampled')previous=false
 const frontier=previous==='frontier'
 if(frontier)previous=false
 const legacy=previous===true
 const base=previous?require('./model-stage-project-v1.cjs'):projectCurrent
 const live=format==='interactive-svg',motion=format==='animated-svg'
 const {driver,camera}=spec
 const fields=spec.layers.filter(l=>spec.objects[l.name]?.fieldData)
 const paintField=fields.length&&require('./model-facet-paint.cjs')
 for(const {name} of fields){
  if(dynamic.has(name)||spec.paint[name]||spec.labels[name]||spec.stages.some(s=>s.name===name))
   throw TypeError('Keep calibrated field data and colors fixed. Move the camera instead')
 }
 const capture=state=>Object.fromEntries(state.layers.map(({name,lines,faces,dots,arrow,caption})=>[name,{lines:previous?lines:lines.map(require('./model-curves.cjs')[priorDepth||!currentDepth?'prior':'refine']),faces,dots,arrow,caption,...state.objects[name]?.fieldData?{fieldColors:state.objects[name].colors}:{}}]))
 // Spend extra samples on lightweight traces without multiplying dense mesh work.
 const simpleTrace=!previous&&spec.traces.length&&spec.layers.every(l=>!l.faces.length&&!l.lines.length)
 // Small drafting scenes need enough angular samples to follow a pointer.
 // Keep the vertex budget bounded for dense drawings.
 const pinned=spec.layers.some(l=>spec.objects[l.name]?.pinned)
 const cost=spec.layers.reduce((n,l)=>n+l.lines.reduce((a,line)=>a+line.length,0)+l.dots.length+4*l.faces.length,0)
 const draftSteps=live&&pinned&&cost<=128?240:live&&pinned&&cost<=512?120:48
 const defaultSteps=spec.discrete?driver.hi-driver.lo:simpleTrace?288:spec.layers.length===1&&spec.objects[spec.layers[0].name]?.reading?192:draftSteps
 const steps=spec.cycleSamples?Math.max(defaultSteps,spec.cycleSamples):defaultSteps
 const state=capture(current),states=prepared.states||[]
 let weight=0
 if(driver&&!prepared.states)for(let i=0;i<=steps;i++){
  const sample=capture(frame(i/steps/(spec.cycle?1:2)))
  for(const [name,l] of Object.entries(sample))if(dynamic.has(name)||!i)weight+=l.faces.length*4+l.dots.length+l.lines.reduce((a,b)=>a+b.length,0)
  if(weight>350000)throw RangeError('Driver sampling exceeds 350000 vertices')
  for(const name in sample)if(!dynamic.has(name))sample[name]=state[name]
  states.push(sample)
 }
 prepared.states=states
 if(spec.grid&&live&&!prepared.combinations){
  prepared.combinations=Array.from({length:spec.grid.size},(_,i)=>{
   const row=capture(prepared.combination(i))
   for(const l of Object.values(row))weight+=l.faces.reduce((n,f)=>n+f.length,0)+l.dots.length+l.lines.reduce((a,b)=>a+b.length,0)
   if(weight>350000)throw RangeError('Control sampling exceeds 350000 vertices')
   return row
  })
 }
 const initialState=prepared.data?null:capture(spec)
 if(driver&&spec.layers.some(l=>spec.objects[l.name]?.reading))
  require('./model-plots.cjs').fit(spec,prepared,state,initialState,dynamic)
 const stack=spec.panels.length>1&&spec.objects[spec.panels[0][0]]?.beam&&require("./model-beam.cjs").stack(spec,prepared,state,initialState)
 const data=prepared.data??=prepare(spec,[initialState,...states,...prepared.combinations||[]],design)
 for(const [i,view] of data.views.entries())for(const name of view.names)if(spec.objects[name]?.pinned){
  data.offsets??={}
  data.offsets[i+"-"+name]=[0,0]
 }
 if(pinned&&!data.pinned){
  data.pinned=spec.layers.map(l=>l.name).filter(name=>spec.objects[name].pinned)
  const glyphs=new Set()
  for(const name of data.pinned){
   if(spec.objects[name].caption?.integer){
    if(!spec.discrete)throw TypeError('Use integerTag with steps')
    for(const row of [initialState,...states,...prepared.combinations||[]])glyphs.add(row[name].caption.text)
   }else data.defs+=require('./model-mark-type.cjs')(spec.objects[name].pinned,name)
  }
  if(glyphs.size>256)throw RangeError('Too many distinct integer labels')
  for(const text of glyphs)data.defs+=require('./model-mark-type.cjs')(text,'Number-'+text)
  for(const v of data.views)for(const name of v.names){
   const grip=spec.objects[name].grip
   if(grip&&grip.center===spec.handle)data.grip=Math.max(15,grip.radius*v.scale)
  }
 }
 if(stack)stack(data)
 const dual=spec.controls&&require('./model-independent.cjs')
 if(dual&&initialState)dual.fit(data,spec.controls,spec.fitMarks)
 if(prepared.responses){
  prepared.plot??=require('./model-plots.cjs').render(prepared,data,design)
  for(const name in prepared.responses)state[name].lines=[]
 }
 if(!data.tracks)data.tracks=Object.fromEntries(spec.traces.map(name=>[name,states.map(row=>{
  if(row[name].dots.length!==1)throw TypeError('Trace requires one point')
  return row[name].dots[0]
 })]))
 const angle=t=>camera?[(camera[0]+t*(camera[1]-camera[0]))*Math.PI/180,camera[2]*Math.PI/180]:[-.92,.42]
 if(spec.light)data.light=spec.light
 for(const [name,o] of Object.entries(spec.objects))if(o.ball&&!dynamic.has(name)&&data.styles[name]?.fill==='glass')
  (data.balls??={})[name]=o.ball
 const only=data.views.length===1&&data.views[0].names.length===1&&data.views[0].names[0]
 const order=currentDepth&&!design.priorMixed&&!spec.splitMesh&&
  data.views.every(v=>v.names.every(n=>!state[n].lines.length&&!state[n].dots.length&&!state[n].caption))&&require('./model-solid-order.cjs')
 if(order)order.prepare(data,spec.objects,dynamic)
 if(!data.solid&&only&&!dynamic.has(only)&&data.styles[only].fill==='shaded'&&spec.objects[only]?.extrusion)
  data.profile=spec.objects[only].extrusion
 const optics=data.profile?require('./model-profile-optics.cjs'):Object.values(data.styles).some(s=>s.fill==='glass'||s.fill==='shaded')?require('./model-optics.cjs'):null
 const finish=Object.values(data.styles).some(s=>s.finish)&&require('./model-finish.cjs')
 if(finish)finish.prepare(data)
 const ordinary=optics?optics(base):base
 const orderedSurface=data.solid?order.project(ordinary):ordinary
 const fixed=currentDepth&&!design.priorMixed&&!design.cameraLight&&Object.values(data.styles).some(s=>s.fill==='shaded')&&require('./model-fixed-light.cjs')
 if(fixed)data.lightView=angle(0)
 const lit=fixed?fixed(orderedSurface):orderedSurface
 const raw=finish?finish.project(lit):lit
 const mixed=!spec.splitMesh&&currentDepth&&!priorDepth&&!design.priorPlacement&&!design.priorFacetVisibility&&!design.priorMixed&&
  !data.stages.length&&data.views.some(v=>{
   if(v.flat)return false
   const kinds=v.names.filter(n=>state[n].faces.length).map(n=>data.styles[n].fill)
   return kinds.includes('glass')&&kinds.includes('shaded')&&kinds.every(k=>['solid','glass','wire','shaded'].includes(k))
  })&&require('./model-mixed.cjs')
 const planes=!spec.splitMesh&&currentDepth&&data.views.some(v=>!v.flat&&v.names.filter(n=>state[n].faces.length===1).length>1)
 const split=mixed||spec.splitMesh||planes||currentDepth&&data.views.some(v=>!v.flat&&v.names.some(n=>state[n].faces.length)&&
  v.names.some(n=>state[n].lines.length||state[n].dots.length||dynamic.has(n)))
 if(split)for(const [name,o] of Object.entries(spec.objects))if(o.parent&&spec.objects[o.parent]?.expression)
  (data.hosts??={})[name]=o.parent
 // The depth wrapper projects one view at a time. Its sole view has index
 // zero even when its pinned glyph belongs to a later panel in the scene.
 if(split&&pinned&&!design.priorPanelOffsets&&!design.priorPlacement)
  for(const name of data.pinned)data.offsets['0-'+name]=[0,0]
 const prior=split&&(priorDepth||!currentDepth)&&require('./prior-model-depth.cjs')
 const wrap=split&&(prior.stage||require('./model-stage-depth.cjs')),visibility=split&&(prior.visibility||require('./model-visibility.cjs'))
 const queries=split&&require('./model-depth.cjs')
 const paint=planes&&require('./model-plane-paint.cjs')
 const priorMesh=design.priorFacetVisibility||design.priorPlacement||!currentDepth
 const mesh=spec.splitMesh&&(priorMesh?require('./model-mesh-paint-v1.cjs'):require('./model-mesh-paint.cjs'))
 const facets=mesh&&data.balls&&!priorMesh
 const sight=facets?splitVisibility(visibility):visibility
 const partition=mixed&&require('./model-mesh-paint.cjs')
 const geometry=mixed?mixed(wrap,raw,partition,visibility,queries,paint):split?wrap(mesh?mesh(raw,visibility,queries):raw,sight,queries,paint):raw
 const reading=spec.layers.some(l=>l.caption&&spec.objects[l.name]?.reading)
 const tracked=!design.priorPlacement&&(Object.keys(spec.labels).length>0||reading)&&require('./model-tracked.cjs')
 const stepped=tracked&&spec.discrete&&reading
 const layout=!tracked&&spec.layout&&require('./model-layout.cjs')
 const inset=spec.insets&&require('./model-inset.cjs')
 const painted=paintField?paintField(geometry):geometry
 const views=inset?inset(painted):painted
 const markers=Object.values(data.styles).some(s=>s.endpoints)&&require('./model-endpoints.cjs')
 const arranged=stepped?stepLayout(tracked,views):tracked?tracked(views):layout?arrange(views,layout):views
 const marked=markers?markers(arranged):arranged
 const pin=pinned&&require('./model-mark-project.cjs')
 const screen=pinned&&spec.layers.some(l=>l.caption?.screenOffset)
 const integers=pinned&&spec.layers.some(l=>l.caption?.integer)
 const outlined=pin?pin(marked):marked
 const shifted=screen?screenLabels(outlined):outlined
 const project=integers?integerLabels(shifted):shifted
 const meshDepth=optics||Object.values(data.styles).some(s=>s.fill==='hidden')?(legacy?require('./model-depth-v1.cjs'):require('./model-depth-v2.cjs')):null
 const sphereDepth=!previous&&!frontier&&data.balls?require('./model-sphere-depth.cjs'):null
 const uncached=sphereDepth?sphereDepth(meshDepth,data.balls):meshDepth
 // Never share projected paths between views or moving cameras. Interactive
 // SVG still serializes the camera-aware projector, not this compiler cache.
 const depth=uncached&&!camera&&!inset&&data.views.filter(v=>!v.flat).length===1&&
  !data.views.some(v=>v.flat&&v.names.some(n=>data.styles[n].fill==='hidden'))?
  (prepared.depth??=require('./model-depth-cache.cjs')(uncached)):uncached
 const fraction=driver?(driver.start-driver.lo)/(driver.hi-driver.lo):1
 // Invert smoothstep so the first gesture starts at the authored value.
 const initial=live&&!legacy&&spec.smooth&&fraction>0&&fraction<1 ? .5-Math.sin(Math.asin(1-2*fraction)/3) : fraction
 const u=spec.cycle?phase:1-Math.abs(1-2*phase)
 const shapes=(motion&&tracked?views:project)(data,state,angle(phase===undefined?0:u),phase===undefined?initial:u,depth)
 const seconds=driver?.seconds||6
 const reflection=fixed&&finish&&data.views.length===1&&require('./model-reflection.cjs')
 if(reflection&&camera&&!live){
  if(motion){
   const duration=spec.cycle?steps:2*steps
   reflection.apply(data,Array.from({length:duration},(_,i)=>angle(Math.min(i,2*steps-i)/steps)),seconds)
  }else if(u)reflection.apply(data,[angle(u)],seconds)
 }
 let body=markup(shapes),script=''
 const height=spec.equations?456:380
 if(spec.equations){
  const equation=require('./model-derivation.cjs').render(spec.equations,data,format,phase,seconds,design.palette[design.theme].ink)
  observations.derivation=equation.observation
  prepared.terms=equation.content
 }
 if(motion&&(driver||camera||data.stages.length||!(spec.equations?.length>1))){
  if(!driver&&!camera&&!data.stages.length)throw TypeError('Add a driver, camera path or stage to animate')
  if(simpleTrace&&!camera)data.revealTrack=true
  const keys=Array.from({length:steps+1},(_,i)=>{
   const u=i/steps
   return project(data,driver?states[i]:state,angle(u),u,depth)
  })
  if(tracked)for(const row of keys)for(const shape of row)delete shape.attrs['data-deferred']
  const signature=shapes=>JSON.stringify(shapes.map(({tag,attrs,text})=>[
   tag,attrs['data-object'],text,attrs.d?.match(/[MLZ]/g)?.join('')]))
  const first=signature(keys[0])
  if(!legacy&&(spec.discrete||split||depth||keys.some(row=>signature(row)!==first))){
   body=require('./model-frames.cjs')(keys,seconds,markup,!previous&&!frontier&&!!optics,spec.cycle)
  }else{
   // Historical trace lengths depended on the rounded reverse phase.
   const frames=legacy?Array.from({length:steps*2+1},(_,i)=>{
    const u=1-Math.abs(1-2*(i/(steps*2)))
    return project(data,driver?states[Math.min(i,steps*2-i)]:state,angle(u),u,depth)
   }):spec.cycle?keys:keys.concat(keys.slice(0,-1).reverse())
   if(spec.cycleSamples)require('./model-rotation.cjs')(frames,seconds)
   body=markup(frames[0],frames,seconds)
  }
 }else if(live&&spec.grid){
  const add=shapes=>require('./model-independent.cjs').targets(shapes,spec.grid.names)
  const rows=prepared.combinations.map(row=>add(project(data,row,angle(0),1,depth)))
  body=markup(add(shapes))
  script=require('./model-grid-controls.cjs').script(spec.grid,rows,markup)
 }else if(live&&dual){
  body=markup(dual.targets(shapes,spec.controls.names))
  script=dual.script(spec.controls,data,base,markup,currentDepth&&!priorDepth)
 }else if(live){
  if(!legacy)data.initialPhase=initial
  data.start=driver?Math.round(steps*initial):0
  const json=v=>JSON.stringify(v).replaceAll('<','\\u003c')
  // Quantize only portable playback coordinates, within 0.0001 SVG units.
  const digits=Math.max(0,Math.ceil(Math.log10(Math.max(...data.views.map(v=>v.scale))))+4)
  // Prepare plain playback data without a JSON replacer on every coordinate.
  // Never quantize the shared samples in place. Integers already round exactly.
  const precision=Math.min(100,digits)
  function quantize(v){
   if(typeof v==='number')return Number.isInteger(v)?v:+v.toFixed(precision)
   if(Array.isArray(v))return v.map(quantize)
   if(v&&typeof v==='object'){
    const copy=Object.create(null)
    for(const key of Object.keys(v))copy[key]=quantize(v[key])
    return copy
   }
   return v
  }
  const compact=value=>json(quantize(value))
  const changes=states.map(row=>Object.fromEntries(Object.entries(row).filter(([k,v])=>dynamic.has(k))))
  // Network values may change while the projected symbols remain fixed.
  // Reference unchanged strokes in the initial layer, before serializing frames.
  // The closing fan and its visible arc share their sampled vertices.
  const fans=[]
  for(const [name,value] of Object.entries(spec.objects)){
   if(!value.fanPath||!state[value.fanPath]||!dynamic.has(name)||!state[name])continue
   fans.push([name,value.fanPath])
   for(const row of changes){
    const l=row[name]
    if(l)row[name]={...l,faces:[[l.faces[0][0]]]}
   }
  }
  const reuse=[]
  for(const [name,value] of Object.entries(spec.objects)){
   if(!value.sites||!dynamic.has(name)||!state[name])continue
   const baseLayer=compact(state[name]),baseLines=state[name].lines.map(compact)
   for(const row of changes){
    const layer=row[name]
    if(compact(layer)===baseLayer){delete row[name];continue}
    const lines=layer.lines.map((line,i)=>baseLines[i]===compact(line)?i:line)
    if(lines.some(Number.isInteger)){
     if(!reuse.includes(name))reuse.push(name)
     row[name]={...layer,lines}
    }
   }
  }
  // Only share indexes when both passes see exactly the same polygonal
  // occluders. Analytic spheres, staged faces and explicit partitions use
  // their own visibility contracts. Check all poses, including the poster.
  const shared=split&&optics&&!priorMesh&&!priorDepth&&!mesh&&!data.balls&&!data.stages.length&&
   !Object.values(data.styles).some(s=>s.fill==='hidden'||s.fill==='shaded')&&
   data.views.some(v=>!v.flat&&v.names.some(n=>data.styles[n].fill==='glass'&&state[n].faces.length))&&
   data.views.every(v=>v.flat||v.names.every(n=>data.styles[n].fill==='glass'||!state[n].faces.length&&states.every(row=>!row[n].faces.length)))
  const painter=optics?"("+optics+")("+base+")":raw
  const surface=data.solid?'('+order.project+')('+(data.solid.planes.length?painter:'null')+')':painter
  const illuminated=fixed?'('+fixed+')('+surface+')':surface
  const source=finish?"("+finish.project+")("+illuminated+")":illuminated
  const ordered=mesh?'('+mesh+')('+source+','+visibility+','+queries+')':source
  const sightSource=facets?'('+splitVisibility+')('+visibility+')':visibility
  const projected=mixed?'('+mixed+')('+wrap+','+source+','+partition+','+visibility+','+queries+','+paint+')':shared?'('+require('./model-glass-stage.cjs')+')('+wrap+','+base+','+visibility+','+require('./model-shared-depth.cjs')+','+paint+')':split?'('+wrap+')('+ordered+','+sightSource+','+queries+','+paint+')':source
  const painted=paintField?'('+paintField+')('+projected+')':projected
  const views=inset?'('+inset+')('+painted+')':painted
  const tracker=tracked&&!pinned?String(tracked).replace('   if(data.pinned?.includes(id))continue\n',''):tracked
  const arranged=stepped?'('+stepLayout+')('+tracker+','+views+')':tracked?'('+tracker+')('+views+')':layout?'('+arrange+')('+views+','+layout+')':views
  const marked=markers?'('+markers+')('+arranged+')':arranged
  const outlined=pin?'('+pin+')('+marked+')':marked
  const shifted=screen?'('+screenLabels+')('+outlined+')':outlined
  const projector=integers?'('+integerLabels+')('+shifted+')':shifted
  // A rounded facet can move a vertex across a partition plane. Preserve
  // the exact mesh for both the initial orbit and subsequent driver poses.
  const spatial=(fixed||mixed||mesh)&&!priorMesh&&new Set(data.views.flatMap(v=>v.flat?[]:v.names))
  const geometryJSON=spatial?value=>packGeometry(value,json,compact,spatial):compact
  const pack=spec.cycleSamples&&data.views.every(v=>v.flat)&&!fans.length&&!reuse.length&&require('./model-rotation.cjs').pack(changes,Math.max(...data.views.map(v=>v.scale)))
  const args=[json(data),geometryJSON(state),geometryJSON(changes),json(angle(0)),projector,markup,shared?'null':sphereDepth?'('+sphereDepth+')('+meshDepth+','+json(data.balls)+')':meshDepth||"null"]
  if(reflection)args.push(reflection.endpoints)
  if(pack)args[2]=pack(args[2])
  if(fans.length)args[2]='((rows,links,initial)=>{for(const r of rows)for(const [id,path] of links)if(r[id])r[id].faces[0].push(...(r[path]||initial[path]).lines[0]);return rows})('+args[2]+','+json(fans)+','+compact(Object.fromEntries(fans.filter(([,id])=>!dynamic.has(id)).map(([,id])=>[id,state[id]])))+')'
  if(reuse.length)args[2]='((rows,original)=>{for(const r of rows)for(const k of '+json(reuse)+')if(r[k])r[k].lines=r[k].lines.map(l=>Number.isInteger(l)?original[k].lines[l]:l);return rows})('+args[2]+','+args[1]+')'
  const panels=data.views.filter(v=>v.flat).map(v=>v.cx)
  const guard=currentDepth&&!priorDepth&&data.handle&&panels.length?'('+restrictEdits+')('+json(panels)+','+data.width/data.views.length+');':''
  script='<style>svg:hover:not([data-drag]) [data-handle]{fill-opacity:.14}[data-handle]{transition:fill-opacity .12s}</style><script><![CDATA[;'+guard+'('+ (legacy?require('./model-live-v1.cjs'):frontier||!optics?require('./model-live-v2.cjs'):fixed?require('./model-live.cjs'):require('./model-live-v3.cjs')) +')('+args.join(',')+');]]></script>'
 }
 // Keep the shared palette in the header, ahead of the gradient definitions.
 if(finish&&motion)body=body.replace(/^<style id="dd-shade-palette">[^<]*<\/style>/,css=>{
  data.defs=css+data.defs
  return ''
 })
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+data.width+' '+height+'" tabindex="0" style="touch-action:none"><title>Mathematical model</title><defs>'+data.defs+'</defs><rect width="'+data.width+'" height="'+height+'" fill="'+data.bg+'"/>'+(prepared.plot||'')+'<g data-stage="" stroke-linejoin="round" stroke-linecap="round">'+body+'</g>'+(prepared.terms||'')+script+'</svg>'
}
