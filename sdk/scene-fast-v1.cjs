'use strict'
// Interactive acceleration only. Keep the SVG poster and the ordinary layer
// painter as the fallback. No animation samples or camera poses are baked in.
module.exports=function fast(spatial){
 return function(base,data,trig=Math){
  const evaluate=spatial(base,data,trig),targets=new Map()
  const root=document.currentScript.ownerSVGElement
  const layers=root.querySelectorAll('[data-layer]')
  const {width:w,height:h}=root.viewBox.baseVal
  let camera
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
   const {x,y,h:z,cols,u,v,style}=layer
   const [,,,range,hue,shift,sat,ambient,diffuse,bias,thin,bold,alpha,wire,accent]=style
   const [scale,x0,y0,z0,cx,cy]=data.camera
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
    const [lx,ly,lz]=style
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
     if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
     ctx.setTransform(W/w,0,0,H/h,0,0)
     ctx.lineJoin=getComputedStyle(g).strokeLinejoin
     ctx.lineCap=getComputedStyle(g).strokeLinecap
    }
    ctx.clearRect(0,0,w,h)
    const [yaw,pitch]=camera,c=trig.cos(yaw),s=trig.sin(yaw),p=trig.sin(pitch),q=trig.cos(pitch)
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
    if(!box.isConnected){g.after(box);g.style.display='none'}
   }
   function restore(){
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
