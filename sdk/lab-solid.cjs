// Orthographic solid and its true-size plane section share one offset.
module.exports=function solid(source,api,section){
 const {path,dot,blue,gold}=api;
 const box=source.startsWith('sliceBox(');
 const args=api.args(source.slice(source.indexOf('(')+1,-1));
 if(!source.endsWith(')')||![box?7:4,box?9:6].includes(args.length)||args.some(s=>!s.trim()||!Number.isFinite(+s)||Math.abs(+s)>1e5))
  throw TypeError('Use sliceBox(X,Y,Z,a,b,c,d) or sliceCylinder(radius,bottom,top,height)');
 const [x,y,z,a,b,c,d]=args.map(Number);
 if(!(x>0&&(box?y>0&&z>0:z>y)))throw RangeError('Expected positive extents');
 const norm=box?Math.hypot(a,b,c):1;
 if(norm<1e-10)throw RangeError('Expected a nonzero normal');
 const unit=v=>v.map(t=>t/Math.hypot(...v));
 const n=box?unit([a,b,c]):[0,0,1];
 const dot3=(p,q)=>p.reduce((s,v,i)=>s+v*q[i],0);
 const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
 const u=unit(cross(Math.abs(n[2])>.9?[0,1,0]:[0,0,1],n)),v=cross(n,u);
 const center=box?[x/2,y/2,z/2]:[0,0,(y+z)/2];
 const radius=box?Math.hypot(...center):Math.hypot(x,(z-y)/2);
 const mid=dot3(center,n),span=box?dot3(center,n.map(Math.abs)):(z-y)/2;
 const bounded=args.length===(box?9:6);
 const low=bounded?+args.at(-2)/norm:mid-1.15*span,high=bounded?+args.at(-1)/norm:mid+1.15*span,initial=box?d/norm:a;
 if(!(low<high))throw RangeError('Section limits must increase');
 if(initial<low||initial>high)throw RangeError('Start within the sweep range, including the 15% margins');
 const ring=h=>Array.from({length:96},(_,i)=>[x*Math.cos(i*Math.PI/48),x*Math.sin(i*Math.PI/48),h]);
 const edges=[];
 for(const upper of [0,1]){
  const h=upper?z:box?0:y;
  const rim=box?[[0,0,h],[x,0,h],[x,y,h],[0,y,h]]:ring(h);
  edges.push([...rim,rim[0]]);
  if(!upper)for(let i=0;i<rim.length;i+=box?1:8)edges.push([rim[i],[...rim[i].slice(0,2),z]]);
 }
 const offset=t=>{const s=Math.sin(t*Math.PI*2);return initial+s*(s>0?high-initial:initial-low)};
 const scale=103/radius;
 function frame(t,state){
  const h=offset(t),az=state.az??-.67,el=state.el??.42;
  const right=[-Math.sin(az),Math.cos(az),0],up=[-Math.cos(az)*Math.sin(el),-Math.sin(az)*Math.sin(el),Math.cos(el)];
  const relative=p=>p.map((w,i)=>w-center[i]);
  const project=p=>[185+scale*dot3(relative(p),right),180-scale*dot3(relative(p),up)];
  const flat=p=>[545+scale*dot3(relative(p),u),180-scale*dot3(relative(p),v)];
  const plane=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>center.map((w,k)=>w+n[k]*(h-mid)+radius*(i*u[k]+j*v[k])));
  const polygon=plane.map(project);
  const pts=box?section([[0,0,0],[x,y,z]],[...n,h]):section(x,y,z,h)?ring(h):[];
  const type=['empty','point','segment'][pts.length]||(box?'polygon':'disk');
  const outline=(p,w,alpha)=>'<g fill-opacity="'+alpha+'">'+path([...p,p[0]],gold,w,gold)+'</g>';
  const trace=p=>!p.length?'':p.length===1?dot(...p[0],gold,4):p.length===2?path(p,gold,2):outline(p,2,.14);
  let svg='<g opacity=".66">'+edges.map(e=>path(e.map(project),blue,1)).join('')+'</g>';
  svg+=outline(polygon,.8,.065)+trace(pts.map(project))+trace(pts.map(flat));
  const at=project(center.map((w,k)=>w+n[k]*(h-mid)));
  svg+=dot(...at,gold,3);
  const area=pts.length?Math.PI*x*x:0;
  svg+=api.label(545,330,box?'n = '+pts.length:'A = '+(+area.toFixed(3)),gold);
  return {svg,observations:{type,...(box?{count:pts.length}:{area}),offset:h*norm,vertices:box?pts:undefined,radius:!box&&pts.length?x:null},
   handles:[{action:'height',at,hit:16,polygon,writes:['h'],domain:[low,high]}]};
 }
 function drag(px,py,state,t,start){
  const s=start.state,az=s.az??-.67,el=s.el??.42,dx=px-start.x,dy=py-start.y;
  if(start.action!=='height'||start.shift)return {...s,az:az-dx/110,el:el+dy/105};
  const rx=-n[0]*Math.sin(az)+n[1]*Math.cos(az);
  const ry=(n[0]*Math.cos(az)+n[1]*Math.sin(az))*Math.sin(el)-n[2]*Math.cos(el);
  const k=rx*rx+ry*ry;
  const delta=k<.04?-dy:(rx*dx+ry*dy)/k;
  const h=Math.max(low,Math.min(high,offset(start.t)+delta/scale));
  const span=h>initial?high-initial:initial-low;
  const phase=span?Math.asin((h-initial)/span)/(Math.PI*2):0;
  const back=start.t>.25&&start.t<.75;
  return {...s,seekPhase:back?.5-phase:phase<0?1+phase:phase};
 }
 return {frame,drag,seekOnDrag:true};
}
