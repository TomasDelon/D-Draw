// Independent geometry studies for visual review. Only the labels use MathJax.
import {liteAdaptor,HTMLHandler,TeX,SVG,TeXFont} from '../../vendor/mathjax.mjs'
import {writeFileSync} from 'node:fs'
const adaptor=liteAdaptor()
const doc=new HTMLHandler(adaptor).create('',{InputJax:new TeX(),OutputJax:new SVG({font:new TeXFont(),fontCache:'none'})})
function label(tex,x,y,color){
 const node=adaptor.tags(doc.convert(tex,{display:false}),'svg')[0]
 const [l,t,w,h]=adaptor.getAttribute(node,'viewBox').split(/ +/).map(Number)
 return '<g color="'+color+'" transform="translate('+x+' '+y+') scale(.029) translate('+(-l-w/2)+' '+(-t-h/2)+')">'+adaptor.innerHTML(node)+'</g>'
}
const cards=[]
const mark=(id,tex,c='#edf5ff')=>`<g id="${id}" pointer-events="none">${label(tex,0,0,c)}</g>`
const dot=(id,color)=>`<g id="${id}" style="cursor:grab" tabindex="0" role="button" aria-label="${id}"><circle r="24" fill="transparent"/><circle class="hover" r="13" fill="none" stroke="${color}" stroke-width="1.5"/><circle r="6.8" fill="${color}" stroke="#101113" stroke-width="2"/></g>`
function runtime(make,spatial){
 const root=document.currentScript.ownerSVGElement
 const el=id=>root.getElementById(id)
 const attr=(id,k,v)=>el(id).setAttribute(k,v)
 const d=(id,path)=>attr(id,'d',path)
 const place=(id,[x,y])=>attr(id,'transform','translate('+x+' '+y+')')
 const {PI,abs,sqrt,sin,cos,hypot,min,max,atan2,round,exp}=Math,tau=2*PI
 const clamp=(v,l=0,h=1)=>max(l,min(h,v))
 const fmt=v=>Math.round(v*100)/100
 const xy=([x,y])=>fmt(x)+','+fmt(y)
 const line=points=>'M'+points.map(xy).join('L')
 const nodes=(id,tag,n,attrs={})=>Array.from({length:n},()=>{
  const node=document.createElementNS(root.namespaceURI,tag)
  for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v)
  el(id).append(node);return node
 })
 const view={yaw:0,pitch:0},zoom={x:0,y:0,k:1}
 function project([x,y,z]){
  const u=x*cos(view.yaw)-y*sin(view.yaw),v=x*sin(view.yaw)+y*cos(view.yaw)
  return [u,v*sin(view.pitch)-z*cos(view.pitch),v*cos(view.pitch)+z*sin(view.pitch)]
 }
 const scene=make({root,el,attr,d,place,PI,abs,sqrt,sin,cos,hypot,min,max,atan2,round,exp,tau,clamp,fmt,xy,line,nodes,view,project})
 let paused=matchMedia('(prefers-reduced-motion: reduce)').matches,time=0,previous=performance.now(),drag
 const draw=()=>scene.draw(time)
 const tick=now=>{
  if(!paused){time+=clamp((now-previous)/1000,0,.06);draw()}
  previous=now
  if(root.isConnected)requestAnimationFrame(tick)
 }
 function fit(){root.setAttribute('viewBox',[zoom.x,zoom.y,720/zoom.k,540/zoom.k].join(' '))}
 const point=e=>new DOMPoint(e.clientX,e.clientY).matrixTransform(root.getScreenCTM().inverse())
 root.addEventListener('wheel',e=>{
  e.preventDefault()
  const p=point(e),k=clamp(zoom.k*exp(-e.deltaY*.0015),.65,4)
  zoom.x=p.x-(p.x-zoom.x)*zoom.k/k;zoom.y=p.y-(p.y-zoom.y)*zoom.k/k
  zoom.k=k;fit()
 },{passive:false})
 root.ondblclick=()=>{Object.assign(zoom,{x:0,y:0,k:1});fit()}
 root.onpointerdown=e=>{
  if(e.button||!e.isPrimary)return
  const p=point(e),id=e.target.closest('[tabindex]')?.id
  const anchor=scene.points?.[id]
  drag={id,p,anchor,angle:{...view},moved:false,pan:e.shiftKey,client:[e.clientX,e.clientY],x:zoom.x,y:zoom.y}
  root.setPointerCapture(e.pointerId)
 }
 root.onpointermove=e=>{
  if(!drag||!e.isPrimary)return
  const p=point(e),dx=p.x-drag.p.x,dy=p.y-drag.p.y
  if(hypot(e.clientX-drag.client[0],e.clientY-drag.client[1])<2&&!drag.moved)return
  drag.moved=true
  if(drag.pan){const scale=1/root.getScreenCTM().a;zoom.x=drag.x+(drag.client[0]-e.clientX)*scale;zoom.y=drag.y+(drag.client[1]-e.clientY)*scale;fit();return}
  if(drag.anchor)scene.move(drag.id,drag.anchor[0]+dx,drag.anchor[1]+dy)
  else if(spatial){view.yaw=drag.angle.yaw-dx*.009;view.pitch=clamp(drag.angle.pitch+dy*.008,-1.55,1.55)}
  draw()
 }
 root.onpointerup=e=>{
  if(drag&&!drag.moved&&scene.animated&&!drag.pan)paused=!paused
  drag=null
 }
 root.onlostpointercapture=()=>drag=null
 root.onkeydown=e=>{
  const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key]
  const id=e.target.id,p=scene.points?.[id]
  if(e.key===' '){e.preventDefault();paused=!paused}
  if(delta){e.preventDefault();if(p)scene.move(id,p[0]+delta[0]*8,p[1]+delta[1]*8)
   else if(spatial){view.yaw-=delta[0]*.1;view.pitch=clamp(view.pitch+delta[1]*.1,-1.55,1.55)}
   draw()}
 }
 draw()
 if(scene.animated)requestAnimationFrame(tick)
}
function study(id,title,description,body,make,spatial=false){
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 540" role="img" aria-labelledby="name desc" tabindex="0" style="touch-action:none;cursor:${spatial?'grab':'default'}">
<title id="name">${title}</title><desc id="desc">${description}</desc>
<style>.hover{opacity:0}g:hover>.hover,g:focus-visible>.hover{opacity:.55}</style>
<rect width="720" height="540" fill="transparent"/>
${body}
<script><![CDATA[;(${runtime})(${make},${spatial})]]></script>
</svg>`
 writeFileSync(new URL('04-'+id+'.svg',import.meta.url),svg)
 cards.push(`<section><iframe sandbox="allow-scripts" title="${title}" src="data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}"></iframe><pre hidden>${svg.replaceAll('&','&amp;').replaceAll('<','&lt;')}</pre><button aria-label="Ver código SVG" aria-pressed="false">&lt;/&gt;</button></section>`)
}
study('lorenz','Atractor de Lorenz','Dos trayectorias parten de condiciones iniciales casi iguales. Gira la cámara y pulsa para pausar.',`
<g id="paths" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
<g id="centers" fill="#eff5f9"><circle id="plus" r="3.8"/><circle id="minus" r="3.8"/>${mark('pos','C_+')}${mark('neg','C_-')}</g>
<g id="trails" fill="none" stroke-linecap="round"><path id="ta" stroke="#61ecd6" stroke-width="3"/><path id="tb" stroke="#ffb468" stroke-width="3"/><circle id="a" r="6" fill="#9ffff1"/><circle id="b" r="6" fill="#ffca82"/></g>`,function({el,attr,d,place,sqrt,min,max,clamp,line,nodes,view,project}){
 view.yaw=-.63;view.pitch=.13
 const field=([x,y,z])=>[10*(y-x),x*(28-z)-y,x*y-8*z/3]
 const add=(p,v,t)=>p.map((x,i)=>x+t*v[i])
 const dt=.005
 function solve(p){
  const out=[]
  for(let j=0;j<=16000;j++){
   if(j%2===0)out.push(p)
   const k=field(p),l=field(add(p,k,dt/2)),m=field(add(p,l,dt/2)),n=field(add(p,m,dt))
   p=p.map((v,i)=>v+dt*(k[i]+2*l[i]+2*m[i]+n[i])/6)
  }
  return out
 }
 const a=solve([1,1,1]),b=solve([1.001,1,1])
 const paths=nodes('paths','path',300,{'stroke-width':1.32})
 let cache='',A,B
 const screen=([x,y,z])=>{const [u,v,w]=project([x,y,z-25]);return [360+9.4*u,270+9.4*v,w]}
 function paint(){
  A=a.map(screen);B=b.map(screen)
  const chunks=paths.map((_,i)=>{
   const j=500+i*25,pts=A.slice(j,j+26)
   return {pts,z:pts[12][2],h:a[j+12][2]}
  }).sort((u,v)=>u.z-v.z)
  chunks.forEach(({pts,z,h},i)=>{
   paths[i].setAttribute('d',line(pts))
   paths[i].setAttribute('stroke','hsl('+(185+clamp((h-6)/40)*62)+',78%,70%)')
   paths[i].setAttribute('opacity',clamp(.43+z*.014,.17,.8))
  })
  for(const s of [-1,1]){
   const [x,y]=screen([s*sqrt(72),s*sqrt(72),27])
   place(s>0?'plus':'minus',[x,y]);place(s>0?'pos':'neg',[x,y-22])
  }
 }
 return {animated:true,draw(t){
  const key=view.yaw+','+view.pitch
  if(key!==cache){paint();cache=key}
  const time=(27+t*.67)%50,i=Math.floor(time*100),f=time*100-i
  attr('trails','opacity',clamp(min(time,50-time)*2))
  for(const [points,id] of [[A,'a'],[B,'b']]){
   const p=points[i].map((x,k)=>x+f*(points[i+1][k]-x))
   d('t'+id,line([...points.slice(max(0,i-73),i+1),p]));place(id,p)
  }
 }}
},true)
study('caustic','Cáustica de un espejo circular','Arrastra la fuente S. Cada rayo se refleja una vez. La envolvente de los rayos reflejados aparece en dorado.',`
<circle cx="360" cy="270" r="230" fill="#0f1a24" stroke="#8da4ba" stroke-width="2.4"/>
<path id="incident" fill="none" stroke="#7899b8" stroke-opacity=".22" stroke-width="1.2"/>
<g id="rays" stroke="#74c9ff" stroke-width="1.35" opacity=".29"/>
<path id="envelope" fill="none" stroke="#ffbe72" stroke-width="3.2" stroke-linejoin="round"/>
<path id="chosen" fill="none" stroke="#9af2e3" stroke-width="2.3"/>
<circle id="bounce" r="4.6" fill="#9af2e3"/>${mark('M','M','#9af2e3')}
${dot('S','#ffca82')}${mark('source','S','#ffca82')}`,function({el,d,place,PI,cos,sin,hypot,tau,xy,line,nodes}){
 const points={S:[177,294]},R=230,rays=nodes('rays','line',144)
 const cross=([x,y],[a,b])=>x*b-y*a
 function ray(t){
  const [x,y]=points.S,u=cos(t),v=sin(t),p=[360+R*u,270+R*v],dp=[-R*v,R*u]
  const a=p[0]-x,b=p[1]-y,k=2*(a*u+b*v),dk=2*(-a*v+b*u)
  const r=[a-k*u,b-k*v],dr=[dp[0]-dk*u+k*v,dp[1]-dk*v-k*u]
  const L=R*k/(a*a+b*b),q=-cross(dp,r)/cross(dr,r)
  const at=s=>[p[0]+s*r[0],p[1]+s*r[1]]
  return {p,end:at(L),e:q>=0&&q<=L?at(q):null}
 }
 let old=''
 return {points,animated:true,move(id,x,y){
  const k=Math.max(1,hypot(x-360,y-270)/204)
  points.S=[360+(x-360)/k,270+(y-270)/k]
 },draw(time){
  const key=xy(points.S)
  if(key!==old){
   old=key
   place('S',points.S);place('source',[points.S[0],points.S[1]-25])
   let inc='',outline='',pen=false
   rays.forEach((l,i)=>{
    const {p,end}=ray(tau*i/rays.length)
    if(i%4===0)inc+=line([points.S,p])
    for(const [j,z] of [p,end].entries()){l.setAttribute('x'+(j+1),z[0]);l.setAttribute('y'+(j+1),z[1])}
   })
   for(let i=0;i<=1200;i++){
    const {e}=ray(tau*i/1200)
    if(e)outline+=(pen?'L':'M')+xy(e)
    pen=!!e
   }
   d('incident',inc);d('envelope',outline)
  }
  const theta=-.9+time*.26,{p,end}=ray(theta)
  d('chosen',line([points.S,p,end]));place('bounce',p)
  place('M',[360+257*cos(theta),270+257*sin(theta)])
 }}
})
study('disk','Triángulo hiperbólico','Arrastra A, B y C dentro del disco de Poincaré. Los lados son geodésicas y los arcos interiores muestran los ángulos.',`
<circle cx="360" cy="270" r="232" fill="#121922"/>
<path id="mesh" stroke="#6989ad" opacity=".29" stroke-width="1.25" fill="none"/>
<circle cx="360" cy="270" r="232" fill="none" stroke="#a3b8c8" stroke-width="2"/>
<path id="triangle" fill="#19987e" fill-opacity=".29" stroke="#67e0c2" stroke-width="3.3" stroke-linejoin="round"/>
${['alpha','beta','gamma'].map(id=>mark(id,'\\'+id,'#ffd08d')).join('')}
<path id="angles"  stroke="#ffc37b" fill="none" stroke-width="2.6"/>
${['A','B','C'].map(id=>dot(id,'#e1fff6')+mark('label'+id,id)).join('')}`,function({el,d,place,sqrt,cos,sin,PI,tau,hypot,abs,min,max,atan2,xy}){
 const R=232,O=[360,270],points={A:[242,350],B:[486,335],C:[346,133]}
 // Arc of a circle perpendicular to the unit circle, or a diameter.
 function edge(a,b){
  const [x,y]=a.map((v,i)=>(v-O[i])/R),[u,v]=b.map((v,i)=>(v-O[i])/R)
  const det=x*v-y*u
  if(abs(det)<1e-8)return {path:'L'+xy(b),t:atan2(v-y,u-x)}
  const m=(1+x*x+y*y)/2,n=(1+u*u+v*v)/2
  const cx=(m*v-n*y)/det,cy=(x*n-u*m)/det
  const r=R*hypot(cx-x,cy-y),theta=atan2(y-cy,x-cx)
  const sweep=(x-cx)*(v-cy)-(y-cy)*(u-cx)>0
  return {path:'A'+r+' '+r+' 0 0 '+(+sweep)+' '+xy(b),t:theta+(sweep?1:-1)*PI/2}
 }
 let grid='M128 270H592'
 function subdivide(p,q,r,s,side,level){
  const pt=(a,b)=>[360+R*(a*a-b*b)/(a*a+b*b),270+side*2*R*a*b/(a*a+b*b)]
  const a=pt(p,q),b=pt(r,s),c=pt(p+r,q+s)
  if(level>6||hypot(a[0]-b[0],a[1]-b[1])<17)return
  grid+='M'+xy(a)+edge(a,c).path+edge(c,b).path
  subdivide(p,q,p+r,q+s,side,level+1);subdivide(p+r,q+s,r,s,side,level+1)
 }
 for(const s of [-1,1])subdivide(0,1,1,0,s,0)
 d('mesh',grid)
 return {points,move(id,x,y){
  const k=max(1,hypot(x-360,y-270)/196),p=[360+(x-360)/k,270+(y-270)/k]
  if(Object.keys(points).every(k=>id===k||hypot(points[k][0]-p[0],points[k][1]-p[1])>42))points[id]=p
 },draw(){
  let shape='M'+xy(points.A),angles=''
  const keys=['A','B','C']
  keys.forEach((id,i)=>{
   const p=points[id],a=edge(p,points[keys[(i+1)%3]]),b=edge(p,points[keys[(i+2)%3]])
   const delta=atan2(sin(b.t-a.t),cos(b.t-a.t))
   const at=(theta,r)=>[p[0]+r*cos(theta),p[1]+r*sin(theta)]
   shape+=a.path
   // Mark the angle between the two Euclidean tangents, using conformality.
   angles+='M'+xy(at(a.t,35))+'A35 35 0 0 '+Number(delta>0)+' '+xy(at(b.t,35))
   const key=['alpha','beta','gamma'][i]
   place(key,at(a.t+delta/2,57))
   el(key).setAttribute('opacity',max(0,min(1,(abs(delta)-.19)*7)))
   place(id,p)
   const theta=[2.5,.4,-1.7][i]
   place('label'+id,at(theta,25))
  })
  d('triangle',shape+'Z');d('angles',angles)
 }}
})
study('membrane','Modo de vibración de una membrana','La circunferencia interior y los dos diámetros en dorado permanecen inmóviles. Gira la membrana y pulsa para pausar.',`
<g id="faces" stroke-linejoin="round"/>
`,function({el,view,project,PI,cos,sin,hypot,tau,abs,max,min,xy,line,nodes,clamp}){
 view.yaw=-.48;view.pitch=.49
 // J₂ radial eigenfunction of the fixed circular membrane.
 function J(x){
  let a=x*x/8,s=a
  for(let k=1;k<=32;k++){a*=-x*x/(4*k*(k+2));s+=a}
  return s
 }
 function zero(lo,hi){
  for(let i=0;i<50;i++){
   const mid=(lo+hi)/2
   if(J(lo)*J(mid)<=0)hi=mid;else lo=mid
  }
  return (lo+hi)/2
 }
 const root=zero(8,9),ring=zero(5,6)/root,N=80,n=26,joint=15
 const pts=[],faces=[]
 for(let j=0;j<=n;j++){
  const r=j<=joint?ring*j/joint:ring+(1-ring)*(j-joint)/(n-joint)
  const h=j===joint||j===n?0:J(root*r)
  for(let i=0;i<N;i++){
   const a=tau*i/N
   pts.push([277*r*cos(a),277*r*sin(a),248*h*sin(2*a)])
  }
 }
 for(let j=0;j<n;j++)for(let i=0;i<N;i++){
  const p=j*N+i,q=j*N+(i+1)%N
  faces.push({ids:[p,q,q+N,p+N],i,j})
 }
 // Paint each lattice edge immediately after its supporting facet.
 const patches=[],wires=[]
 const layer=el('faces')
 for(const face of faces){
  const node=nodes('faces','path',1,{'stroke-width':'.85'})[0]
  patches.push(node)
  if((face.j+1)%3===0||face.j===n-1)wires.push(nodes('faces','path',1,{'stroke-linecap':'round','stroke-width':'1',stroke:'#c3f5ff',opacity:'.48'})[0])
  if(face.i%4===0)wires.push(nodes('faces','path',1,{'stroke-linecap':'round','stroke-width':'1',stroke:'#c3f5ff',opacity:'.48'})[0])
 }
 let lastYaw,lastPitch
 let last=-1
 return {animated:true,draw(t){
  if(t-last<.032&&view.yaw===lastYaw&&view.pitch===lastPitch)return
  lastYaw=view.yaw;lastPitch=view.pitch
  last=t
  const amplitude=cos(t*1.83)
  const screen=pts.map(([x,y,z])=>{
   const [u,v,w]=project([x,y,z*amplitude])
   return [360+u,270+v,w]
  })
  for(const f of faces){
   const [a,b,c,h]=f.ids.map(i=>screen[i])
   f.depth=(a[2]+b[2]+c[2]+h[2])*.25
  }
  faces.sort((a,b)=>a.depth-b.depth)
  let used=0
  faces.forEach(({ids,i,j},k)=>{
   const [a,b,c,h]=ids.map(idx=>screen[idx])
   const [u,v,w]=c.map((x,i)=>x-a[i]),[x,y,z]=h.map((x,i)=>x-b[i])
   const nx=v*z-w*y,ny=w*x-u*z,nz=u*y-v*x
   const light=clamp(abs((-.38*nx-.64*ny+.66*nz)/hypot(nx,ny,nz)))
   const elevation=amplitude*(pts[ids[0]][2]+pts[ids[2]][2])/240
   const col='hsl('+Math.round(204-34*elevation)+',60%,'+Math.round(21+33*light+7*elevation)+'%)'
   const face=patches[k],path=line([a,b,c,h])+'Z'
   face.setAttribute('d',path)
   if(face.getAttribute('fill')!==col){face.setAttribute('fill',col);face.setAttribute('stroke',col)}
   const edge=(p,q,accent)=>{
    const l=wires[used++]
    l.setAttribute('d','M'+xy(p)+'L'+xy(q))
    if(l._bright!==accent){
     l._bright=accent
     l.setAttribute('stroke',accent?'#ffcd87':'#c3f5ff')
     l.setAttribute('opacity',accent?'1':'.48')
     l.setAttribute('stroke-width',accent?'2.6':'1')
    }
    if(face.nextSibling!==l)layer.insertBefore(l,face.nextSibling)
   }
   if((j+1)%3===0||j===n-1)edge(h,c,j+1===joint||j===n-1)
   if(i%4===0)edge(a,h,i%20===0)
  })
 }}
},true)
writeFileSync(new URL('04-math.html',import.meta.url),`<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Matemáticas</title><style>
body{margin:0}main{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;max-width:1280px;margin:auto}
section{position:relative;background:#101113;border-radius:var(--radius,10px);aspect-ratio:720/540;overflow:hidden}
iframe{color-scheme:light;background:#101113}iframe,pre{position:absolute;inset:0;border:0;width:100%;height:100%;box-sizing:border-box;margin:0}
pre{overflow:auto;padding:32px 16px 16px;color:#d0e3ed;font:12px/1.6 monospace}
button{position:absolute;top:3px;right:5px;color:#adbec7;background:#101113;border:0;border-radius:5px;cursor:pointer;padding:7px;opacity:0}
section:hover button,button:focus-visible,button[aria-pressed=true]{opacity:1}
@media(hover:none){button{opacity:1}}@media(max-width:600px){main{grid-template-columns:minmax(0,1fr)}}
</style><main>${cards.join('')}</main><script>
for(const b of document.querySelectorAll('button'))b.onclick=()=>{
 const [frame,pre]=b.parentElement.children
 frame.hidden=!frame.hidden
 pre.hidden=!frame.hidden
 b.setAttribute('aria-pressed',String(frame.hidden))
}
</script></html>`)
