// A bounded, single-variable-function arithmetic grammar. Never evaluate source as JS.
const functions={sin:Math.sin,cos:Math.cos,tan:Math.tan,sinh:Math.sinh,cosh:Math.cosh,
 exp:Math.exp,log:Math.log,sqrt:Math.sqrt,abs:Math.abs};
function expression(source,variables=''){
 const tokens=source.match(/\d+\.?\d*|\.\d+|[a-z]+|\S/g)||[];
 if(tokens.length>96)throw RangeError('Expression exceeds 96 tokens');
 let i=0;
 function atom(){
  const t=tokens[i++];
  if(t==='('||Object.hasOwn(functions,t)){
   if(t!=='('&&tokens[i++]!=='(')throw TypeError('Expected ( after '+t);
   const inner=sum();
   if(tokens[i++]!==')')throw TypeError('Expected closing parenthesis');
   return t==='('?inner:(a,b)=>functions[t](inner(a,b));
  }
  if(t==='pi')return ()=>Math.PI;
  if(t&&t.length===1&&variables.includes(t))return t===variables[0]?a=>a:(_,b)=>b;
  if(!Number.isFinite(Number(t)))throw TypeError('Unexpected term '+t);
  return ()=>Number(t);
 }
 function power(){
  if(tokens[i]==='-'){i++;const f=power();return (a,b)=>-f(a,b)}
  const f=atom();
  if(tokens[i]!=='^')return f;
  i++;const g=power();return (a,b)=>f(a,b)**g(a,b);
 }
 function binary(next,ops){
  let f=next();
  while(tokens[i]&&ops.includes(tokens[i])){
   const op=tokens[i++],left=f,right=next();
   f=(a,b)=>{
    const x=left(a,b),y=right(a,b);
    return op==='+'?x+y:op==='-'?x-y:op==='*'?x*y:x/y;
   };
  }
  return f;
 }
 function sum(){return binary(()=>binary(power,'*/'),'+-')}
 const f=sum();
 if(i!==tokens.length)throw TypeError('Unexpected token '+tokens[i]+' (use * to multiply)');
 return f;
}
export function parseEquation(source){
 const head=/^(surface|curve3|torus|sphere)\(/.exec(source);
 if(!head||source.length>1024)throw TypeError('Expected a spatial expression up to 1024 characters');
 const kind=head[1],lines=[];
 const camera={azimuth:-.92,elevation:.42};
 let material,view=false,model;
 const parts=source.split(/\.(?=[a-z])/);
 const args=parts.shift().slice(head[0].length);
 const number=t=>{
  const n=expression(t)();
  if(!Number.isFinite(n)||Math.abs(n)>1000)throw RangeError('Expected a finite value within ±1000');
  return n;
 };
 const range=(a,b)=>{
  const pair=[number(a),number(b)];
  if(pair[1]-pair[0]<1e-5)throw RangeError('Expected increasing domain bounds');
  return pair;
 };
 const body=args.trimEnd().slice(0,-1);
 if(!args.trimEnd().endsWith(')'))throw TypeError('Expected closing parenthesis');
 const fields=body.split(',').map(s=>s.trim());
 const [a,b,c,d,e,f,g]=fields;
 const n=fields.length;
 const full=[0,2*Math.PI];
 if(kind==='surface'&&(n===1||n===3||n===5)){
  const u=n===1?[-2,2]:range(b,c);
  model={coords:['x','y',a],vars:'xy',u,v:n===5?range(d,e):u};
 }else if(kind==='surface'&&n===7)model={coords:[a,b,c],vars:'uv',u:range(d,e),v:range(f,g)};
 else if(kind==='curve3'&&(n===3||n===5))model={coords:[a,b,c],vars:'t',u:n===3?full:range(d,e)};
 else if(kind==='torus'&&n===2){
  const R=number(a),r=number(b);
  if(!(R>r&&r>0))throw RangeError('Expected major radius > minor radius > 0');
  model={radii:[R,r],u:full,v:full};
 }else if(kind==='sphere'&&n===1){
  const radius=number(a);
  if(radius<=0)throw RangeError('Expected positive radius');
  model={radii:[radius],u:full,v:[-Math.PI/2,Math.PI/2]};
 }else throw TypeError('Invalid arguments for '+kind);
 for(const s of parts){
  const m=/^([a-z]+)(?:\((.*)\))?$/.exec(s.trim());
  if(!m)throw TypeError('Invalid modifier');
  const [,name,raw]=m;
  if(name==='view'&&!view&&raw?.split(',').length===2){
   const [az,el]=raw.split(',').map(number);
   camera.azimuth=az*Math.PI/180;camera.elevation=el*Math.PI/180;view=true;
  }else if(model.v&&['u','v'].includes(name)&&raw&&lines.length<8){
   const at=number(raw),[lo,hi]=model[name];
   if(at<lo||at>hi)throw RangeError('Parameter line outside domain');
   lines.push([name,at]);
  }else if(model.v&&['wireframe','shaded','translucent'].includes(name)&&raw===undefined&&!material)material=name;
  else throw TypeError('Unsupported or duplicate modifier '+name);
 }
 return {geometry:{kind,...model,lines},camera,zoom:1,material:material||(lines.length||model.radii?'translucent':'shaded')};
}
export function parameterization(model){
 if(model.radii)return;
 const functions=model.coords.map(s=>expression(s,model.vars));
 return (a,b)=>functions.map(f=>{
  const value=f(a,b);
  if(!Number.isFinite(value)||Math.abs(value)>1e5)throw RangeError('Undefined or excessive coordinate in the selected domain');
  return value;
 });
}
