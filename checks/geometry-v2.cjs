// Independent numerical spot checks against the frozen task statements.
// Accept an extracted release's sdk directory. No browser or network required.
const assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(process.argv[2]||'sdk');
const {expandDrawing}=require(root),{drawingSampler}=require(path.join(root,'motion.cjs'));
const {readStudy,problems}=require(path.join(root,'studies.cjs'));
let comparisons=0,frames=0;
function close(x,y,tol=1e-6){
 assert.ok(Number.isFinite(x)&&Math.abs(x-y)<=tol,x+' != '+y);
 comparisons++;
}
function eq(p,q){assert.equal(p.length,q.length);p.forEach((v,i)=>close(v,q[i]))}
const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const unit=a=>[Math.cos(a),Math.sin(a)];
function verify(i,spec,q,t){
 const {A,B,C,D,E,F,G,H,I,J,K,M,N,O,P,Q,T,V,X}=q.points||{};
 const parts=spec?.parts,trace=spec?.traces?.[0]?.samples;
 switch(i){
  case 1:eq(X,[-.5,1.5]);break;
  case 2:eq(O,[2,1]);for(const p of [A,B,C])close(dist(p,O),Math.sqrt(5));break;
  case 3:for(const p of [D,E,F])close(dist(p,I),1);eq(E,[1.6,1.8]);break;
  case 4:eq(T,[1,3]);close(A[1],T[1]);close(dist(O,T),2);break;
  case 5:for(const p of [P,Q])for(const c of [A,B])close(dist(p,c),3);close(dist(P,Q),2*Math.sqrt(5));break;
  case 6:eq(M,[-.5,.5]);close(dist(A,N),dist(B,N));break;
  case 7:close(5*(P[1]+1),3*(P[0]+2));eq(H,[P[0],0]);break;
  case 8:close(Math.hypot(...P),3);assert.ok(P[1]>=-1e-9);eq(H,[P[0],0]);break;
  case 9:eq(G,[C[0]/3,2/3]);close(C[1],2);break;
  case 10:eq(H,[C[0],C[0]*(3-C[0])/C[1]]);break;
  case 11:close(Math.atan2(M[1],M[0]),Math.PI/6);break;
  case 12:close(dist(D,E)**2+dist(H,I)**2,dist(F,G)**2);break;
  case 13:eq(G,[1/3,4/3]);break;
  case 14:for(const p of [A,B,C,D,E,F])close(Math.hypot(...p),1);close(dist(A,C),Math.sqrt(3));break;
  case 15:eq(Q,[P[1],P[0]]);close(dist(O,P),2);break;
  case 16:eq(M,[0,.5]);close(4*(P[1]+1),3*(P[0]+2));if(t===.5)eq(P,B);break;
  case 17:close(dist(A,T),1);close(dist(B,T),2);break;
  case 18:eq(P,[2,-1]);close(q.slopes.P,2);break;
  case 19:eq(P,[-1,Math.sin(-1)]);eq(Q,[2,Math.sin(2)]);break;
  case 20:close(P[1],P[0]**3-3*P[0]);close(q.slopes.P,3*P[0]**2-3);break;
  case 21:eq(H,Array(2).fill((P[0]+P[1])/2));break;
  case 22:eq(H,[Math.log(2),.5]);for(const [x,y] of trace)close(y,Math.exp(-x),1e-5);break;
  case 23:for(const [x,y] of [A,B,C,D,E])close(y,Math.abs(x-1)-1);break;
  case 24:eq([C[1],G[1],K[1]],[2,5,3]);eq([dist(A,B),dist(E,F),dist(I,J)],[1,1,1]);break;
  case 25:eq(trace[128],[0,1.5]);break;
  case 26:eq(A,unit(2*Math.PI*t+Math.PI/9));eq(B,unit(4*Math.PI*t+2*Math.PI/9));eq(C,A.map((v,j)=>v+B[j]));
   assert.deepEqual(spec.shapes.filter(p=>p.type==='vector').map(p=>p.points[0]),['O','O','O']);break;
  case 27:close(2*M[0]+N[0],0);close(M[1],0);break;
  case 28:eq(Q,[-P[0],P[1]]);break;
  case 29:eq(trace[128],C);eq(C,[0,2]);close(V[1],2);break;
  case 30:for(const [x,y] of trace)close(y,Math.sin(x),1e-5);close(trace.at(-1)[0],4*Math.PI,1e-5);break;
  case 31:close(dist(P,F)+dist(P,G),6);break;
  case 32:eq([A[0]+C[0],A[1]+C[1]],[B[0]+D[0],B[1]+D[1]]);break;
  case 33:close(P[1],P[0]**2);close(q.slopes.P,2*P[0]);break;
  case 34:eq(E,[C[0]+2*C[1],C[1]]);eq(F,[D[0]+2*D[1],D[1]]);break;
  case 35:close(q.radius**2+q.offset**2,9);if(!t)eq(q.center,[1/3,1/3,1/3]);break;
  case 36:close(q.radius**2+q.height**2,16);if(!t)close(q.height,-2);break;
  case 37:close(dist(A,B),Math.sqrt(12));assert.equal(parts[0].edges.length,12);break;
  case 38:eq(P,[0,0,0]);eq(D,[0,0,3]);break;
  case 39:eq(q.line.origin,[1,0,0]);close(Math.abs(q.line.direction[1]),1);break;
  case 40:for(const [j,[x,y,z]] of parts[0].path.entries()){close(Math.hypot(x,y),1);close(z,j/24-2)}break;
  case 41:eq(P,[1,1,0]);eq(N,[0,0,1]);break;
  case 42:eq(C,[0,0,-2]);break;
  case 43:if(!t)eq([q.height,q.radius],[-1,2]);break;
  case 44:close(q.radius**2,q.height+2);break;
  case 45:for(const [x,y,z] of parts[0].paths.flat())close(z,x*x-y*y);break;
  case 46:if(!t){eq(q.normal,[1,0,0]);close(q.radius,2)}break;
  case 47:eq(q.normal,[0,.6,.8]);close(q.radius**2+q.offset**2,4);if(!t)close(q.offset,1);break;
  case 48:close(dist(...parts[0].base.slice(0,2)),2);eq(parts[0].vertices.at(-1),[0,0,3]);break;
  case 49:eq(N,[1,2,2]);eq(parts[0].n,N.map(x=>x/3));break;
  case 50:close(q.radius,1.5);if(!t)close(q.height,0);break;
  default:throw Error('Missing check '+i);
 }
}
for(const {key} of problems){
 const source=readStudy(key),sampler=drawingSampler(source);
 const spec=source.startsWith('cut(')?null:expandDrawing(source).spec;
 try{
  for(let n=0;n<=(sampler.moving?96:0);n++){
   const t=n/96;
   verify(+key.slice(-2),spec,sampler.sample(t).observations,t);
   frames++;
  }
 }catch(e){console.error(key);throw e}
}
assert.equal(problems.length,50);
console.log(JSON.stringify({tasks:problems.length,frames,comparisons}));
