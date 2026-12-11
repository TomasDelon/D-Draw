// Shared by the offline build and trusted local recipe compiler. Only static,
// relative JS imports are bundled. Browser bundles never receive Node's require.
const fs = require('node:fs'), path = require('node:path'), cp = require('node:child_process');
let ts;
try { ts = require('typescript') }
catch { ts = require(path.join(cp.execFileSync('npm', ['root','-g'], {encoding:'utf8'}).trim(),'typescript')) }
const root = path.resolve(__dirname,'..');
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
      compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,ignoreDeprecations:'6.0',esModuleInterop:false,removeComments:false}});
    const error=result.diagnostics?.find(d=>d.category===ts.DiagnosticCategory.Error);
    if(error)throw SyntaxError(id+': '+ts.flattenDiagnosticMessageText(error.messageText,'\n'));
    modules.set(id,{out:result.outputText,deps});visiting.delete(id);
  }
  entries.forEach(walk);
  return modules;
}
function loader(mods,browser){return `const __modules={\n${[...mods].map(([id,m])=>JSON.stringify(id)+':[function(require,module,exports){\n'+m.out+'\n},'+JSON.stringify(m.deps)+']').join(',\n')}\n};\nconst __cache=Object.create(null);function __load(id){if(id.startsWith('node:')){${browser?"throw Error('Node module in browser')":"return __nodeRequire(id)"}}if(__cache[id])return __cache[id].exports;const [factory,deps]=__modules[id]??[];if(!factory)throw Error('Missing module '+id);const m=__cache[id]={exports:{}};factory(s=>{if(!Object.hasOwn(deps,s))throw Error('Unknown import '+s);return __load(deps[s])},m,m.exports);return m.exports;}\n`}
module.exports={collect,loader,root};
