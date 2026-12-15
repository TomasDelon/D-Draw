// A camera turn is relative. A sweep targets a signed perpendicular distance.
function plan(spec,steps,loop,fail){
 let seconds=0,h=spec.h,az=0,el=0;
 for(const {kind,args} of steps){
  const duration=args.at(-1);
  if(!(duration>=.1&&duration<=24))fail('Choose a duration between 0.1 and 24 seconds');
  seconds+=duration;
  if(kind==='orbit'){
   az+=args[0];el+=args[1];
  }else if(kind==='sweep'){
   h=args[0];
   if(h<spec.lo||h>spec.hi)fail('Sweep target outside the plane range. Adjust .range(min,max)');
  }
 }
 if(!steps.length||steps.length>12||seconds>24)fail('Use 1–12 motion steps totaling at most 24 seconds');
 if(loop&&(Math.abs(h-spec.h)>1e-10||az%360||el%360))fail('Loop must close. Return the plane and camera to their starting positions');
 return {steps,seconds,loop};
}
function at(spec,t){
 const {steps,seconds,loop}=spec.motion;
 let h=spec.h,az=0,el=0,time=loop&&t===1?0:t*seconds;
 for(const {kind,args} of steps){
  const duration=args.at(-1);
  const u=Math.min(1,time/duration);
  if(kind==='orbit'){az+=args[0]*u;el+=args[1]*u}
  if(kind==='sweep')h=u===1?args[0]:h+(args[0]-h)*u;
  time-=duration;
  if(time<=0)break;
 }
 return {h,az:spec.az+az*Math.PI/180,el:spec.el+el*Math.PI/180,zoom:1};
}
// A sphere needs only projected parallels and meridians. Split each curve
// where depth is zero, then approximate each quarter arc with one cubic.
function sphere(){
 return ({R})=>(a,b,scale,dark)=>{
  const {cos,sin,PI,atan2,hypot,acos,tan}=Math,k=R*scale;
  const color=dark?'#82b7e5':'#346ea5',d=['',''];
  const xy=(x,y)=>+(k*x).toFixed(2)+' '+ +(k*y).toFixed(2);
  function circle(u,v,z){
   const angle=atan2(v[2],u[2]),depth=hypot(u[2],v[2]);
   const half=depth<1e-12?(z[2]>=0?PI:0):acos(Math.max(-1,Math.min(1,-z[2]/depth)));
   const point=(t,w=0)=>xy(...[0,1].map(i=>z[i]+u[i]*(cos(t)-w*sin(t))+v[i]*(sin(t)+w*cos(t))));
   function arc(begin,length,side){
    if(length<1e-8)return;
    const n=Math.ceil(length/(PI/2)),step=length/n,w=4/3*tan(step/4);
    d[side]+='M'+point(begin);
    for(let i=0;i<n;i++){
     const t=begin+i*step;
     d[side]+='C'+point(t,w)+' '+point(t+step,-w)+' '+point(t+step);
    }
   }
   arc(angle-half,2*half,1);arc(angle+half,2*(PI-half),0);
  }
  const vertical=[0,-cos(b),sin(b)];
  for(let i=0;i<6;i++){
   const t=i*PI/6-a;
   circle([sin(t),sin(b)*cos(t),cos(b)*cos(t)],vertical,[0,0,0]);
  }
  for(let i=-3;i<=3;i++){
   const t=i*PI/8,r=cos(t);
   circle([0,r*sin(b),r*cos(b)],[r,0,0],vertical.map(x=>x*sin(t)));
  }
  return '<svg><g stroke="'+color+'" fill="none"><circle r="'+ +k.toFixed(3)+'" fill="'+color+'" fill-opacity=".12" stroke-width=".8"/>'+
   d.map((s,i)=>'<path data-mesh="'+(i?'front':'back')+'" d="'+s+'" opacity="'+(i?.88:.32)+'" stroke-width=".65"/>').join('')+'</g></svg>';
 };
}
// Keep the surface when only the cut changes. Each frame is independent,
// including topology changes at contact. A one-shot sequence holds its end.
function animated(spec,frame,priorPlayback){
 const {seconds,loop,steps}=spec.motion||{seconds:6,loop:true,steps:[{kind:'clock',args:[6]}]};
 const budget=1900000;
 const error=()=>new RangeError('Camera animation exceeds the portable budget. Shorten the turn or export static-svg.');
 const groups=[[],[]];
 let offset=0,size=0;
 function add(t){
  const layers=frame(t);
  layers.forEach((svg,i)=>{
   const list=groups[i];
   if(list.at(-1)?.svg===svg)return;
   list.push({t,svg});size+=svg.length+260;
   if(size>budget)throw error();
  });
 }
 for(const {kind,args} of steps){
  const duration=args.at(-1),count=kind==='hold'?1:Math.ceil(duration*24);
  if(kind==='orbit'&&Math.max(Math.abs(args[0]),Math.abs(args[1]))>count*10)throw RangeError('Use a longer orbit for at most 10 degrees per frame, or export static-svg.');
  for(let i=0;i<count;i++)add((offset+i*duration/count)/seconds);
  offset+=duration;
 }
 if(!loop)add(1);
 return groups.map(list=>list.map(({t,svg},i)=>{
  if(list.length===1)return svg;
  const end=list[i+1]?.t??1;
  if(!loop&&!spec.motion.once&&!priorPlayback){
   // Mirror each display interval, reusing the original SVG layer.
   const times=[0],values=[i?'none':'inline'];
   const change=(x,v)=>{times.push(x);values.push(v)};
   const start=t===1?.5-.25/(24*seconds):t/2;
   if(i)change(start,'inline');
   if(i<list.length-1){
    const edge=end===1?.5-.25/(24*seconds):end/2;
    change(edge,'none');change(1-edge,'inline');
   }
   if(i)change(1-start,'none');
   change(1,i?'none':'inline');
   return '<g display="'+values[0]+'">'+svg+'<animate attributeName="display" calcMode="discrete" dur="'+2*seconds+'s" repeatCount="indefinite" keyTimes="'+times.join(';')+'" values="'+values.join(';')+'"/></g>';
  }
  const timing=t===1?'<set attributeName="display" to="inline" begin="'+seconds+'s" fill="freeze"/>':
   '<animate attributeName="display" calcMode="discrete" dur="'+seconds+'s" '+(loop?'repeatCount="indefinite"':'fill="freeze"')+
   ' keyTimes="'+[0,...t?[t]:[],...end<1?[end]:[],1].join(';')+'" values="'+[...t?['none']:[],'inline',...end<1?['none']:[],(loop?!t:i===list.length-1)?'inline':'none'].join(';')+'"/>';
  return '<g display="'+(t?'none':'inline')+'">'+svg+timing+'</g>';
 }).join('')).join('');
}
module.exports={plan,at,sphere,animated};
