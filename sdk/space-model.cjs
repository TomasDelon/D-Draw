// Named spatial objects share the flat, data-only command syntax of drawings.
const add=(a,b)=>a.map((v,i)=>v+b[i]),mul=(a,k)=>a.map(v=>v*k);
const sub=(a,b)=>add(a,mul(b,-1)),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u];
const length=p=>Math.hypot(...p);
function check(ok,message){if(!ok)throw TypeError(message)}
function unit(v){
 const d=length(v);
 check(d>1e-8,'Expected a nonzero direction');
 return mul(v,1/d);
}
function plane(normal,d){
 const n=unit(normal),offset=d/length(normal);
 const u=unit(cross(Math.abs(n[2])<.9?[0,0,1]:[0,1,0],n));
 return {n,u,v:cross(n,u),offset,center:mul(n,offset)};
}
function spatialModel(source,{parseStatement,number,arity,style,identifier,reserved}){
 check(source.length<=8192,'Space source too long');
 const referencedPlanes=new Set(),dependencies=[],slopes=new Map(),squareSolids=new Map(),hits=new Map();
 const objects=new Map(),parts=[],points={},observations={points};
 let extent=0,section,slide,adjust,view,count=0,seconds=6;
 const value=s=>{const n=number(s);check(Math.abs(n)<=100,'Coordinate exceeds 100');return n};
 const positive=s=>{const n=value(s);check(n>=.001,'Expected a positive size');return n};
 const take=(id,type)=>{
  const o=objects.get(id);
  check(o&&o.type===type,'Expected a previously defined '+type+' named '+id);
  return o;
 };
 const get=id=>take(id,'point').at;
 function put(p,id){
  if(id){
   check(identifier.test(id)&&!reserved.has(id)&&!objects.has(id),'Invalid or duplicate name '+id);
   objects.set(id,p);
  }
  parts.push(p);
  return p;
 }
 function point(id,at,attrs){
  check(id&&at.every(v=>Number.isFinite(v)&&Math.abs(v)<=100),'Expected a named finite point within ±100');
  points[id]=at;
  return put({type:'point',at,...attrs},id);
 }
 function wire(vertices,faces,attrs,id){
  // Outward normals give visibility of every convex edge at any camera angle.
  const center=mul(vertices.reduce(add),1/vertices.length),edges=new Map();
  for(const face of faces){
   const [a,b,c]=face.map(i=>vertices[i]);
   let normal=unit(cross(sub(b,a),sub(c,a)));
   const sign=dot(normal,sub(a,center));
   check(Math.abs(sign)>1e-8,'Degenerate polyhedron');
   if(sign<0)normal=mul(normal,-1);
   face.forEach((v,i)=>{
    const w=face[(i+1)%face.length],key=Math.min(v,w)+'-'+Math.max(v,w);
    if(!edges.has(key))edges.set(key,{path:[vertices[v],vertices[w]],normals:[]});
    edges.get(key).normals.push(normal);
   });
  }
  return put({type:'wire',vertices,base:faces[0].map(i=>vertices[i]),edges:[...edges.values()],...attrs},id);
 }
 function command(c){
  const {id,args,op,mods}=c,[a,b,d]=args;
  if(['style','label','symbol','hide','show','time','names','view','slide','adjust'].includes(op)){
   check(!id&&!mods.length,'Unexpected assignment or modifier');
   if(op==='time'){arity(c,1);seconds=value(a);check(seconds>=.5&&seconds<=30,'Use time from .5 to 30');return}
   if(op==='adjust'){
    arity(c,6);check(!section&&!slide&&!adjust,'Use one spatial control per scene');
    const target=take(a,'point');check(!dependencies.some(dep=>dep.p===target),'Adjust requires a fixed point');
    const direction=args.slice(1,4).map(value),lo=value(args[4]),hi=value(args[5]);
    unit(direction);check(lo<=0&&hi>=0&&hi-lo>=.001,'Adjust bounds must contain zero and increase by at least .001');
    for(const t of [lo,hi])check(add(target.at,mul(direction,t)).every(x=>Math.abs(x)<=100),'Adjusted point exceeds ±100 coordinates');
    adjust={target:a,direction,bounds:[lo,hi]};target.adjustable=true;return;
   }
   if(op==='slide'){
    arity(c,3);
    check(!section&&!slide&&!adjust,'Use one spatial control per scene');
    const h=take(a,'plane'),lo=value(b),hi=value(d);
    check(hi-lo>=.001,'Slide bounds must increase by at least .001');
    check(h.offset>=lo&&h.offset<=hi,'Initial plane lies outside slide bounds');
    h.moving=true;
    slide={plane:h,bounds:[lo,hi]};
    return;
   }
   if(op==='view'){
    arity(c,2,3);
    check(!view,'Use one view per spatial scene');
    const [az,el,zoom=1]=args.map(number);
    check(Math.abs(az)<=360,'Use azimuth from -360 to 360 degrees');
    check(Math.abs(el)<=90,'Use elevation from -90 to 90 degrees');
    check(zoom>=.5&&zoom<=4,'Use zoom from .5 to 4');
    view={az:az*Math.PI/180,el:el*Math.PI/180,zoom};
    return;
   }
   if(op==='names'){for(const k of args.length?args:Object.keys(points))take(k,'point').label=k;return}
   const target=objects.get(a);check(target,'Unknown object '+a);
   if(op==='style'){arity(c,2);const {color}=style([b],false);check(color,'Expected semantic color');target.color=color}
   else if(op==='symbol'){
    arity(c,2,3);
    check(['point','segment','line','vector','cut'].includes(target.type),'Expected a named point, line, segment, vector or section');
    check(!target.symbol,'Use one symbol per object');
    check(!d||['above','below','left','right'].includes(d),'Expected above, below, left or right');
    target.symbol={id:a,text:require('./smart-labels.cjs').readSymbol(b),side:d||target.labelSide};
   }
   else if(op==='label'){arity(c,2);check(identifier.test(b),'Expected a label identifier');take(a,'point').label=b}
   else{arity(c,1);target.visible=op==='show'}
   return;
  }
  const isPoint=['point','foot','cross','mid'].includes(op)||(op==='meet'&&args.length===3);
  const attrs=style(mods.filter(m=>m!=='radius'&&m!=='depth'&&m!=='hide'),isPoint);
  check(!mods.includes('radius')||op==='cut','Only a section accepts .radius');
  check(!mods.includes('depth')||op==='cut','Only a spherical section accepts .depth');
  check(!attrs.fill||['cube','pyramid','face','tetra','plane','sphere','cut'].includes(op),'Unsupported fill');
  if(mods.includes('hide'))attrs.visible=false;
  switch(op){
   case 'point':arity(c,3);return point(id,args.map(value),attrs);
   case 'mid':case 'cross':{
    arity(c,2);
    const x=get(a),y=get(b);
    const p=point(id,op==='mid'?mul(add(x,y),.5):cross(x,y),attrs);
    dependencies.push({op,p,id,path:[x,y]});
    return;
   }
   case 'foot':{
    arity(c,2);const p=get(a),h=objects.get(b);
    check(h&&(h.type==='plane'||h.type==='line'),'Expected a previously defined plane or line named '+b);
    const at=h.type==='plane'?add(p,mul(h.n,h.offset-dot(p,h.n))):add(h.origin,mul(h.direction,dot(sub(p,h.origin),h.direction)));
    const foot=point(id,at,attrs);
    dependencies.push({op,p:foot,id,path:[p],plane:h.type==='plane'?h:null,line:h.type==='line'?h:null});
    return;
   }
   case 'plane':{
    arity(c,4);const h=plane(args.slice(0,3).map(value),value(args[3]));
    check(Math.abs(h.offset)<=100,'Plane exceeds scene limits');
    return put({type:op,...h,...attrs},id);
   }
   case 'meet':{
    arity(c,2,3);
    if(isPoint){
     const x=get(a),y=get(b),h=take(d,'plane'),v=sub(y,x),projection=dot(v,h.n);
     check(Math.abs(projection)>1e-8,'Line and plane are parallel or coincident');
     const t=(h.offset-dot(x,h.n))/projection;
     const p=point(id,add(x,mul(v,t)),attrs);
     const hit={ends:[x,y],t,slope:1/projection,plane:h};
     hits.set(id,hit);
     dependencies.push({op,p,id,path:[x,y],plane:h,hit});
     return;
    }
    const x=take(a,'plane'),y=take(b,'plane'),v=cross(x.n,y.n);
    referencedPlanes.add(x);referencedPlanes.add(y);
    const direction=unit(v);
    const origin=mul(add(mul(cross(y.n,v),x.offset),mul(cross(v,x.n),y.offset)),1/dot(v,v));
    check(length(origin)<=100,'Intersection outside scene limits');
    observations.line={origin,direction};
    return put({type:'line',origin,direction,color:'secondary',...attrs},id);
   }
   case 'sphere':arity(c,1);return put({type:op,r:positive(a),...attrs},id);
   case 'cut':{
    arity(c,2,4);check(args.length!==3,'Use cut(solid,plane) or cut(solid,plane,minimum,maximum)');
    check(!section&&!slide&&!adjust,'Use one spatial control per scene');
    const solid=objects.get(a),square=squareSolids.get(solid),h=take(b,'plane');
    check(solid?.type==='sphere'||square,'Expected a previously defined sphere, cube or pyramid named '+a);
    if(square){
     check(h.n[0]===0&&h.n[1]===0,'Cube and pyramid sections require a horizontal plane');
     check(!mods.includes('radius'),'Only a circular section accepts .radius');
     check(!mods.includes('depth'),'Only a spherical section accepts .depth');
    }
    const r=square?.half||solid.r;
    const solidBounds=square?.height?(h.n[2]>0?[0,square.height]:[-square.height,0]):[-r,r];
    const bounds=args.length===4?args.slice(2).map(value):solidBounds;
    const [lo,hi]=bounds;
    check(lo>=solidBounds[0]&&hi<=solidBounds[1]&&hi-lo>=.001,'Section bounds must increase within the solid by at least .001');
    check(h.offset>=lo-1e-10&&h.offset<=hi+1e-10,'Plane misses the sphere or lies outside section bounds');
    h.moving=true;
    section=put({type:'cut',r,plane:h,mark:mods.includes('radius'),...(square?{square}:{}),...(args.length===4||square?.height?{bounds}:{}),...(mods.includes('depth')?{depth:true}:{}),...attrs},id);
    return;
   }
   case 'segment':case 'vector':case 'line':case 'face':{
    if(op==='face')arity(c,3,12);else arity(c,2,op==='segment'?3:2);
    const path=(op==='segment'?args.slice(0,2):args).map(get);
    const gate=op==='segment'&&d?hits.get(d):null;
    if(op==='segment'&&d)check(gate&&path[0]!==path[1]&&path.every(v=>gate.ends.includes(v)),'Expected a line-plane hit for the same segment');
    if(op==='line'){
     const direction=unit(sub(path[1],path[0]));
     const origin=sub(path[0],mul(direction,dot(direction,path[0])));
     const line=put({type:op,origin,direction,...attrs},id);
     dependencies.push({op,p:line,path});return line;
    }
    const p=put({type:op,path,...attrs},id);
    dependencies.push({op,p,path,gate});
    return;
   }
   case 'tetra':{
    arity(c,4);
    const path=args.map(get);
    dependencies.push({op,path});
    return wire(path,[[0,1,2],[0,1,3],[1,2,3],[2,0,3]],attrs,id);
   }
   case 'cube':case 'pyramid':{
    arity(c,op==='cube'?1:2);
    const u=positive(a)/2,z=op==='cube'?-u:0;
    const base=[[-u,-u,z],[u,-u,z],[u,u,z],[-u,u,z]];
    if(op==='pyramid'){
     const height=positive(b);
     const pyramid=wire([...base,[0,0,height]],[[0,1,2,3],[0,1,4],[1,2,4],[2,3,4],[3,0,4]],attrs,id);
     squareSolids.set(pyramid,{half:u,height});
     return;
    }
    const cube=wire([...base,...base.map(([x,y])=>[x,y,u])],[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],attrs,id);
    squareSolids.set(cube,{half:u});
    return;
   }
   case 'helix':{
    arity(c,3);const r=positive(a),pitch=value(b),turns=positive(d);
    check(Number.isInteger(turns)&&turns<=8&&Math.abs(turns*pitch)<=100,'Use 1–8 turns and height within ±100');
    const path=Array.from({length:48*turns+1},(_,i)=>{
     const t=i*Math.PI/24;return [r*Math.cos(t),r*Math.sin(t),pitch*(i/48-turns/2)];
    });
    return put({type:'curve',path,...attrs},id);
   }
   case 'surface':{
    arity(c,2);check(['saddle','bowl'].includes(a),'Use saddle or bowl');
    const r=positive(b);check(r<=7,'Use a surface radius up to 7');
    const paths=[];
    for(const swap of [false,true])for(let i=-5;i<=5;i++){
     paths.push(Array.from({length:21},(_,j)=>{
      const x=(swap?j-10:2*i)*r/10,y=(swap?2*i:j-10)*r/10;
      return [x,y,x*x+(a==='saddle'?-1:1)*y*y];
     }));
    }
    return put({type:'mesh',paths,...attrs},id);
   }
   default:throw TypeError('Unknown spatial operation '+op);
  }
 }
 for(const [i,line] of source.slice(7).split(/\r?\n/).entries()){
  for(const text of line.split('#')[0].split(';'))if(text.trim()){
   try{check(++count<=64,'Too many spatial commands');command(parseStatement(text.trim()))}
   catch(e){throw TypeError('Space line '+(i+1)+': '+e.message)}
  }
 }
 if(adjust){
  const target=take(adjust.target,'point'),moving=new Set([target.at]),movingLines=new Set();
  for(const dep of dependencies){
   const affected=dep.path.some(p=>moving.has(p))||movingLines.has(dep.line);
   if(!affected)continue;
   check(['line','foot','mid','segment','vector','face'].includes(dep.op),'Unsupported dependency on adjusted point: '+dep.op);
   if(dep.op==='line'){
    check(!dep.path.every(p=>moving.has(p)),'Line endpoints cannot both move');
    const fixed=dep.path.find(p=>!moving.has(p)),start=dep.path.find(p=>moving.has(p));
    check(start===target.at,'Adjusted line requires a direct endpoint');
    const v=sub(start,fixed),d=adjust.direction,t=Math.max(adjust.bounds[0],Math.min(adjust.bounds[1],-dot(v,d)/dot(d,d)));
    check(length(add(v,mul(d,t)))>1e-8,'Adjusted line becomes degenerate');
    movingLines.add(dep.p);dep.p.dynamicPath=dep.path;
   }else if(dep.op==='foot'){
    check(dep.line&&movingLines.has(dep.line)&&!moving.has(dep.path[0]),'Adjusted projection requires a fixed source and moving line');
    dep.p.dynamicFoot={point:dep.path[0],line:dep.line};moving.add(dep.p.at);
   }else if(dep.op==='mid'){dep.p.dynamicMid=dep.path;moving.add(dep.p.at)}
   else dep.p.dynamicPath=dep.path;
  }
  const nameOf=at=>Object.keys(points).find(k=>points[k]===at);
  for(const p of parts){
   if(p.type==='point')p.pointName=nameOf(p.at);
   if(p.dynamicPath)p.dynamicPath=p.dynamicPath.map(nameOf);
   if(p.dynamicMid)p.dynamicMid=p.dynamicMid.map(nameOf);
   if(p.dynamicFoot)p.dynamicFoot={point:nameOf(p.dynamicFoot.point),line:p.dynamicFoot.line.dynamicPath};
  }
  extent=Math.max(extent,...Object.values(points).map(p=>3*length(p)));
  for(const t of adjust.bounds)extent=Math.max(extent,length(add(target.at,mul(adjust.direction,t))));
 }
 const controller=section||slide;
 if(slide)extent=Math.max(...slide.bounds.map(Math.abs));
 for(const {p,gate} of dependencies)if(gate)p.gate={t:gate.t,slope:gate.plane.moving?gate.slope:0};
 if(controller){
  check(!referencedPlanes.has(controller.plane),'Plane-plane meet cannot use a moving plane');
  const zero=[0,0,0];
  for(const {op,p,id,path,plane,hit} of dependencies){
   if(!plane?.moving&&!path.some(at=>slopes.has(at)))continue;
   check(!['cross','line','tetra'].includes(op),op+' cannot use a moving spatial point');
   if(hit)check(!path.some(at=>slopes.has(at)),'Line-plane meet requires fixed endpoints');
   const derivatives=path.map(at=>slopes.get(at)||zero);
   if(p.type!=='point'){p.pathSlopes=derivatives;continue}
   const [u,v]=derivatives;
   // Fixed normals and line directions make these dependencies affine in offset.
   let slope;
   if(op==='mid')slope=mul(add(u,v),.5);
   else if(hit)slope=mul(sub(path[1],path[0]),hit.slope);
   else {check(plane,'Line projection cannot depend on a moving plane point');slope=add(u,mul(plane.n,Number(!!plane.moving)-dot(u,plane.n)))}
   slopes.set(p.at,slope);
   p.slope=slope;
   p.pointName=id;
   for(const h of controller.bounds||[-section.r,section.r]){
    const end=add(p.at,mul(slope,h-controller.plane.offset));
    check(end.every(v=>Number.isFinite(v)&&Math.abs(v)<=100),'Moving point '+id+' exceeds ±100 coordinates');
    extent=Math.max(extent,length(end));
   }
  }
 }
 let size=0;
 for(const p of parts){
  check(!p.label||p.label.length<=24,'Use labels of up to 24 characters');
  const vertices=p.vertices||p.path||p.paths?.flat()||[];
  size+=vertices.length;
  for(const v of vertices)extent=Math.max(extent,length(v));
  extent=Math.max(extent,p.r||0,p.at?length(p.at):0,p.origin?length(p.origin)+1:0,p.type==='plane'&&!p.moving?Math.abs(p.offset)+1:0);
 }
 check(parts.filter(p=>p.symbol).length<=24,'Use up to 24 symbols');
 check(size<=740,'Reduce spatial sampling complexity');
 check(parts.some(p=>p.visible!==false),'Define visible geometry after space()');
 return {spec:{kind:'space',parts,extent:Math.max(extent,.001),observations,...(view?{view}:{}),...(slide?{slide}:{}),...(adjust?{adjust}:{})},seconds};
}
module.exports={spatialModel};
