'use strict'
const fs=require('node:fs')
const {renderMath}=require('../../engine/src/mathjax.js')
const out=__dirname+'/../../output/gallery/'
const names=['Formic acid dimer','Caffeine','Dimethylamino-nitrostilbene','Lithium and 12-crown-4']
function mount(card,data,grids,index){
 const surface=new URLSearchParams(location.search).get('cloud')==='surface'
 const encoded=surface?grids.surface:grids.mist
 const canvas=card.querySelector('canvas'),ctx=canvas.getContext('2d',{alpha:false})
 const W=canvas.width,H=canvas.height,size=W*H
 const frame=ctx.createImageData(W,H),pix=frame.data,depth=new Float32Array(size)
 // One lattice for all field directions. Expand the sparse runs once.
 const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))
 const [nx,ny,nz,perAngstrom]=bytes,plane=nx*ny,count=plane*nz
 const raw=new DataView(bytes.buffer),response=new Float32Array(count*3)
 const level=.000052,active=[],cells=[],cellIds=new Int32Array(count),rho=new Float32Array(count)
 const corners=[0,1,nx,nx+1,plane,plane+1,plane+nx,plane+nx+1]
 for(let offset=4;offset<bytes.length;){
   const start=raw.getUint32(offset,true),end=start+raw.getUint32(offset+4,true)
   offset+=8
   for(let i=start;i<end;i++){
     active.push(i)
     for(let j=0;j<3;j++){
       const q=raw.getInt8(offset++)
       response[3*i+j]=q*Math.abs(q)*.004/(127*127)
     }
     if(surface&&Math.hypot(response[3*i],response[3*i+1],response[3*i+2])>=level)
       for(const delta of corners)cellIds[i-delta]=1
   }
 }
 for(let i=0;i<count;i++)if(cellIds[i])cells.push(i)
 const edges=[]
 for(const bit of [1,2,4])for(let i=0;i<8;i++)if(!(i&bit))edges.push(i,i+bit)
 const maskEdges=Array.from({length:256},(_,mask)=>{
   const list=[]
   for(let j=0;j<edges.length;j+=2){
     const u=edges[j],v=edges[j+1]
     if(((mask>>u)^(mask>>v))&1)list.push(u,v)
   }
   return list
 })
 const layers=(surface?[1,-1]:[]).map(()=>({depth:new Float32Array(size),shade:new Float32Array(size)}))
 let nearest,shade
 function blend(i,t,positive){
    const p=4*i,alpha=(depth[i]===-Infinity?1:.48)*Math.min(.94,t)
    pix[p]+=((positive?52:248)+36*t-pix[p])*alpha
    pix[p+1]+=((positive?179:137)+48*t-pix[p+1])*alpha
    pix[p+2]+=((positive?249:46)+42*t-pix[p+2])*alpha
 }
 // Each surface vertex holds projected position, camera depth and smooth lighting.
 const vertex=new Float32Array(4*cells.length)
 function triangle(A,B,C){
   const ax=vertex[A],ay=vertex[A+1],bx=vertex[B],by=vertex[B+1],cx=vertex[C],cy=vertex[C+1]
   const det=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy)
   if(Math.abs(det)<1e-8)return
   const lx=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),rx=Math.min(W-1,Math.floor(Math.max(ax,bx,cx)))
   const ly=Math.max(0,Math.ceil(Math.min(ay,by,cy))),ry=Math.min(H-1,Math.floor(Math.max(ay,by,cy)))
   for(let y=ly;y<=ry;y++)for(let x=lx;x<=rx;x++){
     const u=((by-cy)*(x-cx)+(cx-bx)*(y-cy))/det
     const v=((cy-ay)*(x-cx)+(ax-cx)*(y-cy))/det,w=1-u-v
     if(u< -1e-6||v< -1e-6||w< -1e-6)continue
     const id=y*W+x,z=u*vertex[A+2]+v*vertex[B+2]+w*vertex[C+2]
     if(z<=depth[id]||z<=nearest[id])continue
     nearest[id]=z
     shade[id]=u*vertex[A+3]+v*vertex[B+3]+w*vertex[C+3]
   }
 }
 function quad(i,j,k){
   const a=cellIds[i],b=cellIds[i-j],c=cellIds[i-j-k],d=cellIds[i-k]
   triangle(a,b,c);triangle(a,c,d)
 }
 const palette={O:[237,86,75],H:[225,235,244],C:[97,135,156],N:[83,134,247],Li:[183,115,238]}
 const radii={O:.306,H:.208,C:.323,N:.316,Li:.42}
 const base=[0,76,59,39,65][index],roll=[0,-.20,-.26,-.32,.17][index]
 let yaw=[0,.18,.36,-.25,-.28][index],pitch=[0,-.48,.46,-.44,-.68][index],zoom=1,field=.86
 // Reconstruct column densities with a continuous footprint in molecular units.
 // Separate signs until compositing to avoid cancelling overlapping lobes.
 function makeMist(){
   const w=W/4,h=H/4,n=w*h
   const positive=new Float32Array(n),negative=new Float32Array(n),temp=new Float32Array(n)
   const coords=new Float32Array(active.length*3)
   for(let j=0;j<active.length;j++){
     const i=active[j]
     coords[3*j]=(i%nx-(nx-1)/2)/perAngstrom
     coords[3*j+1]=(Math.floor(i/nx)%ny-(ny-1)/2)/perAngstrom
     coords[3*j+2]=(Math.floor(i/plane)-(nz-1)/2)/perAngstrom
   }
   function spread(src,r){
     const inv=1/(2*r+1)
     for(let row=0;row<n;row+=w){
       let sum=0
       for(let x=-r;x<w;x++){
         if(x+r<w)sum+=src[row+x+r]
         if(x>r)sum-=src[row+x-r-1]
         if(x>=0)temp[row+x]=sum*inv
       }
     }
     for(let x=0;x<w;x++){
       let sum=0
       for(let y=-r;y<h;y++){
         if(y+r<h)sum+=temp[(y+r)*w+x]
         if(y>r)sum-=temp[(y-r-1)*w+x]
         if(y>=0)src[y*w+x]=Math.max(0,sum*inv)
       }
     }
   }
   return function mist(a,b,c,d,e,f,g,hz,k,unit,D){
     positive.fill(0);negative.fill(0)
     for(let j=0;j<active.length;j++){
       const i=active[j]*3,x=coords[j*3],y=coords[j*3+1],z=coords[j*3+2]
       const Z=base*(g*x+hz*y+k*z),scale=unit*D/(D-Z)
       const px=(w-1)/2+(a*x+b*y+c*z)*scale/4,py=(h-1)/2+(d*x+e*y+f*z)*scale/4
       if(px<0||py<0||px>=w-1||py>=h-1)continue
       const density=field*(a*response[i]+b*response[i+1]+c*response[i+2])
       const dst=density>0?positive:negative
       const X=Math.floor(px),Y=Math.floor(py),u=px-X,v=py-Y,q=Y*w+X
       // Account for perspective and the volume represented by each lattice site.
       const mass=Math.sqrt(Math.abs(density))*scale*scale/(16*perAngstrom**3)
       const m=Z>depth[Math.round(py*4+1.5)*W+Math.round(px*4+1.5)]?mass:0
       dst[q]+=m*(1-u)*(1-v);dst[q+1]+=m*u*(1-v)
       dst[q+w]+=m*(1-u)*v;dst[q+w+1]+=m*u*v
     }
     const radius=Math.max(1,Math.round(unit*.115/4-.5))
     for(const layer of [positive,negative]){
       spread(layer,radius);spread(layer,radius);spread(layer,radius)
     }
     for(let y=2;y<H-2;y++){
       const row=(y-1.5)/4,j=Math.floor(row),v=row-j
       for(let x=2;x<W-2;x++){
         const col=(x-1.5)/4,m=Math.floor(col),u=col-m,q=j*w+m
         const tl=(1-u)*(1-v),tr=u*(1-v),bl=(1-u)*v,br=u*v
         const pos=tl*positive[q]+tr*positive[q+1]+bl*positive[q+w]+br*positive[q+w+1]
         const neg=tl*negative[q]+tr*negative[q+1]+bl*negative[q+w]+br*negative[q+w+1]
         const total=pos+neg
         if(total<.00002)continue
         const i=y*W+x,p=4*i,t=pos/total
         const opacity=(depth[i]===-Infinity ? .85 : .29)*(1-Math.exp(-total*68))
         pix[p]+=(223-166*t-pix[p])*opacity
         pix[p+1]+=(146+36*t-pix[p+1])*opacity
         pix[p+2]+=(74+163*t-pix[p+2])*opacity
       }
     }
   }
 }
 const mist=surface?null:makeMist()
 function draw(){
  depth.fill(-Infinity)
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
  for(let i=0;i<size;i++){
    const p=i*4
    if(depth[i]===-Infinity)pix[p]=pix[p+1]=pix[p+2]=16
    pix[p+3]=255
  }
  if(field&&mist)mist(a,b,c,d,e,f,g,h,k,unit,D)
  else if(field){
   for(const i of active)rho[i]=field*(a*response[3*i]+b*response[3*i+1]+c*response[3*i+2])
   const val=new Float32Array(8)
   // Surface nets. A signed level crossing gives one vertex in each incident cell.
   for(const sign of [1,-1]){
    const layer=layers[sign>0?0:1]
    nearest=layer.depth
    shade=layer.shade
    nearest.fill(-Infinity)
    let id=0
    for(const i of cells){
      let mask=0
      for(let j=0;j<8;j++){
        val[j]=sign*rho[i+corners[j]]-level
        if(val[j]>0)mask|=1<<j
      }
      if(!mask||mask===255)continue
      const list=maskEdges[mask]
      let X=0,Y=0,Z=0
      for(let j=0;j<list.length;j+=2){
        const m=list[j],n=list[j+1],t=val[m]/(val[m]-val[n])
        X+=(m&1)+((n-m)===1?t:0)
        Y+=((m>>1)&1)+((n-m)===2?t:0)
        Z+=(m>>2)+((n-m)===4?t:0)
      }
      const x=(i%nx-(nx-1)/2+2*X/list.length)/perAngstrom
      const y=(Math.floor(i/nx)%ny-(ny-1)/2+2*Y/list.length)/perAngstrom
      const z=(Math.floor(i/plane)-(nz-1)/2+2*Z/list.length)/perAngstrom
      const cameraZ=base*(g*x+h*y+k*z),scale=unit*D/(D-cameraZ)
      const dx=val[0]+val[2]+val[4]+val[6]-val[1]-val[3]-val[5]-val[7]
      const dy=val[0]+val[1]+val[4]+val[5]-val[2]-val[3]-val[6]-val[7]
      const dz=val[0]+val[1]+val[2]+val[3]-val[4]-val[5]-val[6]-val[7]
      const len=Math.sqrt(dx*dx+dy*dy+dz*dz)||1
      const normal=(g*dx+h*dy+k*dz)/len
      const diffuse=Math.max(0,.71*normal-(.39*(a*dx+b*dy+c*dz)+.58*(d*dx+e*dy+f*dz))/len)
      vertex[id]=W/2+(a*x+b*y+c*z)*scale
      vertex[id+1]=H/2+(d*x+e*y+f*z)*scale
      vertex[id+2]=cameraZ
      vertex[id+3]=.17+.42*diffuse+.47*(1-Math.abs(normal))**2
      cellIds[i]=id
      id+=4
      // Earlier cells in scan order already own the other three vertices.
      if((mask^(mask>>1))&1)quad(i,nx,plane)
      if((mask^(mask>>2))&1)quad(i,1,plane)
      if((mask^(mask>>4))&1)quad(i,1,nx)
    }
   }
   const [gain,loss]=layers
   for(let i=0;i<size;i++){
     const plus=gain.depth[i],minus=loss.depth[i]
     if(plus===-Infinity&&minus===-Infinity)continue
     if(plus>minus){
       if(minus!==-Infinity)blend(i,loss.shade[i],false)
       blend(i,gain.shade[i],true)
     }else{
       if(plus!==-Infinity)blend(i,gain.shade[i],true)
       blend(i,loss.shade[i],false)
     }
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
const fields=fs.existsSync(out+"fields/1.mist")?out+"fields/":__dirname+"/data/"
const cards=names.map((name,j)=>{
 const i=j+1,data=fs.readFileSync(fields+i+'.json','utf8'),read=ext=>fs.readFileSync(fields+i+ext).toString('base64')
 const cloud=JSON.stringify({mist:read('.mist'),surface:read('.grid')})
 return `<section aria-label="${name}"><span>${i}</span><canvas width="840" height="620" aria-label="${name}"></canvas>
 <svg class="field" viewBox="0 0 200 39" role="slider" aria-label="Electric field" aria-valuemin="-1" aria-valuemax="1" tabindex="0">
 <path stroke="#74cbb5" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="100" cy="18" r="2.5" fill="#74cbb5"/></svg>
 <svg class="symbol" viewBox="0 0 30 30" color="#74cbb5"><g transform="translate(6 24) scale(.019)">${glyph}</g></svg>
 <script>(${mount})(document.currentScript.parentElement,${data},${cloud},${i})</script></section>`
})
const template=`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>Molecular polarization</title>
<style>body{margin:0;background:#050505}main{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:2px;max-width:1080px;margin:auto}section{position:relative;background:#101010}span{font:14px Georgia;color:#999;position:absolute;left:12px;top:10px;pointer-events:none}canvas{display:block;width:100%;cursor:grab;touch-action:none}canvas:active{cursor:grabbing}.field{width:48%;display:block;margin:auto;touch-action:none;cursor:ew-resize}.symbol{position:absolute;width:6%;bottom:.6%;left:47%;transform:translateY(-85%);pointer-events:none}@media(max-width:620px){main{grid-template-columns:1fr}}</style><main></main>`
module.exports=cards.map((card,i)=>({
 title:names[i]+' polarization',
 source:template.replace('</main>',card+'</main><style>main{display:block;width:min(100vw,120vh)}span{display:none}body{display:grid;align-items:center;height:100vh;background:#101010}</style>')
}))
if(require.main===module)fs.writeFileSync(out+'Polarization.html',template.replace('</main>',cards.join('')+'</main>'))
