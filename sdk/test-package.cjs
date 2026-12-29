// Test the distributable from an isolated consumer directory, with no node_modules
// from the source tree and no registry or install hooks.
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const path=require('node:path'),os=require('node:os'),fs=require('node:fs');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'md-consumer-'));
const pkg=require('./package.json');
function run(bin,args,cwd=dir){
 if(bin==='npm' && process.env.npm_execpath){
  bin=process.execPath;
  args=[process.env.npm_execpath,...args];
 }
 return execFileSync(bin,args,{cwd,env:{...process.env,NODE_PATH:'',npm_config_audit:'false',npm_config_fund:'false'},encoding:'utf8',stdio:['ignore','pipe','pipe']});
}
try{
 const [tar]=JSON.parse(run('npm',['pack','--offline','--ignore-scripts','--json','--pack-destination',dir],__dirname));
 assert(!tar.files.some(x=>/^(?:test-|output\/|node_modules\/|scripts\/|benchmarks\/|evidence\/)/.test(x.path)));
 assert(!Object.keys(pkg.dependencies||{}).length);
 for(const name of ['LICENSE','THIRD-PARTY-NOTICES.md','MathJax-LICENSE.txt']){
   assert(tar.files.some(x=>x.path===name),'Missing third-party notice '+name);
 }
 assert.equal(require('node:crypto').createHash('sha256').update(fs.readFileSync(path.join(__dirname,'MathJax-LICENSE.txt'))).digest('hex'),'cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30');
 fs.writeFileSync(path.join(dir,'package.json'),'{"private":true}');
 run('npm',['install','--offline','--ignore-scripts','--omit=dev','./'+tar.filename]);
 const cli=(...args)=>run(process.execPath,['node_modules/'+pkg.name+'/generate-cli.cjs',...args]);
 assert.equal(cli('--version').trim(),pkg.version);
 const action='scene(180,120,1);n=choice(0,0,1);onClick(n,1-n,"Toggle");circle(50+n*30,50,12,#aabbcc);end();observe(value,n)'
 fs.writeFileSync(path.join(dir,'action.dd'),action)
 assert.match(cli('format','action.dd'),/\n  circle/)
 assert.equal(JSON.parse(cli('run','action.dd','n=1')).value,1)
 cli('draw','action.dd','action.svg','interactive')
 assert.match(fs.readFileSync(path.join(dir,'action.svg'),'utf8'),/data-action="0"/)
 assert.equal(cli('source','action.svg').trim(),action)
 assert.match(cli('find','fuego'),/^scene-fire\s/)
 cli('start','lab-double-pendulum','pair.dd','g=3.71','a=2.1')
 assert.equal(JSON.parse(cli('inspect','pair.dd','g')).object.value,3.71)
 assert.equal(JSON.parse(cli('run','pair.dd','--time','0')).theta,2.1)
 cli('start','lab-branching-run','walk.dd','--word','bab')
 assert.equal(JSON.parse(cli('run','walk.dd')).accepted,1)
 assert.equal(JSON.parse(cli("table","walk.dd","--sweep","j")).rows.length,4)
 cli("sheet","compare.html","walk.dd","pair.dd")
 assert.equal((fs.readFileSync(path.join(dir,"compare.html"),"utf8").match(/<article /g)||[]).length,2)
 assert.equal(JSON.parse(cli('run','walk.dd','--word','bba')).accepted,0)
 cli('start','lab-penultimate-letter','m.dd')
 assert.equal(JSON.parse(cli('compare','walk.dd','m.dd')).equivalent,true)
 cli('start','lab-pendulum-forces','bob.svg','a=-.31')
 assert.match(cli('source','bob.svg'),/footGuide\(/)
 cli('start','lab-binary-remainders','variant.dd','--variant')
 assert.equal(JSON.parse(cli('run','variant.dd')).accepted,false)
 assert.ok(JSON.parse(cli('check','pair.dd','[{"range":["distance",0,4]}]','20')).ok)
 cli('start','scene-fire','flame.svg','wind=-12')
 assert.match(cli('source','flame.svg'),/wind=drag\(-12,-72,72\)/)
 cli('start','rolling','wheel.dd','u=1')
 cli('draw','wheel.dd','wheel.svg','interactive')
 assert.match(cli('source','wheel.svg'),/^u=drag\(1,0,2\*pi\)/)
 cli('draw',String.raw`graph();mathjax();layer(q_0);layer(q_1);initial(q_0);final(q_1);q_0->q_1("\varepsilon");nfa("")`,'silent.svg','interactive')
 assert.match(fs.readFileSync(path.join(dir,'silent.svg'),'utf8'),/data-mml-node="math"/)
 const spatial='space();S=sphere(3);H=plane(0,0,2,1);O=(0,0,0);F=foot(O,H);K=cut(S,H).radius'
 cli('draw',spatial,'spatial.svg','interactive')
 const report=JSON.parse(cli('inspect','spatial.svg','--details'))
 assert.deepEqual(report.motion.dependents['H.offset'],['F','K'])
 const change=JSON.stringify({op:'set-argument',target:'H',index:3,value:3,sourceHash:report.sourceHash})
 cli('patch','spatial.svg','moved.svg',change)
 assert.equal(cli('source','moved.svg').trim(),spatial.replace('2,1)','2,3)'))
 cli('undo','moved.svg','spatial.svg','restored.svg')
 assert.equal(cli('source','restored.svg').trim(),spatial)
 fs.writeFileSync(path.join(dir,'curve.dd'),'tangent(sin,1)')
 assert.equal(JSON.parse(cli('inspect','curve.dd','--details')).motion.variables[0].handle,'P')
 cli('draw','tangent(sin,1)','first-curve.svg','interactive')
 const details=JSON.parse(cli('inspect','first-curve.svg','--details'))
 const field=details.inputs.find(x=>x.target==='tangent')
 cli('patch','first-curve.svg','next-curve.svg',JSON.stringify({op:'set-input',sourceHash:details.sourceHash,target:field.target,path:field.path,value:-1}))
 assert.equal(cli('source','next-curve.svg').trim(),'tangent(sin,-1)')
 cli('undo','next-curve.svg','first-curve.svg','undo-curve.svg')
 assert.equal(cli('source','undo-curve.svg').trim(),'tangent(sin,1)')
 const schema=JSON.parse(cli('schema'));
 assert.deepEqual(schema,require('./profile.schema.json'));
 const installed='node_modules/'+pkg.name+'/';
 for(const name of ['LICENSE','THIRD-PARTY-NOTICES.md','MathJax-LICENSE.txt']){
   assert.deepEqual(fs.readFileSync(path.join(dir,installed,name)),fs.readFileSync(path.join(__dirname,name)));
 }
 const study=installed+'examples/studies/altitude.dd';
 assert.equal(cli('studies','altitude').trim(),fs.readFileSync(path.join(dir,study),'utf8').trim());
 for(const mode of ['static','animated','interactive']){
  for(const name of ['gallery(torus-cycles)','torus(2,.7).u(0).v(0)','cut(sphere(5),plane(2,1,2,9)).linked.inverse']){
   const orbit=name+'.view(30,-25)';
   const file=mode+'-'+name.split('(')[0];
   cli('draw',orbit,file+'-orbit.svg',mode);
   cli('edit',file+'-orbit.svg',file+'-view.svg','replace','-25','45');
   assert.equal(cli('source',file+'-view.svg').trim(),orbit.replace('-25','45'));
  }
  const section='cut(sphere(1),.38).gallery';
  cli('draw',section,mode+'-sphere.svg',mode);
  cli('edit',mode+'-sphere.svg',mode+'-shift.svg','replace','.38','-.5');
  assert.equal(cli('source',mode+'-shift.svg').trim(),'cut(sphere(1),-.5).gallery');
  cli('draw',study,mode+'-study.svg',mode);
  assert.equal(cli('source',mode+'-study.svg'),cli('studies','altitude'));
 }
 cli('edit','animated-study.svg','edited-study.svg','append','time(4)');
 assert.match(cli('source','edited-study.svg'),/time\(4\)/);
 cli('frame',study,'.25','still.svg');
 assert.doesNotMatch(fs.readFileSync(path.join(dir,'still.svg'),'utf8'),/<script|<animate/);
 const profile=JSON.parse(cli('check-profile',installed+'examples/profile-technical.json'));
 assert.equal(profile.profile.grid,'always');
 const full=JSON.parse(cli('capabilities'));
 assert.equal(full.registered.length,28);
 const briefText=cli('capabilities','--brief');
 const brief=JSON.parse(briefText);
 assert.equal(brief.drawings.extension,'.dd');
 assert.deepEqual(brief.registered,full.registered.map(recipe=>recipe.id));
 assert.deepEqual(brief.configuredAlternatives,full.configuredAlternatives.map(recipe=>recipe.id));
 for(const key of ['modes','compiledFamilies','defaultFormat','profileSchema'])
   assert.deepEqual(brief[key],full[key]);
 assert.ok(briefText.length<cli('capabilities').length/4);
 fs.writeFileSync(path.join(dir,'bad.json'),'{"interaction":{"zoom":3}}');
 assert.throws(()=>cli('check-profile','bad.json'),/Invalid setting/);
 const summary=JSON.parse(cli('generate',installed+'examples/projection.json','demo.svg',installed+'examples/settings-technical.json'));
 assert.equal(summary.status,'ready');
 assert.deepEqual(summary.profileCoverage.unsupported,[]);
 const created=JSON.parse(cli('revision-create',installed+'examples/construction-affine.json','source.svg','source.json'));
 cli('component-extract','source.json','part.json');
 assert.equal(JSON.parse(fs.readFileSync(path.join(dir,'part.json'))).sourceRevisionId,created.revisionId);
 for(const format of ['static-svg','animated-svg','interactive-svg']){
   const base='cut-'+format;
   const source='cut(sphere(2),1)';
   fs.writeFileSync(dir+'/mode.json',JSON.stringify({format}));
   cli('revision-create',source,base+'.svg',base+'.json','mode.json');
   assert.equal(JSON.parse(cli('revision-source',base+'.json',base+'.svg')),source);
   cli('revision-share',base+'.json',base+'.svg',base+'-share.svg');
   assert.throws(()=>cli('revision-share',base+'.json',base+'.svg',base+'-share.svg'));
   assert.equal(JSON.parse(cli('revision-source',base+'-share.svg')),source);
   cli('revision-recover',base+'-share.svg',base+'-copy.svg',base+'-copy.json');
   assert.deepEqual(fs.readFileSync(dir+'/'+base+'-copy.svg'),fs.readFileSync(dir+'/'+base+'.svg'));
   fs.writeFileSync(dir+'/edit.json',JSON.stringify([{op:'replace',path:'/input',value:source+'.radius'}]));
   cli('revision-edit',base+'-copy.json','edit.json',base+'-new.svg',base+'-new.json');
   assert.throws(()=>cli('revision-source',base+'.json',base+'-new.svg'),/integrity/);
   assert.equal(JSON.parse(cli('revision-source',base+'-new.json',base+'-new.svg')),source+'.radius');
 }
 const bin=path.join(dir,'node_modules','.bin','math-diagrams');
 if(process.platform!=='win32')assert.equal(run(bin,['--version']).trim(),pkg.version);
 fs.writeFileSync(path.join(dir,'unknown.json'),'{"kind":"new-disciplinary-family"}');
 assert.throws(()=>cli('generate','unknown.json','absent.svg'),err=>err.status===3 && JSON.parse(err.stdout).status==='needs-direct-authoring');
 assert(!fs.existsSync(path.join(dir,'absent.svg')));
 for(const f of ['SKILL.md','GUIDE.md','references/compact.md','references/direct-authoring.md','references/curve-studies.md','references/constructions.md','references/revisions.md','references/drawings.md','references/sections.md']){
   assert(fs.statSync(path.join(dir,installed,'skills/math-diagrams',f)).size>0);
 }
 assert(fs.readFileSync(path.join(dir,'demo.svg'),'utf8').includes('#315b91'));
 fs.writeFileSync(path.join(dir,'consumer.cjs'),`
 const sdk=require('${pkg.name}'),assert=require('node:assert/strict');
 assert.throws(()=>require.resolve('typescript'));
 for(const [name,key] of [['revision','createRevision'],['components','extractComponent'],['hybrid','composeHybrid']]){
   assert.equal(require('${pkg.name}/'+name)[key],sdk[key]);
 }
 for(const name of ['vector-short','parabola-short','section-short','oscillator']){
   const input=require('./node_modules/${pkg.name}/examples/'+name+'.json');
   const revision=sdk.createRevision(input);
   assert.deepEqual(sdk.rebuildRevision(revision.manifest),revision);
 }
 const session=sdk.createBuildSession();
 const hybrid=sdk.createRevision({kind:'composition',schemaVersion:1,base:'vector',
   layers:[{input:'triangle',x:4,y:4,width:80,height:55}]},{},session);
 assert.deepEqual(sdk.rebuildRevision(hybrid.manifest),hybrid);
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
