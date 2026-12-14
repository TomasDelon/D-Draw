// A single expression drives the tangent and the ordinate in the second view.
module.exports=function calculus(source,api,symbolic){
 const {line,arrow,dot,path,label,blue,teal,gold,muted,args,expr}=api;
 const mark=source.endsWith('.extrema()');
 if(mark)source=source.slice(0,-10);
 const fields=args(source.slice(11,-1));
 if(!source.endsWith(')')||fields.length!==3)throw TypeError('Expected derivative(expression,min,max)');
 const [raw,left,right]=fields,a=expr(left,[])(),b=expr(right,[])();
 if(!(b-a>=.001&&b-a<=100&&Math.abs(a)<=1000))throw RangeError('Choose an increasing interval of width .001 to 100');
 const watch=[];
 expr(raw,['x'],watch);
 const {parse,compile,derivative}=symbolic(),tree=parse(raw);
 function validate(node){
  if(node.op==='abs')throw RangeError('Choose a smooth function without abs');
  if(node.op==='^'&&node.b.op!=='number')throw TypeError('Use a numeric exponent in derivative()');
  if(node.a)validate(node.a);
  if(node.b)validate(node.b);
 }
 validate(tree);
 const f=compile(tree),d=compile(derivative(tree));
 const error=()=>new RangeError('Choose a smooth function throughout the interval');
 const sample=q=>{
  const x=a+(b-a)*q,value=f({x}),slope=d({x});
  if(!(Math.abs(value)<1e8&&Math.abs(slope)<1e8))throw error();
  return {x,value,slope};
 };
 const N=400,rows=Array.from({length:N+1},(_,i)=>sample(i/N));
 for(let i=1;i<=N;i++){
  const l=rows[i-1],r=rows[i];
  if(watch.some(g=>g(l.x)*g(r.x)<=0))throw error();
 }
 const X=q=>40+288*q,dx=360,sx=288/(b-a);
 function panel(key,offset,color,symbol){
  const max=Math.max(...rows.map(p=>Math.abs(p[key])));
  const scale=max>1e-10?128/max:1;
  const Y=y=>180-y*scale;
  const x0=offset+X(-a/(b-a));
  return {Y,scale,svg:arrow(offset+20,180,offset+345,180,muted,1)
   +(a<=0&&b>=0?arrow(x0,336,x0,24,muted,1):'')
   +path(rows.map((p,i)=>[offset+X(i/N),Y(p[key])]),color,2)
   +label(offset+40,26,'f',color).replace('>f<','>'+symbol+'<')};
 }
 const leftPanel=panel('value',0,blue,'f'),rightPanel=panel('slope',dx,teal,'f′');
 let fixed=leftPanel.svg+rightPanel.svg;
 // Only interior sign changes are extrema. Skip a zero sample so a root
 // exactly on a mesh vertex is counted once and x³ is never a minimum.
 const extrema=[],labels=[];
 if(mark){
  let previous,lastLabel=-Infinity;
  for(const row of rows){
   if(row.slope===0)continue;
   if(previous&&Math.sign(previous.slope)!==Math.sign(row.slope)){
    let l=previous.x,r=row.x;
    for(let i=0;i<50;i++){
     const x=(l+r)/2;
     if(Math.sign(d({x}))===Math.sign(previous.slope))l=x;else r=x;
    }
    const x=(l+r)/2,value=f({x}),maximum=row.slope<0;
    if(!Number.isFinite(value)||!(Math.abs(d({x}))<1e-6))throw error();
    extrema.push({x,value,kind:maximum?'maximum':'minimum'});
    if(extrema.length>16)throw RangeError('Too many extrema. Shorten the interval.');
    const u=X((x-a)/(b-a)),v=leftPanel.Y(value);
    fixed+=line(u-16,v,u+16,v,gold,1.3)+dot(u,v,gold,3.4)+dot(u+dx,180,gold,3.4);
    if(api.annotations==='details'&&u-lastLabel>=85){
     const fmt=n=>String(+n.toPrecision(4)).replace('-','−');
     const text='('+fmt(x)+', '+fmt(value)+')';
     const width=5*text.length;
     if(u>width&&u+width<355&&Math.abs(u-(40-a*sx))>width){
      const center=v+(maximum?-23:23);
      labels.push({u,center,width});
      fixed+=label(u,center,text,gold);
      lastLabel=u;
     }
    }
   }
   previous=row;
  }
 }
 function frame(q){
  const p=sample(q),x=X(q),y=leftPanel.Y(p.value),z=rightPanel.Y(p.slope);
  const angle=Math.atan2(-p.slope*leftPanel.scale,sx);
  const u=Math.cos(angle),v=Math.sin(angle);
  const end=sign=>{
   let range=Math.min(68,(sign>0?344-x:x-18)/u,(sign*v>0?340-y:y-20)/Math.abs(v));
   // The distance from the contact point to the padded text box gives
   // a continuous conservative length. Relax it when pointing away.
   for(const box of labels){
    const dx=box.u-x,dy=box.center-y;
    const distance=Math.hypot(Math.max(0,Math.abs(dx)-box.width),Math.max(0,Math.abs(dy)-13));
    const away=Math.max(0,-sign*(dx*u+dy*v)-Math.abs(u)*box.width-Math.abs(v)*13);
    range=Math.min(range,distance+away*2);
   }
   return [x+sign*range*u,y+sign*range*v];
  };
  const handles=[[x,y],[x+dx,z]].map(at=>({at,action:'edit',hit:20,domain:[a,b]}));
  const svg=fixed+line(...end(-1),...end(1),gold,1.8)
   +line(x,180,x,y,muted,1,'4 4')+line(x+dx,180,x+dx,z,gold,1.4,'4 4')
   +dot(x,y,gold,4)+dot(x+dx,z,gold,4);
  return {svg,handles,observations:{...p,...mark?{extrema}:{},loopCloses:false}};
 }
 const initial=mark ? .5 : .69;
 return {frame,initial,poster:initial,seek:(x,y,t,start)=>(x-(start.x>360?dx:0)-40)/288,
  describe:o=>'Input '+o.x.toFixed(3)+', slope '+o.slope.toFixed(3)};
};
