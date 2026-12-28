// Network objects retain authored statement locations so edits preserve surrounding source.
function objects(source,spec){
 const parts=Array.from(source.matchAll(/(?:"(?:\\.|[^"\\])*"|[^;"\r\n])+/g),m=>({text:m[0].trim(),start:m.index+m[0].length-m[0].trimStart().length,end:m.index+m[0].trimEnd().length}));
 const out=[];
 const generator=spec.pattern!==undefined?'regex':spec.generator?.name
 const sites=spec.kind==='graph'?spec.nodes:spec.sites;
 if(!spec.proof)for(const site of sites) out.push({id:site.id,role:spec.kind==='graph'?'node':'site',kind:spec.kind==='graph'?'node':'site',parents:[],...site,...(generator?{generated:true,parents:[generator]}:{})});
 const counts={};
 for(const part of parts){
  const edge=/^(?:(\w+)\s*:\s*)?(\w+)\s*(->|--)\s*(\w+)\s*(?:\((.*)\))?$/.exec(part.text);
  const call=/^(\w+)\s*\((.*)\)$/.exec(part.text);
  if(edge){const id=edge[1]||spec.edges.find(e=>e.from===edge[2]&&e.to===edge[4]&& !out.some(o=>o.id===e.id))?.id; if(id)out.push({id,role:'edge',kind:'edge',parents:[edge[2],edge[4]],part,open:part.text.indexOf('(')});}
  else if(call&&spec.proof&&['premise','infer'].includes(call[1])){
   const id=call[2].split(',')[0].trim()
   out.push({id,kind:call[1],role:'statement',parents:spec.proof.find(row=>row.id===id).parents,part,open:part.text.indexOf('(')})
  }else if(call&&spec.kind==='graph'&&['map','members','difference','union','overlap','commutes'].includes(call[1])){
   const id=call[1]==='commutes'?'commutes':call[1]+':'+call[2].split(',')[0].trim()
   out.push({id,kind:call[1],role:'definition',parents:[],part,open:part.text.indexOf('(')})
  }else if(call&&spec.kind==='graph'&&['rule','stack','tape','timed','counter'].includes(call[1])){
   const id=call[1]==='rule'?'rule:'+call[2].split(',')[0].trim():call[1]
   out.push({id,kind:call[1],role:'definition',parents:[],part,open:part.text.indexOf('(')})
  }else if(call&&spec.kind==='graph'&&call[1]===generator){
   out.push({id:generator,kind:generator,role:generator==='regex'?'pattern':'generator',parents:[],part,open:part.text.indexOf('(')})
  }else if(call&&spec.kind==='graph'&&['pin','guard','update'].includes(call[1])){
   const edge=call[2].split(',')[0].trim(),op=call[1]
   out.push({id:op+':'+edge,kind:op==='pin'?'placement':op,role:op==='pin'?'placement':'definition',parents:[edge],part,open:part.text.indexOf('(')})
  }
  else if(call && ['bond','bar','wire','resistor','current','ground','source','load','pin','roller','probe'].includes(call[1])){
   const n=(counts[call[1]]=(counts[call[1]]||0)+1), args=call[2].split(',').map(s=>s.trim());
   out.push({id:call[1]+n,role:call[1],kind:call[1],parents:args.filter(a=>sites.some(s=>s.id===a)),part,open:part.text.indexOf('(')});
  } else if(call&&call[1]==='node'){
   const site=out.find(o=>o.kind==='node'&&o.id===call[2].split(',')[0].trim())
   if(site){site.part=part;site.open=part.text.indexOf('(')}
  } else if(call){const site=out.find(o=>o.id===call[1]&&o.kind==='site'); if(site){site.part=part;site.open=part.text.indexOf('(')}}
 }
 for(const bond of spec.bonds||[]){
  const existing=out.find(o=>o.kind==='bond'&&o.parents.includes(bond.a)&&o.parents.includes(bond.b))
  if(existing){existing.ordinal=existing.id;existing.bondId=bond.id;existing.id='bond:'+bond.id}
  else out.push({id:'bond:'+bond.id,kind:'bond',role:'bond',parents:[bond.a,bond.b],generated:true,order:bond.order})
 }
 return out;
}
function clean(o){
 const {part,open,...rest}=o
 if(o.generated&&o.kind==='node')return {...rest,args:[],editable:false,rename:false}
 const args=o.kind==='node'?[o.label]:part&&open>=0?require('./lab-api.cjs')().args(part.text.slice(open+1,-1)):o.generated?[...o.parents,String(o.order)]:[]
 return {...rest,args,editable:!!args.length||o.kind==='site',rename:['site','node'].includes(o.kind)}
}
function renameVertex(input,from,to){
 const id=token=>token===from?to:token
 return input.replace(/(?:"(?:\\.|[^"\\])*"|[^;"\r\n])+/g,part=>{
  const edge=/^(\s*(?:\w+\s*:\s*)?)(\w+)(\s*(?:->|--)\s*)(\w+)/
  if(edge.test(part))return part.replace(edge,(_,start,a,arrow,b)=>start+id(a)+arrow+id(b))
  const command=/^\s*(\w+)\s*\(/.exec(part)?.[1]
  if(command==='node'||command==='members')return part.replace(/^(\s*(?:node|members)\s*\(\s*)(\w+)/,(_,prefix,value)=>prefix+id(value))
  if(!['layer','hyper','difference','union','overlap','arrange','selected','initial','final','bfs','dfs','shortest','flow'].includes(command))return part
  return part.replace(/([(,]\s*)(\w+)/g,(_,prefix,value)=>prefix+id(value))
 })
}
function replaceWord(input,word,times){
 // Keep transition labels and quoted punctuation out of the query match.
 return input.replace(/(?:"(?:\\.|[^"\\])*"|[^;"\r\n])+/g,part=>
  part.replace(/^(\s*(?:run|nfa|stack|timed|counter|tape)\s*\(\s*)"(?:\\.|[^"\\])*"(\s*(?:,.*)?\)\s*)$/,(_,start,end)=>start+JSON.stringify(word)+
   (times===undefined?end:(times.length?','+times.join(','):'')+end.slice(end.lastIndexOf(')')))))
}
module.exports={objects,clean,renameVertex,replaceWord};
