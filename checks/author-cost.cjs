// Optional measurement dependency only. Run with js-tiktoken on NODE_PATH.
const {getEncoding}=require('js-tiktoken')
const encoding=getEncoding('o200k_base')
const count=text=>encoding.encode(text).length
const fs=require('node:fs'),path=require('node:path')
const {execFileSync}=require('node:child_process')
const assert=require('node:assert/strict')
const examples=require('../gallery/full.cjs').inventory()
const cli=path.resolve(__dirname,'../sdk/generate-cli.cjs')
const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'dd-cost-'))
function run(args){
 return execFileSync(process.execPath,[cli,...args],{cwd:dir,encoding:'utf8'}).trim()
}
const report=[]
try{
 for(const [query,id,edits] of [
  ['fuego','scene-fire',['wind=-35']],
  ['péndulo doble','F07-C',['u=3']],
  ['rolling','rolling',['u=.85']],
  ['pushdown stack','machine-04',[]],
  ['caustic','scene-caustic',['x=270','y=300']],
  ['membrana','scene-membrane',[]]
 ]){
  const search=['find',query],start=['start',id,id+'.svg',...edits]
  const reply=run(search)
  assert.ok(reply.split('\n').some(row=>row.startsWith(id+'\t')),query)
  const before=performance.now()
  const file=run(start)
  const ms=Math.round(performance.now()-before)
  const source=run(['source',file])
  let expected=examples.find(r=>r.id===id).source
  for(const edit of edits){
   const [key,value]=edit.split('=')
   expected=expected.replace(new RegExp('(^|\\n)'+key+'=(drag|parameter)\\([^,]+,'),(_,lead,op)=>lead+key+'='+op+'('+value+',')
  }
  assert.equal(source,expected)
  const command=args=>'ddraw '+args.join(' ')
  report.push({id,source:count(source),commands:count(command(search))+count(command(start)),responses:count(reply)+count(file),compileMs:ms})
 }
 console.table(report)
 for(const key of ['source','commands','responses'])console.log(key,report.reduce((s,r)=>s+r[key],0))
}finally{fs.rmSync(dir,{recursive:true,force:true})}
const sdk=require('../sdk')
const transfers=[
 ['f(x)=x^3-x;P=at(f,drag(.7));show(f,tangent(f,P),P.focus);labels(P)',
  'f(x)=x^3-x;u=drag(.7,-2,2);P=at(f,u);show(f,tangent(f,P),P.focus);labels(P);handle(P)'],
 ['F=plot(cos(x),-pi,pi);P=at(F,drag(.4));show(F,P.focus);labels(P)',
  'F=plot(cos(x),-pi,pi);u=drag(.4,-pi,pi);P=at(F,u);show(F,P.focus);labels(P);handle(P)'],
 ['O=dot(0,0);P=polarAt(O,3,drag(1,0,pi));show(circle(O,3),segment(O,P),P.focus);labels(P)',
  'u=drag(1,0,pi);O=dot(0,0);P=polarAt(O,3,u);show(circle(O,3),segment(O,P),P.focus);labels(P);handle(P)']
]
for(const [compact,long] of transfers){
 for(const format of ['static-svg','interactive-svg','animated-svg']){
  const render=s=>sdk.generateDiagram(s,{format,theme:'dark'}).svg
  assert.ok(render(compact)===render(long),format+' '+compact)
 }
}
console.log('Transfer source tokens, explicit and inline',...[1,0].map(i=>transfers.reduce((n,r)=>n+count(r[i]),0)))
