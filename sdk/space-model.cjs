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
 const referencedPlanes=new Set();
 const objects=new Map(),parts=[],points={},observations={points};
 let extent=0,section,count=0,seconds=6;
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
  put({type:'point',at,...attrs},id);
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
  put({type:'wire',vertices,base:faces[0].map(i=>vertices[i]),edges:[...edges.values()],...attrs},id);
 }
 function command(c){
  const {id,args,op,mods}=c,[a,b,d]=args;
  if(['style','label','hide','show','time','names'].includes(op)){
   check(!id&&!mods.length,'Unexpected assignment or modifier');
   if(op==='time'){arity(c,1);seconds=value(a);check(seconds>=.5&&seconds<=30,'Use time from .5 to 30');return}
   if(op==='names'){for(const k of args.length?args:Object.keys(points))take(k,'point').label=k;return}
   const target=objects.get(a);check(target,'Unknown object '+a);
   if(op==='style'){arity(c,2);const {color}=style([b],false);check(color,'Expected semantic color');target.color=color}
   else if(op==='label'){arity(c,2);check(identifier.test(b),'Expected a label identifier');take(a,'point').label=b}
   else{arity(c,1);target.visible=op==='show'}
   return;
  }
  const isPoint=['point','foot','cross','mid'].includes(op);
  const attrs=style(mods.filter(m=>m!=='radius'&&m!=='hide'),isPoint);
  check(!mods.includes('radius')||op==='cut','Only a section accepts .radius');
  check(!attrs.fill||['cube','pyramid','face','tetra','plane','sphere','cut'].includes(op),'Unsupported fill');
  if(mods.includes('hide'))attrs.visible=false;
  switch(op){
   case 'point':arity(c,3);return point(id,args.map(value),attrs);
   case 'mid':case 'cross':arity(c,2);return point(id,op==='mid'?mul(add(get(a),get(b)),.5):cross(get(a),get(b)),attrs);
   case 'foot':{
    arity(c,2);const p=get(a),h=take(b,'plane');
    referencedPlanes.add(h);
    return point(id,add(p,mul(h.n,h.offset-dot(p,h.n))),attrs);
   }
   case 'plane':{
    arity(c,4);const h=plane(args.slice(0,3).map(value),value(args[3]));
    check(Math.abs(h.offset)<=100,'Plane exceeds scene limits');
    return put({type:op,...h,...attrs},id);
   }
   case 'meet':{
    arity(c,2);const x=take(a,'plane'),y=take(b,'plane'),v=cross(x.n,y.n);
    referencedPlanes.add(x);referencedPlanes.add(y);
    const direction=unit(v);
    const origin=mul(add(mul(cross(y.n,v),x.offset),mul(cross(v,x.n),y.offset)),1/dot(v,v));
    check(length(origin)<=100,'Intersection outside scene limits');
    observations.line={origin,direction};
    return put({type:'line',origin,direction,color:'secondary',...attrs},id);
   }
   case 'sphere':arity(c,1);return put({type:op,r:positive(a),...attrs},id);
   case 'cut':{
    arity(c,2);check(!section,'Use one moving section per scene');
    const sphere=take(a,'sphere'),h=take(b,'plane');
    check(Math.abs(h.offset)<=sphere.r+1e-10,'Plane misses the sphere');
    h.moving=true;
    section=put({type:'cut',r:sphere.r,plane:h,mark:mods.includes('radius'),...attrs},id);
    return;
   }
   case 'segment':case 'vector':case 'line':case 'face':{
    if(op==='face')arity(c,3,12);else arity(c,2);
    const path=args.map(get);
    if(op==='line'){
     const direction=unit(sub(path[1],path[0]));
     const origin=sub(path[0],mul(direction,dot(direction,path[0])));
     return put({type:op,origin,direction,...attrs},id);
    }
    return put({type:op,path,...attrs},id);
   }
   case 'tetra':arity(c,4);return wire(args.map(get),[[0,1,2],[0,1,3],[1,2,3],[2,0,3]],attrs,id);
   case 'cube':case 'pyramid':{
    arity(c,op==='cube'?1:2);
    const u=positive(a)/2,z=op==='cube'?-u:0;
    const base=[[-u,-u,z],[u,-u,z],[u,u,z],[-u,u,z]];
    if(op==='pyramid')return wire([...base,[0,0,positive(b)]],[[0,1,2,3],[0,1,4],[1,2,4],[2,3,4],[3,0,4]],attrs,id);
    return wire([...base,...base.map(([x,y])=>[x,y,u])],[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],attrs,id);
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
 check(!section||!referencedPlanes.has(section.plane),'A moving section plane cannot also define a fixed foot or line');
 let size=0;
 for(const p of parts){
  check(!p.label||p.label.length<=24,'Use labels of up to 24 characters');
  const vertices=p.vertices||p.path||p.paths?.flat()||[];
  size+=vertices.length;
  for(const v of vertices)extent=Math.max(extent,length(v));
  extent=Math.max(extent,p.r||0,p.at?length(p.at):0,p.origin?length(p.origin)+1:0,p.type==='plane'&&!p.moving?Math.abs(p.offset)+1:0);
 }
 check(size<=740,'Reduce spatial sampling complexity');
 check(parts.some(p=>p.visible!==false),'Define visible geometry after space()');
 return {spec:{kind:'space',parts,extent:Math.max(extent,.001),observations},seconds};
}
module.exports={spatialModel};
