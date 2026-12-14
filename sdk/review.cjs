// Review authored text only. Never edit a revision or overwrite a caller's file.
const {createRevision}=require('./revision.cjs');
function statements(source){
 const result=[];
 for(const [i,line] of source.split('\n').entries()){
  for(const s of line.split('#')[0].split(';')){
   if(s.trim())result.push({line:i+1,text:s.trim()});
  }
 }
 return result;
}
function reviewDrawing(source,{fit=false,format='static-svg'}={}){
 if(typeof source!=='string'||!source.trim()||source.length>8192)throw TypeError('Expected 1 to 8192 source characters');
 if(typeof fit!=='boolean')throw TypeError('Use a boolean fit option');
 function inspect(input,retry){
  try{
   createRevision(input,{format});
   return {status:'valid'};
  }catch(error){
   const message=error.message.slice(0,240);
   const problem={code:'invalid',message};
   const line=/Drawing line (\d+)/.exec(message);
   if(line)problem.line=Number(line[1]);
   const missing=/Unknown point (\w+)/.exec(message);
   if(missing){
    problem.code='unknown-point';problem.target=missing[1];
    const names=statements(input).filter(s=>s.line<=problem.line)
     .map(s=>/^(\w+)\s*=/.exec(s.text)?.[1])
     .filter(name=>name&&name.toLowerCase()===missing[1].toLowerCase()&&name!==missing[1]);
    if(names.length===1)problem.proposal={from:missing[1],to:names[0]};
   }
   const clipped=/Initial point outside viewport: (\w+)/.exec(message);
   if(clipped){
    problem.code='clipped';problem.target=clipped[1];
    const views=statements(input).filter(s=>/^view\([^()]*\)$/.test(s.text));
    if(views.length===1){
     const {line,text}=views[0];
     problem.line=line;
     problem.proposal={from:text,to:'fit()'};
     if(retry){
      const lines=input.split('\n');
      lines[line-1]=lines[line-1].replace(text,'fit()');
      const next=lines.join('\n'),check=inspect(next,false);
      if(check.status==='valid')return {status:'repaired',source:next,problem};
      problem.retry=check.problem;
     }
    }
   }
   return {status:'invalid',problem};
  }
 }
 if(source.startsWith('panels()')&&format==='static-svg'){
  let children;
  try{children=require('./figure.cjs').parseFigure(source).spec.panels}
  catch{return inspect(source,false)}
  const panels=children.map((text,i)=>({panel:i+1,source:text,...inspect(text,fit)}));
  const failed=panels.filter(p=>p.status==='invalid').length;
  if(failed)return {status:failed===panels.length?'invalid':'partial',panels};
  if(panels.some(p=>p.status==='repaired')){
   const next='panels()\n'+panels.map(p=>p.source).join('\n---\n');
   const result=inspect(next,false);
   return result.status==='valid'?{status:'repaired',source:next,panels}:result;
  }
 }
 return inspect(source,fit);
}
module.exports={reviewDrawing};
