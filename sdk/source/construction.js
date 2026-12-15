// The graph describes mathematical relationships, not screen coordinates or events.
function registerConstruction(s,ranges){
 const M=constructionMath,frame=coordinateFrame(s.viewport),{P,inverse,u,bounds}=frame,pointMap=new Map(s.points.map(p=>[p.id,p]));
 const evaluate=M.incremental(s,geometry),initial=M.initial(s),fixed=evaluate(initial),colorMap=new Map([...s.points,...s.shapes].map(p=>[p.id,p.color]));
 // BEGIN conditional geometry
 const intersections=s.points.filter(n=>M.conditional?.(n));
 const status=(n,points)=>n.type==='contact'||n.type==='line-circle-intersection'||!points[n.id]?M.intersection(n,points).status:'visible';
 // END conditional geometry
 function point(n,q,g,points){if(!n.visible||!q)return;const p=P(q);g.dot(p,n.color,{key:n.id,r:3.3});if(!n.label)return;
  const offset={above:[0,-15],below:[0,15],left:[-15,0],right:[15,0],upperLeft:[-15,-15],upperRight:[15,-15],lowerLeft:[-15,15],lowerRight:[15,15],chord:[0,0]}[n.labelSide],xy=[p[0]+offset[0],p[1]+offset[1]];
  if(xy[0]<bounds.left-12)xy[0]=p[0]+15;if(xy[0]>bounds.right+12)xy[0]=p[0]-15;if(xy[1]<22)xy[1]=p[1]+16;if(xy[1]>337)xy[1]=p[1]-16;
  if(s.stableLabels){xy[0]=p[0]+Math.sign(offset[0])*Math.max(15,9+6*n.label.length);xy[1]=p[1]+offset[1]}
  // BEGIN chord labels
  if(n.labelSide==='chord'){
   // Move past the end of the chord, then ease onto the outer bank of
   // the secant. The two branches stay distinct even at tangency.
   const [a,b,c]=n.points.map(id=>P((points||fixed.points)[id]));
   const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);
   const ex=dx/length,ey=dy/length;
   const height=(p[0]-c[0])*ey-(p[1]-c[1])*ex;
   const bank=14*Math.tanh(5*height/(u*n.radii[0])+.95);
   const along=n.side*Math.max(16,9+6*n.label.length);
   xy[0]=p[0]+ex*along+ey*bank;
   xy[1]=p[1]+ey*along-ex*bank;
   g.dot(xy,'paper',{r:9,key:n.id+'-back'});
  }
  // END chord labels
  g.text(xy,n.label,n.color,{key:n.id,italic:true,id:'point-'+n.id,...(n.dependencies.length?{follow:p}:{fixed:true})});
 }
 // Only viewport geometry is retained. Color, zoom, arrowheads and hit
 // targets are resolved again for the current drawing context.
 function geometry(n,p){
  // BEGIN conditional geometry
  if(n.type==='circle'?!p[n.center]:n.points.some(id=>!p[id]))return;
  // END conditional geometry
  // BEGIN moving radius
  if(n.through){
   if(!p[n.through]||!p[n.center])return;
   const q=P(p[n.center]);q.push(M.norm(M.sub(p[n.through],p[n.center])));return q;
  }
  // END moving radius
  if(n.type==='circle')return P(p[n.center]);
  const q=n.points.map(k=>p[k]);
  if(n.type==='right-angle'){
   const [a,b,c0]=q,U=M.sub(a,b),V=M.sub(c0,b),lu=M.norm(U),lv=M.norm(V);if(Math.min(lu,lv)*u<7||Math.abs(M.dot(U,V))>1e-7*lu*lv)return;
   const l=Math.min(9/u,lu*.3,lv*.3),x=M.mul(U,l/lu),y=M.mul(V,l/lv);
   return [P(M.add(b,x)),P(M.add(b,M.add(x,y))),P(M.add(b,y))];
  }
  if(n.type==='polygon')return q.map(P);
  return frame.clip(q[0],q[1],n.type==='line'?-Infinity:0,n.type==='line'?Infinity:1);
 }
 function shape(n,seg,g){
  if(!seg)return;
  const key=n.id,c=n.color,opts={key,w:2,dash:n.dashed?'4 3':undefined};
  if(n.type==='right-angle'){g.poly(seg,c,{...opts,w:1.2});return}
  if(n.type==='circle'||n.type==='polygon'){
   // BEGIN rounded outlines
   // Keep the vertex model and drag targets exact. Only trim the painted edges.
   if(n.rounded)seg=seg.flatMap((v,i,vertices)=>{
    const trim=p=>{
     const dx=p[0]-v[0],dy=p[1]-v[1],t=Math.min(.25,8/(Math.hypot(dx,dy)||1));
     return [v[0]+t*dx,v[1]+t*dy];
    };
    const a=trim(vertices[(i+vertices.length-1)%vertices.length]),b=trim(vertices[(i+1)%vertices.length]);
    return Array.from({length:7},(_,k)=>{
     const t=k/6,s=1-t;
     return v.map((x,j)=>s*s*a[j]+2*s*t*x+t*t*b[j]);
    });
   });
   // END rounded outlines
   const paint={...opts,fill:n.fill||'none',fillOpacity:n.fill ? .10 : undefined};
   if(n.type==='circle')g.circle(seg,(n.radius??seg[2])*u,c,paint);
   else g.poly(seg,c,{...paint,closed:true});
   return;
  }
  if(n.type==='vector')configuredArrow(g,...seg,c,key,opts.dash);else g.line(...seg,c,opts);
  if(n.toggle)g.target(key,seg,'Reveal or hide '+n.toggle,null,{click:base=>({reveal:base.reveal===n.toggle?'none':n.toggle})});
 }
 function move(n,q,g){
  let p=inverse(q),domain=n.domain;
  // Snap to declared geometric anchors, never to the keyboard step grid.
  if(n.snap.length){for(const a of n.snap)if(M.norm(M.sub(a,p))*u*g.zoom<8){p=[g.snap(p[0],[a[0]],8/(u*g.zoom)),g.snap(p[1],[a[1]],8/(u*g.zoom))];break}}
  const v=M.constrain(p,domain,arguments[3]||n.initial,true);return {[n.id+'X']:v[0],[n.id+'Y']:v[1]};
 }
 add({id:s.id,title:s.title,group:'Construction',initial,presets:s.presets,spec:s,smoothSnap:true,
  observe(params){const {points,quantities}=evaluate(params);return {points,quantities}},
  // BEGIN conditional geometry
  ...(intersections.length?{observe(params){
   const {points,quantities}=evaluate(params);
   return {points,quantities,intersections:Object.fromEntries(intersections.map(n=>[n.id,status(n,points)]))};
  }}:{}),
  // END conditional geometry
  validate(params){for(const n of s.points)if(n.type==='free'){const p=[params[n.id+'X'],params[n.id+'Y']];if(M.norm(M.sub(M.constrain(p,n.domain,n.initial),p))>1e-8)throw RangeError('Point outside domain: '+n.id)}/*slider*/else if(n.type==='slider'){
   const t=params[n.id+'T'];
   if(!Number.isFinite(t)||t<n.limits[0]||t>n.limits[1])throw RangeError('Slide fraction outside bounds: '+n.id);
  }/*end slider*/if(s.groups.length&&!['none',...s.groups].includes(params.reveal))throw RangeError('Unknown reveal group')},
  staticDraw(g){configuredCoordinates(g,frame,s.coordinates==='cartesian');for(const n of s.shapes)if(n.static)shape(n,fixed.shapes[n.id],g);for(const n of s.points)if(!n.dependencies.length)point(n,fixed.points[n.id],g)},
  draw(params,g){const {points:p,quantities,shapes}=evaluate(params);
   for(const n of s.shapes){if(n.showWhen&&params.reveal!==n.showWhen)continue;if(!n.static)shape(n,shapes[n.id],g);g.link(n.id,n.id,n.type==='right-angle'?'Perpendicular directions':'Mathematical '+n.type)}
   for(const n of s.points){if(n.dependencies.length)point(n,p[n.id],g,p);if(n.visible)g.link(n.id,n.label??n.id,n.type==='free'/*slider*/||n.type==='slider'/*end slider*/?'Movable constrained point':'Point defined by '+n.type);
    if(!n.visible)continue;if(n.type==='free')g.handle(n.id,P(p[n.id]),'Move '+(n.label??n.id),q=>move(n,q,g,p[n.id]));
    // BEGIN inverse handles
    else if(n.driver){
     const control=pointMap.get(n.driver);
     g.handle(n.id,P(p[n.id]),'Move through '+n.id,q=>{
      const target=inverse(q);
      let value;
      if(n.type==='midpoint'){
       const other=n.points.find(k=>k!==n.driver);
       value=M.sub(M.mul(target,2),p[other]);
      }else{
       const [[a,b],[c,d]]=n.matrix,[x,y]=M.sub(target,n.offset),det=a*d-b*c;
       value=[(d*x-b*y)/det,(a*y-c*x)/det];
      }
      return move(control,P(value),g,p[n.driver]);
     });
    }
    // END inverse handles
    // BEGIN moving slider
    else if(n.type==='slider'){
     const [a,b]=n.points.map(id=>p[id]),v=M.sub(b,a),d=M.dot(v,v);
     // At coincidence leave the endpoint handles reachable and keep the last fraction.
     if(d>1e-14)g.handle(n.id,P(p[n.id]),'Slide '+(n.label??n.id),q=>{
      const t=M.dot(M.sub(inverse(q),a),v)/d;
      return {[n.id+'T']:Math.max(n.limits[0],Math.min(n.limits[1],t))};
     });
    }
    // END moving slider
    else if(n.type==='inversion'&&n.draggable){const free=pointMap.get(n.point),c=p[n.center];g.handle(n.id,P(p[n.id]),'Move inverse point',q=>{const x=inverse(q);if(M.norm(M.sub(x,c))<1e-8)return {};return move(free,P(M.inv(x,c,n.radius)),g)})}
   }
   // BEGIN conditional geometry
   let row=0;
   for(const n of intersections){
    if(n.type!=='meet'||!n.visible)continue;
    const label={parallel:'parallel lines',coincident:'coincident lines',degenerate:'collapsed line','out of view':'out of view'}[status(n,p)];
    if(label)g.text([24,24+16*row++],(n.label??n.id)+': '+label,'muted',{key:n.id+'-'+label.replaceAll(' ','-'),anchor:'start',size:13,fixed:true});
   }
   // END conditional geometry
   // Bound numbers before layout; all readout identities are stable.
   const rows=[];for(const q of s.readouts){const value=quantities[q.id],term=[q.link,q.label+' ≈ '+(value===null?'undefined':g.f(value,q.decimals)+(q.kind==='angle'?'°':'')),colorMap.get(q.link)||'ink',[q.range]];rows.push(term)}
   for(let i=0;i<rows.length;i+=3)g.formula(...rows.slice(i,i+3).flatMap((t,j)=>j?['\u2003',t]:[t]));
  }
 });
}
