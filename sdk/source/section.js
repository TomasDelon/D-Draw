// Lightweight orthographic sphere section with a second, exact meridian view.
// The camera can change the projection, but height never rebuilds the shell.
function registerSphereSection(s,ranges){
 const R=s.radius,scale=92/R,C=[170,175],D=[478,175],side=109/R,tau=2*Math.PI;
 const camera=p=>{const a=p.az,e=p.el,u=[-Math.sin(a),Math.cos(a),0],v=[-Math.sin(e)*Math.cos(a),-Math.sin(e)*Math.sin(a),Math.cos(e)];return q=>[C[0]+scale*q.reduce((r,x,i)=>r+x*u[i],0),C[1]-scale*q.reduce((r,x,i)=>r+x*v[i],0)]};
 const arc=(fn,n=s.samples)=>Array.from({length:n+1},(_,i)=>fn(i*tau/n));
 const show=(k,auto)=>design?.[k]==='always'||(design?.[k]!=='never'&&auto);
 const prec=k=>design?.precision[k]??2;
 const S=([x,z])=>[D[0]+side*x,D[1]-side*z];
 const initial={height:s.height.initial,az:s.camera.azimuth,el:s.camera.elevation};
 add({id:s.id,title:s.title,group:'Space',initial,presets:s.presets,spec:s,orbit:true,smoothSnap:true,
  observe(p){const radiusSquared=R*R-p.height*p.height;return {sphereRadius:R,height:p.height,radius:Math.sqrt(Math.max(0,radiusSquared)),area:Math.PI*Math.max(0,radiusSquared)}},
  validate(p){if(![p.height,p.az,p.el].every(Number.isFinite)||p.height<s.height.range[0]||p.height>s.height.range[1]||Math.abs(p.el)>1.54)throw RangeError('Invalid sphere state')},
  staticKey:p=>p.az.toFixed(7)+'|'+p.el.toFixed(7),
  staticDraw(g,p=initial){
   const P=camera(p);
   // One path for each latitude/meridian. The rendered silhouette is exact.
   g.circle(C,92,'muted',{key:'surface',w:1.55,fill:'primary',fillOpacity:.045});
   for(const a of [-Math.PI/3,0,Math.PI/3])g.poly(arc(t=>P([R*Math.cos(a)*Math.cos(t),R*Math.cos(a)*Math.sin(t),R*Math.sin(a)])),'muted',{key:'surface',w:.85,opacity:.46,dash:'4 4'});
   for(let a=0;a<Math.PI-.01;a+=Math.PI/4)g.poly(arc(t=>P([R*Math.cos(a)*Math.cos(t),R*Math.sin(a)*Math.cos(t),R*Math.sin(t)])),'primary',{key:'surface',w:.8,opacity:.36});
   g.circle(D,109,'muted',{key:'surface',w:1.55,fill:'primary',fillOpacity:.045});
   if(show('grid',false))for(let i=-3;i<=3;i++){const x=i*R/4;g.line(S([-R,x]),S([R,x]),'grid',{w:.75});g.line(S([x,-R]),S([x,R]),'grid',{w:.75})}
   if(show('axes',true)){g.line(S([0,-R]),S([0,R]),'muted',{w:.9,dash:'3 4'});g.line(S([-R,0]),S([R,0]),'muted',{w:.9,dash:'3 4'})}
   if(show('ticks',false)){for(const z of [-R,0,R])g.text([D[0]-126,S([0,z])[1]],g.f(z,prec('coordinates')),'muted',{size:12,fixed:true,anchor:'end'});g.text([D[0]+122,D[1]+13],'r','muted',{size:13,fixed:true})}
   g.text([C[0],331],'Sphere and cutting plane','muted',{size:16,fixed:true,id:'sphere-title'});
   g.text([D[0],331],'Meridian section','muted',{size:16,fixed:true,id:'meridian-title'});
  },
  draw(p,g){const h=p.height,r=Math.sqrt(Math.max(0,R*R-h*h)),P=camera(p),planeSize=1.06*R;
   const plane=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>P([x*planeSize,y*planeSize,h]));
   g.poly(plane,'tertiary',{key:'height',closed:true,fill:'tertiary',fillOpacity:.11,w:1.2});
   const ring=arc(t=>P([r*Math.cos(t),r*Math.sin(t),h]));if(r>1e-8)g.poly(ring,'secondary',{key:'section',w:2.5});else g.dot(P([0,0,h]),'secondary',{key:'section',r:4});
   const A=S([-r,h]),B=S([r,h]),H=S([0,h]),O=S([0,0]);
   g.line(A,B,'secondary',{key:'section',w:2.8});g.dot(H,'tertiary',{key:'height',r:3.3});g.line(O,H,'tertiary',{key:'height',dash:'4 3',w:1.8});g.line(H,B,'secondary',{key:'section',w:1.8});
   if(r>R*.10)g.text([(H[0]+B[0])/2,H[1]-13],'r','secondary',{key:'section',italic:true,follow:H,id:'section-radius'});
   if(Math.abs(h)>R*.08)g.text([D[0]-15,(H[1]+O[1])/2],'h','tertiary',{key:'height',italic:true,follow:H,id:'section-height'});
   const setHeight=v=>({height:g.snap(g.clamp(v,...s.height.range),s.height.snap,R*.018)});
   g.handle('height',H,'Move the cutting plane',q=>setHeight((D[1]-q[1])/side),{cursor:'ns-resize'});g.target('section',[A,B],'Move the section',q=>setHeight((D[1]-q[1])/side),{cursor:'ns-resize'});
   const vertical=P([0,0,1]),origin=P([0,0,0]),dy=vertical[1]-origin[1];
   if(Math.abs(dy)*R>14){const Q=P([planeSize,planeSize,h]);const move=(q,start,base)=>setHeight(base.height+(q[1]-start[1])/dy);g.handle('height',Q,'Move the plane vertically',q=>setHeight(h+(q[1]-Q[1])/dy),{cursor:'ns-resize'});g.target('height',[...plane,plane[0]],'Move the plane vertically',move,{cursor:'ns-resize'})}
   g.link('surface','Sphere','Points at fixed distance R from the center');g.link('height','Plane height','The signed vertical coordinate of the cutting plane');g.link('section','Circular section','Radius squared equals R squared minus h squared');
   const read={height:['height','h ≈ ',h,'tertiary',s.height.range,'coordinates'],radius:['section','r ≈ ',r,'secondary',[0,R],'lengths'],area:['section','A ≈ ',Math.PI*r*r,'secondary',[0,Math.PI*R*R],'areas']};
   const row=s.readouts.flatMap((k,i)=>{const [key,label,value,col,range,kind]=read[k];return [...(i?['\u2003']:[]),[key,label+g.f(value,prec(kind)),col,[range]]]});if(row.length)g.formula(...row);
  }
 });
}
