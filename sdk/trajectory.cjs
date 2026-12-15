const math=require('./source/construction-model.js');
const {located}=require('./source-line.cjs');
const motions={
 move:{domain:'box',arity:3},ellipse:{domain:'box',arity:3},wave:{domain:'box',arity:5},
 flight:{domain:'box',arity:4},spin:{domain:'circle',arity:1},swing:{domain:'circle',arity:2}
};
function parameters({tracks,spec,once},initial,phase){
 if(!Number.isFinite(phase)||phase<0||phase>1)throw RangeError('Expected phase in [0,1]');
 const p={...initial};
 if(phase===0||!once&&phase===1)return p;
 for(const {id,op,values:[a,b,c,d],timing} of tracks){
  const u=timing?Math.max(0,Math.min(1,(phase-timing.start)/(timing.end-timing.start))):phase;
  const k=once?(timing?.ease==='linear'?u:u*u*(3-2*u)):(1-Math.cos(2*Math.PI*u))/2;
  const t=2*Math.PI*(once?k:u);
  if(spec.kind==='curve'){p[id]+=(a-p[id])*k;continue}
  if(spec.kind==='projection'){p.angle+=(a*Math.PI/180-p.angle)*k;continue}
  const x=id+'X',y=id+'Y';
  switch(op){
   case 'fraction':{const key=id+'T',b=p[key];p[key]=Math.max(Math.min(a,b),Math.min(Math.max(a,b),b+(a-b)*k));break}
   case 'move':p[x]+=(a-p[x])*k;p[y]+=(b-p[y])*k;break;
   case 'ellipse':p[x]+=a*(Math.cos(t)-1);p[y]+=b*Math.sin(t);break;
   case 'wave':p[x]+=a*Math.sin(c*t);p[y]+=b*Math.sin(d*t);break;
   case 'flight':{
    const u=once?k:1-Math.abs(2*phase-1);
    p[x]+=(a-p[x])*u;p[y]+=(b-p[y])*u+4*c*u*(1-u);break;
   }
   case 'spin':case 'swing':{
    const {center,radius}=spec.points.find(n=>n.id===id).domain;
    const angle=Math.atan2(p[y]-center[1],p[x]-center[0])+(op==='spin'?t*(a??1):a*k*Math.PI/180);
    p[x]=center[0]+radius*Math.cos(angle);p[y]=center[1]+radius*Math.sin(angle);break;
   }
   default:throw TypeError('Unknown motion '+op);
  }
 }
 return p;
}

function bound(value,range,id){
 if(!Number.isFinite(value)||value<range[0]-1e-10||value>range[1]+1e-10)
  throw RangeError(id+' outside motion domain ['+range.join(',')+']');
}
// Include analytic extrema. Sampling alone could miss a narrow domain violation.
function checkTrack(spec,{id,op,values:[a,b,c,d]},arcStarts){
 if(spec.kind==='curve'){
  const limit=Array.isArray(spec.curve)?2:Math.PI;
  return bound(a,spec.domain||[-limit,limit],id);
 }
 if(spec.kind==='projection')return bound(a,[-90,90],id);
 const node=spec.points.find(n=>n.id===id);
 if(op==='fraction')return bound(a,node.limits,id);
 const {initial:[x,y],domain}=node;
 if(domain.type==='segment'){
  if(math.norm(math.sub([a,b],math.constrain([a,b],domain)))>1e-8)throw RangeError('Motion leaves the segment');
  return;
 }
 if(domain.type==='arc'){
  const initialAngle=arcStarts.get(id)??domain.start;
  return bound(a,[domain.start-initialAngle,domain.end-initialAngle],id);
 }
 if(op==='spin')return;
 if(op==='swing')return bound(a,[-360,360],id);
 if(op==='wave'){
  if(![c,d].every(k=>Number.isInteger(k)&&k>=1&&k<=8))throw RangeError('Wave frequency must be an integer from 1 to 8');
  for(const sign of [-1,1]){
   bound(x+sign*a,domain.x,id);
   bound(y+sign*b,domain.y,id);
  }
  return;
 }
 if(op==='ellipse'){
  bound(x-2*a,domain.x,id);
  bound(y-b,domain.y,id);bound(y+b,domain.y,id);
  return;
 }
 bound(a,domain.x,id);bound(b,domain.y,id);
 if(op==='flight'&&c){
  const u=(b-y+4*c)/(8*c);
  if(u>0&&u<1)bound(y+(b-y)*u+4*c*u*(1-u),domain.y,id);
 }
}
function prepareTracks(drawing,traces,arcStarts){
 const {spec,tracks}=drawing;
 tracks.forEach(located(track=>checkTrack(spec,track,arcStarts)));
 if(!traces.length)return;
 if(!tracks.length)throw Error('A trace requires motion');
 const initial=math.initial({...spec,groups:[]});
 const paths=traces.map(({color,dashed})=>({color,dashed,samples:[]}));
 for(let i=0;i<=192;i++){
  const p=math.evaluate(spec,parameters(drawing,initial,i/192));
  traces.forEach(({point},j)=>paths[j].samples.push(p[point].map(n=>+n.toFixed(5))));
 }
 spec.traces=paths;
}
module.exports={motions,parameters,prepareTracks};
