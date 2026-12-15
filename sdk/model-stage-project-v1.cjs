// Frozen for byte-exact historical revision recovery.
module.exports=function project(data,state,camera,phase,depth){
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
