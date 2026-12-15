const assert=require('node:assert/strict');
const {evolve}=require('./pde.cjs');
const close=(a,b,tol)=>assert(Math.abs(a-b)<tol,`${a} != ${b}`);
const initial=evolve('heat','x+2*y',1,0,1,5).points;
assert.deepEqual(initial[0][0],[-1,-1,-3]);
assert.deepEqual(initial[4][4],[1,1,3]);
assert.deepEqual(evolve('wave','x+2*y',0,10,1,5).points,initial);
for(const kind of ['heat','wave']){
 const p=evolve(kind,'sin(pi*(x+1)/2)*sin(pi*(y+1)/2)',1,.1,1,41).points;
 const expected=kind==='heat'?Math.exp(-(Math.PI**2)*.1/2):Math.cos(Math.PI/Math.sqrt(2)*.1);
 close(p[20][20][2],expected,.002);
 close(p[0][20][2],0,1e-12);
}
const fixed=evolve('heat','1+x*x+y*y',1,.1,1,11).points;
close(fixed[0][5][2],2,1e-12);
assert(fixed[5][5][2]>1);
for(const args of [ ['bad','x',1,1,1,5],['heat','x',-1,1,1,5],['heat','x',1,-1,1,5],['heat','x',1,1,0,5],['heat','x',1,1,1,2],['heat','1/0',1,0,1,5],['heat','x',1,1e12,1,201],['wave','process.exit()',1,0,1,5] ])assert.throws(()=>evolve(...args));
console.log('pde tests passed');
