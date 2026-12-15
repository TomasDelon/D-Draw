// Layout projected stage labels. The optional state belongs to the caller.
module.exports = function layout(shapes, width, previous) {
 const state = previous && typeof previous === 'object' ? previous : {};
 const points = [], segments = [], geometries = new Map(), placed = [], counts = new Map();
 const number = v => Number.isFinite(Number(v)) ? Number(v) : null;
 const addGeometry = (id, item) => { if (id != null) { if (!geometries.has(id)) geometries.set(id, []); geometries.get(id).push(item); } };
 for (const shape of shapes) {
  const a = shape.attrs || {}, id = a['data-object'];
  if (Number(a.opacity) === 0 || a['data-handle'] != null) continue;
  if (shape.tag === 'circle') {
   const x = number(a.cx), y = number(a.cy), r = number(a.r);
   if (x != null && y != null) { const p = {x, y, r: Math.max(0, r || 0)}; points.push(p); addGeometry(id, {type:'point', ...p}); }
  } else if (shape.tag === 'path' && typeof a.d === 'string') {
   // Stage paths use absolute M/L commands; unsupported path syntax is ignored.
   const tokens = a.d.match(/[a-zA-Z]|[-+]?(?:\d*\.\d+|\d+\.?\d*)(?:[eE][-+]?\d+)?/g) || [];
   let command = '', start = null, last = null;
   for (let i = 0; i < tokens.length;) {
    if (/^[a-zA-Z]$/.test(tokens[i])) { command = tokens[i++]; if (command === 'Z' && last && start) { segments.push([last, start]); last = start; } continue; }
    if (!['M','L'].includes(command) || i + 1 >= tokens.length || /^[a-zA-Z]$/.test(tokens[i+1])) { i++; continue; }
    const p = [Number(tokens[i++]), Number(tokens[i++])];
    if (!p.every(Number.isFinite)) continue;
    if (command === 'M') { start = p; command = 'L'; } else if (last) { const segment = [last, p]; segments.push(segment); addGeometry(id, {type:'segment', segment}); }
    last = p;
   }
  }
 }
 const overlap = (a,b) => Math.max(0, Math.min(a.right,b.right)-Math.max(a.left,b.left)) * Math.max(0, Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));
 return shapes.map(shape => {
  if (shape.tag !== 'text' || !shape.attrs || !shape.text || Number(shape.attrs.opacity) === 0) return shape;
  const a=shape.attrs, x=number(a.x), y=number(a.y); if (x == null || y == null) return shape;
  const id=a['data-object'], count=counts.get(id)||0; counts.set(id,count+1);
  const key=JSON.stringify([id == null ? null : id,count]);
  const candidates=geometries.get(id)||[];
  // The closest projected primitive distinguishes repeated objects in panels.
  let anchor=[x,y], best=Infinity;
  for (const g of candidates) {
   let p;
   if (g.type === 'point') p=[g.x,g.y];
   else { const [[u,v],[w,z]]=g.segment, dx=w-u,dy=z-v,t=Math.max(0,Math.min(1,((x-u)*dx+(y-v)*dy)/(dx*dx+dy*dy||1))); p=[u+t*dx,v+t*dy]; }
   const d=Math.hypot(x-p[0],y-p[1]); if(d<best){best=d;anchor=p;}
  }
  const font=number(a['font-size'])||17, halfWidth=Math.max(font*.35,Array.from(String(shape.text)).length*font*.31), halfHeight=font*.55;
  const gap=7, offsets=[[halfWidth+gap,-halfHeight-gap],[-halfWidth-gap,-halfHeight-gap],[0,halfHeight+gap],[0,-halfHeight-gap],[halfWidth+gap,halfHeight+gap],[-halfWidth-gap,halfHeight+gap],[0,halfHeight*2+gap*2],[0,-halfHeight*2-gap*2]];
  const old=state[key]; if (old && Number.isFinite(old.dx) && Number.isFinite(old.dy)) offsets.unshift([old.dx,old.dy]);
  let chosen, score=Infinity;
  for (const [dx,dy] of offsets) {
   const cx=anchor[0]+dx, cy=anchor[1]+dy, box={left:cx-halfWidth,right:cx+halfWidth,top:cy-halfHeight,bottom:cy+halfHeight};
   let cost=Math.hypot(dx,dy) + (old ? Math.hypot(dx-old.dx,dy-old.dy)*.7 : 0);
   cost += (Math.max(0,-box.left)+Math.max(0,box.right-width)+Math.max(0,-box.top)+Math.max(0,box.bottom-380))*1000;
   for(const b of placed) cost+=overlap(box,b)*100;
   for(const p of points) { const nx=Math.max(box.left,Math.min(p.x,box.right)), ny=Math.max(box.top,Math.min(p.y,box.bottom)); if(Math.hypot(nx-p.x,ny-p.y)<p.r+2) cost+=1000; }
   // Sample each segment at intervals smaller than a label height, including endpoints.
   for(const s of segments) { const length=Math.hypot(s[1][0]-s[0][0],s[1][1]-s[0][1]); const n=Math.max(1,Math.ceil(length/Math.max(4,halfHeight))); for(let i=0;i<=n;i++){const t=i/n,px=s[0][0]+t*(s[1][0]-s[0][0]),py=s[0][1]+t*(s[1][1]-s[0][1]); if(px>=box.left-2&&px<=box.right+2&&py>=box.top-2&&py<=box.bottom+2){cost+=500;break;}} }
   if(cost<score){score=cost;chosen={dx,dy,box};}
  }
  // Limit changes to the offset only. The anchor stays on its geometry.
  if(old){
   const dx=chosen.dx-old.dx,dy=chosen.dy-old.dy,distance=Math.hypot(dx,dy);
   if(distance>4){
    chosen.dx=old.dx+4*dx/distance; chosen.dy=old.dy+4*dy/distance;
    const x=anchor[0]+chosen.dx,y=anchor[1]+chosen.dy;
    chosen.box={left:x-halfWidth,right:x+halfWidth,top:y-halfHeight,bottom:y+halfHeight};
   }
  }
  state[key]={dx:chosen.dx,dy:chosen.dy}; placed.push(chosen.box);
  return {...shape,attrs:{...a,x:+(anchor[0]+chosen.dx).toFixed(2),y:+(anchor[1]+chosen.dy).toFixed(2)}};
 });
};
