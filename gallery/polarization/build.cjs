'use strict'
const fs=require('node:fs')
const {renderMath}=require('../../engine/src/mathjax.js')
const out=__dirname+'/../../output/gallery/'
const names=['Formic acid dimer','Caffeine','Dimethylamino-nitrostilbene','Lithium and 12-crown-4']
function mount(card,data,encoded,index){
 const canvas=card.querySelector('canvas'),ctx=canvas.getContext('2d',{alpha:false})
 const W=canvas.width,H=canvas.height,size=W*H
 const frame=ctx.createImageData(W,H),pix=frame.data,depth=new Float32Array(size)
 const grid=W/4,rows=H/4,N=grid*rows
 const gain=new Float32Array(N),loss=new Float32Array(N),tmp=new Float32Array(N)
 const opacity=Float32Array.from({length:1024},(_,i)=>1-Math.exp(-i*3.1/256))
 const edgeX=Float32Array.from({length:W},(_,x)=>Math.min(1,x/61,(W-1-x)/61))
 // Two separable passes give projected samples a soft, finite footprint.
 function smooth(src,r){
  const W=grid,H=rows,size=N
  const width=2*r+1
  for(let y=0;y<size;y+=W){
    let sum=0
    for(let x=-r;x<W;x++){
      if(x+r<W)sum+=src[y+x+r]
      if(x>r)sum-=src[y+x-r-1]
      if(x>=0)tmp[y+x]=sum/width
    }
  }
  for(let x=0;x<W;x++){
    let sum=0
    for(let y=-r;y<H;y++){
      if(y+r<H)sum+=tmp[(y+r)*W+x]
      if(y>r)sum-=tmp[(y-r-1)*W+x]
      if(y>=0)src[y*W+x]=Math.max(0,sum/width)
    }
  }
 }
 const points=new Int16Array(Uint8Array.from(atob(encoded),c=>c.charCodeAt(0)).buffer)
 const palette={O:[237,86,75],H:[225,235,244],C:[97,135,156],N:[83,134,247],Li:[183,115,238]}
 const radii={O:.306,H:.208,C:.323,N:.316,Li:.42}
 const base=[0,76,59,39,65][index],roll=[0,-.20,-.26,-.32,.17][index]
 let yaw=[0,.18,.36,-.25,-.28][index],pitch=[0,-.48,.46,-.44,-.68][index],zoom=1,field=.86
 function draw(){
  depth.fill(-Infinity);gain.fill(0);loss.fill(0)
  const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),cr=Math.cos(roll),sr=Math.sin(roll)
  const a=cr*cy-sr*sp*sy,b=-sr*cp,c=cr*sy+sr*sp*cy
  const d=sr*cy+cr*sp*sy,e=cr*cp,f=sr*sy-cr*sp*cy
  const g=-cp*sy,h=sp,k=cp*cy
  const unit=base*zoom,D=base*17
  function project([x,y,z]){
    const Z=base*(g*x+h*y+k*z),scale=unit*D/(D-Z)
    return [W/2+(a*x+b*y+c*z)*scale,H/2+(d*x+e*y+f*z)*scale,Z,scale]
  }
  const atoms=data.xyz.map(project)
  // Closest surface along each pixel ray for round bonds and atom spheres.
  function body(A,B,r,color){
    const [x,y,z,scale]=A,dx=B[0]-x,dy=B[1]-y,dz=B[2]-z
    const l=dx*dx+dy*dy,R=r*Math.max(scale,B[3])
    const x0=Math.max(0,Math.floor(Math.min(x,B[0])-R)),x1=Math.min(W-1,Math.ceil(Math.max(x,B[0])+R))
    const y0=Math.max(0,Math.floor(Math.min(y,B[1])-R)),y1=Math.min(H-1,Math.ceil(Math.max(y,B[1])+R))
    for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){
      const t=l?Math.max(0,Math.min(1,((i-x)*dx+(j-y)*dy)/l)):0
      const radius=r*(scale+t*(B[3]-scale))
      const nx=(i-x-dx*t)/radius,ny=(j-y-dy*t)/radius,q=1-nx*nx-ny*ny
      if(q<0)continue
      const nz=Math.sqrt(q),Z=z+t*dz+base*r*nz,id=j*W+i
      if(depth[id]>=Z)continue
      depth[id]=Z
      const light=(.34+.78*Math.max(0,.71*nz-.39*nx-.58*ny))*(1+.31*Z/D)
      const shine=105*Math.max(0,.922*nz-.21*nx-.32*ny)**34+35*(1-nz)**3
      for(let m=0;m<3;m++)pix[4*id+m]=light*color[m]+shine
    }
  }
  for(const [i,j] of data.contacts){
    const A=atoms[i],B=atoms[j]
    for(let t=.16;t<.9;t+=.10){
      const p=A.map((v,m)=>v+t*(B[m]-v));body(p,p,.036,[132,222,193])
    }
  }
  for(const [i,j,n] of data.bonds){
    const A=atoms[i],B=atoms[j],dx=B[0]-A[0],dy=B[1]-A[1],l=Math.hypot(dx,dy)||1
    for(const sign of n===2?[-1,1]:[0]){
      const shift=sign*.099*(A[3]+B[3])/2/l
      const offset=p=>[p[0]-dy*shift,p[1]+dx*shift,p[2],p[3]]
      body(offset(A),offset(B),n===2?.055:.084,[164,188,199])
    }
  }
  atoms.forEach((p,i)=>body(p,p,radii[data.names[i]],palette[data.names[i]]))
  // The field points along screen X, so its body-frame components are the first camera row.
  if(field)for(let i=0;i<points.length;i+=6){
    const x=points[i],y=points[i+1],z=points[i+2]
    const Z=base*(g*x+h*y+k*z)/3200,scale=unit*D/(D-Z)/3200
    const X=Math.round(W/2+(a*x+b*y+c*z)*scale),Y=Math.round(H/2+(d*x+e*y+f*z)*scale)
    if(X<4||Y<4||X>=W-4||Y>=H-4)continue
    const value=field*(a*points[i+3]+b*points[i+4]+c*points[i+5])/32000
    const channel=value>0?gain:loss,amount=Math.abs(value)*zoom
    if(Z>depth[Y*W+X])channel[(Y>>2)*grid+(X>>2)]+=amount/16
  }
  if(field)for(const cloud of [gain,loss]){smooth(cloud,1);smooth(cloud,1)}
  for(let y=0;y<H;y++){
    const edgeY=Math.min(1,y/61,(H-1-y)/61)
    const row=(y-1.5)/4,j=Math.floor(row),v=row-j
    for(let x=0;x<W;x++){
      const i=y*W+x,p=i*4,solid=depth[i]!==-Infinity
      if(!solid)pix[p]=pix[p+1]=pix[p+2]=16
      pix[p+3]=255
      if(!field||x<2||x>=W-2||y<2||y>=H-2)continue
      const col=(x-1.5)/4,m=Math.floor(col),u=col-m,q=j*grid+m
      const tl=(1-u)*(1-v),tr=u*(1-v),bl=(1-u)*v,br=u*v
      const pos=tl*gain[q]+tr*gain[q+1]+bl*gain[q+grid]+br*gain[q+grid+1]
      const neg=tl*loss[q]+tr*loss[q+1]+bl*loss[q+grid]+br*loss[q+grid+1]
      const sum=pos+neg
      if(sum<.002)continue
      const t=pos/sum,alpha=Math.min(edgeX[x],edgeY)*(solid ? .26 : .87)*opacity[Math.min(1023,Math.round(sum*256))]
      pix[p]+=(239-169*t-pix[p])*alpha
      pix[p+1]+=(153+45*t-pix[p+1])*alpha
      pix[p+2]+=(73+181*t-pix[p+2])*alpha
    }
  }
  ctx.putImageData(frame,0,0)
 }
 let pending=false
 function schedule(){if(!pending){pending=true;requestAnimationFrame(()=>{pending=false;draw()})}}
 let start
 canvas.onpointerdown=e=>{start=[e.clientX,e.clientY,yaw,pitch];canvas.setPointerCapture(e.pointerId)}
 canvas.onpointermove=e=>{
   if(!canvas.hasPointerCapture(e.pointerId))return
   yaw=start[2]+(e.clientX-start[0])*5/canvas.clientWidth
   pitch=start[3]-(e.clientY-start[1])*5/canvas.clientWidth
   schedule()
 }
 canvas.onwheel=e=>{e.preventDefault();zoom=Math.max(.65,Math.min(4,zoom*Math.exp(-e.deltaY*.001)));schedule()}
 canvas.ondblclick=()=>{zoom=1;schedule()}
 const control=card.querySelector('.field')
 function set(v){
   field=Math.abs(v)<.015?0:Math.max(-1,Math.min(1,v))
   const u=field*76,w=Math.min(7,Math.abs(u)/3)
   control.querySelector('path').setAttribute('d',field?`M100 18h${u}m${-Math.sign(u)*w} ${-w*.45}L${100+u} 18l${-Math.sign(u)*w} ${w*.45}`:'')
   control.setAttribute('aria-valuenow',field.toFixed(3));schedule()
 }
 function slide(e){
   const b=control.getBoundingClientRect()
   set(((e.clientX-b.left)/b.width-.5)*200/76)
 }
 control.onpointerdown=e=>{control.setPointerCapture(e.pointerId);slide(e)}
 control.onpointermove=e=>{if(control.hasPointerCapture(e.pointerId))slide(e)}
 control.onkeydown=e=>{
   const v={Home:0,ArrowRight:field+.05,ArrowLeft:field-.05}[e.key]
   if(v!==undefined){e.preventDefault();set(v)}
 }
 set(field)
}
const m=renderMath('\\vec E')
const glyph=m.svg.slice(m.svg.indexOf('>')+1,-6)
const cards=names.map((name,j)=>{
 const i=j+1,data=fs.readFileSync(out+'fields/'+i+'.json','utf8'),cloud=fs.readFileSync(out+'fields/'+i+'.bin').toString('base64')
 return `<section aria-label="${name}"><span>${i}</span><canvas width="840" height="620" aria-label="${name}"></canvas>
 <svg class="field" viewBox="0 0 200 39" role="slider" aria-label="Electric field" aria-valuemin="-1" aria-valuemax="1" tabindex="0">
 <path stroke="#74cbb5" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="100" cy="18" r="2.5" fill="#74cbb5"/></svg>
 <svg class="symbol" viewBox="0 0 30 30" color="#74cbb5"><g transform="translate(6 24) scale(.019)">${glyph}</g></svg>
 <script>(${mount})(document.currentScript.parentElement,${data},"${cloud}",${i})</script></section>`
})
fs.writeFileSync(out+'Polarization.html',`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>Molecular polarization</title>
<style>body{margin:0;background:#050505}main{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:2px;max-width:1080px;margin:auto}section{position:relative;background:#101010}span{font:14px Georgia;color:#999;position:absolute;left:12px;top:10px;pointer-events:none}canvas{display:block;width:100%;cursor:grab;touch-action:none}canvas:active{cursor:grabbing}.field{width:48%;display:block;margin:auto;touch-action:none;cursor:ew-resize}.symbol{position:absolute;width:6%;bottom:.6%;left:47%;transform:translateY(-85%);pointer-events:none}@media(max-width:620px){main{grid-template-columns:1fr}}</style><main>${cards.join('')}</main>`)
