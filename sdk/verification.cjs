// A bounded, data-only invariant language. No JavaScript expressions or eval.
const own=(o,k)=>o!==null&&typeof o==='object'&&Object.hasOwn(o,k);
const ops=new Set(['add','sub','mul','div','abs','sqrt','sin','cos','norm','dot','cross','min','max','neg','point','distance','area']);
const fail=s=>{throw TypeError(s)};
function numeric(x){if(typeof x!=='number'||!Number.isFinite(x))fail('Expected finite numeric result');return x}
function pair(x){if(!Array.isArray(x)||x.length!==2)fail('Expected a two-dimensional vector');return x.map(numeric)}
function evaluate(expression,state,depth=0,budget={left:4096}){
 if(--budget.left<0||depth>32)fail('Invariant expression too complex');
 const evalArg=x=>evaluate(x,state,depth+1,budget);
 if(typeof expression==='number')return numeric(expression);
 if(Array.isArray(expression)){if(expression.length>24)fail('Invariant array too long');return expression.map(evalArg)}
 if(!expression||Object.getPrototypeOf(expression)!==Object.prototype)fail('Invalid invariant expression');
 const keys=Object.keys(expression);
 if(keys.length===1&&keys[0]==='path'){
  const path=expression.path;if(!Array.isArray(path)||!path.length||path.length>12||path.some(k=>!['string','number'].includes(typeof k)||['__proto__','prototype','constructor'].includes(String(k))))fail('Invalid snapshot path');
  let value=state;for(const k of path){if(!own(value,k))fail('Missing snapshot path '+path.join('.'));value=value[k]}
  if(Array.isArray(value))return pair(value);return numeric(value);
 }
 if(keys.length!==2||!keys.includes('op')||!keys.includes('args')||!ops.has(expression.op)||!Array.isArray(expression.args)||expression.args.length>24)fail('Unsupported invariant operation');
 const a=expression.args.map(evalArg),n=(i)=>numeric(a[i]),v=i=>pair(a[i]),need=(k)=>{if(a.length!==k)fail('Wrong operation arity')};
 let out;switch(expression.op){
  case 'add':need(2);out=n(0)+n(1);break;case 'sub':need(2);out=n(0)-n(1);break;case 'mul':need(2);out=n(0)*n(1);break;case 'div':need(2);out=n(0)/n(1);break;
  case 'abs':need(1);out=Math.abs(n(0));break;case 'sqrt':need(1);out=Math.sqrt(n(0));break;case 'sin':need(1);out=Math.sin(n(0));break;case 'cos':need(1);out=Math.cos(n(0));break;case 'neg':need(1);out=-n(0);break;
  case 'norm':need(1);out=Math.hypot(...v(0));break;case 'dot':need(2);{const x=v(0),y=v(1);out=x[0]*y[0]+x[1]*y[1];break}case 'cross':need(2);{const x=v(0),y=v(1);out=x[0]*y[1]-x[1]*y[0];break}
  case 'min':need(2);out=Math.min(n(0),n(1));break;case 'max':need(2);out=Math.max(n(0),n(1));break;
  case 'point':need(2);return [n(0),n(1)];
  case 'distance':need(2);{const x=v(0),y=v(1);out=Math.hypot(x[0]-y[0],x[1]-y[1]);break}
  case 'area':{if(a.length<3||a.length>12)fail('Expected polygon');const p=a.map(pair);out=p.reduce((s,x,i)=>s+x[0]*p[(i+1)%p.length][1]-x[1]*p[(i+1)%p.length][0],0)/2;break}
 }
 return numeric(out);
}
function verifySnapshot(state,checks){
 if(!Array.isArray(checks)||!checks.length||checks.length>32)fail('Expected 1–32 invariant checks');
 const results=checks.map(c=>{
  if(!c||Object.getPrototypeOf(c)!==Object.prototype||Object.keys(c).some(k=>!['name','left','right','tolerance','relation'].includes(k))||typeof c.name!=='string'||!c.name.trim()||c.name.length>100)fail('Invalid invariant');
  const relation=c.relation??'equal',tolerance=c.tolerance??1e-8;if(!['equal','lessOrEqual','greaterOrEqual'].includes(relation)||typeof tolerance!=='number'||!Number.isFinite(tolerance)||tolerance<0||tolerance>.01)fail('Invalid invariant relation or tolerance');
  const left=numeric(evaluate(c.left,state)),right=numeric(evaluate(c.right,state)),delta=left-right;
  const passed=relation==='equal'?Math.abs(delta)<=tolerance:relation==='lessOrEqual'?delta<=tolerance:delta>=-tolerance;
  return {name:c.name,left,right,tolerance,relation,passed};
 });return {passed:results.every(r=>r.passed),results};
}
module.exports={evaluate,verifySnapshot};
