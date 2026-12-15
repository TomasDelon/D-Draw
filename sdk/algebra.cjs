'use strict';
// Deliberately smaller than lab-api's expression language; see references/algebra.md.
const functions = new Set(['sin','cos','exp','log','sqrt']);
function parse(source) {
 if (typeof source !== 'string') throw TypeError('Expression must be a string');
 if (source.length > 1024) throw RangeError('Expression exceeds 1024 characters');
 const ts = source.match(/\d+\.?\d*|\.\d+|[A-Za-z_]\w*|\S/g) || [];
 if (ts.length > 96) throw RangeError('Expression exceeds 96 tokens');
 let i=0, depth=0;
 function read(min=0) {
  if (++depth > 64) throw RangeError('Expression nesting exceeds 64');
  const t=ts[i++]; let a;
  if (t==='+' || t==='-') a={op:'unary', sign:t, a:read(3)};
  else if (t==='(') { a=read(); if(ts[i++]!==')') throw TypeError('Missing )'); }
  else if (functions.has(t)) { if(ts[i++]!=='(') throw TypeError('Expected ('); const inner=read(); if(ts[i++]!==')') throw TypeError('Missing )'); a={op:'fn', name:t, a:inner}; }
  else if (t && /^(?:\d+\.?\d*|\.\d+)$/.test(t)) a={op:'num', text:t};
  else if (t && /^[A-Za-z_]\w*$/.test(t)) a={op:'var', name:t};
  else throw TypeError('Unknown term '+(t??'at end of expression'));
  while (i<ts.length) {
   const op=ts[i], rank=op==='^'?3:op==='*'||op==='/'?2:op==='+'||op==='-'?1:0;
   if (!rank || rank<min) break;
   i++; a={op, a, b:read(rank+(op==='^'?0:1))};
  }
  depth--; return a;
 }
 const tree=read(); if(i!==ts.length) throw TypeError('Unexpected '+ts[i]); return tree;
}
function variableName(name) {
 if (typeof name !== 'string' || !/^[A-Za-z_]\w*$/.test(name) || functions.has(name) || name==='pi' || name==='e') throw TypeError('Invalid variable');
}
function format(n) {
 switch(n.op) {
  case 'num': return n.text; case 'var': return n.name;
  case 'unary': return '('+n.sign+format(n.a)+')';
  case 'fn': return n.name+'('+format(n.a)+')';
  default: return '('+format(n.a)+n.op+format(n.b)+')';
 }
}
function diff(n,v) {
 const a=()=>format(n.a), b=()=>format(n.b), da=()=>diff(n.a,v), db=()=>diff(n.b,v);
 switch(n.op) {
  case 'num': return '0'; case 'var': return n.name===v?'1':'0';
  case 'unary': return '('+n.sign+da()+')';
  case '+': case '-': return '('+da()+n.op+db()+')';
  case '*': return '(('+da()+'*'+b()+')+('+a()+'*'+db()+'))';
  case '/': return '((('+da()+'*'+b()+')-('+a()+'*'+db()+'))/('+b()+'^2))';
  case '^': {
   if(n.b.op!=='num') throw TypeError('Power exponent must be a numeric literal');
   if (Number(n.b.text)===0) return '0';
   return '(('+b()+'*('+a()+'^('+b()+'-1)))*'+da()+')';
  }
  case 'fn': {
   const x=a(), d=da();
   const factor={sin:'cos('+x+')', cos:'(-sin('+x+'))', exp:'exp('+x+')', log:'(1/'+x+')', sqrt:'(1/(2*sqrt('+x+')))'}[n.name];
   return '('+factor+'*'+d+')';
  }
 }
}
function differentiate(source,variable='x') {
 variableName(variable); const result=diff(parse(source),variable);
 if ((result.match(/\d+\.?\d*|\.\d+|[A-Za-z_]\w*|\S/g)||[]).length>96) throw RangeError('Derivative exceeds 96 tokens');
 return result;
}
function dual(source,values,variable='x') {
 variableName(variable); if (!values || typeof values!=='object' || Array.isArray(values)) throw TypeError('Values must be an object');
 function run(n) {
  if(n.op==='num') return [Number(n.text),0];
  if(n.op==='var') { const x=n.name==='pi'?Math.PI:n.name==='e'?Math.E:Object.hasOwn(values,n.name)?values[n.name]:undefined; if(typeof x!=='number'||!Number.isFinite(x)) throw TypeError('Missing or invalid value for '+n.name); return [x,n.name===variable?1:0]; }
  const [a,da]=run(n.a); let pair;
  if(n.op==='unary') pair=n.sign==='-'?[-a,-da]:[a,da];
  else if(n.op==='fn') {
   const f={sin:[Math.sin(a),Math.cos(a)],cos:[Math.cos(a),-Math.sin(a)],exp:[Math.exp(a),Math.exp(a)],log:[Math.log(a),1/a],sqrt:[Math.sqrt(a),1/(2*Math.sqrt(a))]}[n.name]; pair=[f[0],f[1]*da];
  } else {
   const [b,db]=run(n.b);
   switch(n.op) {
    case '+': pair=[a+b,da+db]; break; case '-': pair=[a-b,da-db]; break;
    case '*': pair=[a*b,da*b+a*db]; break; case '/': pair=[a/b,(da*b-a*db)/(b*b)]; break;
    case '^': if(n.b.op!=='num') throw TypeError('Power exponent must be a numeric literal'); pair=[a**b, b===0?0:b*a**(b-1)*da]; break;
   }
  }
  if(!pair.every(Number.isFinite)) throw RangeError('Non-finite value or derivative'); return pair;
 }
 const [value,derivative]=run(parse(source)); if(!Number.isFinite(value)) throw RangeError('Non-finite value'); return {value,derivative};
}
function rational(source) {
 const limit=4096;
 function checked(x) { if(x.toString(2).replace('-','').length>limit) throw RangeError('Rational exceeds 4096 bits'); return x; }
 function frac(a,b=1n) { if(b===0n) throw RangeError('Division by zero'); if(b<0n){a=-a;b=-b} checked(a);checked(b); let x=a<0n?-a:a,y=b; while(y){const t=x%y;x=y;y=t} return [a/x,b/x]; }
 function run(n) {
  if(n.op==='num') {const [whole,dec='']=n.text.split('.'); return frac(BigInt((whole||'0')+dec),10n**BigInt(dec.length));}
  if(n.op==='var'||n.op==='fn') throw TypeError('Rational expressions require numeric literals');
  const [a,b]=run(n.a); if(n.op==='unary') return frac(n.sign==='-'?-a:a,b);
  const [c,d]=run(n.b);
  switch(n.op) {
   case '+': return frac(a*d+c*b,b*d); case '-': return frac(a*d-c*b,b*d);
   case '*': return frac(a*c,b*d); case '/': return frac(a*d,b*c);
   case '^': { if(d!==1n || c>256n || c< -256n) throw RangeError('Exponent must be an integer between -256 and 256'); const k=c<0n?-c:c; return c<0n?frac(b**k,a**k):frac(a**k,b**k); }
  }
 }
 const [a,b]=run(parse(source)); return b===1n?String(a):a+'/'+b;
}
module.exports={differentiate,dual,rational};
