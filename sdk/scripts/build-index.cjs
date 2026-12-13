// Regenerate after editing registered studies. TypeScript is a dev dependency only.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),ts=require('typescript');
const root=path.resolve(__dirname,'../source'),read=n=>fs.readFileSync(path.join(root,n),'utf8');
const families=['originals','studies','geometry','spatial','numerics','waves'];
const ast=s=>ts.createSourceFile('recipe.js',s,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
function registration(n){
 if(!ts.isExpressionStatement(n)||!ts.isCallExpression(n.expression)||n.expression.expression.getText()!=='add')return;
 const a=n.expression.arguments[0];if(!a||!ts.isObjectLiteralExpression(a))throw Error('Nonliteral registration');
 const value=k=>a.properties.find(p=>p.name?.getText()===k)?.initializer;
 const presets=value('presets')?.elements?.map(p=>p.elements?.[0]?.text)??[];
 return {id:value('id').text,title:value('title').text,group:value('group')?.text??'Essentials',presets,node:n};
}
const catalog=JSON.parse(read('catalog.json')),familyCache=new Map();
function getFamily(name){
 if(!families.includes(name))throw Error('Unknown source family');
 if(familyCache.has(name))return familyCache.get(name);
 const s=read(name+'.js'),tree=ast(s),entries=[];
 const visit=n=>{const r=registration(n);if(r)entries.push(r);else ts.forEachChild(n,visit)};visit(tree);
 const expected=catalog.filter(d=>d.family===name).map(d=>d.id).sort();
 if(JSON.stringify(expected)!==JSON.stringify(entries.map(e=>e.id).sort()))throw Error('Catalog/source mismatch in '+name);
 const result={name,s,tree,entries};familyCache.set(name,result);return result;
}
function identifiers(n){const set=new Set();const visit=x=>{if(ts.isIdentifier(x))set.add(x.text);ts.forEachChild(x,visit)};visit(n);return set}
function declarations(n){
 const names=[];const add=x=>{if(ts.isIdentifier(x))names.push(x.text);else if(ts.isObjectBindingPattern(x)||ts.isArrayBindingPattern(x))for(const e of x.elements)if(ts.isBindingElement(e))add(e.name)};
 if(ts.isVariableStatement(n))for(const d of n.declarationList.declarations)add(d.name);else if(ts.isFunctionDeclaration(n)&&n.name)add(n.name);return names;
}
function pruneFamily(f,ids){
 const remove=[];
 for(const r of f.entries)if(!ids.has(r.id))remove.push([r.node.getFullStart(),r.node.end]);
 // The recovered families consist of one block/IIFE containing declarations
 // and add() registrations. Remove only unreferenced declarations in that
 // trusted scope. Keep any unknown statement rather than guessing purity.
 const scopes=[];const visit=n=>{if(ts.isBlock(n)&&n.statements.some(x=>registration(x)))scopes.push(n);ts.forEachChild(n,visit)};visit(f.tree);
 for(const scope of scopes){
  const ds=scope.statements.filter(n=>declarations(n).length),needed=new Set();
  for(const n of scope.statements){const r=registration(n);if(r&&!ids.has(r.id)||declarations(n).length)continue;for(const k of identifiers(n))needed.add(k)}
  const keep=new Set();let changed=true;
  while(changed){changed=false;for(const n of ds)if(!keep.has(n)&&declarations(n).some(k=>needed.has(k))){keep.add(n);changed=true;for(const k of identifiers(n))needed.add(k)}}
  for(const n of ds)if(!keep.has(n))remove.push([n.getFullStart(),n.end]);
 }
 return remove;
}
const result={families:{}};
for(const name of families){
 const f=getFamily(name),spans=new Map();
 if(f.tree.parseDiagnostics.length)throw Error('Invalid source '+name);
 for(const {id} of f.entries){
   for(const [start,end] of pruneFamily(f,new Set([id]))){
     const key=start+':'+end;
     if(!spans.has(key))spans.set(key,{start,end,omit:[]});
     spans.get(key).omit.push(id);
   }
 }
 // Each statement needs only its source range and the list of consumers.
 const cuts=[...spans.values()].sort((a,b)=>b.start-a.start).map(({start,end,omit})=>
   [start,end,f.entries.map(e=>e.id).filter(id=>!omit.includes(id))]);
 result.families[name]={digest:hash(f.s),cuts};
}
const q=read('quantities.js'),tree=ast(q);
const obj=tree.statements.filter(ts.isVariableStatement).flatMap(n=>[...n.declarationList.declarations])
  .find(d=>d.name.getText()==='rangeTable').initializer;
result.quantities={digest:hash(q),start:obj.getStart(tree),end:obj.end,
 entries:obj.properties.map(p=>[p.name.text,p.getStart(tree),p.end])};
result.functions={};
for(const [file,names] of Object.entries({'originals.js':['frameBridge','mountNative'],'runtime.js':['mountStudy'],'svg-host.js':['installPortableBridge'],
 'study-core.js':['captureStudy','studyNode','studyPrimitives','lineDistance','dist'],
 'coordinates.js':['configuredCoordinates','configuredArrow'],
 'presentation.js':['setTerm','reconcile','updateCaption','assignIds','screenDistance']})){
 const src=read(file),tree=ast(src);
 for(const name of names){
   const find=n=>ts.isFunctionDeclaration(n)&&n.name?.text===name?n:ts.forEachChild(n,find);
   const n=find(tree);
   if(!n)throw Error('Missing '+name+' in '+file);
   const start=n.getStart(tree),text=src.slice(start,n.end);
   result.functions[name]=[text.length,hash(text)];
 }
}
const file=path.join(root,'recipe-index.json'),output=JSON.stringify(result)+'\n';
if(process.argv.includes('--check')){
 if(fs.readFileSync(file,'utf8')!==output)throw Error('Run npm run build:index to update the source index');
}else fs.writeFileSync(file,output);
