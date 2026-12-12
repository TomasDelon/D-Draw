// Orthographic 3D scenes. The right panel is always a second mathematical view.
(()=>{
const {PI:π,cos,sin,sqrt,abs,hypot,atan2,max,min}=Math,τ=2*π;
const digits=g=>g.zoom>=2.5?4:g.zoom>=1.5?3:2;
const range=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
const sample=(n,a,b,f)=>range(n+1,i=>f(a+(b-a)*i/n));
const dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0);
const mix=(a,b,t)=>a.map((x,i)=>x+t*(b[i]-x));
const shift=(p,v,k=1)=>p.map((x,i)=>x+v[i]*k);
const L=[164,176],R=[475,176];
function camera({az,el},scale){
 const u=[-sin(az),cos(az),0],v=[-sin(el)*cos(az),-sin(el)*sin(az),cos(el)],n=[cos(el)*cos(az),cos(el)*sin(az),sin(el)];
 const project=p=>[L[0]+scale*dot(p,u),L[1]-scale*dot(p,v)];
 const inverse=(p,d=0)=>n.map((q,i)=>q*d+((p[0]-L[0])*u[i]-(p[1]-L[1])*v[i])/scale);
 return {project,n,inverse};
}
function layout(g,left,right){
 g.line([320,44],[320,308],'light',{w:1});
 g.text([164,330],left,'muted',{size:16});
 g.text([475,330],right,'muted',{size:16});
}
const soft={w:1.2,opacity:.55},hidden={w:1.4,dash:'4 5',opacity:.46};
function splitCurve(g,pts,P,visible,color,key,width=2,alpha=1){
 let front=visible(pts[0]),line=[P(pts[0])];
 function stroke(){if(line.length>1)g.poly(line,color,{key,w:width,opacity:alpha,...(front?{}:{dash:'4 4',opacity:alpha*.46,w:width*.78})})}
 for(let i=1;i<pts.length;i++){
  const here=visible(pts[i]);line.push(P(pts[i]));
  if(here!==front){stroke();front=here;line=[P(pts[i])]}
 }
 stroke();
}
function squareGrid(g,c,a){
 const [x,y]=c;
 const divs=g.zoom>=2.5?10:g.zoom>=1.5?4:2;
 for(let i=-divs;i<=divs;i++){
  const d=i*a/divs,style={w:i?1:1.2,opacity:i?.56:.75};
  g.line([x-a,y+d],[x+a,y+d],i?'light':'muted',style);
  g.line([x+d,y-a],[x+d,y+a],i?'light':'muted',style);
 }
 g.text([x+a+12,y],'x','muted',{italic:true});g.text([x,y-a-12],'y','muted',{italic:true});
 if(g.zoom>=1.5){
  g.text([x+a,y+10],'1','muted',{size:13});g.text([x-10,y-a],'1','muted',{size:13});
  if(g.zoom>=2.5)for(const i of [-.5,.5]){
   g.text([x+i*a,y+9],String(i),'muted',{size:13});g.text([x-11,y-i*a],String(i),'muted',{size:13});
  }
 }
}
function unitDisc(u,v){
 const m=max(1,hypot(u,v));return [u/m,v/m];
}
const points=range(8,k=>range(3,i=>(k>>i)&1?1:-1)),edges=[],faces=[];
for(const p of points) for(let i=0;i<3;i++)if(p[i]<0){
 const q=p.slice();q[i]=1;edges.push([p,q,i]);
}
for(let i=0;i<3;i++)for(const d of [-1,1]){
 const face=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>{
  const p=[];p[i]=d;p[(i+1)%3]=a;p[(i+2)%3]=b;return p;
 });
 faces.push({i,d,face});
}
function cube(g,P,n,mode,key,insert){
 const front=faces.filter(({i,d})=>n[i]*d>1e-8);
 function strokes(show){
  for(const [a,b,i]of edges){
   const visible=a.some((v,j)=>i!==j&&n[j]*v>1e-8);
   if(visible===show)g.line(P(a),P(b),show?'ink':'muted',{key,...(show?{w:1.7}:hidden)});
  }
 }
 if(mode!==2)strokes(false);
 if(mode!==1)for(const {i,face}of front)g.poly(face.map(P),'none',{closed:true,fill:'blue',fillOpacity:[.26,.13,.06][i]*(mode===2?1.85:1),key});
 if(insert)insert();
 strokes(true);
}
function hull(pts){
 const a=pts.slice().sort(([x,y],[a,b])=>x-a||y-b);
 function half(list){
  const h=[];
  for(const p of list){
   while(h.length>1){
    const [u,v]=h.at(-2),[x,y]=h.at(-1);
    if((x-u)*(p[1]-v)-(p[0]-u)*(y-v)>1e-5)break;
    h.pop();
   }
   h.push(p);
  }
  h.pop();return h;
 }
 return [...half(a),...half(a.reverse())];
}
const iso={az:-π/4,el:Math.asin(1/sqrt(3))};
add({
 id:'cube-shadow',group:'Space',title:'The shadow of a cube',orbit:true,
 hint:'Drag the blue point to rotate the cube. Click an edge to switch between glass, wireframe and solid faces.',
 note:'Each visible face of a unit cube contributes the absolute value of one component of the viewing direction. The largest shadow has area √3.',
 initial:{az:-1.13,el:.44,style:0},
 presets:[['Face on',{az:-π/2,el:0}],['Edge on',{az:-π/4,el:0,style:1}],['Largest shadow',{...iso,style:2}],['Above',{az:0,el:π/2}]],
 draw(s,g){
  const {project:P,n}=camera(s,78),projected=points.map(P),area=n.reduce((t,v)=>t+abs(v),0);
  const shadow=hull(projected).map(p=>shift(R,[p[0]-L[0],p[1]-L[1]],.95));
  layout(g,['Glass','Wireframe','Solid'][s.style],'Orthogonal shadow');
  g.link('edges','Cube edges','The dashed edges lie behind the visible faces. Click to cycle through three surface styles.');
  g.link('view','Viewing direction','Rotate the cube to change the components of its unit viewing direction.');
  g.link('area','Projected area','The visible unit faces project into non-overlapping parallelograms.');
  cube(g,P,n,s.style,'edges');
  const drag=(p,start,b)=>{
   const a=b.az-.012*(p[0]-start[0]),e=b.el+.012*(p[1]-start[1]);
   const step=π/4;
   return {az:g.snap(a,[Math.round(a/step)*step],.037/g.zoom,'45° steps'),el:g.snap(g.clamp(e,-π/2,π/2),[-π/2,-iso.el,0,iso.el,π/2],.037/g.zoom,'Standard elevation')};
  };
  for(const [a,b]of edges)if(s.style!==2||a.some((v,j)=>a[j]===b[j]&&n[j]*v>1e-8))
    g.target('edges',[P(a),P(b)],'Click for surface style or drag to rotate',drag,{click:st=>({style:(st.style+1)%3})});
  const corner=P(points.reduce((a,b)=>dot(a,n)>dot(b,n)?a:b));
  g.dot(corner,'blue',{key:'view',r:4.5});g.handle('view',corner,'Rotate the cube',drag);
  g.poly(shadow,'gold',{key:'area',closed:true,fill:'gold',fillOpacity:.16,w:2.4});
  if(g.zoom>=1.5){
   for(const {i,d,face}of faces)if(n[i]*d>.0001){
    const q=face.map(p=>shift(R,[P(p)[0]-L[0],P(p)[1]-L[1]],.95));
    g.poly(q,'gold',{closed:true,key:'area',w:1.1,dash:'3 3'});
    if(g.zoom>=2.5&&abs(n[i])>.2)g.text(mix(q[0],q[2],.5),g.f(abs(n[i]),3),'ink',{size:15,key:'area'});
   }
  }
  g.formula(['view','n ≈ ('+n.map(v=>g.f(v,digits(g))).join(', ')+')','blue'],'    ',['area','A = |n₁| + |n₂| + |n₃| ≈ '+g.f(area,3),'gold']);
 }
});

function section(d){
 const vertices=[];
 for(const [a,b]of edges){
  const t=(d-a[0]-a[1]-a[2])/2;
  if(t<0||t>1)continue;
  const p=mix(a,b,t);
  if(!vertices.some(q=>q.every((v,j)=>abs(p[j]-v)<1e-8)))vertices.push(p);
 }
 const uv=([x,y,z])=>[(x-y)/sqrt(2),(x+y-2*z)/sqrt(6)];
 const theta=p=>atan2(...uv(p).reverse());
 vertices.sort((p,q)=>theta(p)-theta(q));
 const flat=vertices.map(uv);
 const area=flat.reduce((a,[u,v],i)=>{const [x,y]=flat[(i+1)%flat.length];return a+(u*y-v*x)/2},0);
 return {vertices,flat,area};
}
add({
 id:'cube-section',group:'Space',title:'A diagonal slice',orbit:true,
 hint:'Move the point on the vertical scale. Find where the hexagon becomes a triangle, then shrink it to a point.',
 note:'The cube has coordinates from −1 to 1. A slice by x + y + z = d changes shape at d = ±1 and collapses at d = ±3.',
 initial:{az:-.29,el:.65,d:.38},
 presets:[['Regular hexagon',{d:0}],['Transition',{d:1}],['Triangle',{d:-1.85}],['Single vertex',{d:3}]],
 draw(s,g){
  const {project:P,n}=camera(s,78),{vertices,flat,area}=section(s.d);
  const Q=([x,y])=>[456+68*x,176-68*y],V=vertices.map(P),F=flat.map(Q);
  const title=F.length===6?'Hexagon':F.length===3?'Triangle':'Point';
  layout(g,'Oblique plane',title+' in the plane');
  g.link('cut','Plane position','The signed distance from the centre is d divided by √3.');
  g.link('slice','True area','The right view looks straight down the plane normal, eliminating foreshortening.');
  g.link('shape','Intersection vertices','Each point belongs both to a cube edge and to the cutting plane.');
  const drag=(p,start,b)=>({d:g.snap(g.clamp(b.d-(p[1]-start[1])/40,-3,3),[-3,-1,0,1,3],.09/g.zoom)});
  const drawPoly=poly=>{
   if(poly.length>1)g.poly(poly,'gold',{closed:true,fill:'gold',fillOpacity:.22,key:'slice',w:2.5});
   if(poly.length===1)g.circle(poly[0],6,'gold',{w:1,key:'slice'});
   for(const p of poly)g.dot(p,'gold',{r:poly.length===1?5:3.2,key:'shape'});
  };
  cube(g,P,n,0,null,()=>drawPoly(V));
  drawPoly(F);
  for(const poly of [V,F])if(poly.length>1)g.target('slice',[...poly,poly[0]],'Slide the plane vertically',drag,{cursor:'ns-resize'});
  if(g.zoom>=1.5&&F.length>1){
   for(const p of F)g.line(Q([0,0]),p,'gold',{w:1,dash:'3 3',opacity:.8,key:'slice'});
   if(g.zoom>=2.5)F.forEach((p,i)=>{
    const q=F[(i+1)%F.length],len=hypot(q[0]-p[0],q[1]-p[1]);
    if(len>45)g.text(mix(Q([0,0]),mix(p,q,.5),.86),g.f(len/68),'ink',{size:13,key:'shape'});
   });
  }
  const rail=d=>[601,176-40*d],pt=rail(s.d);
  g.line(rail(-3),rail(3),'muted',{w:1.4,key:'cut'});
  for(const d of [-3,-1,0,1,3]){
   g.line(rail(d),shift(rail(d),[-6,0]),'muted',{w:1});
   g.text(shift(rail(d),[-11,0]),String(d),'muted',{size:14,anchor:'end'});
  }
  g.text([601,36],'d','blue',{italic:true});
  g.dot(pt,'blue',{key:'cut'});g.handle('cut',pt,'Set the plane position',drag,{cursor:'ns-resize'});
  g.formula(['cut','x + y + z ≈ '+g.f(s.d,digits(g)),'blue'],'    ',['shape',title,'ink'],'    ',['slice','A ≈ '+g.f(area,3),'gold']);
 }
});
add({
 id:'sphere-point',group:'Space',title:'One shadow, two heights',orbit:true,
 hint:'Drag either point. Click the rim of the right disk to switch between the upper and lower hemispheres.',
 note:'Inside the disk, one pair (x, y) corresponds to two heights on the unit sphere. They coincide on the equator. A hollow point lies behind the sphere.',
 initial:{az:-1.08,el:.45,x:.46,y:-.4,z:sqrt(1-.46**2-.4**2),side:1},
 presets:[['North pole',{x:0,y:0,z:1}],['Equator',{x:1,y:0,z:0}],['Below',{side:-1,z:-sqrt(1-.46**2-.4**2)}]],
 draw(s,g){
  const r=118,{project:P,n,inverse}=camera(s,r),q=[s.x,s.y,s.z],q0=[s.x,s.y,0],Q=([x,y])=>[475+x*r,176-y*r];
  const vis=p=>dot(p,n)>=-1e-8;
  layout(g,'Unit sphere','View along the z-axis');
  g.link('surface','Surface point','The point stays on the sphere. A drag preserves the near or far side of the current view.');
  g.link('xy','Projected radius','The shadow is always inside or on the unit disk.');
  g.link('height','Signed height','Click the circle on the right to change the sign of z.');
  g.circle(L,r,'ink',{fill:'blue',fillOpacity:.045,w:1.5});
  const angle=π/(g.zoom>=2.5?12:g.zoom>=1.5?6:3);
  for(let a=0;a<π-.01;a+=angle){
   const pts=sample(96,0,τ,t=>[cos(a)*cos(t),sin(a)*cos(t),sin(t)]);
   splitCurve(g,pts,P,vis,'muted',null,1,.56);
  }
  for(let a=-π/2+angle/2;a<π/2;a+=angle/2){
   const eq=abs(a)<.01;
   splitCurve(g,sample(96,0,τ,t=>[cos(a)*cos(t),cos(a)*sin(t),sin(a)]),P,vis,eq?'blue':'muted',eq?'height':null,eq?1.9:1,eq?1:.48);
  }
  g.line(L,P(q0),'blue',{w:2,key:'xy'});
  g.line(P(q0),P(q),'gold',{w:2.3,dash:'4 3',key:'height'});
  g.line(L,P(q),'ink',{w:1.6,key:'surface'});
  g.dot(L,'ink',{r:3});g.dot(P(q0),'blue',{r:3.5,key:'xy'});
  if(vis(q))g.dot(P(q),'gold',{key:'surface',r:5});
  else g.circle(P(q),5,'gold',{key:'surface',w:2.2,fill:'paper',fillOpacity:1});
  g.handle('surface',P(q),'Move on this side of the sphere',(p,start,b)=>{
   const [u,v]=unitDisc((p[0]-L[0])/r,(p[1]-L[1])/r);
   const sign=dot([b.x,b.y,b.z],n)>=-1e-8?1:-1;
   const [x,y,z]=inverse([164+u*r,176+v*r],sign*sqrt(max(0,1-u*u-v*v)));
   return {x,y,z,side:z<0?-1:1};
  });
  squareGrid(g,R,r);
  const rim=sample(96,0,τ,t=>Q([cos(t),sin(t)]));
  g.circle(R,r,'blue',{fill:'blue',fillOpacity:.05,w:1.9,key:'height'});
  g.target('height',rim,'Reflect across the equator',null,{click:b=>({side:-b.side,z:-b.z})});
  g.line(R,Q(q),'blue',{key:'xy',w:2.4});
  g.dot(Q(q),'blue',{key:'xy',r:5});
  g.handle('xy',Q(q),'Move the shadow inside the disk',p=>{
   const [x,y]=unitDisc(g.snap((p[0]-475)/r,[-1,-.5,0,.5,1],.03/g.zoom),g.snap((176-p[1])/r,[-1,-.5,0,.5,1],.03/g.zoom));
   return {x,y,z:s.side*sqrt(max(0,1-x*x-y*y))};
  });
  g.formula(['surface','x² + y² + z² = 1','ink'],'    ',['xy','r ≈ '+g.f(hypot(s.x,s.y),3),'blue'],'    ',['height','z ≈ '+g.f(s.z,3),'gold']);
 }
});
add({
 id:'helix',group:'Space',title:'A helix becomes a sine wave',orbit:true,
 hint:'Slide the point on either curve. Compare the heights one complete turn apart.',
 note:'The helix climbs at a constant rate while its y-coordinate repeats every 2π. Rotating the camera leaves the graph unchanged.',
 initial:{az:-.88,el:.38,t:1.55*π},
 presets:[['First peak',{t:π/2}],['Second peak',{t:2.5*π}],['Side view',{az:0,el:0}],['Top view',{el:π/2,t:π}]],
 draw(s,g){
  const {project:P}=camera(s,78),H=t=>[cos(t),sin(t),1.5*(t/τ-1)],Q=t=>[355+t*60/π,176-80*sin(t)],T=τ*2;
  const p=H(s.t),q=Q(s.t),n=g.zoom>=2.5?300:180;
  layout(g,'Two turns','y as a function of t');
  g.link('path','Helix','Every full revolution increases z by 1.5.');
  g.link('sine','Sine wave','The horizontal axis is the angle in radians. The vertical axis is the second coordinate.');
  g.link('phase','Phase','The two points share one parameter t.');
  g.link('value','Sine value','A full turn returns y to the same value.');
  g.line(P([0,0,-1.5]),P([0,0,1.5]),'muted',soft);
  for(const z of [-1.5,0,1.5,p[2]])g.poly(sample(80,0,τ,a=>P([cos(a),sin(a),z])),'muted',{...hidden,key:'path'});
  g.line(P([0,0,p[2]]),P(p),'gold',{w:1.8,key:'phase'});
  if(g.zoom>=1.5){
   for(let a=0;a<τ;a+=g.zoom>=2.5?π/4:π/2)
    g.line(P([cos(a),sin(a),-1.5]),P([cos(a),sin(a),1.5]),'light',{w:1});
  }
  const curve=sample(n,0,T,t=>P(H(t))),graph=sample(n,0,T,Q);
  g.poly(curve,'blue',{w:2.5,key:'path'});
  g.poly(sample(max(1,Math.ceil(n*s.t/T)),0,s.t,t=>P(H(t))),'gold',{w:2.5,key:'phase'});
  const snap=t=>g.snap(g.clamp(t,0,T),range(9,i=>i*π/2),.04/g.zoom,'Quarter turn');
  function near(p,start,b){
   let best=b.t,loss=Infinity;
   for(let i=0;i<=480;i++){
    const t=i*T/480,[x,y]=P(H(t));
    const err=(x-p[0])**2+(y-p[1])**2+.45*(t-b.t)**2;
    if(err<loss){best=t;loss=err}
   }
   return {t:snap(best)};
  }
  g.target('path',curve,'Trace the helix',near);
  g.dot(P(p),'gold',{key:'phase',r:5});g.handle('phase',P(p),'Slide along the helix',near);
  for(const i of [-1,1]){
   g.line([355,176-80*i],[595,176-80*i],'light',{w:1});
   g.text([347,176-80*i],String(i),'muted',{anchor:'end',size:14});
  }
  const count=g.zoom>=2.5?16:g.zoom>=1.5?8:4;
  for(let i=0;i<=count;i++){
   const x=355+i*240/count;
   g.line([x,96],[x,256],i?'light':'muted',{w:1});
   if(i%(count/4)===0){
    const k=4*i/count;
    g.text([x,273],['0','π','2π','3π','4π'][k],'muted',{size:15});
   }
  }
  g.line([355,176],[605,176],'muted',{w:1.2});
  g.text([610,176],'t','muted',{italic:true});
  g.poly(graph,'green',{w:2.5,key:'sine'});
  g.line([q[0],176],q,'gold',{w:2.2,key:'value'});
  g.line([355,q[1]],q,'green',{w:1,dash:'4 4',key:'sine'});
  const slide=(p,start,b)=>({t:snap(b.t+(p[0]-start[0])*π/60)});
  g.target('sine',graph,'Scrub the phase',slide,{cursor:'ew-resize'});
  g.dot(q,'gold',{key:'value',r:5});g.handle('value',q,'Slide horizontally',slide,{cursor:'ew-resize'});
  g.formula(['phase','t ≈ '+g.f(s.t/π,3)+'π','gold'],'    ',['sine','y = sin t','green'],['value',' ≈ '+g.f(p[1],3),'gold'],'    ',['path','z ≈ '+g.f(p[2],3),'blue']);
 }
});
add({
 id:'saddle',group:'Space',title:'Tangent plane and contours',orbit:true,
 hint:'Drag the point on the contour map. At the origin the tangent plane is horizontal, but the surface crosses it.',
 note:'For f(x, y) = (x² − y²)/2, the gradient (x, −y) is perpendicular to the contour through each regular point. The origin is a saddle.',
 initial:{az:-.3,el:.76,x:.48,y:-.36},
 presets:[['Saddle point',{x:0,y:0}],['Flat diagonal',{x:-.52,y:-.52}],['Uphill',{x:.72,y:0}],['Downhill',{x:0,y:.72}]],
 draw(s,g){
  const {project:P}=camera(s,83),Q=([x,y])=>[475+116*x,176-116*y],B=(x,y)=>[x,y,(x*x-y*y)/2];
  const {x,y}=s,p=B(x,y),uv=Q(p),fine=g.zoom>=2.5?24:g.zoom>=1.5?16:10;
  layout(g,'Surface and tangent plane','Contour map');
  g.link('point','Point on the surface','Moving in the map changes both the point and its tangent plane.');
  g.link('slope','Gradient','The arrow points uphill. Its length is scaled to fit the map.');
  g.link('level','Height','The gold curve joins points at the same height. It is perpendicular to the gradient at regular points.');
  for(let i=0;i<=fine;i++){
   const u=-1+2*i/fine;
   for(const j of [0,1]){
    const f=t=>j?B(u,t):B(t,u),line=sample(32,-1,1,t=>P(f(t)));
    g.poly(line,'blue',{w:i===0||i===fine?2:1.2,opacity:i===0||i===fine?.94:.55,key:'point'});
   }
  }
  const plane=([u,v])=>P([x+u,y+v,p[2]+x*u-y*v]);
  const side=.3;
  const patch=[[-side,-side],[-side,side],[side,side],[side,-side]].map(plane);
  g.poly(patch,'gold',{fill:'gold',fillOpacity:.23,w:1.7,closed:true,key:'slope'});
  if(g.zoom>=1.5){
   const count=g.zoom>=2.5?6:3;
   for(let i=1;i<count;i++){
    const d=2*i*side/count-side;
    g.line(plane([-side,d]),plane([side,d]),'gold',{...soft,key:'slope'});
    g.line(plane([d,-side]),plane([d,side]),'gold',{...soft,key:'slope'});
   }
  }
  squareGrid(g,R,116);
  function contour(c,active){
   const z=2*abs(c),limit=sqrt(max(0,1-z));
   for(const sign of [-1,1]){
    const coords=sample(64,-limit,limit,t=>{
     const k=sign*sqrt(t*t+z);
     return c<0?[t,k,c]:[k,t,c];
    });
    g.poly(coords.map(Q),active?'gold':'blue',{w:active?2.4:1.1,opacity:active?1:.52,key:active?'level':null});
    if(active)g.poly(coords.map(P),'gold',{w:1.9,key:'level'});
   }
  }
  const k=g.zoom>=2.5?12:g.zoom>=1.5?8:4;
  for(let i=-k+1;i<k;i++)if(abs(i/(2*k)-p[2])>1e-6)contour(i/(2*k),false);
  contour(p[2],true);
  const length=hypot(x,y);
  if(length>.02){
   const tip=Q([x*1.3,y*.7]),v=[x/length,y/length];
   g.line(uv,tip,'green',{w:2.7,key:'slope'});
   const head=min(8,length*15);
   g.poly([tip,shift(tip,[-v[0]+v[1]*.51,-v[1]-v[0]*.51],head),shift(tip,[-v[0]-v[1]*.51,-v[1]+v[0]*.51],head)],'green',{fill:'green',closed:true,key:'slope',w:1});
  }
  const snap=t=>g.snap(g.clamp(t,-.75,.75),[-.75,-.5,0,.5,.75],.031/g.zoom);
  g.dot(P(p),'gold',{r:5,key:'point'});g.dot(uv,'gold',{r:5,key:'point'});
  g.handle('point',uv,'Move on the contour map',q=>({x:snap((q[0]-475)/116),y:snap((176-q[1])/116)}));
  g.formula(['point','(x, y) ≈ ('+g.f(x,digits(g))+', '+g.f(y,digits(g))+')','blue'],'    ',['level','f ≈ '+g.f(p[2],3),'gold'],'    ',['slope','∇f ≈ ('+g.f(x,digits(g))+', '+g.f(-y,digits(g))+')','green']);
 }
});
add({
 id:'cylinder-path',group:'Space',title:'The shortest way around',orbit:true,
 hint:'Drag the upper endpoint on the rectangle. At half a turn, two routes have exactly the same length.',
 note:'The two copies of A coincide when the strip rolls up. Each straight segment to B has the same length as the corresponding path on the cylinder.',
 initial:{az:-.86,el:.45,t:2.25},
 presets:[['Same meridian',{t:0}],['Equal paths',{t:π}],['Other side',{t:4.9}],['From above',{el:π/2}]],
 draw(s,g){
  const {project:P,n}=camera(s,78);
  const C=(t,z)=>[sin(t),-cos(t),1.5*z],Q=(t,z)=>[350+250*t/τ,176-375*z/τ],B=t=>C(t,1);
  const vis=p=>p[0]*n[0]+p[1]*n[1]>=-1e-9;
  layout(g,'Cylinder of radius 1','Unrolled surface');
  g.link('a','Positive winding','This path travels through angle θ in the positive direction.');
  g.link('b','Negative winding','This path travels the other way through angle θ − 2π.');

  for(const z of [-1,1]){
   const ring=sample(128,0,τ,t=>C(t,z));
   if(z*n[2]>0)g.poly(ring.map(P),'muted',{closed:true,w:1.3,fill:'blue',fillOpacity:.08});
   else splitCurve(g,ring,P,vis,'muted',null,1.3);
  }
  for(const a of [s.az,s.az+π])g.line(P(C(a,-1)),P(C(a,1)),'muted',{w:1.4});
  const div=g.zoom>=2.5?12:g.zoom>=1.5?6:2;
  for(let i=0;i<=div;i++){
   const a=i*τ/div;
   g.line(Q(a,-1),Q(a,1),i%div?'light':'muted',{w:1.1,...(i===div/2?{dash:'4 4'}:{})});
   if(g.zoom>=1.5&&i<div&&vis(C(a,0)))g.line(P(C(a,-1)),P(C(a,1)),'light',{w:1});
   if(i===div/2)g.text(shift(Q(a,-1),[0,19]),'π','muted',{size:15});
   if(i===0||i===div)g.text(shift(Q(a,-1),[0,19]),i===0?'A  (0)':'A  (2π)','muted',{size:15});
   if(g.zoom>=2.5&&i%3===0&&i%6!==0)g.text(shift(Q(a,-1),[0,16]),i===3?'π/2':'3π/2','muted',{size:14});
  }
  for(const z of [-1,1])g.line(Q(0,z),Q(τ,z),'muted',{w:1.35});
  const snap=t=>g.snap(g.clamp(t,0,τ),[0,π/2,π,1.5*π,τ],.085/g.zoom,'Quarter turn');
  const slide=(p,start,b)=>({t:snap(b.t+(p[0]-start[0])*τ/250)});
  for(const [t,key,color]of [[s.t,'a','blue'],[s.t-τ,'b','gold']]){
   const width=abs(t)<=π?3.2:1.9;
   const arc=sample(96,0,1,u=>C(u*t,2*u-1));
   splitCurve(g,arc,P,vis,color,key,width);
   const segment=[Q(key==='a'?0:τ,-1),Q(s.t,1)];
   g.line(...segment,color,{w:width,key});
   g.target(key,segment,'Slide the endpoint',slide,{cursor:'ew-resize'});

  }
  g.dot(P(C(0,-1)),'ink',{r:4});g.dot(Q(0,-1),'ink',{r:4});
  g.dot(Q(τ,-1),'ink',{r:4});
  g.dot(Q(s.t,1),'ink',{r:5,key:'angle'});
  g.text(shift(Q(s.t,1),[0,-18]),'B','ink',{size:16,italic:true,key:'angle'});
  g.link('end','Common endpoint','The horizontal position of B measures the angle around the cylinder. The circumference is 2π.');
  g.link('angle','Angular position','Both straight paths have vertical rise 3. The two horizontal runs are θ and 2π − θ.');
  g.handle('angle',Q(s.t,1),'Move along the upper rim',slide,{cursor:'ew-resize'});
  const pt=P(B(s.t));g.dot(pt,'ink',{r:5,key:'angle'});
  g.handle('end',pt,'Follow the upper circle',(p,start,b)=>{
   let best=b.t,loss=Infinity;
   for(let i=0;i<=360;i++){
    const t=i*τ/360,[x,y]=P(B(t));
    const err=(x-p[0])**2+(y-p[1])**2+.6*(t-b.t)**2;
    if(err<loss){best=t;loss=err}
   }
   return {t:snap(best)};
  });
  g.formula(['angle','θ ≈ '+g.f(s.t/π,3)+'π','ink'],'    ',['a','L₊ ≈ '+g.f(hypot(3,s.t),3),'blue'],'    ',['b','L₋ ≈ '+g.f(hypot(3,τ-s.t),3),'gold']);
 }
});
})();
