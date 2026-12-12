const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const {renderDiagram,renderInlinePage,listDiagrams}=require('./compiler.cjs');
const out=path.join(__dirname,'output','inline');fs.mkdirSync(out,{recursive:true});
const entries=[...listDiagrams().map(d=>({input:d.id,id:d.id})),...['cubic-tangent','sine-secant'].map(id=>({input:require('./examples/'+id+'.json'),id}))];
let count=0;
for(const c of entries)for(const theme of ['light','dark']){
 const opts={theme,posterQuality:c.id==='sphere'?'preview':'full'},a=renderDiagram(c.input,{...opts,format:'inline-svg'}),b=renderDiagram(c.input,{...opts,format:'static-svg'});
 assert.equal(a.svg,b.svg,'Exact static fallback');assert(!a.svg.includes('<script'));new vm.Script(a.initializer);assert(a.module.includes('export function mount(container)'));assert(!a.initializer.includes('installPortableBridge(root,api)'));count++;
}
const r=renderInlinePage([require('./examples/cubic-tangent.json'),'vector'],{theme:'light',title:'Math Diagrams | Inline integration'});fs.writeFileSync(path.join(out,'integration.html'),r.html);
assert(!/<(?:iframe|object|embed)\b/i.test(r.html));assert(!r.html.includes('createObjectURL'));assert(!r.html.includes('new Function('));assert(!r.html.includes('eval('));
const moduleText=renderDiagram('vector',{format:'inline-svg',theme:'dark'}).module;fs.writeFileSync(path.join(out,'projection.mjs'),moduleText);
const report={compilations:count,exactStaticPosters:count,integration:r.metrics};fs.writeFileSync(path.join(out,'compiler-report.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
