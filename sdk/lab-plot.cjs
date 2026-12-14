module.exports=function fn(source,api){
 const {expr,args,blue,gold,teal,muted,ink,path,arrow,dot,label,circle}=api;
 const m=/^fn\((.*?)\)((?:\.\w+\([^()]*\))*)$/.exec(source);
 if(!m)throw TypeError('Expected fn(expression,min,max).tangent(x).taylor(order)');
 const [raw,left='-4',right='4',...extra]=args(m[1]),a=+left,b=+right;
 if(extra.length||!left||!right||!(b-a>=.001&&b-a<=100&&Math.abs(a)<=1000))throw RangeError('Use a finite horizontal interval of width .001 to 100');
 const watch=[],f=expr(raw,['x'],watch);
 let origin=0,tangent=false,order=0,names=false,paint=blue;
 const seen=new Set();
 for(const [,key,value] of m[2].matchAll(/\.(\w+)\(([^()]*)\)/g)){
  if(seen.has(key))throw TypeError('Duplicate '+key);
  seen.add(key);
  if(key==='tangent'&&value&&+value>=a&&+value<=b){tangent=true;origin=+value}
  else if(key==='taylor'&&Number.isInteger(+value)&&+value>=1&&+value<=5)order=+value;
  else if(key==='symbols'&&!value)names=true;
  else if(key==='color'&&['blue','gold','purple','teal','red'].includes(value))paint=api[value];
  else throw TypeError('Check .'+key+' — use tangent(x), taylor(1–5), symbols() or color(blue|teal|gold|purple|red)');
 }
 // Fit an explicitly requested offscreen tangent and its planned sweep once.
 // Keep one isotropic transform for the curve, tangent and inverse drag.
 let scale=654/(b-a),cy=180;
 if(tangent&&Math.abs(f(origin)*scale)>151&&Number.isFinite(f(origin))){
  let low=0,high=0;
  for(let i=-48;i<=48;i++){
   const y=f(Math.max(a,Math.min(b,origin+(b-a)*.22*i/48)));
   if(Number.isFinite(y)){low=Math.min(low,y);high=Math.max(high,y)}
  }
  scale=Math.min(scale,252/(high-low));
  cy=180+(high+low)*scale/2;
 }
 const leftX=360-(b-a)*scale/2,X=x=>leftX+(x-a)*scale,Y=y=>cy-y*scale;
 const visible=y=>Number.isFinite(y)&&Math.abs(Y(y)-180)<=151;
 const holes=[];
 // Find denominator sign changes even when both endpoint values look harmless.
 function split(l,r){
  for(const g of watch){
   const x=api.zeroBetween(g,l,r);
   if(x===null)continue;
   const step=(b-a)*1e-6,L=f(x-step),R=f(x+step);
   if(visible(L)&&visible(R)&&Math.abs(L-R)*scale<.1&&!holes.some(p=>Math.abs(p.x-x)<step))holes.push({x,y:(L+R)/2});
   return true;
  }
  return false;
 }
 function trace(fn,c,w,check=false){
  let s='',p=[],prev,branches=0;
  function flush(){
   if(p.length>1){
    const keep=[p[0]];
    function segment(i,j){
     const [x,y]=p[i],[X,Y]=p[j];
     let split=-1,worst=.085*Math.hypot(X-x,Y-y);
     for(let k=i+1;k<j;k++){
      const d=Math.abs((p[k][1]-y)*(X-x)-(p[k][0]-x)*(Y-y));
      if(d>worst){split=k;worst=d}
     }
     if(split<0)keep.push(p[j]);
     else {segment(i,split);segment(split,j)}
    }
    segment(0,p.length-1);
    s+=path(keep,c,w);branches++;
   }
   p=[];
  }
  for(let i=0;i<=480;i++){
   const x=a+(b-a)*i/480,y=fn(x);
   if(i&&check&&split(prev,x))flush();
   if(visible(y))p.push([X(x),Y(y)]);else flush();
   prev=x;
  }
  flush();return {s,branches};
 }
 const curve=trace(f,paint,2,true);
 const fixed=arrow(20,cy,704,cy,muted,1)+(a<=0&&b>=0?arrow(X(0),341,X(0),17,muted,1):'')+
  curve.s+holes.map(h=>circle(X(h.x),Y(h.y),3.6,paint,1.7,api.bg)).join('');
 // Local degree-eight interpolation. Compare two step sizes before publishing a jet.
 function series(x,h,n){
  const v=Array.from({length:9},(_,i)=>f(x+h*(i-4)));
  for(let k=1;k<9;k++)for(let i=8;i>=k;i--)v[i]=(v[i]-v[i-1])/(k*h);
  let p=[v[8]];
  for(let i=7;i>=0;i--)p=Array.from({length:Math.min(n+1,p.length+1)},(_,j)=>(j?p[j-1]:v[i])-(i-4)*h*(p[j]||0));
  return p;
 }
 const moving=tangent||!!order;
 function frame(t,state={}){
  const x=state.x??(moving?Math.min(b,Math.max(a,origin+(b-a)*.22*Math.sin(2*Math.PI*t))):origin);
  const y=f(x),observations={branches:curve.branches,holes,x,y:Number.isFinite(y)?y:null};
  let svg=fixed;
  if(!moving)return {svg,observations};
  const n=Math.max(order,1),h=Math.min(.025,(b-a)/80);
  const p=series(x,h,n),q=series(x,h/2,n);
  if(!visible(y)||p.some((v,i)=>!Number.isFinite(v+q[i])||Math.abs(q[i]-v)>1e-4*(1+Math.abs(v)))){
   observations.warning='Outside view or unreliable local derivative';return {svg,observations};
  }
  observations.slope=p[1];observations.coefficients=p;
  if(order)svg+=trace(u=>p.reduceRight((s,c)=>s*(u-x)+c,0),teal,1.65).s;
  if(tangent)svg+=trace(u=>y+p[1]*(u-x),gold,1.45).s;
  svg+=dot(X(x),Y(y),ink,3.3);
  if(names){
   const angle=Math.atan(p[1]),dx=18*Math.sin(angle),dy=18*Math.cos(angle);
   const tag=(s,sign,c)=>label(X(x)+sign*dx,Y(y)+sign*dy,s,c);
   if(tangent)svg+=tag('τ',-1,gold);
   if(order)svg+=tag('T_'+order,1,teal);
  }
  return {svg,observations};
 }
 return {frame,moving,drag:x=>({x:Math.min(b,Math.max(a,a+(x-leftX)/scale))})};
};
