// Shared by the offline build and trusted local recipe compiler. Only static,
// relative JS imports are bundled. Browser bundles never receive Node's require.
const fs = require('node:fs'), path = require('node:path'), cp = require('node:child_process');
let ts;
try { ts = require(require.resolve('typescript',{paths:[__dirname,path.join(__dirname,'../sdk')]})) }
catch { ts = require(path.join(cp.execFileSync('npm', ['root','-g'], {encoding:'utf8'}).trim(),'typescript')) }
const root = path.resolve(__dirname,'..');
// Trim emitted indentation in browser modules without touching literal content.
// Preserve newlines (including automatic semicolon insertion) and template raw bytes.
function compactIndentation(js) {
  if (!js.includes('`') && !js.includes('\\\n')) return js.replace(/^ +/gm,'');
  const file=ts.createSourceFile('module.js',js,ts.ScriptTarget.ES2022);
  const spans=[];
  function visit(n) {
    if (ts.isStringLiteralLike(n) || ts.isTemplateExpression(n)) spans.push([n.getStart(file),n.end]);
    else ts.forEachChild(n,visit);
  }
  visit(file);
  let offset=0, out='';
  for(const [a,b] of spans){
    out+=js.slice(offset,a).replace(/^ +/gm,'')+js.slice(a,b);
    offset=b;
  }
  return out+js.slice(offset).replace(/^ +/gm,'');
}
function collect(entries,browser,{sources=new Map()}={}) {
  const modules=new Map(),visiting=new Set();
  function walk(id) {
    if(modules.has(id)||visiting.has(id))return;
    visiting.add(id);
    const src=sources.get(id)??fs.readFileSync(path.resolve(root,id),'utf8');
    const deps=Object.create(null);
    for(const {fileName:s} of ts.preProcessFile(src,true,true).importedFiles){
      if(s.startsWith('./')||s.startsWith('../')){
        const dep=path.posix.normalize(path.posix.join(path.posix.dirname(id),s));
        deps[s]=dep;walk(dep);
      }else if(s.startsWith('node:')&&!browser)deps[s]=s;
      else throw Error('Unsupported dependency '+s+' in '+id);
    }
    const result=ts.transpileModule(src,{fileName:id.replace(/\.mjs$/,'.js'),reportDiagnostics:true,
      compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,ignoreDeprecations:parseInt(ts.version,10)>=6?'6.0':'5.0',esModuleInterop:false,removeComments:browser}});
    const error=result.diagnostics?.find(d=>d.category===ts.DiagnosticCategory.Error);
    if(error)throw SyntaxError(id+': '+ts.flattenDiagnosticMessageText(error.messageText,'\n'));
    modules.set(id,{out:browser?compactIndentation(result.outputText):result.outputText,deps});visiting.delete(id);
  }
  entries.forEach(walk);
  return modules;
}
function loader(mods,browser){return `const __modules={\n${[...mods].map(([id,m])=>JSON.stringify(id)+':[function(require,module,exports){\n'+m.out+'\n},'+JSON.stringify(m.deps)+']').join(',\n')}\n};\nconst __cache=Object.create(null);function __load(id){if(id.startsWith('node:')){${browser?"throw Error('Node module in browser')":"return __nodeRequire(id)"}}if(__cache[id])return __cache[id].exports;const [factory,deps]=__modules[id]??[];if(!factory)throw Error('Missing module '+id);const m=__cache[id]={exports:{}};factory(s=>{if(!Object.hasOwn(deps,s))throw Error('Unknown import '+s);return __load(deps[s])},m,m.exports);return m.exports;}\n`}
module.exports={collect,loader,root};
