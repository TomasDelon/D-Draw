const mix=(a,b,t)=>a.map((v,i)=>v+t*(b[i]-v));
export function contours(field,[x0,x1,y0,y1],levels,n=44) {
  const result=levels.map(()=>[]);
  const xCoordinate=i=>x0+(x1-x0)*i/n;
  const yCoordinate=j=>y0+(y1-y0)*j/n;
  const xs=Array.from({length:n+1},(_,i)=>xCoordinate(i));
  const ys=Array.from({length:n+1},(_,j)=>yCoordinate(j));
  const midX=Array.from({length:n},(_,i)=>xCoordinate(i+.5));
  const midY=Array.from({length:n},(_,j)=>yCoordinate(j+.5));
  const data=ys.map(y=>xs.map(x=>field(x,y)));
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const a=data[j][i],b=data[j][i+1],c=data[j+1][i+1],d=data[j+1][i];
    // Evaluate the center as well: a level set may touch a cell with equal corner signs.
    const center=field(midX[i],midY[j]);
    const lo=Math.min(a,b,c,d,center),hi=Math.max(a,b,c,d,center);
    if(!Number.isFinite(lo)||!Number.isFinite(hi)||!levels.some(v=>v>=lo&&v<=hi))continue;
    const pts=[[xs[i],ys[j]],[xs[i+1],ys[j]],[xs[i+1],ys[j+1]],[xs[i],ys[j+1]],[midX[i],midY[j]]];
    const vs=[a,b,c,d,center];
    levels.forEach((v,k)=>{
      if(v<lo||v>hi)return;
      for(let s=0;s<4;s++){
        const ids=[s,(s+1)%4,4],hit=[];
        for(let e=0;e<3;e++){
          const a=ids[e],b=ids[(e+1)%3];
          if((vs[a]<v)!==(vs[b]<v))hit.push(mix(pts[a],pts[b],(v-vs[a])/(vs[b]-vs[a])));
        }
        if(hit.length===2&&Math.hypot(hit[0][0]-hit[1][0],hit[0][1]-hit[1][1])>1e-10)result[k].push(hit);
      }
    });
  }
  return result;
}
export function isosurface(field,box,v=0,n=16) {
  const [x0,x1,y0,y1,z0,z1]=box,m=n+1;
  const ps=[],vs=[],positions=[],indices=[],cache=new Map();
  for(let z=0;z<m;z++)for(let y=0;y<m;y++)for(let x=0;x<m;x++){
    const p=[x0+(x1-x0)*x/n,y0+(y1-y0)*y/n,z0+(z1-z0)*z/n];ps.push(p);const raw=field(...p);vs.push(Math.abs(raw-v)<1e-12*Math.max(1,Math.abs(v),Math.abs(raw))?v:raw);
  }
  function crossing(a,b){
    const key=vs[a]===v?'v'+a:vs[b]===v?'v'+b:Math.min(a,b)+'/'+Math.max(a,b);
    if(cache.has(key))return cache.get(key);
    const index=positions.length/3;positions.push(...mix(ps[a],ps[b],(v-vs[a])/(vs[b]-vs[a])));cache.set(key,index);return index;
  }
  const diff=(a,b)=>a.map((v,i)=>v-b[i]);
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
  function face(a,b,c,direction){
    if(a===b||b===c||c===a)return;
    const at=i=>positions.slice(3*i,3*i+3),normal=cross(diff(at(b),at(a)),diff(at(c),at(a)));
    if(dot(normal,normal)<1e-20)return;
    if(dot(normal,direction)>=0)indices.push(a,b,c);else indices.push(a,c,b);
  }
  const tets=[[0,1,2,6],[0,2,3,6],[0,3,7,6],[0,7,4,6],[0,4,5,6],[0,5,1,6]];
  for(let z=0;z<n;z++)for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const b=(z*m+y)*m+x, up=b+m*m;
    const ids=[b,b+1,b+m+1,b+m,up,up+1,up+m+1,up+m];
    for(const tet of tets){
      const verts=tet.map(i=>ids[i]); if(verts.some(i=>!Number.isFinite(vs[i])))continue;
      const inside=verts.filter(i=>vs[i]<v),outside=verts.filter(i=>vs[i]>=v);
      if(!inside.length||!outside.length)continue;
      const d=diff(ps[outside[0]],ps[inside[0]]);
      if(inside.length===2){
        const [i,j]=inside,[k,l]=outside;
        const a=crossing(i,k),b=crossing(i,l),c=crossing(j,l),e=crossing(j,k);
        face(a,b,c,d);face(a,c,e,d);
      } else {
        const [solo,others]=inside.length===1?[inside[0],outside]:[outside[0],inside];
        const [a,b,c]=others.map(q=>crossing(solo,q));face(a,b,c,d);
      }
    }
  }
  return {positions,indices};
}
export function circleIntersections(a,r,b,s) {
  const [dx,dy]=[b[0]-a[0],b[1]-a[1]],d=Math.hypot(dx,dy);
  if(d<1e-10||d>r+s+1e-10||d<Math.abs(r-s)-1e-10)return [];
  const h=(r*r-s*s+d*d)/(2*d),q=Math.sqrt(Math.max(0,r*r-h*h)),mx=a[0]+h*dx/d,my=a[1]+h*dy/d;
  if(q<1e-8)return [[mx,my]];return [[mx-q*dy/d,my+q*dx/d],[mx+q*dy/d,my-q*dx/d]];
}
export function graphLayout(nodes,edges,mode='circle',root=nodes[0]) {
  if(!nodes.length||nodes.length>80||new Set(nodes).size!==nodes.length)throw Error('A graph needs 1–80 distinct node names.');
  const links=new Map(nodes.map(n=>[n,[]]));
  for(const [a,b] of edges){if(!links.has(a)||!links.has(b))throw Error('Unknown endpoint in '+a+' → '+b);links.get(a).push(b);}
  const at=new Map();
  if(mode==='tree'){
    if(!links.has(root))throw Error('Unknown tree root '+root);
    let leaves=0;const visited=new Set();
    function place(id,depth){
      if(visited.has(id))throw Error('A tree must reach each node exactly once.');
      visited.add(id);const children=links.get(id), xs=children.map(c=>place(c,depth+1));
      const x=xs.length?(xs[0]+xs[xs.length-1])/2:leaves++;
      at.set(id,[x,-depth]);return x;
    }
    place(root,0);if(visited.size!==nodes.length)throw Error('A tree node is disconnected from the root.');
  } else if(mode==='layered'){
    const depth=new Map(), queue=[];let base=0;
    for(const start of [root,...nodes]){
      if(depth.has(start))continue;
      if(!links.has(start))throw Error('Unknown initial state '+start);
      depth.set(start,base);queue.push(start);
      for(let j=0;j<queue.length;j++){const a=queue[j];for(const b of links.get(a))if(!depth.has(b)){depth.set(b,depth.get(a)+1);queue.push(b);}}
      queue.length=0;base=Math.max(...depth.values())+1;
    }
    const cols=new Map();for(const [id,n] of depth){if(!cols.has(n))cols.set(n,[]);cols.get(n).push(id);}
    for(const [i,ids] of cols)ids.forEach((id,j)=>at.set(id,[1.8*i,1.45*((ids.length-1)/2-j)]));
  } else if(mode==='circle')nodes.forEach((id,i)=>at.set(id,[Math.cos(Math.PI/2-2*Math.PI*i/nodes.length),Math.sin(Math.PI/2-2*Math.PI*i/nodes.length)]));
  else throw Error('Unknown layout '+mode);
  return at;
}
export function parametricSurface(point,u,v,nu=21,nv=21) {
  const positions=[],indices=[],valid=[];
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
    const p=point(u[0]+(u[1]-u[0])*i/nu,v[0]+(v[1]-v[0])*j/nv);
    const ok=p.length===3&&p.every(Number.isFinite);valid.push(ok);positions.push(...(ok?p:[0,0,0]));
  }
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){
    const a=j*(nu+1)+i,b=a+1,c=b+nu+1,d=c-1;
    for(const tri of [[a,b,c],[a,c,d]])if(tri.every(k=>valid[k]))indices.push(...tri);
  }
  return {positions,indices};
}
// Intersect the sampled triangle surface with z = height. Coplanar faces have no unique section segment.
export function meshSection(mesh,height){
  const {positions,indices}=mesh,segments=[];
  const at=i=>positions.slice(3*i,3*i+3);
  for(let i=0;i<indices.length;i+=3){
    const ps=indices.slice(i,i+3).map(at),hit=[];
    for(let j=0;j<3;j++){
      const p=ps[j],q=ps[(j+1)%3],a=p[2]-height,b=q[2]-height;
      if((a<0)!==(b<0))hit.push(mix(p,q,-a/(b-a)));
    }
    if(hit.length===2&&Math.hypot(...hit[0].map((v,j)=>v-hit[1][j]))>1e-9)segments.push(hit);
  }
  return segments;
}
export function integrateFlow(field,start,step,steps,bounds) {
  const [xmin,xmax,ymin,ymax]=bounds,pts=[start];
  const advance=(p,dp,h)=>[p[0]+h*dp[0],p[1]+h*dp[1]];
  let p=start;
  for(let i=0;i<steps;i++){
    const a=field(...p),b=field(...advance(p,a,step/2)),c=field(...advance(p,b,step/2)),d=field(...advance(p,c,step));
    const q=p.map((x,j)=>x+step*(a[j]+2*b[j]+2*c[j]+d[j])/6);
    if(!q.every(Number.isFinite)||q[0]<xmin||q[0]>xmax||q[1]<ymin||q[1]>ymax||Math.hypot(q[0]-p[0],q[1]-p[1])<1e-8)break;
    pts.push(q);p=q;
  }
  return pts;
}
// Clip the piecewise-linear interpolant on a center-triangulated grid to F <= 0.
export function sublevel(field,[x0,x1,y0,y1],n=36){
  const polys=[], grid=(i,j)=>[x0+(x1-x0)*i/n,y0+(y1-y0)*j/n];
  const vs=Array.from({length:n+1},(_,j)=>Array.from({length:n+1},(_,i)=>field(...grid(i,j))));
  for(let j=0;j<n;j++){
    let filled=-1;
    const close=(i)=>{if(filled>=0){polys.push([grid(filled,j),grid(i,j),grid(i,j+1),grid(filled,j+1)]);filled=-1;}};
    for(let i=0;i<n;i++){
      const p=[grid(i,j),grid(i+1,j),grid(i+1,j+1),grid(i,j+1),grid(i+.5,j+.5)];
      const f=[vs[j][i],vs[j][i+1],vs[j+1][i+1],vs[j+1][i],field(...p[4])];
      if(f.every(v=>Number.isFinite(v)&&v<=0)){if(filled===-1)filled=i;continue;}
      close(i);if(!f.every(Number.isFinite)||f.every(v=>v>0))continue;
      for(let k=0;k<4;k++){
        const ids=[k,(k+1)%4,4],cut=[];
        for(let e=0;e<3;e++){
          const a=ids[e],b=ids[(e+1)%3];if(f[a]<=0)cut.push(p[a]);
          if((f[a]<=0)!==(f[b]<=0))cut.push(mix(p[a],p[b],-f[a]/(f[b]-f[a])));
        }
        if(cut.length>2)polys.push(cut);
      }
    }
    close(n);
  }
  return polys;
}
