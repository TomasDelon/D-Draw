// One bounded scalar drives all coordinates, traces and angle measurements.
module.exports=function sweep(source,api,layer){
 const statements=source.split(/[;\n]/).map(s=>s.trim()).filter(Boolean);
 const header=/^sweep3\((.*)\)$/.exec(statements.shift());
 if(!header)throw TypeError('Expected sweep3(start,end,seconds)');
 const bounds=api.args(header[1]).map(s=>api.expr(s,[])());
 const [lo,hi,seconds]=bounds;
 if(bounds.length!==3||!bounds.every(Number.isFinite)||lo===hi||!Number.isInteger(seconds)||seconds<1||seconds>30)
  throw RangeError('Use distinct finite bounds and 1 to 30 whole seconds');
 const layers=[];
 const functions=new Map(),shapes=[],watch=[],pauses=[];
 let reveal=0,readout;
 // Expand named components once. The arithmetic parser still owns validation,
 // the operation budget, precedence and denominator checks.
 const triples=new Map();
 function coordinate(text){
  let remaining=1024;
  return text.replace(/\b([A-Z]\w*)\.([xyz])\b/g,(_,key,axis)=>{
   const xyz=triples.get(key);
   if(!xyz)throw TypeError('Expected an earlier point for '+key+'.'+axis);
   const term='('+xyz['xyz'.indexOf(axis)]+')';
   if((remaining-=term.length)<0)throw RangeError('Coordinate expansion limit at '+key);
   return term;
  });
 }

 for(const raw of statements){
  const family=/^(field|path|band)\((.*)\)$/.exec(raw);
  if(family){
   if(layers.length>=6)throw RangeError('Use at most six sweep layers');
   layers.push({kind:family[1],sample:layer(family[1],api.args(family[2]).map(coordinate),api),reveal});
   continue;
  }
  const stage=/^(pause|reveal|read)\((.*)\)$/.exec(raw);
  if(stage){
   const fields=api.args(stage[2]);
   if(stage[1]==='read'){
    if(readout||fields.length!==2||!/^[A-Za-z]$/.test(fields[0])||fields[1].length>20)throw TypeError('Expected one read(letter,expression)');
    readout={reveal,name:fields[0],source:fields[1],fn:api.expr(fields[1],['t'],watch)};
   }else{
    const [a,b]=fields.map(Number);
    if(!fields.every(x=>x.trim()&&+x>=0&&+x<=1))throw RangeError('Stage times must be between zero and one');
    if(stage[1]==='reveal'){
     if(fields.length!==1||a<reveal)throw RangeError('Use increasing reveal times');
     reveal=a;
    }else{
     if(fields.length!==2||a>=b||a<(pauses.at(-1)?.[1]??0))throw RangeError('Use ordered disjoint pauses');
     pauses.push([a,b]);
    }
   }
   continue;
  }
  const point=/^([A-Z]\w*)\s*=\s*\((.*)\)$/.exec(raw);
  if(point){
   const coords=api.args(point[2]).map(coordinate);
   if(coords.length!==3||functions.has(point[1]))throw TypeError('Expected a unique named point with three coordinates');
   triples.set(point[1],coords);
   functions.set(point[1],coords.map(s=>api.expr(s,['t'],watch)));
   continue;
  }
  const tag=/^tag\(([A-Z]\w*),([A-Za-z](?:=[A-Za-z])?)\)$/.exec(raw);
  if(tag){
   if(!functions.has(tag[1]))throw TypeError('Expected an earlier point for a tag');
   shapes.push({kind:'tag',names:[tag[1]],reveal,text:tag[2]});
   continue;
  }
  const op=/^(segment|guide|vector|mark|face|trace|angle|heading)\((.*)\)$/.exec(raw);
  if(!op)throw TypeError('Unknown sweep statement '+raw);
  const names=api.args(op[2]),kind=op[1];
  if(names.some(k=>!functions.has(k))||(kind==='face'?names.length<3||names.length>8:names.length!==({heading:2,vector:2,guide:2,segment:2,angle:3,trace:1,mark:1})[kind]))
   throw TypeError('Check point references in '+raw);
  shapes.push({kind,names,reveal});
 }
 if(!shapes.length&&!layers.length||functions.size>24||shapes.length>24)throw RangeError('Use 1 to 24 shapes and at most 24 points');
 const values=(f,t)=>f.map(fn=>{
  const x=fn(t);
  if(!Number.isFinite(x)||Math.abs(x)>1e6)throw RangeError('Undefined sweep coordinate at '+t);
  return x;
 });
 const active=1-pauses.reduce((sum,[a,b])=>sum+b-a,0);
 if(active<.01)throw RangeError('Leave at least one percent of the timeline moving');
 const at=q=>lo+(hi-lo)*(q-pauses.reduce((sum,[a,b])=>sum+Math.max(0,Math.min(q,b)-a),0))/active;
 for(const f of watch)for(let i=0;i<144;i++){
  const a=at(i/144),b=at((i+1)/144);
  if(api.zeroBetween(f,Math.min(a,b),Math.max(a,b))!==null)
   throw RangeError('Detected discontinuity along sweep. Split the parameter interval.');
 }
 const samples=Array.from({length:145},(_,i)=>Object.fromEntries([...functions].map(([k,f])=>[k,values(f,at(i/144))])));
 const all=samples.flatMap(Object.values);
 for(const {kind,sample} of layers)for(let i=0;i<=16;i++){
  const path=sample(at(i/16));
  all.push(...(kind==='field'?path.flat():path));
 }
 if(!all.length)throw TypeError('Sweep has no visible points');
 const center=[0,1,2].map(i=>{const xs=all.map(p=>p[i]);return (Math.min(...xs)+Math.max(...xs))/2});
 const sub=(p,q)=>p.map((x,i)=>x-q[i]);
 const radius=Math.max(...all.map(p=>Math.hypot(...sub(p,center))));
 if(!radius)throw TypeError('Sweep has no spatial extent');
 const planar=all.every(p=>p[2]===all[0][2]);
 let az0=planar?-Math.PI/2:-.95,el0=planar?Math.PI/2:.42;
 // Inspect only once per construction. Keep the familiar view unless it
 // collapses a long segment or the displacement of a control.
 if(!planar){
  const directions=[];
  function include(p,q){
   const d=sub(p,q),length=Math.hypot(...d);
   if(length>radius*.15)directions.push(d.map(x=>x/length));
  }
  for(let i=0;i<samples.length;i+=12){
   const row=samples[i];
   for(const {kind,names,reveal} of shapes){
    if(i/144<reveal)continue;
    if(kind==='segment'||kind==='vector')include(row[names[0]],row[names[1]]);
    if(kind==='mark')include(row[names[0]],samples[0][names[0]]);
   }
  }
  function loss(a,b){
   const x=Math.cos(a)*Math.cos(b),y=Math.sin(a)*Math.cos(b),z=Math.sin(b);
   let worst=0;
   for(const d of directions)worst=Math.max(worst,Math.abs(d[0]*x+d[1]*y+d[2]*z));
   return worst;
  }
  let best=loss(az0,el0);
  if(best>.98)for(const a of [-.95,.62,2.19,3.76])for(const b of [.42,-.42,1.1]){
   const score=loss(a,b);
   if(score<best){best=score;az0=a;el0=b}
  }
 }
 const inset=shapes.some(s=>s.kind==='angle'),scale=148/radius;
 function frame(phase,state){
  const q=phase,t=at(q),az=state.az??az0,el=state.el??el0;
  const points=Object.fromEntries([...functions].map(([k,f])=>[k,values(f,t)]));
  const project=p=>{
   const [x,y,z]=sub(p,center);
   return [(inset?205:360)+scale*(y*Math.cos(az)-x*Math.sin(az)),180-scale*(z*Math.cos(el)-(x*Math.cos(az)+y*Math.sin(az))*Math.sin(el))];
  };
  let svg='',angle,heading,faces=0;
  const handles=[];
  const paths=layers.map(({sample})=>sample(t));
  for(let i=0;i<layers.length;i++){
   const {kind,reveal}=layers[i];
   if(q<reveal)continue;
   if(kind==='field'){
    svg+='<g opacity=".55">'+layers[i].sample.paint(paths[i],project)+'</g>';
   }else if(kind==='band'){
    svg+='<g fill-opacity=".17">'+api.path(paths[i].map(project),api.teal,0,api.teal)+'</g>';
   }else svg+=api.path(paths[i].map(project),[api.blue,api.teal,api.gold][i%3],1.9);
  }
  for(const {kind,names,reveal,text} of shapes){
   if(q<reveal)continue;
   const xyz=names.map(k=>points[k]),p=xyz.map(project);
   if(kind==='vector')svg+=api.arrow(...p[0],...p[1],api.teal,1.8);
   if(kind==='guide')svg+=api.path(p,api.muted,1.3,'none','5 4');
   if(kind==='tag')svg+=api.label(p[0][0]+24,p[0][1]-10,text,api.ink);
   if(kind==='segment')svg+=api.path(p,api.blue,2);
   if(kind==='face'){
    const c=faces++?api.teal:api.blue;
    svg+='<g fill-opacity=".16">'+api.path([...p,p[0]],c,1.4,c)+'</g>';
   }
   if(kind==='trace')svg+=api.path([...samples.slice(0,Math.ceil(q*144)).map(s=>project(s[names[0]])),p[0]],api.teal,1.8);
   if(kind==='mark'){
    svg+=api.dot(...p[0],api.gold,4);
    if(samples.some(s=>s[names[0]].some((x,i)=>x!==xyz[0][i])))
     handles.push({at:p[0],action:'sweep-'+names[0],hit:18,writes:['q'],domain:[0,1]});
   }
   if(kind==='heading'){
    const [dx,dy]=sub(xyz[1],xyz[0]);
    if(!dx&&!dy)throw RangeError('Heading needs distinct projected points');
    heading=(Math.atan2(dy,dx)*180/Math.PI+360)%360;
    svg+=api.label(575,310,(+heading.toFixed(2))+'°',api.gold);
   }
   if(kind==='angle'){
    const a=sub(xyz[0],xyz[1]),b=sub(xyz[2],xyz[1]),u=Math.hypot(...a),v=Math.hypot(...b);
    if(!u||!v)throw RangeError('Angle requires two nonzero arms');
    const r=Math.acos(Math.max(-1,Math.min(1,a.reduce((s,x,i)=>s+x*b[i],0)/(u*v))));
    angle=r*180/Math.PI;
    const polar=(d,h)=>[536+d*Math.cos(h),225-d*Math.sin(h)];
    const k=108/Math.max(u,v);
    svg+=api.path([polar(k*u,0),polar(0,0),polar(k*v,r)],api.blue,2);
    svg+=api.path(Array.from({length:33},(_,i)=>polar(29,i*r/32)),api.gold,1.5);
    svg+=api.label(545,266,(+angle.toFixed(2))+'°',api.gold);
   }
  }
  const value=readout&&q>=readout.reveal?readout.fn(t):undefined;
  if(value!==undefined){
   if(!Number.isFinite(value))throw RangeError('Undefined sweep readout');
   svg+=api.label(inset?545:560,315,readout.name+' = '+readout.source+' = '+(+value.toFixed(3)),api.teal);
  }
  return {svg,handles,observations:{points,...(layers.length?{layers:paths}:{}),t,angle,heading,readout:value,loopCloses:false}};
 }
 function drag(x,y,state,t,start){
  const s=start.state,dx=x-start.x,dy=y-start.y;
  if(start.action.startsWith('sweep-')&&!start.shift){
   const f=functions.get(start.action.slice(6)),az=s.az??az0,el=s.el??el0;
   const origin=values(f,at(start.t));
   const distance=q=>{
    const [u,v,w]=sub(values(f,at(q)),origin);
    return Math.hypot(scale*(v*Math.cos(az)-u*Math.sin(az))-dx,
     -scale*(w*Math.cos(el)-(u*Math.cos(az)+v*Math.sin(az))*Math.sin(el))-dy);
   };
   let q=t,best=distance(q);
   for(let i=0;i<=144;i++){
    const d=distance(i/144);
    if(d<best-1e-8){q=i/144;best=d}
   }
   let left=Math.max(0,q-1/144),right=Math.min(1,q+1/144);
   for(let i=0;i<24;i++){
    const u=(2*left+right)/3,v=(left+2*right)/3;
    if(distance(u)<distance(v))right=v;else left=u;
   }
   const next=(left+right)/2;
   return {...s,seekPhase:distance(next)<best?next:q};
  }
  return {...s,az:(s.az??az0)-dx/110,el:(s.el??el0)+dy/110};
 }
 return {seconds,frame,drag,seekOnDrag:true};
}
