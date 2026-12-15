module.exports=function layout(sites,bonds=[],font=1){
 const xs=sites.map(p=>p.x),ys=sites.map(p=>p.y)
 const l=Math.min(...xs),r=Math.max(...xs),bottom=Math.min(...ys),t=Math.max(...ys)
 let scale=Math.min(384/(r-l),202/(t-bottom))
 let width=600,height=360
 if(!Number.isFinite(scale))throw RangeError('Separate the sites before laying out a network')
 for(const {a,b} of bonds){
  const u=sites.find(p=>p.id===a),v=sites.find(p=>p.id===b)
  const min=(u.massNumber||v.massNumber?76:52)*font+8
  const required=min/Math.hypot(u.x-v.x,u.y-v.y)
  if(required<=scale)continue
  scale=required
  width=Math.max(width,Math.ceil((r-l)*scale+108))
  height=Math.max(height,Math.ceil((t-bottom)*scale+90))
  if(Math.max(width,height)>4096)throw RangeError('Bond '+a+' to '+b+' is too short for this viewport. Use a separate inset for the distant branch')
 }
 const xy=new Map(sites.map(p=>[p.id,[width/2+(p.x-(l+r)/2)*scale,height/2-(p.y-(bottom+t)/2)*scale]]))
 function edge({a,b}){
  const [x,y]=xy.get(a),[X,Y]=xy.get(b),d=Math.hypot(X-x,Y-y)
  const u=(X-x)/d,v=(Y-y)/d
  const at=(s,h=0)=>[x+u*s-v*h,y+v*s+u*h]
  return {at,d}
 }
 const world=([x,y])=>[(x-width/2)/scale+(l+r)/2,(height/2-y)/scale+(bottom+t)/2,0]
 return {xy,edge,world,width,height}
}
