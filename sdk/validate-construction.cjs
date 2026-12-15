// Normalize graph data, bound singularities and derive dependencies at compile time.
const {located}=require('./source-line.cjs');
const M=require('./source/construction-model.js');
const fail=s=>{throw TypeError(s)},check=(b,s)=>{if(!b)fail(s)};
function record(o,keys,name){check(o&&Object.getPrototypeOf(o)===Object.prototype&&Object.keys(o).every(k=>keys.includes(k)),'Invalid '+name);return o}
function num(v,name='number',limit=100){check(typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<=limit,'Invalid '+name);return v}
function pair(a,name='point'){check(Array.isArray(a)&&a.length===2,'Invalid '+name);return a.map(v=>num(v,name))}
function range(a){const [lo,hi]=pair(a,'range');check(hi-lo>=.001,'Expected increasing range');return [lo,hi]}
function text(v,name='label',max=100){check(typeof v==='string'&&v.trim()&&v.length<=max&&!/[\x00-\x1f]/.test(v),'Invalid '+name);return v}
function id(v){check(typeof v==='string'&&/^[A-Za-z][A-Za-z0-9_-]{0,39}$/.test(v)&&!['constructor','prototype'].includes(v),'Invalid ID');return v}
function arr(v,lo,hi,name){check(Array.isArray(v)&&v.length>=lo&&v.length<=hi,'Invalid '+name);return v}
const semantic=['primary','secondary','tertiary','quaternary','warning','ink','muted','grid'];
function color(v,d){v??=d;check(semantic.includes(v),'Unknown semantic role');return v}
const absmax=r=>Math.max(...r.map(Math.abs)),intAdd=(a,b)=>[a[0]+b[0],a[1]+b[1]],intSub=(a,b)=>[a[0]-b[1],a[1]-b[0]],intMul=(a,b)=>{const v=a.flatMap(x=>b.map(y=>x*y));return [Math.min(...v),Math.max(...v)]};
const distanceMax=(a,b)=>Math.hypot(...a.map((r,i)=>absmax(intSub(r,b[i]))));
const distanceMin=(a,b)=>Math.hypot(...a.map((r,i)=>Math.max(0,r[0]-b[i][1],b[i][0]-r[1])));
const fixed=p=>p.map(x=>[x,x]);
function validateConstruction(s,profile,allowFixed=false,tight=false){
 record(s,['id','title','viewport','coordinates','points','shapes','readouts','presets','traces','stableLabels','symbols'],'construction spec');
 const name=id(s.id),title=text(s.title,'title');record(s.viewport,['x','y'],'viewport');const viewport={x:range(s.viewport.x),y:range(s.viewport.y)};
 const coordinates=s.coordinates??'geometry';check(['geometry','cartesian'].includes(coordinates),'Invalid coordinate context');
 const by=new Map(),names=new Set(),groups=new Set();
 const claim=v=>{v=id(v);check(!names.has(v)&&v!=='none'&&v!=='reveal','Duplicate or reserved ID '+v);names.add(v);return v};
 const point=k=>{check(by.has(k),'Point dependency must be defined earlier: '+k);return by.get(k)};
 const refs=(a,n,m=n)=>arr(a,n,m,'point references').map(k=>point(k));
 const translation=n=>{
  let offset=[0,0];
  while(n.type==='affine'&&n.matrix[0][0]===1&&n.matrix[0][1]===0&&n.matrix[1][0]===0&&n.matrix[1][1]===1){
   offset=M.add(offset,n.offset);
   n=point(n.point);
  }
  return {anchor:n.id,offset};
 };
 const points=arr(s.points,1,48,'points').map(located(n=>{
  const common=['id','type','label','color','labelSide','visible','optional'];
  const allowed={fixed:['at'],free:['initial','domain','snap'],slider:['points','fraction','limits'],nearest:['points'],incenter:['points'],orthocenter:['points'],midpoint:['points','driver'],projection:['point','line'],inversion:['point','center','radius','draggable'],affine:['point','matrix','offset','radialBounds','driver'],contact:['points','radii','side'],meet:['points','finite'],'line-circle-intersection':['points','radii','side'],'circle-intersection':['points','radii','side']};
  check(Object.hasOwn(allowed,n?.type),'Unsupported point operator');record(n,[...common,...allowed[n.type]],'point');
  const key=claim(n.id),label=n.label===null?null:text(n.label??key,'point label',24),labelSide=n.labelSide??'above';check(['above','below','left','right','upperLeft','upperRight','lowerLeft','lowerRight'].includes(labelSide)||labelSide==='chord'&&n.type==='line-circle-intersection','Invalid label side');
  check(n.visible===undefined||typeof n.visible==='boolean','Invalid point visibility');
  const o={id:key,type:n.type,label,color:color(n.color,n.type==='free'||n.type==='slider'?'primary':'ink'),labelSide,visible:n.visible!==false,dependencies:[],bounds:null};
  let dependencies=[];
  if(n.type==='fixed'){o.at=pair(n.at);o.bounds=fixed(o.at)}
  if(n.type==='free'){
   const d=n.domain;check(d&&['box','annulus','circle','arc','segment'].includes(d.type),'Unknown point domain');
   if(d.type==='box'){record(d,['type','x','y','rules'],'box');o.domain={type:d.type,x:range(d.x),y:range(d.y)};o.bounds=[o.domain.x,o.domain.y];
    if(d.rules)o.domain.rules=arr(d.rules,1,8,'constraints').map(rule=>{
     if(rule.normal){
      record(rule,['normal','offset'],'half-plane');
      const normal=pair(rule.normal);check(M.norm(normal)>1e-8,'Invalid normal');
      return {normal,offset:num(rule.offset)};
     }
     record(rule,['center','min','max'],'distance constraint');
     const min=num(rule.min),max=rule.max===null?null:num(rule.max);
     check(min>=0&&(max===null||max>min),'Invalid distance constraint');
     return {center:pair(rule.center),min,max};
    });
   }
   else if(d.type==='segment'){
    record(d,['type','start','end'],'segment domain');
    const start=pair(d.start),end=pair(d.end);
    check(M.norm(M.sub(end,start))>.0001,'Degenerate segment');
    o.domain={type:d.type,start,end};
    o.bounds=start.map((a,i)=>[Math.min(a,end[i]),Math.max(a,end[i])]);
   }else if(d.type==='arc'){
    record(d,['type','center','radius','start','end'],'arc domain');
    const center=pair(d.center),radius=num(d.radius),start=num(d.start,'start',360),end=num(d.end,'end',720);
    check(radius>=.001&&end>start&&end-start<=360,'Invalid arc');
    o.domain={type:d.type,center,radius,start,end};
    o.bounds=center.map(v=>[v-radius,v+radius]);
   }
   else{record(d,d.type==='circle'?['type','center','radius']:['type','center','min','max'],'radial domain');const center=pair(d.center),min=num(d.type==='circle'?d.radius:d.min,'radius'),max=num(d.type==='circle'?d.radius:d.max,'radius');check(min>=.001&&max>=min,'Expected positive radial domain');o.domain=d.type==='circle'?{type:d.type,center,radius:max}:{type:d.type,center,min,max};o.bounds=center.map(v=>[v-max,v+max])}
   o.initial=pair(n.initial);check(M.norm(M.sub(M.constrain(o.initial,o.domain,o.initial),o.initial))<1e-8,'Initial point outside its constraint');
   o.snap=arr(n.snap??[],0,32,'snap points').map(v=>pair(v));check(o.snap.every(p=>M.norm(M.sub(M.constrain(p,o.domain,o.initial),p))<1e-8),'Snap point outside domain');
   o.dependencies=[key];
  }else if(n.type==='slider'){
   const [a,b]=dependencies=refs(n.points,2);
   const [lo,hi]=pair(n.limits),t=num(n.fraction);
   check(a.id!==b.id&&0<=lo&&lo<hi&&hi<=1&&t>=lo&&t<=hi,'Invalid moving slide bounds');
   o.points=n.points.slice();o.limits=[lo,hi];o.fraction=t;
   // The extrema of a convex interpolation over a bounded interval occur at its ends.
   o.bounds=a.bounds.map((axis,i)=>axis.map((v,j)=>{
    const at=k=>(1-k)*v+k*b.bounds[i][j];
    return j?Math.max(at(lo),at(hi)):Math.min(at(lo),at(hi));
   }));
  }else if(n.type==='incenter'||n.type==='nearest'){
   dependencies=refs(n.points,3);o.points=n.points.slice();
   o.bounds=[0,1].map(i=>[Math.min(...dependencies.map(p=>p.bounds[i][0])),Math.max(...dependencies.map(p=>p.bounds[i][1]))]);
  }else if(n.type==='orthocenter'){
   const [a,b,c]=dependencies=refs(n.points,3);
   check(a.at&&b.at,'Orthocenter needs a fixed base');
   const delta=M.sub(b.at,a.at),d=M.norm(delta);
   check(d>.0001,'Degenerate base');
   const u=M.mul(delta,1/d),v=[-u[1],u[0]];
   const project=axis=>c.bounds.reduce((r,range,i)=>intAdd(r,intMul(intSub(range,a.bounds[i]),[axis[i],axis[i]])),[0,0]);
   const x=project(u),y=project(v);
   check(y[0]>1e-8||y[1]<-1e-8,'Apex domain may cross the base');
   const f=t=>t*(d-t),xs=[f(x[0]),f(x[1])];
   if(x[0]<d/2&&x[1]>d/2)xs.push(d*d/4);
   const h=intMul([Math.min(...xs),Math.max(...xs)],[1/y[1],1/y[0]]);
   o.points=n.points.slice();
   o.bounds=a.bounds.map((r,i)=>intAdd(r,intAdd(intMul(x,[u[i],u[i]]),intMul(h,[v[i],v[i]]))));
  }else if(M.conditional(n)){
   dependencies=refs(n.points,n.type==='meet'?4:n.type==='line-circle-intersection'?3:2);
   o.points=n.points.slice();
   if(n.type==='meet'){
    if(n.finite!==undefined){check(n.finite===true,'Expected finite segment flag');o.finite=true}
    o.window=[viewport.x,viewport.y];
    o.bounds=o.window;
   }else{
    const lineCircle=n.type==='line-circle-intersection';
    const count=lineCircle||n.type==='contact'?1:2;
    o.radii=arr(n.radii,count,count,'intersection radii').map(r=>num(r,'radius'));
    check(o.radii.every(r=>r>0),'Expected positive radii');
    check(n.side===1||n.side===-1,'Select intersection side 1 or -1');
    o.side=n.side;
    o.bounds=dependencies[lineCircle?2:0].bounds.map(range=>intAdd(range,[-o.radii[0],o.radii[0]]));
   }
  }else if(n.type==='midpoint'){dependencies=refs(n.points,2);o.points=n.points.slice();o.bounds=dependencies[0].bounds.map((r,i)=>intMul(intAdd(r,dependencies[1].bounds[i]),[.5,.5]))}
  else if(n.type==='projection'){
   const p=point(n.point),[a,b]=refs(n.line,2);dependencies=[p,a,b];o.point=n.point;o.line=n.line.slice();
   const distance=distanceMin(a.bounds,b.bounds);
   if(distance<=.0001){
    const from=translation(a),to=translation(b);
    check(from.anchor===to.anchor&&M.norm(M.sub(from.offset,to.offset))>.0001,'Projection line may collapse; use separated point domains');
   }
   const D=distanceMax(a.bounds,p.bounds);
   o.bounds=a.bounds.map(r=>intAdd(r,[-D,D]));
   if(tight&&a.type==='fixed'&&b.type==='fixed'){
    // Orthogonal projection onto a fixed line is affine. Extremes occur at box corners.
    const d=M.sub(b.at,a.at),den=d[0]**2+d[1]**2;
    const t=p.bounds[0].flatMap(x=>p.bounds[1].map(y=>((x-a.at[0])*d[0]+(y-a.at[1])*d[1])/den));
    o.bounds=a.at.map((v,i)=>{const values=t.map(k=>v+k*d[i]);return [Math.min(...values),Math.max(...values)]});
   }
  }else if(n.type==='inversion'){
   const p=point(n.point),c=point(n.center);check(c.type==='fixed','Inversion center must be fixed in version 1');dependencies=[p,c];o.point=n.point;o.center=n.center;o.radius=num(n.radius,'inversion radius');check(o.radius>0,'Expected positive radius');
   let lower=distanceMin(p.bounds,c.bounds);if(p.type==='free'&&p.domain.center&&M.norm(M.sub(p.domain.center,c.at))<1e-10)lower=p.domain.min??p.domain.radius;
   check(lower>=.001,'Inversion domain may meet its center');const upper=o.radius*o.radius/lower;o.bounds=c.at.map(v=>[v-upper,v+upper]);
   check(n.draggable===undefined||typeof n.draggable==='boolean','Invalid inverse drag flag');o.draggable=!!n.draggable;if(o.draggable)check(p.type==='free','Inverse drag requires a free source point');
  }else if(n.type==='affine'){
   const p=point(n.point);dependencies=[p];o.point=n.point;o.matrix=arr(n.matrix,2,2,'matrix').map(v=>pair(v));o.offset=pair(n.offset??[0,0]);
   if(n.radialBounds!==undefined){
    // A row's range on a circle is its centre value ± radius times row length.
    // Opt in at expansion to keep historical fitted viewports reproducible.
    check(n.radialBounds===true&&p.domain?.type==='circle','Radial bounds require a circle control');
    o.bounds=o.matrix.map((row,i)=>{
     const center=M.dot(row,p.domain.center)+o.offset[i],reach=p.domain.radius*M.norm(row);
     return [center-reach,center+reach];
    });
   }else o.bounds=o.matrix.map((row,i)=>intAdd(row.reduce((r,k,j)=>intAdd(r,intMul([k,k],p.bounds[j])),[0,0]),[o.offset[i],o.offset[i]]));
  }
  const uncertain=dependencies.some(p=>M.conditional(p)||p.optional);
  if(n.optional!==undefined){
   check(n.optional===true&&uncertain&&['midpoint','projection','affine'].includes(n.type),'Invalid optional point');
   o.optional=true;
  }
  check(!uncertain||o.optional,'A conditional intersection needs an optional dependent point');
  if(n.driver!==undefined){
   check(dependencies.some(p=>p.id===n.driver&&p.type==='free')&&dependencies.every(p=>['fixed','free'].includes(p.type))&&new Set(dependencies).size===dependencies.length,'Invalid drive input');
   if(o.matrix){
    const [[a,b],[c,d]]=o.matrix;
    check(Math.abs(a*d-b*c)>1e-12,'Cannot drive a singular transform');
   }
   o.driver=n.driver;o.draggable=true;
  }
  if(dependencies.length)o.dependencies=[...new Set(dependencies.flatMap(p=>p.dependencies))];
  if(n.type==='slider')o.dependencies.push(key);
  check(o.bounds.flat().every(v=>Number.isFinite(v)&&Math.abs(v)<1e5),'Unbounded point '+key);by.set(key,o);return o;
 }));
 // A fixed source drawing still supports viewport navigation. A hidden
 // free input must never pass as a usable interactive control.
 const navigationOnly=tight&&!points.some(p=>p.type==='free'||p.type==='slider');
 check(allowFixed||navigationOnly||points.some(p=>p.type==='free'||p.type==='slider'),'At least one free point is required for interactive construction');
 if(tight&&!allowFixed&&!navigationOnly)check(points.some(p=>p.visible&&(p.type==='free'||p.type==='slider'||p.draggable)),'Interactive drawing needs a visible drag handle');
 // The renderer uses parameter keys derived from point IDs. Reject collisions.
 const parameters=points.filter(p=>p.type==='free').flatMap(p=>[p.id+'X',p.id+'Y']);check(new Set(parameters).size===parameters.length,'Duplicate state keys');
 const shapes=arr(s.shapes??[],0,64,'shapes').map(located(n=>{
  record(n,['id','type','points','center','radius','through','color','fill','dashed','toggle','showWhen','rounded'],'shape');
  const o={id:claim(n.id),type:n.type,color:color(n.color,'ink'),dashed:n.dashed??false,fill:n.fill==null?null:color(n.fill)};check(typeof o.dashed==='boolean','Invalid dash flag');
  let dep;
  if(n.type==='circle'){check(!('points'in n),'Unexpected circle points');dep=[point(n.center)];o.center=n.center;
   if(n.through!==undefined){check(n.radius===undefined,'Choose a rim point or radius');dep.push(point(n.through));o.through=n.through}
   else{o.radius=num(n.radius,'circle radius');check(o.radius>0,'Invalid circle radius')}
  }
  else{check(!('center'in n)&&!('through'in n)&&!('radius'in n),'Unexpected radius/center');check(['segment','vector','line','polygon','right-angle'].includes(n.type),'Unknown shape');dep=refs(n.points,n.type==='polygon'?3:n.type==='right-angle'?3:2,n.type==='polygon'?12:n.type==='right-angle'?3:2);o.points=n.points.slice()}
  if(n.rounded!==undefined){
   check(n.type==='polygon'&&typeof n.rounded==='boolean','Invalid rounded polygon');
   if(n.rounded)o.rounded=true;
  }
  if(n.toggle!==undefined){check(['segment','vector','line'].includes(n.type),'Only line shapes can toggle');o.toggle=id(n.toggle);groups.add(o.toggle)}
  if(n.showWhen!==undefined)o.showWhen=id(n.showWhen);
  o.dependencies=[...new Set(dep.flatMap(p=>p.dependencies))];o.static=!o.dependencies.length&&!o.showWhen&&!o.toggle;return o;
 }));
 for(const a of shapes)if(a.showWhen)check(groups.has(a.showWhen),'Unknown reveal group '+a.showWhen);
 check(groups.size<=12,'Too many reveal groups');
 const links=new Set([...points.filter(p=>p.visible).map(p=>p.id),...shapes.map(a=>a.id)]);
 const readouts=arr(s.readouts??[],0,8,'readouts').map(located((q,i)=>{
  record(q,['kind','point','points','label','link','signed','decimals'],'readout');check(['x','y','distance','distanceProduct','dot','area','angle'].includes(q.kind),'Unsupported readout');
  let bounds,kind=q.kind,precision='lengths';
  if(kind==='x'||kind==='y'){check(!('points'in q),'Unexpected readout points');check(!M.conditional(point(q.point))&&!point(q.point).optional,'A conditional intersection cannot define a readout');bounds=point(q.point).bounds[kind==='x'?0:1];precision='coordinates'}
  else{check(!('point'in q),'Unexpected readout point');const n={distance:2,distanceProduct:3,dot:4,area:3,angle:3}[kind],ps=refs(q.points,n,kind==='area'?12:n),b=ps.map(p=>p.bounds);
   check(!ps.some(p=>M.conditional(p)||p.optional),'A conditional intersection cannot define a readout');
   if(kind==='distance')bounds=[distanceMin(...b),distanceMax(...b)];
   if(kind==='distanceProduct'){let hi=distanceMax(b[0],b[1])*distanceMax(b[0],b[2]);bounds=[0,hi];const center=ps[0],a=ps[1],c=ps[2],v=a.type==='inversion'?a:c.type==='inversion'?c:null;if(v&&v.center===center.id&&v.point===(v===a?c.id:a.id))bounds=[v.radius**2,v.radius**2]}
   if(kind==='dot'){bounds=[0,0];for(let j=0;j<2;j++)bounds=intAdd(bounds,intMul(intSub(b[1][j],b[0][j]),intSub(b[3][j],b[2][j])))}
   if(kind==='area'){precision='areas';let hi=b.reduce((s,p,j)=>s+absmax(intSub(intMul(p[0],b[(j+1)%b.length][1]),intMul(p[1],b[(j+1)%b.length][0]))),0)/2;bounds=q.signed?[-hi,hi]:[0,hi]}
   if(kind==='angle'){precision='angles';bounds=[0,180]}
  }
  check(q.signed===undefined||kind==='area'&&typeof q.signed==='boolean','Invalid signed quantity');check(bounds.every(v=>Number.isFinite(v)&&Math.abs(v)<1e7),'Readout exceeds supported range');
  check(links.has(q.link),'Readout must link to visible artwork');const decimals=q.decimals??profile?.precision[precision]??(precision==='angles'?1:2);check(Number.isInteger(decimals)&&decimals>=0&&decimals<=4,'Invalid precision');
  return {id:'quantity-'+i,kind,point:q.point,points:q.points,label:text(q.label,'readout label',30),link:q.link,signed:!!q.signed,decimals,range:bounds,precision};
 }));
 const spec={id:name,title,viewport,coordinates,points,shapes,groups:[...groups],readouts,presets:[]},initial=M.initial(spec);
 const vals=M.evaluate(spec,initial);for(const p of points)if(p.visible&&vals[p.id])check(vals[p.id].every((v,i)=>v>=viewport[i?'y':'x'][0]&&v<=viewport[i?'y':'x'][1]),'Initial point outside viewport: '+p.id);
 if(s.stableLabels!==undefined){
  check(typeof s.stableLabels==='boolean','Expected a boolean for stableLabels');
  if(s.stableLabels)spec.stableLabels=true;
 }
 if(s.symbols!==undefined){
  const {readSymbol}=require('./smart-labels.cjs'),seen=new Set(),symbolNames=new Set();
  spec.symbols=arr(s.symbols,1,24,'symbols').map(item=>{
   record(item,['id','target','text','side','note'],'symbol');
   const name=id(item.id),target=by.get(item.target)||shapes.find(shape=>shape.id===item.target);
   check(target&&(by.has(item.target)||['line','segment','vector','circle'].includes(target.type)),'Invalid symbol target');
   check(!seen.has(item.target)&&!symbolNames.has(name),'Expected unique symbol names and targets');
   seen.add(item.target);
   symbolNames.add(name);
   const fallback=target.type==='line-circle-intersection'?(target.side===1?'right':'left'):target.type==='circle-intersection'?(target.side===1?'above':'below'):undefined;
   check(item.side===undefined||['above','below','left','right'].includes(item.side),'Invalid symbol side');
   check(item.note===undefined||item.note===true&&by.has(item.target),'Invalid note anchor');
   return {id:name,target:item.target,...(item.note?{note:true}:{}),text:readSymbol(item.text),side:item.side??fallback};
  });
 }
 const warnings=[];for(const p of points)if(p.visible&&p.bounds.some((r,i)=>r[0]<viewport[i?'y':'x'][0]||r[1]>viewport[i?'y':'x'][1]))warnings.push('Conservative bounds for '+p.id+' extend outside viewport');
 if(s.traces){
  let vertices=0;
  spec.traces=arr(s.traces,1,260,'traces').map(item=>{
   record(item,['color','dashed','samples','closed','filled'],'trace');
   check(typeof item.dashed==='boolean','Invalid trace style');
   const samples=arr(item.samples,2,257,'trace samples').map(p=>pair(p));
   vertices+=samples.length;
   check(vertices<=4*257+256*5,'Trace vertex budget exceeded');
   for(const [x,y] of samples)check(x>=viewport.x[0]&&x<=viewport.x[1]&&y>=viewport.y[0]&&y<=viewport.y[1],'Trace leaves the viewport. Widen view().');
   if(item.closed!==undefined||item.filled!==undefined)
    check(item.closed===true&&typeof item.filled==='boolean'&&samples.length>=3,'Invalid closed trace');
   return {samples,color:color(item.color,'muted'),dashed:item.dashed,...(item.closed?{closed:true,filled:item.filled}:{})};
  });
 }
 spec.warnings=warnings;
 // A preset assigns only bounded free-point coordinates and one reveal group.
 spec.presets=arr(s.presets??[],0,24,'presets').map(v=>{
  record(v,['name','points','reveal'],'preset');const p={};check(v.points&&Object.getPrototypeOf(v.points)===Object.prototype,'Expected preset points');for(const k of Object.keys(v.points).sort()){const value=v.points[k],q=point(k);check(q.type==='free','Preset can only change a free point');const x=pair(value);check(M.norm(M.sub(M.constrain(x,q.domain,q.initial),x))<1e-8,'Preset outside point domain');p[k+'X']=x[0];p[k+'Y']=x[1]}
  if(v.reveal!==undefined){check(v.reveal==='none'||groups.has(v.reveal),'Unknown preset reveal group');p.reveal=v.reveal}return [text(v.name,'preset name',40),p];
 });
 check(new Set(spec.presets.map(p=>p[0])).size===spec.presets.length,'Duplicate preset name');return spec;
}
module.exports={validateConstruction};
