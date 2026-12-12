// Test the distributable from an isolated consumer directory, with no node_modules
// from the source tree and no registry or install hooks.
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const path=require('node:path'),os=require('node:os'),fs=require('node:fs');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'md-consumer-'));
const pkg=require('./package.json');
const run=(bin,args,cwd=dir)=>execFileSync(bin,args,{cwd,env:{...process.env,NODE_PATH:'',npm_config_audit:'false',npm_config_fund:'false'},encoding:'utf8',stdio:['ignore','pipe','pipe']});
try{
 const [tar]=JSON.parse(run('npm',['pack','--offline','--ignore-scripts','--json','--pack-destination',dir],__dirname));
 assert(!tar.files.some(x=>/^test-|^output\/|^node_modules\//.test(x.path)));
 assert(!Object.keys(pkg.dependencies||{}).length);
 fs.writeFileSync(path.join(dir,'package.json'),'{"private":true}');
 run('npm',['install','--offline','--ignore-scripts','--omit=dev','./'+tar.filename]);
 const cli=(...args)=>run(process.execPath,['node_modules/'+pkg.name+'/generate-cli.cjs',...args]);
 assert.equal(cli('--version').trim(),pkg.version);
 const schema=JSON.parse(cli('schema'));
 assert.deepEqual(schema,require('./profile.schema.json'));
 const installed='node_modules/'+pkg.name+'/';
 const profile=JSON.parse(cli('check-profile',installed+'examples/profile-technical.json'));
 assert.equal(profile.profile.grid,'always');
 assert.equal(JSON.parse(cli('capabilities')).registered.length,28);
 fs.writeFileSync(path.join(dir,'bad.json'),'{"interaction":{"zoom":3}}');
 assert.throws(()=>cli('check-profile','bad.json'),/Invalid setting/);
 cli('generate',installed+'examples/projection.json','demo.svg',installed+'examples/settings-technical.json');
 assert(fs.readFileSync(path.join(dir,'demo.svg'),'utf8').includes('#315b91'));
 fs.writeFileSync(path.join(dir,'consumer.cjs'),`
 const sdk=require('${pkg.name}'),assert=require('node:assert/strict');
 assert.throws(()=>require.resolve('typescript'));
 for(const {id} of sdk.listDiagrams()){
   const item=sdk.generateDiagram(id,{mode:'compiled'});
   assert(item.svg.includes('id="md-poster"'));
 }
 const list=sdk.listDiagrams();list[0].presets.length=0;
 assert(sdk.listDiagrams()[0].presets.length>0);
 const direct=require('./node_modules/${pkg.name}/examples/direct-inversion.cjs').authorInversion();
 assert.equal(sdk.acceptDirect(direct).svg,direct.svg);
 assert.equal(sdk.generateDiagram({kind:'unsupported'}).status,'needs-direct-authoring');
 for(const name of ['host','compatible-host','inline-host'])import('${pkg.name}/'+name).catch(e=>{console.error(e);process.exitCode=1});
 const spec=require('./node_modules/${pkg.name}/examples/construction-inversion.json');
 const r=sdk.generateDiagram(spec,{format:'inline-svg'});
 assert(!r.initializer.includes('module.exports=constructionMath'));
 require('node:fs').writeFileSync('example.mjs',r.module);
 import('./example.mjs').then(m=>{assert.equal(typeof m.inline.initialize,'function');assert.equal(m.inline.svg,m.poster);assert.equal(typeof m.mount,'function')}).catch(e=>{console.error(e);process.exitCode=1});
 `);
 run(process.execPath,['consumer.cjs']);
 console.log(JSON.stringify({version:pkg.version,packageBytes:tar.size,files:tar.entryCount,registered:28,offlineInstall:true,runtimeNpmDependencies:0}));
}finally{fs.rmSync(dir,{recursive:true,force:true})}
