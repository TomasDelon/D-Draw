// Dev-only measurement. Compare the same static figures in both accepted input
// languages. Do not count generated samples or renderer internals as author text.
const assert=require('node:assert/strict');
const {getEncoding}=require('js-tiktoken');
const {generateDiagram,expandDrawing}=require('../sdk');
const {keys,readStudy}=require('../sdk/studies.cjs');
const tokenizer=getEncoding('o200k_base');
const count=text=>tokenizer.encode(text).length;
const records=[];
for(const key of keys){
 const input=readStudy(key);
 if(input.startsWith('cut('))continue;
 const lines=input.split('\n').filter(l=>! /^(?:move|time|spin|swing|wave|ellipse|flight|trace)\(/.test(l));
 const diagram=lines.join('\n');
 const {spec}=expandDrawing(diagram);
 if(spec.kind==='construction')continue;
 const render=input=>generateDiagram(input,{format:'static-svg'}).svg;
 const svg=render(diagram),other=render(spec);
 const numeric=/-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/gi;
 assert.equal(svg.replace(numeric,'#'),other.replace(numeric,'#'));
 const data=other.match(numeric);
 svg.match(numeric).forEach((v,i)=>assert.ok(Math.abs(+v-data[i])<1e-6));
 const json=JSON.stringify(spec);
 records.push({key,diagram,json,tokens:count(diagram),jsonTokens:count(json)});
}
assert.equal(records.length,8);
const sum=f=>records.reduce((n,r)=>n+r[f],0);
const edit='segment(C,H).secondary.dash';
const source=readStudy('altitude');
const handoff={source:count(source),addition:count('M=mid(A,B).below.tertiary;labels(M)'),replace:count(edit),returnPath:count('b.svg\n')};
console.log(JSON.stringify({tokenizer:'o200k_base',studies:records.length,tokens:sum('tokens'),jsonTokens:sum('jsonTokens'),handoff,records},null,2));
