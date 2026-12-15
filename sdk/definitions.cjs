// Planar definitions accept point IDs only. Expand parsed arguments, never
// substrings of identifiers or modifiers. Keep each use on its original line.
module.exports=function instantiate(source,parse,origins=[]){
 if(!/(?:^|[;\n])\s*(?:def|use|end)\s*\(/.test(source))return source;
 if(source.length>8192)throw TypeError('Definition source exceeds 8192 characters');
 const defs=new Map(),instances=new Set();
 const id=s=>/^[A-Za-z]\w{0,29}$/.test(s);
 const operations=new Set(['mid','foot','meet','centroid','segment','line','polygon','vector','circle','triangle','right','median','altitude']);
 let active,count=0,offset=0,expanded=0;
 const lines=source.split(/\r?\n/).map((text,index)=>{
  let statement,position=offset;
  offset+=text.length+(source.startsWith('\r\n',offset+text.length)?2:1);
  function check(condition,message){
   if(!condition)throw Object.assign(TypeError('Drawing line '+(index+1)+': '+message),{statement});
  }
  const out=[];
  for(const raw of text.split('#')[0].split(';')){
   const start=position+raw.length-raw.trimStart().length;
   position+=raw.length+1;
   if(!raw.trim())continue;
   statement={start,end:start+raw.trim().length};
   function emit(text,definition){
    expanded+=text.length+(out.length?1:0);
    origins.push({statement,definition});
    out.push(text);
   }
   let node;
   try{node=parse(raw.trim())}catch(e){check(false,e.message)}
   const {op,args,mods}=node;
   if(['def','use','end'].includes(op))check(!node.id&&!mods.length,'Definitions take no assignment or modifiers');
   if(op==='def'){
    const [key,...inputs]=args;
    check(!active&&!defs.has(key)&&defs.size<8,'Duplicate or nested definition, or definition limit reached');
    check(args.every(id)&&inputs.length>0&&inputs.length<=8&&new Set(inputs).size===inputs.length,'Expected a name and 1–8 distinct point parameters');
    active={statement,key,inputs,locals:new Set(inputs),commands:[]};
   }else if(op==='end'){
    check(!args.length&&active?.commands.length,'Expected end() after a nonempty definition');
    defs.set(active.key,active);active=null;
   }else if(active){
    check(op!=='use','No recursive or nested instances');
    check(operations.has(op)&&active.commands.length<32,'Use up to 32 simple planar operations per definition');
    function validate(arg){
     if(typeof arg!=='string'){
      check(!arg.id&&!arg.mods.length&&['mid','foot','meet','centroid'].includes(arg.op),'Expected a simple point expression in a definition');
      return arg.args.forEach(validate);
     }
     check(active.locals.has(arg)||/^-?(?:\d+(?:\.\d+)?|\.\d+)$/.test(arg),'Reference to undeclared parameter '+arg);
    }
    args.forEach(validate);
    if(node.id){
     check(id(node.id)&&!active.locals.has(node.id),'Duplicate or invalid local name');
     active.locals.add(node.id);
    }
    active.commands.push({...node,statement});
   }else if(op==='use'){
    const [name,prefix,...values]=args,def=defs.get(name);
    check(def&&values.length===def.inputs.length&&args.every(id),'Expected use(name,prefix,point IDs) for an earlier definition');
    check(!instances.has(prefix)&&instances.size<16,'Duplicate prefix or instance limit reached');
    instances.add(prefix);
    const names=new Map(def.inputs.map((k,i)=>[k,values[i]]));
    for(const key of def.locals)if(!names.has(key))names.set(key,prefix+'_'+key);
    const bind=arg=>typeof arg==='string'?names.get(arg)??arg:arg.op+'('+arg.args.map(bind).join(',')+')';
    for(const c of def.commands)emit((c.id?names.get(c.id)+'=':'')+c.op+'('+c.args.map(bind).join(',')+')'+c.mods.map(m=>'.'+m).join(''),c.statement);
   }else emit(raw.trim());
   check(expanded+index<=8192,'Expanded source exceeds 8192 characters');
   check(out.length+count<=128,'Expansion limit of 128 statements exceeded');
  }
  check(expanded+index<=8192,'Expanded source exceeds 8192 characters');
  count+=out.length;
  return out.join(';');
 });
 if(active)throw Object.assign(TypeError('Missing end() for '+active.key),{statement:active.statement});
 const result=lines.join('\n');
 if(result.length>8192)throw TypeError('Expanded source exceeds 8192 characters');
 return result;
};
