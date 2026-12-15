// Expand only the leading mathematical declarations. The family parser still
// owns validation, numeric evaluation and domain errors.
module.exports=function formulas(source){
 if(typeof source!=='string'||!/^\s*(?:param\(|[a-z]\w*\s*\([^()]*\)\s*=)/.test(source))return source;
 if(source.length>8192)throw TypeError('Drawing source must be at most 8192 characters');
 const functions=new Map(),values=new Map();
 const builtins=new Set('sin cos tan atan asin acos atan2 exp log ln abs sqrt pi min max pow sinh cosh tanh floor ceil sign'.split(' '));
 const bounded=s=>{
  if(s.length>8192)throw TypeError('Formula expansion limit exceeded');
  return s;
 };
 let calls=0;
 function expand(s,locals=new Set(),depth=0){
  if(depth>32)throw TypeError('Formula nesting limit exceeded');
  let out='',at=0;
  const token=/[A-Za-z_]\w*/g;
  for(let m;(m=token.exec(s));){
   const key=m[0];
   out+=s.slice(at,m.index);at=token.lastIndex;
   const fn=functions.get(key);
   if(!fn||s[at]!=='('){
    const value=locals.has(key)?undefined:values.get(key);
    // A signed literal is one operand even when raised to a power.
    out+=value?.startsWith('-')&&/^\s*\^/.test(s.slice(at))?'('+value+')':value??key;
    continue;
   }
   if(++calls>128)throw TypeError('Formula call limit exceeded at '+key);
   let level=1,start=++at;
   const args=[];
   for(;at<s.length;at++){
    const c=s[at];
    if(c==='(')level++;
    if(c===')')level--;
    if(!level||level===1&&c===','){
     const arg=s.slice(start,at).trim();
     if(!arg)throw TypeError('Missing argument for '+key);
     args.push(expand(arg,locals,depth+1));
     if(!level)break;
     start=at+1;
    }
   }
   if(level||args.length!==fn.vars.length)throw TypeError(key+' expects '+fn.vars.length+' arguments');
   token.lastIndex=++at;
   let remaining=8192-out.length;
   out+='('+fn.body.replace(/[A-Za-z_]\w*/g,id=>{
    const i=fn.vars.indexOf(id);
    const v=i<0?id:'('+args[i]+')';
    remaining-=v.length;
    if(remaining<0)throw TypeError('Formula expansion limit exceeded at '+key);
    return v;
   })+')';
   bounded(out);
  }
  return bounded(out+s.slice(at));
 }
 let rest=source.trim();
 while(rest){
  const m=/^(?:param\(([a-z]\w*),\s*(-?(?:\d+\.?\d*|\.\d+))\)|([a-z]\w*)\s*\(([a-z](?:\s*,\s*[a-z])?)\)\s*=\s*([^;\n]+))\s*[;\n]/.exec(rest);
  if(!m)break;
  const key=m[1]||m[3];
  try{
   if(builtins.has(key)||functions.has(key)||values.has(key))throw TypeError('Duplicate or reserved formula name '+key);
   if(m[1])values.set(key,m[2]);
   else{
    const vars=m[4].split(/\s*,\s*/);
    if(new Set(vars).size!==vars.length)throw TypeError('Duplicate variable in '+key);
    const body=expand(m[5],new Set(vars));
    for(const name of body.match(/[A-Za-z_]\w*/g)||[])
     if(!vars.includes(name)&&!builtins.has(name))throw TypeError('Unknown or recursive reference '+name+' in '+key);
    functions.set(key,{vars,body});
   }
  }catch(error){error.formula=key;throw error}
  rest=rest.slice(m[0].length).trimStart();
 }
 return expand(rest);
};
