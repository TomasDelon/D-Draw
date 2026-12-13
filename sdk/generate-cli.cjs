#!/usr/bin/env node
const fs=require('node:fs');
const {generateDiagram,prepareDirect,capabilities}=require('./generation.cjs');
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
try{
 const args=process.argv.slice(2),cmd=args.shift();
 if(cmd?.startsWith('revision-'))require('./revision-cli.cjs').runRevisionCommand(cmd,args);
 else if(cmd?.startsWith('component-'))require('./revision-cli.cjs').runComponentCommand(cmd,args);
 else if(cmd==='--version'||cmd==='-v')console.log(require('./package.json').version);
 else if(cmd==='schema')console.log(JSON.stringify(require('./profiles.cjs').profileSchema(),null,2));
 else if(cmd==='check-profile'){
  if(!args.length)throw Error('check-profile requires one or more profile files in order');
  const p=require('./profiles.cjs');
  const profile=p.resolveProfile(...args.map(read));
  console.log(JSON.stringify({profile,profileHash:p.digest(profile)},null,2));
 }
 else if(cmd==='capabilities')console.log(JSON.stringify(capabilities(),null,2));
 else if(cmd==='context')console.log(JSON.stringify(prepareDirect(args[0]?read(args[0]):{}),null,2));
 else if(cmd==='verify-state'){const [snapshot,checks]=args;if(!snapshot||!checks)throw Error('verify-state requires snapshot.json checks.json');const report=require('./verification.cjs').verifySnapshot(read(snapshot),read(checks));console.log(JSON.stringify(report,null,2));if(!report.passed)process.exitCode=1;}
 else if(cmd==='audit'){const [svg,plan]=args;if(!svg||!plan)throw Error('audit requires reviewed.svg plan.json');const report=require('./audit.cjs').auditSVG(fs.readFileSync(svg,'utf8'),read(plan));console.log(JSON.stringify(report,null,2));if(!report.passed)process.exitCode=1;}
 else if(cmd==='static-subset'){const [svg]=args;if(!svg)throw Error('static-subset requires file.svg');console.log(JSON.stringify(require('./generation.cjs').validateStaticSubset(fs.readFileSync(svg,'utf8')),null,2));}
 else if(cmd==='generate'){
  const [input,output,settings]=args;if(!input||!output)throw Error('generate requires a catalog ID or JSON file and an output path');
  const options=settings?read(settings):{};const r=generateDiagram(input.endsWith('.json')?read(input):input,options);
  if(r.status!=='ready'){console.log(JSON.stringify(r,null,2));process.exitCode=3;}
  else{const expected={html:'.html','inline-svg':'.mjs','interactive-svg':'.svg','static-svg':'.svg'}[r.format];if(!output.endsWith(expected))throw Error('Output extension must be '+expected);fs.writeFileSync(output,r.module??r.html??r.svg);console.log(JSON.stringify({status:r.status,mode:r.mode,id:r.id,profileHash:r.profileHash,profileCoverage:r.profileCoverage,geometryWarnings:r.geometryWarnings,layerWarnings:r.layerWarnings,metrics:r.metrics},null,2));}
 }else if(cmd==='accept'){
  const [svgFile,manifestFile,output,settings]=args;if(!svgFile||!manifestFile||!output||!output.endsWith('.svg'))throw Error('accept requires SVG, author manifest, output.svg, and optional settings JSON');
  const options=settings?read(settings):{},r=generateDiagram({...read(manifestFile),svg:fs.readFileSync(svgFile,'utf8')},{...options,mode:'direct'});
  fs.writeFileSync(output,r.svg);console.log(JSON.stringify({status:r.status,mode:r.mode,profileHash:r.profileHash,validation:r.validation,metrics:r.metrics},null,2));
 }else{console.error('Commands:\n  --version\n  schema\n  check-profile <profile.json> [overrides.json ...]\n  capabilities\n  context [settings.json]\n  generate <ID|spec.json> <output> [settings.json]\n  verify-state <snapshot.json> <checks.json>\n  audit <reviewed.svg> <plan.json>\n  static-subset <file.svg>\n  accept <author.svg> <manifest.json> <output.svg> [settings.json]\n  revision-create <ID|spec.json> <output> <manifest.json> [settings.json]\n  revision-edit <manifest.json> <patch.json> <output> <new-manifest.json>\n  revision-series <manifest.json> <patches.json> <output> <new-manifest.json>\n  component-extract <manifest.json> [selection.json] <component.json>\n  component-compose <base.json> <instances.json> <spec.json>\n  revision-verify <manifest.json> [artifact]\n  revision-rebuild <manifest.json> <output>');process.exitCode=cmd==='--help'||cmd==='-h'?0:2;}
}catch(e){console.error(e.message||e);process.exitCode=1;}
