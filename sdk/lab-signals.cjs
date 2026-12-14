// Serialized with the drawing. The same parameter drives each projection.
module.exports=function signals(source,api){
 const {args,expr,line,path,arrow,dot,label,blue,gold,teal,muted}=api;
 const fields=args(source.slice(source.indexOf('(')+1,-1));
 const polar=source.startsWith('polar(');
 if(polar){
  if(fields.length>2)throw TypeError('Expected polar(radius,end)');
  fields.splice(1,0,'t');
  if(fields.length===2)fields.push('2*pi');
 }
 if(!source.endsWith(')')||fields.length!==3)throw TypeError('Expected oscillation(amplitude,phase,end)');
 const [raw,angle,end]=fields;
 const limit=expr(end,[])();
 if(!(limit>0&&limit<=1000))throw RangeError('Choose an end time in (0,1000]');
 const watch=[],amplitude=expr(raw,['t'],watch),phase=expr(angle,['t'],watch);
 function point(q){
  const time=q*limit,r=amplitude(time),theta=phase(time);
  if(!Number.isFinite(theta)||!Number.isFinite(r)||Math.abs(r)>1e8)throw RangeError('Use a bounded continuous signal');
  return {time,r,theta,value:r*Math.cos(theta)};
 }
 const N=640,points=Array.from({length:N+1},(_,i)=>point(i/N));
 for(let i=1;i<=N;i++){
  const a=points[i-1],b=points[i];
  if(Math.abs(a.theta-b.theta)>Math.PI/4||watch.some(g=>g(a.time)*g(b.time)<=0))
   throw RangeError('Signal crosses a pole or changes too quickly. Shorten the interval.');
 }
 const peak=Math.max(...points.map(p=>Math.abs(p.r)));
 if(peak<1e-10)throw RangeError('Choose a nonzero amplitude');
 const scale=133/peak,width=polar?282:636,X=q=>42+width*q,Y=y=>180-scale*y;
 const clamp=x=>Math.max(0,Math.min(1,x));
 const axis=arrow(25,180,25+width+40,180,muted,1)+arrow(42,335,42,23,muted,1);
 if(polar){
  const screen=p=>[535+scale*p.value,Y(p.r*Math.sin(p.theta))];
  const locus=points.map(screen);
  const fixed=axis+label(22,28,'r')+label(342,201,'θ')
   +path(points.map((p,i)=>[X(i/N),Y(p.r)]),blue,2)
   +arrow(377,180,695,180,muted,1)+arrow(535,337,535,22,muted,1)
   +path(locus,blue,2);
  function frame(q){
   const p=point(q),{r,theta}=p,xy=screen(p),at=[X(q),Y(r)];
   const ray=[535+145*Math.cos(theta),180-145*Math.sin(theta)];
   const svg=fixed+line(X(q),180,...at,gold,1.6)+line(535,180,...ray,muted,1,'4 4')
    +line(535,180,...xy,gold,1.8)+dot(...at,teal,4.5)+dot(...xy,teal,4.5);
   return {svg,handles:[at,xy].map(at=>({action:'edit',at,hit:20,domain:[0,limit]})),
    observations:{angle:theta,radius:r,point:[p.value,r*Math.sin(theta)],loopCloses:false}};
  }
  function seek(x,y,q,start){
   if(start.x<360)return clamp((x-42)/width);
   // Search near the active parameter to retain its branch at crossings.
   const score=u=>{const [a,b]=screen(point(u));return (a-x)**2+(b-y)**2};
   let best=q;
   for(let i=-32;i<=32;i++){
    const u=clamp(q+i/N);
    if(score(u)<score(best))best=u;
   }
   for(let h=.5/N;h>1e-8;h/=2){
    for(const u of [clamp(best-h),clamp(best+h)])if(score(u)<score(best))best=u;
   }
   return best;
  }
  return {frame,poster:.14,seek,describe:o=>'Angle '+o.angle.toFixed(3)+' radians, signed radius '+o.radius.toFixed(3)};
 }
 const trace=(fn,c,w,d)=>path(points.map((p,i)=>[X(i/N),Y(fn(p))]),c,w,'none',d);
 const fixed=arrow(25,180,701,180,muted,1)+arrow(42,335,42,23,muted,1)
  +label(696,200,'t')+label(23,26,'x')
  +trace(p=>p.r,gold,1.35,'5 4')+trace(p=>-p.r,gold,1.35,'5 4')+trace(p=>p.value,blue,2);
 function frame(q){
  const {time,r,theta,value}=point(q);
  const at=[X(q),Y(value)];
  return {svg:fixed+line(at[0],Y(r),at[0],Y(-r),muted,1,'3 4')+dot(...at,teal,4.5),
   handles:[{action:'edit',at,hit:20,domain:[0,limit]}],
   observations:{time,angle:theta,value,bounds:[r,-r],loopCloses:false}};
 }
 return {frame,poster:.32,describe:o=>'Time '+o.time.toFixed(3)+', displacement '+o.value.toFixed(3),seek:x=>clamp((x-42)/width)};
};
