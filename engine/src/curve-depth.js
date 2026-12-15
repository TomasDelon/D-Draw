// Face centers supply the painter's order. Insert each short curve segment
// into the interval allowed by the actual faces under its projected midpoint.
export function curveDepth(faces, camera, scale, cx, cy) {
  const tiles = new Map();
  const tile = (x,c) => Math.max(-64,Math.min(64,Math.floor((x-c)*scale/12)));
  for (const face of faces) {
    const p = face.points.map(camera.coordinates);
    const xs = p.map(q => tile(q[0],cx)), ys = p.map(q => tile(q[1],cy));
    const row = {p, z:p.reduce((s,q) => s+q[2],0)/p.length};
    for (let x=Math.min(...xs);x<=Math.max(...xs);x++) {
      for (let y=Math.min(...ys);y<=Math.max(...ys);y++) {
        const key=x+','+y;
        if (!tiles.has(key)) tiles.set(key,[]);
        tiles.get(key).push(row);
      }
    }
  }
  return (point,bias) => {
    const [x,y,z] = camera.coordinates(point);
    let lo=-Infinity,hi=Infinity;
    for (const face of tiles.get(tile(x,cx)+','+tile(y,cy)) || []) {
      const [a,...rest] = face.p;
      for (let i=1;i<rest.length;i++) {
        const b=rest[i-1], c=rest[i];
        const det=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);
        if (!det) continue;
        const u=((b[1]-c[1])*(x-c[0])+(c[0]-b[0])*(y-c[1]))/det;
        const v=((c[1]-a[1])*(x-c[0])+(a[0]-c[0])*(y-c[1]))/det;
        const w=1-u-v;
        if (Math.min(u,v,w)<0) continue;
        if (z+bias>=u*a[2]+v*b[2]+w*c[2]) lo=Math.max(lo,face.z);
        else hi=Math.min(hi,face.z);
        break;
      }
    }
    const eps=1e-8/scale;
    return lo+eps<hi-eps ? Math.max(lo+eps,Math.min(hi-eps,z+bias)) : z+bias;
  };
}
