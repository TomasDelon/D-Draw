// Orbit projects cached geometry. Only draggable graph points need live expressions.
function projectCurrent({layers,center,scale,colors,motion,phase,tracks,hosts},{azimuth:a,elevation:b},visibility,depth){
 const c=Math.cos(a),s=Math.sin(a),C=Math.cos(b),S=Math.sin(b)
 const pos=([x,y,z])=>{
  x-=center[0];y-=center[1];z-=center[2]
  const u=c*x+s*y
  return [320+scale*(c*y-s*x),190+scale*(S*u-C*z),C*u+S*z]
 }
 const xy=p=>+p[0].toFixed(2)+' '+(+p[1].toFixed(2))
 const d=line=>'M'+line.map(xy).join('L')
 const faces=[],paths=[]
 const visible=visibility&&visibility(depth,layers.filter(l=>l.faces.length).map(l=>[l.name,l.faces]),null,p=>{
  const [x,y,z]=pos(p)
  return [x,y,z*scale]
 })
 function cue(name,p){
  if(!visible)return ''
  return ' data-object="'+name+'" '+(visible.hidden(p,hosts?.[name])?'data-depth="rear" opacity=".36"':'data-depth="front"')
 }
 layers.forEach(({lines,faces:mesh,dots,arrow,graph,name,colors:paint,frames,implicit},i)=>{
  const color=colors[i%colors.length]
  for(const [j,face] of mesh.entries()){
   const points=face.map(pos)
   const z=points.reduce((v,p)=>v+p[2],0)/points.length
   let shade=0
   if(implicit){
    const [[x,y,h],[u,v,k],[l,m,n]]=points
    const ax=u-x,ay=v-y,az=(k-h)*scale,bx=l-x,by=m-y,bz=(n-h)*scale
    const X=ay*bz-az*by,Y=az*bx-ax*bz,Z=ax*by-ay*bx
    const magnitude=Math.hypot(X,Y,Z)
    if(!magnitude)continue
    shade=1+Math.round(9*Math.abs(.36*X+.48*Y-.8*Z)/magnitude)
   }
   const back=points.reduce((v,[x,y],i)=>{const q=points[(i+1)%points.length];return v+x*q[1]-y*q[0]},0)<0
   faces.push({z,back,d:d(points)+'Z',color:paint?.[j]??color,opaque:!!paint,shade})
  }
  // A vector is one mark. Reveal its shaft and head together, including
  // any occluded stretches. Tracing the shaft alone leaves a floating tip.
  const fadeVector=arrow&&!tracks&&(motion||phase!==undefined)
  const amount=phase===undefined||tracks?1:Math.max(0,Math.min(1,phase/.7,(1-phase)/.15))
  if(fadeVector)paths.push('<g opacity="'+amount+'">'+(motion?'<animate attributeName="opacity" values="0;1;1;0" keyTimes="0;.7;.85;1" dur="6s" repeatCount="indefinite"/>':''))
  if(lines.length){
   const path=lines.filter(l=>l.length>1).map(l=>d(l.map(pos))).join('')
   if(motion&&frames){
    const keys=frames.concat(frames.slice(0,-1).reverse())
    const values=keys.map(lines=>lines.map(l=>d(l.map(pos))).join('')).join(';')
    paths.push('<path fill="none" stroke="'+color+'" stroke-width="1.6" d="'+path+'"><animate attributeName="d" values="'+values+'" dur="6s" repeatCount="indefinite"/></path>')
   }else{
    const reveal=motion&&!tracks&&!arrow
    const sample=arrow?' stroke-linecap="butt"':amount===1?'':' pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="'+(1-amount)+'"'
    const split=visible?.paths(lines,hosts?.[name])
    if(split?.rear){
     const fade=reveal?'<animate attributeName="stroke-opacity" values="0;.36;.36;0" keyTimes="0;.7;.85;1" dur="6s" repeatCount="indefinite"/>':''
     for(const run of split.runs)paths.push('<path data-object="'+name+'" data-depth="rear" fill="none" stroke="'+color+'" stroke-width="'+(lines.length>6?1.35:2.1)+'" stroke-opacity="'+.36*(arrow?1:amount)+'" stroke-dasharray="4 4" stroke-dashoffset="'+run.offset+'" d="'+run.d+'">'+fade+'</path>')
    }
    if(!split||split.front)paths.push('<path '+(visible?'data-object="'+name+'" data-depth="front" ':'')+'fill="none" stroke="'+color+'" stroke-width="'+(lines.length>6?1.35:2.1)+'" d="'+(split?split.front:path)+'"'+sample+(reveal?' pathLength="1" stroke-dasharray="1 1"><animate attributeName="stroke-dashoffset" values="1;0;0;1" keyTimes="0;.7;.85;1" dur="6s" repeatCount="indefinite"/></path>':'/>'))
   }
  }
  if(arrow)for(const line of lines){
   const [[x,y],[u,v]]=line.map(pos),length=Math.hypot(u-x,v-y)
   if(length>0){
    const h=Math.min(10,length*.3)
    const dx=(u-x)/length,dy=(v-y)/length
    paths.push('<path'+cue(name,line[1])+' fill="'+color+'" d="'+d([[u,v],[u-h*dx+.42*h*dy,v-h*dy-.42*h*dx],[u-h*dx-.42*h*dy,v-h*dy+.42*h*dx]])+'Z"/>')
   }
  }
  if(fadeVector)paths.push('</g>')
  for(const p of dots){
   const [x,y]=pos(p)
   if(graph)paths.push('<circle data-point="'+name+'" cx="'+x+'" cy="'+y+'" r="13" fill="transparent" style="cursor:grab"/>')
   paths.push('<circle'+cue(name,p)+' pointer-events="none" cx="'+x+'" cy="'+y+'" r="3.5" fill="'+color+'"/>')
  }
 })
 // Batch contiguous translucent facets of the same material.
 const groups=[]
 for(const f of faces.sort((p,q)=>p.z-q.z)){
  if(groups.at(-1)?.color!==f.color||groups.at(-1).shade!==f.shade||groups.at(-1).back!==f.back)
   groups.push({back:f.back,color:f.color,shade:f.shade,opaque:f.opaque,paths:[]})
  groups.at(-1).paths.push(f.d)
 }
 return groups.map(g=>'<path stroke="'+g.color+'" stroke-width=".55" stroke-opacity="'+(g.shade ? .04 : .46)+'"  fill="'+g.color+'" fill-opacity="'+(g.opaque?1:g.shade ? .08+g.shade*.044 : .17)+'"  d="'+g.paths.join('')+'"/>').join('')+paths.join('')
}
module.exports=function renderer({layers,objects,short},design,previous){
 const prior=previous==='targets'&&require('./prior-model-depth.cjs')
 if(prior)previous=false
 const split=!previous&&layers.some(l=>!l.flat)&&layers.some(l=>l.faces.length)&&layers.some(l=>l.lines.length||l.dots.length)
 const visibility=split&&(prior.visibility||require('./model-visibility.cjs')),depth=split&&require('./model-depth.cjs')
 const vectors=!previous&&layers.some(l=>l.arrow&&(!prior||l.lines.length>1))
 const project=previous===true?require('./model-view-project-v1.cjs'):(split||vectors)?(prior.view||projectCurrent):require('./model-view-project-v2.cjs')
 if(previous!==true)layers=layers.map(layer=>({...layer,lines:layer.lines.map(require('./model-curves.cjs')[prior||previous?'prior':'refine'])}))
 // Remove runtime-dependent low bits of sampled derivatives from the display
 // geometry before fitting the camera. Keep observations at full precision.
 if(short)layers=JSON.parse(JSON.stringify(layers,(_,v)=>typeof v==='number'&&Number.isFinite(v)?+v.toPrecision(9):v))
 const flat=layers.every(l=>l.flat),min=[Infinity,Infinity,Infinity],max=min.map(x=>-x)
 let count=0
 for(const layer of layers)for(const line of [...layer.faces,...(layer.frames?.flat()||layer.lines),layer.dots])for(const p of line){
  if(++count>100000||p.length!==3||!p.every(x=>Number.isFinite(x)&&Math.abs(x)<=1e10))throw RangeError('Invalid or oversized sampled geometry')
  p.forEach((v,i)=>{min[i]=Math.min(min[i],v);max[i]=Math.max(max[i],v)})
 }
 if(!count)throw RangeError('No samples in the selected box. Check bounds and resolution.')
 const center=min.map((v,i)=>(v+max[i])/2),half=max.map((v,i)=>v-center[i])
 let radius=0
 if(!flat)for(const layer of layers)for(const line of [...layer.faces,...(layer.frames?.flat()||layer.lines),layer.dots])for(const p of line)
  radius=Math.max(radius,Math.hypot(p[0]-center[0],p[1]-center[1],p[2]-center[2]))
 const scale=flat?Math.min(295/(half[0]||1e-10),165/(half[1]||1e-10)):170/(radius||1)
 const {bg,blue,gold,teal,purple}=require('./lab-api.cjs')(design.theme,design.palette[design.theme])
 const camera=flat?{azimuth:-Math.PI/2,elevation:Math.PI/2}:{azimuth:-.92,elevation:.42}
 const data={layers,center,scale,colors:[blue,gold,teal,purple]}
 if(split)for(const [name,o] of Object.entries(objects))if(o.parent&&objects[o.parent]?.expression)
  (data.hosts??={})[name]=o.parent
 const moving=layers.some(l=>l.lines.length)
 data.tracks=layers.some(l=>l.frames)
 function render(format,phase){
  const live=format==='interactive-svg',motion=format==='animated-svg'
  if(motion&&!moving)throw TypeError('Show a path to animate its trace')
  const current={...objects}
  const visible=layers.map(layer=>{
   if(!layer.frames||motion)return layer
   const keys=layer.frames,t=(1-Math.abs(2*(phase??.5)-1))*(keys.length-1)
   const j=Math.min(keys.length-2,Math.floor(t)),f=t-j
   const lines=keys[j].map((line,i)=>line.map((p,k)=>p.map((x,h)=>x*(1-f)+keys[j+1][i][k][h]*f)))
   current[layer.name]={...objects[layer.name],lines}
   return {...layer,lines}
  })
  const body=project({...data,layers:visible,motion,phase},camera,visibility||undefined,depth)
  let script=''
  if(live){
   const orbit=require('./field3.cjs').orbit
   const runtime=split?'((visibility,depth)=>((data,camera)=>('+project+')(data,camera,visibility,depth)))('+visibility+','+depth+')':project
   // Remove platform-dependent trig noise from live vertices only. Keep
   // control domains and numeric observations at their original precision.
   const digits=Math.min(100,Math.max(0,Math.ceil(Math.log10(scale))+6))
   const encode=design.priorPlacement?undefined:function(key,value){
    if(typeof value!=='number')return value
    if(Array.isArray(this))return +value.toFixed(digits)
    return key==='scale'?+value.toPrecision(13):value
   }
   const args=[runtime,JSON.stringify({...data,layers:visible.map(({frames,...layer})=>layer)},encode).replaceAll('<','\\u003c'),JSON.stringify(camera)]
   const pick=layers.some(l=>l.graph),local=layers.some(l=>l.relation)
   if(pick)args.unshift(orbit)
   if(pick)args.push(require('./lab-api.cjs'),require('./model-dependent.cjs'))
   if(pick&&local)args.push(require('./model-local.cjs'))
   const cues=pick?'<style>[data-point]{transition:fill-opacity .12s;fill:currentColor;fill-opacity:0;color:'+blue+'}svg:hover:not([data-moving]) [data-point]{fill-opacity:.13}</style>':''
   script=cues+'<script><![CDATA[;('+(pick?(local?require('./model-controls.cjs'):require('./model-controls-v1.cjs')):orbit)+')('+args.join(',')+');]]></script>'
  }
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 380"'+(live?' tabindex="0" style="touch-action:none"':'')+'><title>Mathematical model</title><rect width="640" height="380" fill="'+bg+'"/><g data-field="" stroke-linejoin="round" stroke-linecap="round">'+body+'</g>'+script+'</svg>'
  return {svg,id:'model',title:'Mathematical model',observations:{objects:current}}
 }
 return {seconds:6,moving,render,sample:t=>render('static-svg',t)}
}
