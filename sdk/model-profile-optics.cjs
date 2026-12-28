'use strict'
// For an isolated prismatic solid the camera-facing cap is always
// nearer than any wall under it. A single even-odd path keeps holes
// open at every angle without painting seams between coplanar facets.
module.exports=function optics(base){
 return function render(data,state,camera,phase,depth){
  const [a,b]=camera,c=Math.cos(a),s=Math.sin(a),C=Math.cos(b),S=Math.sin(b)
  const {center,scale,cx,names:[name]}=data.views[0]
  const {contours,depth:h}=data.profile
  const light=data.light||[-.36,-.48,.8]
  const rgb=data.styles[name].color.slice(1).match(/../g).map(v=>parseInt(v,16))
  const shade=(d)=>'#'+rgb.map(ch=>Math.min(255,Math.round(ch*(.4+.66*Math.abs(d)))).toString(16).padStart(2,'0')).join('')
  function project([x,y],z){
   x-=center[0];y-=center[1];z-=center[2]
   const u=c*x+s*y
   return [+(cx+scale*(c*y-s*x)).toFixed(2),+(190+scale*(S*u-C*z)).toFixed(2),C*u+S*z]
  }
  const path=points=>'M'+points.map(([x,y])=>x+' '+y).join('L')+'Z'
  const draw=(d,f)=>({tag:'path',attrs:{'data-object':name,'data-shade':1,d,fill:f,'fill-rule':'evenodd',stroke:f,'stroke-width':.55}})
  const walls=[],cap=[]
  for(const loop of contours){
   const top=loop.map(p=>project(p,S>=0?h:0)),bottom=loop.map(p=>project(p,S>=0?0:h))
   cap.push(path(top))
   for(let i=0;i<loop.length;i++){
    const j=(i+1)%loop.length,dx=loop[j][0]-loop[i][0],dy=loop[j][1]-loop[i][1]
    const du=(c*dy-s*dx)/Math.hypot(dx,dy),dv=(-s*dy-c*dx)/Math.hypot(dx,dy)
    const color=shade(light[0]*dv+light[1]*S*du+light[2]*C*du)
    walls.push({z:top[i][2]+top[j][2],face:draw(path([bottom[i],bottom[j],top[j],top[i]]),color)})
   }
  }
  const ordinary=base(data,{[name]:{...state[name],faces:[]}},camera,phase,depth)
  return [...walls.sort((p,q)=>p.z-q.z).map(w=>w.face),draw(cap.join(''),shade(S*light[2]-C*light[1])),...ordinary]
 }
}
