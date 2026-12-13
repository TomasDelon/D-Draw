// Cost of the same original command and subsequent edit, with no tool wrapper.
const assert=require('node:assert/strict');
const {getEncoding}=require('js-tiktoken');
const {generateDiagram}=require('../sdk/generation.cjs');
const {keys,readStudy}=require('../sdk/studies.cjs');
const enc=getEncoding('o200k_base');
const count=text=>enc.encode(text).length;
function longForm(text){
 return text.replace(/^(path|vectors)\(([^)]+)\)(.*)$/gm,(_,kind,args,style)=>{
  const ids=args.split(',');
  return ids.slice(1).map((b,i)=>(kind==='path'?'segment':'vector')+'('+ids[i]+','+b+')'+style).join('\n');
 });
}
const rows=[];
for(const key of keys){
 const source=readStudy(key);
 if(longForm(source)===source)continue;
 const chain=source.match(/^(path|vectors)\(([^)]+)\).*$/m)[0];
 const edit=chain.replace(/\..*$/,'')+'.warning';
 const changed=source.replace(chain,edit);
 const replace=(old,next)=>count(JSON.stringify(['replace',old,next]));
 assert.equal(source.indexOf(chain),source.lastIndexOf(chain));
 assert.equal(longForm(source).replace(longForm(chain),longForm(edit)),longForm(changed));
 for(const input of [source,changed]){
  for(const format of ['static-svg','interactive-svg','animated-svg']){
   const svg=text=>generateDiagram(text,{format,compress:false}).svg;
   assert.equal(svg(input),svg(longForm(input)),key+' '+format);
  }
 }
 rows.push({key,short:count(source),long:count(longForm(source)),edit:replace(chain,edit),expandedEdit:replace(longForm(chain),longForm(edit))});
}
assert.ok(rows.length>=8);
const total=field=>rows.reduce((n,r)=>n+r[field],0);
const totals=Object.fromEntries(['short','long','edit','expandedEdit'].map(f=>[f,total(f)]));
console.log(JSON.stringify({tokenizer:'o200k_base',totals,rows},null,2));
