// Arithmetic expression grammar for editable, serializable figures. No JavaScript evaluation.
const fns = {
  sin: Math.sin, cos: Math.cos, tan: Math.tan, exp: Math.exp, log: Math.log,
  sqrt: Math.sqrt, abs: Math.abs, sign: Math.sign, sinh: Math.sinh, cosh: Math.cosh,
};
const constants = {pi: Math.PI, e: Math.E};
const number = value => ({op:'number', value});
const name = value => ({op:'name', value});
const fn = (op,a) => ({op,a});
const bin = (op,a,b) => ({op,a,b});
const own = (obj,k) => Object.prototype.hasOwnProperty.call(obj,k);
export function parse(source) {
  if (typeof source === 'number' && Number.isFinite(source)) return number(source);
  if (typeof source !== 'string' || !source.trim() || source.length > 600) throw Error('Expected a mathematical expression, at most 600 characters.');
  const text = source.trim();
  const tokens = [], lex = /\s*(?:(\d+(?:\.\d*)?|\.\d+)([eE][+-]?\d+)?|([A-Za-z_][A-Za-z_0-9]*)|([+\-*/^()]))/gy;
  let i=0;
  while (i<text.length) {
    lex.lastIndex=i;
    const m=lex.exec(text);
    if (!m) throw Error('Unrecognized expression near '+text.slice(i,i+16));
    tokens.push(m[1] ? Number(m[1]+(m[2] || '')) : m[3] || m[4]);
    i=lex.lastIndex;
  }
  let pos=0;
  const peek=()=>tokens[pos];
  const take=()=>tokens[pos++];
  function expr(min=0) {
    const t=take();
    let a;
    if (typeof t==='number') a=number(t);
    else if(t==='-'||t==='+') { a=expr(3); if(t==='-') a=fn('neg',a); }
    else if(t==='('){a=expr(); if(take()!==')') throw Error('Missing closing parenthesis.');}
    else if(typeof t ==='string' && /^[A-Za-z_]/.test(t)) {
      if(peek()==='('){take(); if(!own(fns,t)) throw Error('Unknown function '+t); a=fn(t,expr()); if(take()!==')') throw Error('Missing closing parenthesis.');}
      else a=own(constants,t)?number(constants[t]):name(t);
    } else throw Error('Expected a number, variable, or parenthesis.');
    const precedence={'+':1,'-':1,'*':2,'/':2,'^':4};
    while(own(precedence,peek())&&precedence[peek()]>=min) {
      const op=take(), prec=precedence[op]; a=bin(op,a,expr(prec+(op==='^'?0:1)));
    }
    return a;
  }
  const tree=expr();
  if(pos!==tokens.length)throw Error('Unexpected token '+peek()+'. Write multiplication with *.');return tree;
}
export function compile(node) {
  if(node.op==='number')return ()=>node.value;
  if(node.op==='name')return env=>{
    if(!own(env,node.value))throw Error('Unknown variable '+node.value);
    return env[node.value];
  };
  const a=compile(node.a);
  if(node.op==='neg')return e=>-a(e);
  if(own(fns,node.op))return e=>fns[node.op](a(e));
  const b=compile(node.b);
  switch(node.op){case '+':return e=>a(e)+b(e);case '-':return e=>a(e)-b(e);case '*':return e=>a(e)*b(e);case '/':return e=>a(e)/b(e);case '^':return e=>a(e)**b(e);}
  throw Error('Unknown expression operation.');
}
const is = (n,num)=>n.op==='number' && n.value===num;
function simplify(n) {
  if(!n.a)return n;
  let a=simplify(n.a), b=n.b&&simplify(n.b), op=n.op;
  if(a.op==='number' && (!b||b.op==='number')){
    const v=compile({...n,a,b})({});if(Number.isFinite(v))return number(v);
  }
  if(op==='+'||op==='-'){if(is(b,0))return a;if(is(a,0)&&op==='+')return b;}
  if(op==='*'){if(is(a,0)||is(b,0))return number(0);if(is(a,1))return b;if(is(b,1))return a;}
  if(op==='/' && is(b,1))return a;
  if(op==='^' && is(b,1))return a;
  if(op==='^' && is(b,0))return number(1);
  return b?bin(op,a,b):fn(op,a);
}
export function derivative(n,x='x') {
  const d=t=>derivative(t,x), a=n.a,b=n.b, o=number(1), z=number(0);
  const p=(a,b)=>bin('*',a,b), add=(a,b)=>bin('+',a,b), div=(a,b)=>bin('/',a,b);
  let r;
  switch(n.op){
    case 'number':return z;case 'name':return number(n.value===x?1:0);
    case '+':case '-':r=bin(n.op,d(a),d(b));break;
    case 'neg':r=fn('neg',d(a));break;
    case '*':r=add(p(d(a),b),p(a,d(b)));break;
    case '/':r=div(bin('-',p(d(a),b),p(a,d(b))),bin('^',b,number(2)));break;
    case '^':
      if(is(d(b),0))r=p(p(b,bin('^',a,bin('-',b,number(1)))),d(a));
      else r=p(n,add(p(d(b),fn('log',a)),div(p(b,d(a)),a)));
      break;
    case 'sin':r=p(fn('cos',a),d(a));break;
    case 'cos':r=p(fn('neg',fn('sin',a)),d(a));break;
    case 'tan':r=div(d(a),bin('^',fn('cos',a),number(2)));break;
    case 'exp':r=p(n,d(a));break;
    case 'log':r=div(d(a),a);break;
    case 'sqrt':r=div(d(a),p(number(2),n));break;
    case 'sinh':r=p(fn('cosh',a),d(a));break;
    case 'cosh':r=p(fn('sinh',a),d(a));break;
    case 'abs':r=p(div(a,fn('abs',a)),d(a));break;
    default:throw Error('Symbolic differentiation unavailable for '+n.op+'.');
  }
  return simplify(r);
}
export function format(n) {
  if(n.op==='number'||n.op==='name')return String(n.value);
  if(n.op==='neg')return '−('+format(n.a)+')';
  if(!n.b)return n.op+'('+format(n.a)+')';
  return '('+format(n.a)+' '+n.op+' '+format(n.b)+')';
}
