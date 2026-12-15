// Bounded fixed-step integration of three coupled expressions.
const api=require('./lab-api.cjs')('light');
const LIMIT=1e12, MAX_STEPS=10000;
function solve(expressions,initial,start,end,steps,frozenTime){
 if(frozenTime!==undefined&&!Number.isFinite(frozenTime))throw RangeError("Expected finite frozen field time");
 if(!Array.isArray(expressions)||expressions.length!==3||expressions.some(s=>typeof s!=='string'||!s.trim()||s.length>1024))throw TypeError('Expected three derivative expressions');
 if(!Array.isArray(initial)||initial.length!==3||initial.some(n=>typeof n!=='number'||!Number.isFinite(n)||Math.abs(n)>LIMIT))throw TypeError('Expected three finite initial coordinates within ±1e12');
 if(![start,end].every(n=>typeof n==='number'&&Number.isFinite(n)&&Math.abs(n)<=LIMIT)||start===end)throw RangeError('Expected distinct finite time bounds within ±1e12');
 if(!Number.isInteger(steps)||steps<1||steps>MAX_STEPS)throw RangeError('Expected 1 to 10000 steps');
 const watch=[], fs=expressions.map(s=>api.expr(s,['x','y','z','t'],watch));
 const h=(end-start)/steps;
 if(!Number.isFinite(h)||h===0||start+h===start)throw RangeError('Time step is too small');
 const valid=p=>p.every(n=>Number.isFinite(n)&&Math.abs(n)<=LIMIT);
 function deriv(p,t){if(!valid(p)||!Number.isFinite(t))return null;const v=fs.map(f=>f(...p,frozenTime??t));return valid(v)?v:null}
 function rk(p,t,dt){
  const k1=deriv(p,t);if(!k1)return null;
  const k2=deriv(p.map((v,i)=>v+dt*k1[i]/2),t+dt/2);if(!k2)return null;
  const k3=deriv(p.map((v,i)=>v+dt*k2[i]/2),t+dt/2);if(!k3)return null;
  const k4=deriv(p.map((v,i)=>v+dt*k3[i]),t+dt);if(!k4)return null;
  const q=p.map((v,i)=>v+dt*(k1[i]+2*k2[i]+2*k3[i]+k4[i])/6);return valid(q)?q:null;
 }
 const points=[initial.slice()], times=[start];let p=initial.slice(),maxError=0,diagnostic=null;
 for(let i=0;i<steps;i++){
  const t=start+i*h, nextTime=i===steps-1?end:start+(i+1)*h;
  const coarse=rk(p,t,h),half=rk(p,t,h/2),fine=half&&rk(half,t+h/2,h/2);
  if(!coarse||!fine){diagnostic=`Non-finite or out-of-bounds state or derivative at step ${i+1}`;break}
  // Detect common denominator and tangent poles along the accepted segment.
  if(watch.some(f=>api.zeroBetween(u=>f(...p.map((v,j)=>v+u*(fine[j]-v)),frozenTime??(t+u*h)),0,1)!==null)){
   diagnostic=`Possible singularity at step ${i+1}`;break;
  }
  maxError=Math.max(maxError,...fine.map((v,j)=>Math.abs(v-coarse[j])/15));
  p=fine;points.push(p);times.push(nextTime);
 }
 return {points,times,stepsCompleted:points.length-1,maxError,diagnostic};
}
module.exports={solve};
