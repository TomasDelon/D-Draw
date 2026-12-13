// Mathematical projection with one fixed, equal-scale coordinate transform.
function registerProjectionStudy(s,ranges){
 const [xmin,xmax]=s.viewport.x,[ymin,ymax]=s.viewport.y,frame=coordinateFrame(s.viewport,{height:260,cy:180}),{P,inverse,u:unit}=frame;
 const O=P([0,0]),v=s.vector,a=s.direction,profile=design;
 const radius=s.radius,deg=180/Math.PI,prec=k=>profile?.precision[k]??(k==='angles'?1:2);
 const visible=(k,auto)=>profile?.[k]==='always'||(profile?.[k]!=='never'&&auto);
 const ticks=(lo,hi)=>{const span=(hi-lo)/7,b=10**Math.floor(Math.log10(span)),step=[1,2,5,10].map(v=>v*b).find(v=>v>=span);return Array.from({length:Math.floor(hi/step)-Math.ceil(lo/step)+1},(_,i)=>(Math.ceil(lo/step)+i)*step)};
 const arrow=configuredArrow;
 add({id:s.id,title:s.title,group:'Vectors',initial:{x:v.initial[0],y:v.initial[1],angle:a.initial},presets:s.presets??[],spec:s,smoothSnap:true,
  observe(p){const u=[Math.cos(p.angle),Math.sin(p.angle)],v=[p.x,p.y],q=v[0]*u[0]+v[1]*u[1],projection=u.map(t=>t*q);return {u,v,projection,residual:v.map((t,i)=>t-projection[i])}},
  validate(p){if(![p.x,p.y,p.angle].every(Number.isFinite)||p.x<v.x[0]||p.x>v.x[1]||p.y<v.y[0]||p.y>v.y[1]||p.angle<a.range[0]||p.angle>a.range[1])throw RangeError('Projection state outside domain')},
  staticDraw(g){
   if(visible('grid',false)){
    for(const x of ticks(xmin,xmax))g.line(P([x,ymin]),P([x,ymax]),'light',{w:.75});
    for(const y of ticks(ymin,ymax))g.line(P([xmin,y]),P([xmax,y]),'light',{w:.75});
   }
   if(visible('axes',false)){coordinateAxis(g,P([xmin,0]),P([xmax,0]));coordinateAxis(g,P([0,ymin]),P([0,ymax]));}
   if(visible('ticks',false)){
    for(const x of ticks(xmin,xmax))if(x)g.text([P([x,ymin])[0],P([0,ymin])[1]+15],String(+x.toFixed(5)),'muted',{fixed:true,size:12});
    for(const y of ticks(ymin,ymax))if(y)g.text([P([xmin,0])[0]-10,P([xmin,y])[1]],String(+y.toFixed(5)),'muted',{fixed:true,size:12,anchor:'end'});
   }
   g.dot(O,'ink',{r:2.6});
  },
  draw(p,g){
   const u=[Math.cos(p.angle),Math.sin(p.angle)],q=p.x*u[0]+p.y*u[1],w=u.map(t=>t*q),r=[p.x-w[0],p.y-w[1]];
   const V=P([p.x,p.y]),W=P(w),rn=Math.hypot(...r),vn=Math.hypot(p.x,p.y);
   const L=Math.min(...u.map((t,i)=>Math.abs(t)<1e-10?Infinity:Math.min(-[xmin,ymin][i],[xmax,ymax][i])/Math.abs(t)))*.94;
   const A=P(u.map(t=>-L*t)),B=P(u.map(t=>L*t));
   g.line(A,B,'muted',{w:1.1,key:'direction'});
   if(vn>1e-7)arrow(g,O,V,'primary','vector');
   if(Math.abs(q)>1e-7&&rn>1e-7)arrow(g,O,W,'secondary','projection');
   if(rn>1e-7){arrow(g,W,V,'tertiary','residual','4 3');
    const d=Math.min(9,dist(V,W)*.35,Math.abs(q)*unit*.4);if(d>2){const n=r.map(t=>t/rn),e=u.map(t=>-Math.sign(q)*t);const at=(u0,n0)=>[W[0]+d*(u0*e[0]+n0*n[0]),W[1]-d*(u0*e[1]+n0*n[1])];g.poly([at(1,0),at(1,1),at(0,1)],'muted',{w:1,key:'residual'})}
   }
   g.dot(V,'primary',{r:3.2,key:'vector'});g.dot(W,'secondary',{r:2.4,key:rn>1e-7?'projection':'vector'});
   g.text([V[0]+12,V[1]-14],rn<1e-7?v.label+' = p':v.label,'primary',{key:'vector',italic:true,follow:V,id:'vector-tip'});
   if(rn>1e-7&&Math.abs(q)*unit>21)g.text([(O[0]+W[0])/2,(O[1]+W[1])/2+16],'p','secondary',{key:'projection',italic:true,follow:[(O[0]+W[0])/2,(O[1]+W[1])/2],id:'projection-label'});
   if(rn*unit>25)g.text([(V[0]+W[0])/2+12,(V[1]+W[1])/2-8],'r','tertiary',{key:'residual',italic:true,follow:[(V[0]+W[0])/2,(V[1]+W[1])/2],id:'residual-label'});
   g.text([B[0]+(B[0]>550?-14:12),B[1]+(B[1]<40?18:-12)],a.label,'muted',{key:'direction',italic:true,follow:B,id:'direction-label'});
   g.link('vector','Vector v','The original vector');g.link('projection','Projection p','Parallel component of v');g.link('residual','Residual r','Perpendicular component');g.link('direction','Direction line','Unit direction u');
   const move=pt=>{const [x,y]=inverse(pt);return {x:g.clamp(x,...v.x),y:g.clamp(y,...v.y)}};
   const rotate=pt=>{const [x,y]=inverse(pt);if(Math.hypot(x,y)<1e-8)return {angle:p.angle};return {angle:g.snap(g.clamp(Math.atan2(y,x),...a.range),a.snap,.045)}};
   g.handle('vector',V,'Move the vector',move);
   if(vn>1e-7)g.target('vector',[O,V],'Move the vector',(pt,start,base)=>{const [x,y]=inverse(pt),[x0,y0]=inverse(start);return {x:g.clamp(base.x+x-x0,...v.x),y:g.clamp(base.y+y-y0,...v.y)}});
   g.handle('direction',B,'Rotate the direction',rotate);g.target('direction',[O,B],'Rotate the direction',rotate);
   const terms=[],read={length:['vector','‖v‖ ≈ ',vn,'primary',[0,radius],'lengths'],projection:['projection','⟨v,u⟩ ≈ ',q,'secondary',[-radius,radius],'lengths'],residual:['residual','‖r‖ ≈ ',rn,'tertiary',[0,radius],'lengths'],angle:['direction','θ ≈ ',p.angle*deg,'muted',a.range.map(t=>t*deg),'angles']};
   for(const k of s.readouts){const [key,label,value,col,range,kind]=read[k];if(terms.length)terms.push('\u2003');terms.push([key,label+g.f(value,prec(kind))+(k==='angle'?'°':''),col,[range]])}
   if(terms.length)g.formula(...terms);
  }
 });
}
