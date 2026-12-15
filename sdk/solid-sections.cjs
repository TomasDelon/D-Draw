// A plane is [a,b,c,d], meaning ax+by+cz=d. A box is [min,max].
function boxPlaneSection(bounds, plane) {
 if (!Array.isArray(bounds) || bounds.length !== 2 || !bounds.every(p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite))) throw TypeError('Expected two finite 3D box corners');
 const [lo,hi]=bounds;
 if (!lo.every((v,i)=>v<hi[i])) throw RangeError('Box bounds must increase');
 if (!Array.isArray(plane)||plane.length!==4||!plane.every(Number.isFinite)) throw TypeError('Expected four finite plane coefficients');
 const scale=Math.max(...plane.slice(0,3).map(Math.abs));
 if (!scale) throw RangeError('Plane normal must be nonzero');
 const n=plane.slice(0,3).map(v=>v/scale), d=plane[3]/scale;
 if (!Number.isFinite(d)) throw RangeError('Plane offset is too large');
 const tol=1e-10*Math.max(1,...lo.map(Math.abs),...hi.map(Math.abs));
 const points=[];
 const add=p=>{if(!points.some(q=>Math.hypot(...p.map((x,i)=>x-q[i]))<=tol)) points.push(p)};
 for(let axis=0;axis<3;axis++) {
  const others=[0,1,2].filter(i=>i!==axis);
  for(let mask=0;mask<4;mask++) {
   const p=[0,0,0]; p[axis]=lo[axis];
   others.forEach((i,j)=>p[i]=(mask>>j&1)?hi[i]:lo[i]);
   const q=p.slice();q[axis]=hi[axis];
   const f=x=>n.reduce((s,v,i)=>s+v*x[i],-d);
   const fp=f(p),fq=f(q),eps=tol*Math.hypot(...n);
   if(Math.abs(fp)<=eps)add(p);
   if(Math.abs(fq)<=eps)add(q);
   if((fp < -eps && fq > eps)||(fp > eps && fq < -eps)) {
    const t=fp/(fp-fq);add(p.map((x,i)=>x+t*(q[i]-x)));
   }
  }
 }
 if(points.length>2){
  const center=[0,1,2].map(i=>points.reduce((s,p)=>s+p[i],0)/points.length);
  const norm=Math.hypot(...n), unit=n.map(x=>x/norm);
  const helper=Math.abs(unit[0])<0.9?[1,0,0]:[0,1,0];
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  let u=cross(unit,helper),len=Math.hypot(...u);u=u.map(x=>x/len);const v=cross(unit,u);
  const angle=p=>{const r=p.map((x,i)=>x-center[i]);return Math.atan2(r.reduce((s,x,i)=>s+x*v[i],0),r.reduce((s,x,i)=>s+x*u[i],0))};
  points.sort((a,b)=>angle(a)-angle(b));
 }
 return points;
}

// Horizontal section of an upright finite cylinder centered on the z axis.
function cylinderHorizontalSection(radius, zMin, zMax, height) {
 if (![radius,zMin,zMax,height].every(Number.isFinite)) throw TypeError('Expected finite cylinder dimensions and height');
 if (radius<=0 || zMin>=zMax) throw RangeError('Expected positive radius and increasing cap heights');
 if(height<zMin||height>zMax) return null;
 return {center:[0,0,height],radius,area:Math.PI*radius*radius};
}
module.exports={boxPlaneSection,cylinderHorizontalSection};
