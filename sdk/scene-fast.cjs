'use strict'
// Interactive acceleration only. Keep the SVG poster and the ordinary layer
// painter as the fallback. No animation samples or camera poses are baked in.
module.exports=function fast(spatial){
 // Only the fixed painter is serialized. Layer data travels once, separately
 // from the newest requested pose. No source expressions execute in a worker.
 function painter(ctx,layer,basis,w,h){
   const {x,y,h:z,cols,u,v,style}=layer
   const [,,,range,hue,shift,sat,ambient,diffuse,bias,thin,bold,alpha,wire,accent]=style
   const [scale,x0,y0,z0,cx,cy]=basis
   const X=new Float64Array(x.length),Y=X.slice(),Z=X.slice()
   const faces=[]
   for(let i=0;i<x.length-cols;i++)if(i%cols!==cols-1)
    faces.push({i,k:i+cols+1,side:u[i%cols],bottom:v[Math.floor(i/cols)+1],depth:0})
   const colors=new Map()
   function edge(level,i,j){
    ctx.beginPath();ctx.moveTo(X[i],Y[i]);ctx.lineTo(X[j],Y[j])
    ctx.lineWidth=level===2?bold:thin
    ctx.strokeStyle=level===2?accent:wire
    ctx.globalAlpha=level===2?1:alpha
    ctx.stroke();ctx.globalAlpha=1
   }
   return function paint({gain,rotation,light,W,H,join,cap}){
    const [lx,ly,lz]=light
    const canvas=ctx.canvas
    if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
    ctx.setTransform(W/w,0,0,H/h,0,0)
    ctx.lineJoin=join;ctx.lineCap=cap
    ctx.clearRect(0,0,w,h)
    const [c,s,p,q]=rotation
    for(let i=0;i<x.length;i++){
     const a=x[i]-x0,b=y[i]-y0,d=z[i]*gain-z0,r=a*s+b*c
     X[i]=cx+scale*(a*c-b*s);Y[i]=cy+scale*(r*p-d*q);Z[i]=r*q+d*p
    }
    for(const f of faces){
     const {i,k}=f
     f.depth=(Z[i]+Z[i+1]+Z[k]+Z[k-1])/4
    }
    faces.sort((a,b)=>a.depth-b.depth||a.i-b.i)
    for(const {i,k,side,bottom} of faces){
     const a=X[k]-X[i],b=Y[k]-Y[i],d=Z[k]-Z[i],e=X[k-1]-X[i+1],f=Y[k-1]-Y[i+1],g=Z[k-1]-Z[i+1]
     const nx=b*g-d*f,ny=d*e-a*g,nz=a*f-b*e
     const light=Math.min(1,Math.abs(lx*nx+ly*ny+lz*nz)/(Math.hypot(nx,ny,nz)||1))
     const t=gain*(z[i]+z[k])/(2*range)
     const H=Math.round(hue+shift*t),L=Math.round(ambient+diffuse*light+bias*t)
     const key=H+','+L
     let color=colors.get(key)
     if(!color){
      color='hsl('+H+','+sat+'%,'+L+'%)'
      if(colors.size<4096)colors.set(key,color)
     }
     ctx.fillStyle=ctx.strokeStyle=color;ctx.lineWidth=.85
     ctx.beginPath();ctx.moveTo(X[i],Y[i]);ctx.lineTo(X[i+1],Y[i+1]);ctx.lineTo(X[k],Y[k]);ctx.lineTo(X[k-1],Y[k-1]);ctx.closePath()
     ctx.fill();ctx.stroke()
     if(side)edge(side,i,i+cols)
     if(bottom)edge(bottom,k-1,k)
    }
   }
 }
 function serve(make){
  let surface,paint
  self.onmessage=({data})=>{
   if(data.layer){
    surface=new OffscreenCanvas(1,1)
    paint=make(surface.getContext('2d'),data.layer,data.basis,data.w,data.h)
    self.postMessage(null)
   }else{
    paint(data)
    const image=surface.transferToImageBitmap()
    self.postMessage(image,[image])
   }
  }
 }
 return function(base,data,trig=Math){
  const evaluate=spatial(base,data,trig),targets=new Map()
  const root=document.currentScript.ownerSVGElement
  const layers=root.querySelectorAll('[data-layer]')
  const {width:w,height:h}=root.viewBox.baseVal
  let camera,capacity=navigator.hardwareConcurrency>=4?2:1
  function run(op,args){
   if(op==='camera')camera=args
   if(op!=='sampleAt')return evaluate(op,args)
   const [id,t,k]=args,{points,start,step}=data.paths[id],n=points.length-1
   const u=Math.max(0,Math.min(n,(t-start)/step)),i=Math.min(n-1,Math.floor(u))
   const a=points[i][k]
   return a+(u-i)*(points[i+1][k]-a)
  }
  function surface(id,layer){
   const g=layers[id]
   if(!window.SVGForeignObjectElement||!window.ResizeObserver||!g||!data.camera)return
   const box=document.createElementNS(root.namespaceURI,'foreignObject')
   const canvas=document.createElementNS('http://www.w3.org/1999/xhtml','canvas')
   const ctx=canvas.getContext('2d')
   if(!ctx)return
   box.setAttribute('width',w);box.setAttribute('height',h)
   box.style.pointerEvents='none'
   canvas.style.cssText='display:block;width:100%;height:100%'
   box.append(canvas)
   const paint=painter(ctx,layer,data.camera,w,h)
   // A slow frame must never queue a backlog or overwrite a newer camera.
   const workers=[],idle=[]
   let url,pending,serial=0,displayed=0,dimensions,angle,latest,started=0
   function release(){
    for(const worker of workers)worker.terminate()
    capacity+=workers.length
    workers.length=idle.length=0
    if(url)URL.revokeObjectURL(url)
    url=null;pending=null
   }
   function fail(){
    release()
    if(latest&&box.isConnected)paint(latest)
   }
   function dispatch(){
    if(!pending||!idle.length)return
    const worker=idle.pop()
    worker.sequence=++serial
    worker.postMessage(pending)
    pending=null
   }
   function start(){
    const worker=new Worker(url)
    workers.push(worker);capacity--
    worker.onerror=e=>{e.preventDefault();fail()}
    worker.onmessageerror=fail
    worker.onmessage=({data:image})=>{
     if(!workers.length){image?.close();return}
     if(image){
      if(worker.sequence>displayed){
       displayed=worker.sequence
       ctx.setTransform(1,0,0,1,0,0)
       ctx.globalCompositeOperation='copy'
       try{ctx.drawImage(image,0,0)}
       catch{ctx.globalCompositeOperation='source-over';image.close();fail();return}
       ctx.globalCompositeOperation='source-over'
      }
      image.close()
     }else if(++started===workers.length){
      URL.revokeObjectURL(url);url=null
     }
     idle.push(worker)
     dispatch()
    }
    worker.postMessage({layer,basis:data.camera,w,h})
   }
   if(capacity&&window.Worker&&window.OffscreenCanvas&&OffscreenCanvas.prototype.transferToImageBitmap){
    try{
     url=URL.createObjectURL(new Blob(['(',serve,')(',painter,')'],{type:'text/javascript'}))
     start()
     if(capacity&&layer.x.length>1600)start()
    }catch{release()}
   }
   let previous,dirty=true
   function resize(){
    dirty=true
    if(previous!==undefined&&box.isConnected)draw(previous)
   }
   const size=new ResizeObserver(resize),zoom=new MutationObserver(resize)
   size.observe(root)
   zoom.observe(root,{attributes:true,attributeFilter:['viewBox']})
   function draw(gain){
    previous=gain
    const [lx,ly,lz]=layer.style
    if(dirty){
     dirty=false
     const m=g.parentNode.getScreenCTM()
     const ratio=devicePixelRatio*Math.max(Math.hypot(m.a,m.b),Math.hypot(m.c,m.d))
     const W=Math.ceil(w*ratio),H=Math.ceil(h*ratio)
     if(!W||!H||W*H>8000000){
      restore()
      targets.set(id,null)
      const rows=evaluate.layer(id,gain)
      for(let i=0;i<rows.length;i++){
       const {z,...attrs}=rows[i]
       for(const key in attrs)g.children[i].setAttribute(key,attrs[key])
      }
      return
     }
     const style=getComputedStyle(g)
     dimensions={W,H,join:style.strokeLinejoin,cap:style.strokeLinecap}
    }
    const [yaw,pitch]=camera
    // Camera and size changes paint synchronously and invalidate older replies.
    const immediate=angle!==camera||dimensions!==latest?.dimensions
    angle=camera
    const rotation=[trig.cos(yaw),trig.sin(yaw),trig.sin(pitch),trig.cos(pitch)]
    latest={gain,rotation,light:[lx,ly,lz],dimensions,...dimensions}
    if(!started||!workers.length||immediate){
     displayed=++serial;pending=null
     paint(latest)
    }else{
     pending=latest;dispatch()
    }
    if(!box.isConnected){g.after(box);g.style.display='none'}
   }
   function restore(){
    release()
    size.disconnect();zoom.disconnect()
    box.remove();g.style.removeProperty('display')
   }
   return {draw,restore}
  }
  run.layer=(id,gain)=>{
   const l=data.layers[id]
   if(l.cols&&l.x.length>=256&&typeof l.gain==='object'){
    try{
     if(!targets.has(id))targets.set(id,surface(id,l))
     const target=targets.get(id)
     if(target){target.draw(gain);return []}
    }catch{targets.get(id)?.restore();targets.set(id,null)}
   }
   return evaluate.layer(id,gain)
  }
  return run
 }
}
