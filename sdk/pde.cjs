// Explicit finite differences with fixed initial boundary values.
const api=require('./lab-api.cjs')('light');
const LIMIT=1e12, MAX_STEPS=10000, MAX_WORK=5000000;
function evolve(kind,expression,rate,time,radius,n,requested){
 if(kind!=='heat'&&kind!=='wave')throw TypeError('Expected heat or wave');
 if(typeof expression!=='string'||!expression.trim()||expression.length>1024)throw TypeError('Expected an initial expression');
 if(typeof rate!=='number'||!Number.isFinite(rate)||rate<0||rate>LIMIT)throw RangeError('Expected a nonnegative finite rate within 1e12');
 if(typeof time!=='number'||!Number.isFinite(time)||time<0||time>LIMIT)throw RangeError('Expected a nonnegative finite time within 1e12');
 if(typeof radius!=='number'||!Number.isFinite(radius)||radius<=0||radius>LIMIT)throw RangeError('Expected a positive finite radius within 1e12');
 if(!Number.isInteger(n)||n<3||n>201)throw RangeError('Expected a grid size from 3 to 201');
 const dx=2*radius/(n-1);
 if(!Number.isFinite(dx)||dx===0||-radius+dx===-radius)throw RangeError('Grid spacing is too small');
 const f=api.expr(expression,['x','y']);
 const coords=Array.from({length:n},(_,i)=>i===n-1?radius:-radius+i*dx);
 let current=coords.map(x=>coords.map(y=>{const z=f(x,y);if(!Number.isFinite(z)||Math.abs(z)>LIMIT)throw RangeError('Initial value is non-finite or out of bounds');return z}));
 // Heat: rate*dt/dx² <= 1/4. Wave: rate*dt/dx <= 1/sqrt(2).
 const duration=kind==='heat'?4*rate*time/dx/dx:Math.SQRT2*rate*time/dx;
 const minimum=rate===0||time===0?0:Math.max(1,Math.ceil(duration));
 if(requested!==undefined&&(!Number.isInteger(requested)||requested<1))throw RangeError('Use a positive integer step count')
 if(requested<minimum)throw RangeError('Unstable '+kind+' step. Use at least '+minimum+' steps')
 const steps=minimum?(requested??minimum):0;
 const limit=kind==='heat' ? .25 : Math.SQRT1_2
 const stability={steps,minimum,limit,ratio:steps?duration/steps*limit:0,dx};
 if(!Number.isFinite(steps)||steps>MAX_STEPS||steps*n*n>MAX_WORK)throw RangeError('Evolution exceeds the stability or work limit');
 if(steps){
  const dt=time/steps;
  if(dt===0)throw RangeError('Time step is too small');
  const factor=kind==='heat'?rate*dt/dx/dx:(rate*dt/dx)**2;
  if(!Number.isFinite(factor))throw RangeError('Invalid stability factor');
  let previous=null;
  for(let k=0;k<steps;k++){
   const next=current.map(row=>row.slice());
   for(let i=1;i<n-1;i++)for(let j=1;j<n-1;j++){
    const u=current[i][j],lap=current[i-1][j]+current[i+1][j]+current[i][j-1]+current[i][j+1]-4*u;
    const z=kind==='heat'?u+factor*lap:previous?2*u-previous[i][j]+factor*lap:u+factor*lap/2;
    if(!Number.isFinite(z)||Math.abs(z)>LIMIT)throw RangeError('Evolution produced a non-finite or out-of-bounds value');
    next[i][j]=z;
   }
   previous=current;current=next;
  }
 }
 return {stability,points:coords.map((x,i)=>coords.map((y,j)=>[x,y,current[i][j]]))};
}
module.exports={evolve};
