// The compiler samples each driver once. Every panel projects the same state.
function project(data,state,camera,phase,depth){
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
   const last=Math.floor(phase*(track.length-1))
   const points=track.map((p,i)=>pos(i<=last?p:state[name].dots[0]))
   shapes.push({tag:'path',attrs:{'data-trace':name,d:path(points),fill:'none',stroke:data.styles[name].color,'stroke-width':1.5}})
  }
  const hidden=names.filter(name=>data.styles[name].fill==='hidden')
  const visible=hidden.length&&depth(hidden.map(name=>[name,state[name].faces]),p=>{
   const x=p[0]-center[0],y=p[1]-center[1],z=p[2]-center[2],u=c*x+s*y
   return [view.cx+scale*(c*y-s*x),190+scale*(S*u-C*z),scale*(C*u+S*z)]
  })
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
    const d=layer.faces.map(face=>path(face.map(pos))+'Z').join('')
    const paint=['linear','radial','hatch'].includes(fill)?'url(#paint-'+name+')':color
    add('path',{d,fill:fill==='wire'?'none':paint,'fill-opacity':opacity,stroke:color,'stroke-width':width*.36,'stroke-opacity':.58,opacity:alpha*progress})
   }
   if(layer.lines.length){
    const d=layer.lines.map(line=>path(line.map(pos))).join('')
    const attrs={d,stroke:color,'stroke-width':width,opacity:alpha,fill:'none'}
    if(fill==='dash')attrs['stroke-dasharray']='6 5'
    if(data.stages.some(st=>st.name===name&&st.op==='reveal'))
     Object.assign(attrs,{pathLength:1,'stroke-dasharray':'1 1','stroke-dashoffset':round(1-progress)})
    add('path',attrs)
    if(layer.arrow)for(const line of layer.lines){
     const [[x,y],[u,v]]=line.map(pos)
     const length=Math.hypot(u-x,v-y)||1,dx=(u-x)/length,dy=(v-y)/length
     add('path',{d:path([[u,v],[round(u-9*dx+4*dy),round(v-9*dy-4*dx)],[round(u-9*dx-4*dy),round(v-9*dy+4*dx)]])+'Z',fill:color,opacity:progress===1?alpha:0})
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
   for(const line of [...l.faces,...l.lines,l.dots])for(const p of line)
    p.forEach((v,j)=>{if(!Number.isFinite(v))throw RangeError('Undefined view coordinate');min[j]=Math.min(min[j],v);max[j]=Math.max(max[j],v)})
  }
  if(!Number.isFinite(min[0]))throw RangeError('Empty view')
  const center=min.map((v,j)=>(v+max[j])/2),half=max.map((v,j)=>v-center[j])
  const scale=flat?Math.min((width/2-36)/(half[0]||1e-8),154/(half[1]||1e-8)):162/(Math.hypot(...half)||1)
  return {names,flat,center,scale,cx:width*(i+.5)}
 })
 return {views,styles,defs,width:width*views.length,bg:palette.bg,labels:spec.labels,stages:spec.stages,handle:spec.handle}
}
module.exports=function stage(spec,design,format,phase,current,frame,prepared,dynamic,legacy){
 const live=format==='interactive-svg',motion=format==='animated-svg'
 const {driver,camera}=spec
 const capture=state=>Object.fromEntries(state.layers.map(({name,lines,faces,dots,arrow,caption})=>[name,{lines,faces,dots,arrow,caption}]))
 const state=capture(current),steps=48,states=prepared.states||[]
 let weight=0
 if(driver&&!prepared.states)for(let i=0;i<=steps;i++){
  const sample=capture(frame(i/steps/2))
  for(const [name,l] of Object.entries(sample))if(dynamic.has(name)||!i)weight+=l.faces.length*4+l.dots.length+l.lines.reduce((a,b)=>a+b.length,0)
  if(weight>350000)throw RangeError('Driver sampling exceeds 350000 vertices')
  for(const name in sample)if(!dynamic.has(name))sample[name]=state[name]
  states.push(sample)
 }
 prepared.states=states
 const data=prepared.data??=prepare(spec,[capture(spec),...states],design)
 if(!data.tracks)data.tracks=Object.fromEntries(spec.traces.map(name=>[name,states.map(row=>{
  if(row[name].dots.length!==1)throw TypeError('Trace requires one point')
  return row[name].dots[0]
 })]))
 const angle=t=>camera?[(camera[0]+t*(camera[1]-camera[0]))*Math.PI/180,camera[2]*Math.PI/180]:[-.92,.42]
 const depth=Object.values(data.styles).some(s=>s.fill==='hidden')?(legacy?require('./model-depth-v1.cjs'):require('./model-depth.cjs')):null
 const fraction=driver?(driver.start-driver.lo)/(driver.hi-driver.lo):1
 // Invert smoothstep so the first gesture starts at the authored value.
 const initial=live&&!legacy&&spec.smooth&&fraction>0&&fraction<1 ? .5-Math.sin(Math.asin(1-2*fraction)/3) : fraction
 const shapes=project(data,state,angle(phase===undefined?0:1-Math.abs(1-2*phase)),phase===undefined?initial:1-Math.abs(1-2*phase),depth)
 const seconds=driver?.seconds||6
 let body=markup(shapes),script=''
 if(motion){
  if(!driver&&!camera&&!data.stages.length)throw TypeError('Add a driver, camera path or stage to animate')
  const keys=Array.from({length:steps+1},(_,i)=>{
   const u=i/steps
   return project(data,driver?states[i]:state,angle(u),u,depth)
  })
  const signature=shapes=>JSON.stringify(shapes.map(({tag,attrs,text})=>[
   tag,attrs['data-object'],text,attrs.d?.match(/[MLZ]/g)?.join('')]))
  const first=signature(keys[0])
  if(!legacy&&(depth||keys.some(row=>signature(row)!==first))){
   body=require('./model-frames.cjs')(keys,seconds,markup)
  }else{
   // Historical trace lengths depended on the rounded reverse phase.
   const frames=legacy?Array.from({length:steps*2+1},(_,i)=>{
    const u=1-Math.abs(1-2*(i/(steps*2)))
    return project(data,driver?states[Math.min(i,steps*2-i)]:state,angle(u),u,depth)
   }):keys.concat(keys.slice(0,-1).reverse())
   body=markup(frames[0],frames,seconds)
  }
 }else if(live){
  if(!legacy)data.initialPhase=initial
  data.start=driver?Math.round(steps*initial):0
  const json=v=>JSON.stringify(v).replaceAll('<','\\u003c')
  // Quantize only portable playback coordinates, within 0.0001 SVG units.
  const digits=Math.max(0,Math.ceil(Math.log10(Math.max(...data.views.map(v=>v.scale))))+4)
  const compact=value=>JSON.stringify(value,(_,v)=>typeof v==='number'?+v.toFixed(Math.min(100,digits)):v).replaceAll('<','\\u003c')
  const changes=states.map(row=>Object.fromEntries(Object.entries(row).filter(([k,v])=>dynamic.has(k))))
  const args=[json(data),compact(state),compact(changes),json(angle(0)),project,markup,depth||"null"]
  script='<style>svg:hover:not([data-drag]) [data-handle]{fill-opacity:.14}[data-handle]{transition:fill-opacity .12s}</style><script><![CDATA[;('+ (legacy?require('./model-live-v1.cjs'):require('./model-live.cjs')) +')('+args.join(',')+');]]></script>'
 }
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+data.width+' 380" tabindex="0" style="touch-action:none"><title>Mathematical model</title><defs>'+data.defs+'</defs><rect width="'+data.width+'" height="380" fill="'+data.bg+'"/><g data-stage="" stroke-linejoin="round" stroke-linecap="round">'+body+'</g>'+script+'</svg>'
}
