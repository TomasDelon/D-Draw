'use strict'
// Exact rational coefficients, in ascending order of degree.
const gcd=(a,b)=>{a=a<0n?-a:a;while(b){[a,b]=[b,a%b]}return a}
function q(n,d=1n){if(!d)throw RangeError('Division by zero');if(d<0n){n=-n;d=-d}const g=gcd(n,d);n/=g;d/=g;if(n.toString(2).length>4096||d.toString(2).length>4096)throw RangeError('Coefficient too large');return [n,d]}
const add=(a,b)=>q(a[0]*b[1]+b[0]*a[1],a[1]*b[1]), mul=(a,b)=>q(a[0]*b[0],a[1]*b[1]), neg=a=>[-a[0],a[1]], div=(a,b)=>q(a[0]*b[1],a[1]*b[0]);
const zero=()=>[0n,1n], trim=p=>{while(p.length>1&&!p.at(-1)[0])p.pop();return p}
function sum(a,b,minus=false){return trim(Array.from({length:Math.max(a.length,b.length)},(_,i)=>add(a[i]||zero(),minus?neg(b[i]||zero()):b[i]||zero())))}
function product(a,b){if(a.length+b.length>66)throw RangeError('Polynomial degree exceeds 64');const p=Array.from({length:a.length+b.length-1},zero);a.forEach((v,i)=>b.forEach((w,j)=>p[i+j]=add(p[i+j],mul(v,w))));return trim(p)}
function parse(source){
 if(typeof source!=='string'||source.length>1024)throw TypeError('Invalid polynomial expression');
 const ts=source.match(/\d+\.?\d*|\.\d+|[A-Za-z_]\w*|\S/g)||[];if(ts.length>96)throw RangeError('Expression exceeds 96 tokens');let i=0,depth=0;
 function read(min=0){if(++depth>64)throw RangeError('Expression nesting exceeds 64');const t=ts[i++];let a;
 if(t==='+'||t==='-'){a=read(3);if(t==='-')a=a.map(neg)}else if(t==='('){a=read();if(ts[i++]!==')')throw TypeError('Missing )')}else if(t==='x')a=[zero(),q(1n)];else if(t&&/^(?:\d+\.?\d*|\.\d+)$/.test(t)){const [w,d='']=t.split('.');a=[q(BigInt((w||'0')+d),10n**BigInt(d.length))]}else throw TypeError('Expected polynomial in x');
 while(i<ts.length){const op=ts[i],rank=op==='^'?3:op==='*'||op==='/'?2:op==='+'||op==='-'?1:0;if(!rank||rank<min)break;i++;const b=read(rank+(op==='^'?0:1));if(op==='+')a=sum(a,b);else if(op==='-')a=sum(a,b,true);else if(op==='*')a=product(a,b);else if(op==='/'){if(b.length!==1)throw TypeError('Polynomial divisor must be constant');a=a.map(v=>div(v,b[0]))}else{if(b.length!==1||b[0][1]!==1n||b[0][0]<0n||b[0][0]>64n)throw RangeError('Exponent must be an integer from 0 to 64');let p=[q(1n)];for(let j=0;j<Number(b[0][0]);j++)p=product(p,a);a=p}}
 depth--;return a}
 const p=read();if(i!==ts.length)throw TypeError('Unexpected '+ts[i]);return trim(p)
}
const fraction=a=>a[1]===1n?String(a[0]):`${a[0]}/${a[1]}`;
function format(p){let out='';for(let i=p.length-1;i>=0;i--){let [n,d]=p[i];if(!n)continue;const sign=n<0n?'-':'+';if(n<0n)n=-n;const c=fraction([n,d]);const term=i===0?c:(n===d?'':d===1n?c+'*':'('+c+')*')+'x'+(i===1?'':'^'+i);out+=out?(sign+term):(sign==='-'?'-':'')+term}return out||'0'}
function derivative(source){const p=parse(source).slice(1).map((v,i)=>mul(v,q(BigInt(i+1))));return format(p.length?trim(p):[zero()])}
function roots(source){const p=parse(source);if(p.length>3)throw RangeError('Exact roots require degree at most 2');if(p.length===1){if(!p[0][0])throw RangeError('Zero polynomial has infinitely many roots');return []}const value=v=>Number(v[0])/Number(v[1]);if(p.length===2){const r=div(neg(p[0]),p[1]);return [{value:value(r),exact:fraction(r)}]}
 const [c,b,a]=p, disc=add(mul(b,b),neg(mul(q(4n),mul(a,c))));if(disc[0]<0n)return [];const sqrt=n=>{if(n<2n)return n;let x=1n<<BigInt(Math.ceil(n.toString(2).length/2));while(true){const y=(x+n/x)/2n;if(y>=x)return x;x=y}};const sn=sqrt(disc[0]),sd=sqrt(disc[1]),den=mul(q(2n),a);if(sn*sn===disc[0]&&sd*sd===disc[1]){const s=q(sn,sd);return (s[0]?[neg(s),s]:[s]).map(v=>{const r=div(add(neg(b),v),den);return {value:value(r),exact:fraction(r)}}).sort((x,y)=>x.value-y.value)}
 const base=value(neg(b)),delta=Math.sqrt(value(disc)),d=value(den),ds=fraction(disc),bs=fraction(neg(b)),denstr=fraction(den);return [-1,1].map(s=>({value:(base+s*delta)/d,exact:`((${bs})${s<0?'-':'+'}sqrt(${ds}))/(${denstr})`})).sort((x,y)=>x.value-y.value)
}
module.exports={parse,format,simplify:s=>format(parse(s)),derivative,roots}
