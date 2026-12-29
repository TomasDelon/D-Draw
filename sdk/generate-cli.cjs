#!/usr/bin/env node
const fs=require('node:fs');
const {generateDiagram,prepareDirect,capabilities}=require('./generation.cjs');
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const {diagnoseError}=require('./diagnostics.cjs');
const args=process.argv.slice(2);
const jsonErrors=args.includes('--json-errors');
if(jsonErrors)for(let i=args.length-1;i>=0;i--)if(args[i]==='--json-errors')args.splice(i,1);
const cmd=args.shift();
const diagnostic=(error,context={})=>console.error(JSON.stringify(diagnoseError(error,context)));
try{
 if(cmd==='sheet')require('./sheet.cjs').sheetCLI(args);
 else if(cmd==='assets'){
  const all=require('./scene.cjs').listAssets()
  const query=args[0]==='--find'?args.splice(0).slice(1).join(' ').toLowerCase().trim():null
  if(query==='')throw Error('Use assets --find followed by a symbol or purpose')
  const records=query===null?(args.length?all.filter(row=>args.includes(row.name)):all):all.filter(row=>{
   const text=[row.name,row.description,row.use,...row.calls].join(' ').toLowerCase()
   return query.split(/\s+/).every(word=>text.includes(word))
  })
  if(args.some(key=>!records.some(r=>r.name===key)))throw Error('Unknown asset. Run assets to list the library.')
  console.log(JSON.stringify(records,null,2))
 }
 else if(cmd==='format'||cmd==='run'||cmd==='table'||cmd==='bundle'||cmd==='compare')require('./program-cli.cjs')(cmd,args);
 else if(cmd==='find'||cmd==='start')require('./start.cjs')(cmd,args);
 else if(cmd==='help'||((cmd==='--help'||cmd==='-h')&&args.length))console.log(require('./topic-help.cjs').topicHelp(args));
 else if(cmd==='gif'||cmd==='mp4')require('./drawing-cli.cjs').exportGif(args,cmd).catch(error=>{
  if(jsonErrors)diagnostic(error);else console.error(error.message);
  process.exitCode=1;
 });
 else if(['review','check','diagnose-drawing','inspect','patch','undo','draw','edit','source','sample','expand','studies','frame'].includes(cmd))require('./drawing-cli.cjs').runDrawingCommand(cmd,args);
 else if(cmd==='diagnose'){
  if(args.length!==1)throw Error('diagnose requires one quoted error message');
  console.log(JSON.stringify(diagnoseError(args[0]),null,2));
 }
 else if(cmd?.startsWith('revision-'))require('./revision-cli.cjs').runRevisionCommand(cmd,args);
 else if(cmd?.startsWith('component-'))require('./revision-cli.cjs').runComponentCommand(cmd,args);
 else if(cmd==='--version'||cmd==='-v')console.log(require('./package.json').version);
 else if(cmd==='schema')console.log(JSON.stringify(require('./profiles.cjs').profileSchema(),null,2));
 else if(cmd==='check-profile'){
  if(!args.length)throw Error('check-profile requires one or more profile files in order');
  const p=require('./profiles.cjs');
  const profile=p.resolveProfile(...args.map(read));
  console.log(JSON.stringify({profile,profileHash:p.digest(profile)},null,2));
 }
 else if(cmd==='capabilities'){
  const catalog=capabilities();
  if(args[0]==='--brief'){
   const {modes,compiledFamilies,drawings,sections,defaultFormat,profileSchema,registered,configuredAlternatives}=catalog;
   console.log(JSON.stringify({
    modes,compiledFamilies,drawings,sections,defaultFormat,profileSchema,
    registered:registered.map(recipe=>recipe.id),
    configuredAlternatives:configuredAlternatives.map(recipe=>recipe.id)
   }));
  }else console.log(JSON.stringify(catalog,null,2));
 }
 else if(cmd==='context')console.log(JSON.stringify(prepareDirect(args[0]?read(args[0]):{}),null,2));
 else if(cmd==='verify-state'){const [snapshot,checks]=args;if(!snapshot||!checks)throw Error('verify-state requires snapshot.json checks.json');const report=require('./verification.cjs').verifySnapshot(read(snapshot),read(checks));console.log(JSON.stringify(report,null,2));if(!report.passed){if(jsonErrors)diagnostic('Check report failed');process.exitCode=1;}}
 else if(cmd==='audit-drawing'){
  if(args.length!==1)throw Error('Use audit-drawing source.dd')
  console.log(JSON.stringify(require('./audit-drawing.cjs').auditDrawing(fs.readFileSync(args[0],'utf8')),null,2))
 }
 else if(cmd==='audit-model'){
  if(args.length!==1)throw Error('Use audit-model drawing.svg')
  console.log(JSON.stringify(require('./model-audit.cjs').auditModel(fs.readFileSync(args[0],'utf8'))))
 }
 else if(cmd==='audit'){const [svg,plan]=args;if(!svg||!plan)throw Error('audit requires reviewed.svg plan.json');const report=require('./audit.cjs').auditSVG(fs.readFileSync(svg,'utf8'),read(plan));console.log(JSON.stringify(report,null,2));if(!report.passed){if(jsonErrors)diagnostic('Check report failed');process.exitCode=1;}}
 else if(cmd==='static-subset'){const [svg]=args;if(!svg)throw Error('static-subset requires file.svg');console.log(JSON.stringify(require('./generation.cjs').validateStaticSubset(fs.readFileSync(svg,'utf8')),null,2));}
 else if(cmd==='generate'){
  const [input,output,settings]=args;if(!input||!output)throw Error('generate requires a catalog ID or JSON file and an output path');
  const options=settings?read(settings):{};const r=generateDiagram(input.endsWith('.json')?read(input):input,options);
  if(r.status!=='ready'){console.log(JSON.stringify(r,null,2));if(jsonErrors)diagnostic(null,{status:r.status});process.exitCode=3;}
  else{const expected=require('./formats.cjs').extensions[r.format];if(!output.endsWith(expected))throw Error('Output extension must be '+expected);fs.writeFileSync(output,r.module??r.html??r.svg);console.log(JSON.stringify({status:r.status,mode:r.mode,id:r.id,profileHash:r.profileHash,profileCoverage:r.profileCoverage,geometryWarnings:r.geometryWarnings,layerWarnings:r.layerWarnings,metrics:r.metrics},null,2));}
 }else if(cmd==='accept'){
  const [svgFile,manifestFile,output,settings]=args;if(!svgFile||!manifestFile||!output||!output.endsWith('.svg'))throw Error('accept requires SVG, author manifest, output.svg, and optional settings JSON');
  const options=settings?read(settings):{},r=generateDiagram({...read(manifestFile),svg:fs.readFileSync(svgFile,'utf8')},{...options,mode:'direct'});
  fs.writeFileSync(output,r.svg);console.log(JSON.stringify({status:r.status,mode:r.mode,profileHash:r.profileHash,validation:r.validation,metrics:r.metrics},null,2));
 }else{if(!jsonErrors||cmd==='--help'||cmd==='-h')console.error('Commands:\n  run source.dd [--time seconds] [name=number ...]\n  table source.dd [--samples 25] [--sweep name] [--csv]\n  sheet lesson.html first.dd second.dd [--static third.dd]\n  run graph.dd [--word text [--times t1,t2,...]]\n  compare left.dd right.dd\n  bundle main.dd output.dd library.dd [...]\n  find words...\n  start <id|source.dd> output.dd|output.svg [name=value ...] [--mode interactive|static|animated]\n  audit-drawing source.dd\n  audit-model drawing.svg\n  mp4 source.dd output.mp4 [width] [fps]\n  help [topic]\n  check <source|file.dd|file.svg> <JSON|checks.json> [samples]\n  diagnose-drawing <source|file.dd>\n  inspect <source|file.dd|file.svg> [target|--details]\n  patch input.svg output.svg <JSON|edit.json>\n  undo current.svg parent.svg output.svg\n  assets [name ...]\n  studies [key | --find query | --best query]\n  frame <expression|file.dd> <phase 0..1> output.svg\n  gif <expression|file.dd> output.gif [width] [fps]\n  draw <expression|file.dd|-> output.svg [static|interactive|animated] [settings.json]\n  edit original.svg new.svg <append statement|replace old new|mode mode|theme theme>\n  source original.svg\n  expand <expression|file.dd>\n  sample <expression|file.dd> <phase 0..1>\n  diagnose <message>\n  --json-errors (global structured stderr)\n  --version\n  schema\n  check-profile <profile.json> [overrides.json ...]\n  capabilities [--brief]\n  context [settings.json]\n  generate <ID|spec.json> <output> [settings.json]\n  verify-state <snapshot.json> <checks.json>\n  audit <reviewed.svg> <plan.json>\n  static-subset <file.svg>\n  accept <author.svg> <manifest.json> <output.svg> [settings.json]\n  revision-source <manifest.json [original.svg]|portable.svg>\n  revision-share <manifest.json> <original.svg> <portable.svg>\n  revision-recover <portable.svg> <output.svg> <manifest.json>\n  revision-create <ID|spec.json|cut(sphere(R),h)> <output> <manifest.json> [settings.json]\n  revision-edit <manifest.json> <patch.json> <output> <new-manifest.json>\n  revision-series <manifest.json> <patches.json> <output> <new-manifest.json>\n  component-extract <manifest.json> [selection.json] <component.json>\n  component-compose <base.json> <instances.json> <spec.json>\n  revision-verify <manifest.json> [artifact]\n  revision-rebuild <manifest.json> <output>');process.exitCode=cmd==='--help'||cmd==='-h'?0:2;if(jsonErrors&&process.exitCode)diagnostic('Unknown CLI command');}
}catch(e){if(jsonErrors)diagnostic(e,{stage:['accept','static-subset'].includes(cmd)?'direct-validation':undefined});else console.error(e.message||e);process.exitCode=1;}
