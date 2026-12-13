#!/usr/bin/env node
// Candidate files are JSON and bytes only. No require/import/eval of candidates.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const {spawnSync} = require('node:child_process');
const sdk = require('../../index.cjs');
const manifest = require('./manifest.json');
const math = require('../../source/construction-model.js');
const {validateConstruction} = require('../../validate-construction.cjs');
const hash = data => createHash('sha256').update(data).digest('hex');
const readJSON = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const example = name => readJSON(path.join(__dirname, '../../examples', name + '.json'));
const optionsFor = task => ({theme:'light', format:task.format});
const patch = [{op:'replace', path:'/input/points/0/x/initial', value:1.2}];
const composition = {schemaVersion:1, kind:'composition', base:'vector',
  layers:[{input:'triangle', x:8, y:8, width:90, height:54}]};
function localFile(directory, relative) {
  assert.equal(typeof relative, 'string', 'artifact must be a relative filename');
  assert(!path.isAbsolute(relative), 'absolute artifact path');
  const root = fs.realpathSync(directory);
  const file = fs.realpathSync(path.resolve(root, relative));
  assert(file.startsWith(root + path.sep), 'artifact escapes candidate directory');
  assert(fs.statSync(file).isFile(), 'artifact must be a file');
  assert(fs.statSync(file).size <= 5*1024*1024, 'artifact exceeds 5 MiB');
  return file;
}
function midpoint(input) {
  assert.equal(input.kind, 'construction');
  assert.equal(input.schemaVersion, 1);
  assert.deepEqual(input.viewport, {x:[-3,3], y:[-3,3]});
  const {kind, schemaVersion, ...source} = input;
  const spec = validateConstruction(source);
  assert.deepEqual(spec.points.map(p=>p.id), ['A','B','M']);
  for (const [i, id] of ['A','B'].entries()) {
    const p = spec.points[i];
    assert.equal(p.type, 'free');
    assert.deepEqual(p.initial, [i ? 1 : -1, 0]);
    assert.deepEqual(p.domain, {type:'box', x:[-2,2], y:[-2,2]});
    assert.equal(p.visible, true); assert.equal(p.label, id);
  }
  assert.equal(spec.points[2].type, 'midpoint');
  assert.deepEqual(spec.points[2].points, ['A','B']);
  assert.equal(spec.points[2].visible, true); assert.equal(spec.points[2].label, 'M');
  assert.equal(spec.shapes.length, 1);
  assert.equal(spec.shapes[0].id, 'AB'); assert.equal(spec.shapes[0].type, 'segment');
  assert.deepEqual(spec.shapes[0].points, ['A','B']);
  assert(!spec.shapes[0].showWhen, 'segment must be visible initially');
  assert.equal(spec.readouts.length, 1); assert.equal(spec.readouts[0].kind, 'distance');
  assert.deepEqual(spec.readouts[0].points, ['A','M']);
  assert.equal(spec.readouts[0].label, 'AM');
  assert.equal(spec.readouts[0].link, 'AB');
  let samples = 0;
  for (const ax of [-2,-1,0,1,2]) for (const ay of [-2,-1,0,1,2])
    for (const bx of [-2,-1,0,1,2]) for (const by of [-2,-1,0,1,2]) {
      const p = math.evaluate(spec, {AX:ax, AY:ay, BX:bx, BY:by});
      const report = sdk.verifySnapshot({mx:p.M[0], my:p.M[1], distance:math.quantity(spec.readouts[0],p)}, [
        {name:'midpoint x', left:{path:['mx']}, right:(ax+bx)/2},
        {name:'midpoint y', left:{path:['my']}, right:(ay+by)/2},
        {name:'half distance', left:{path:['distance']}, right:Math.hypot(ax-bx,ay-by)/2}
      ]);
      assert(report.passed); samples++;
    }
  return {samples};
}
function htmlLocal(html) {
  assert(/<!doctype html>/i.test(html), 'missing HTML doctype');
  assert(/<svg\b/i.test(html) && /<script\b/i.test(html), 'missing inline drawing/runtime');
  // SDK output is trusted compiler output after exact byte equality, not arbitrary HTML.
  const refs = [...html.matchAll(/\b(?:src|href|xlink:href)\s*=\s*["']([^"']*)["']/gi)].map(m=>m[1]);
  assert(refs.every(v=>v.startsWith('#') || v.startsWith('data:')), 'nonlocal HTML resource');
  assert(!/@import\b|\bimport\s*(?:\(|["'{*])|\bfetch\s*\(|\bnew\s+(?:WebSocket|XMLHttpRequest)\b/i.test(html), 'network/module dependency');
  for (const m of html.matchAll(/url\(\s*["']?([^\s)'";]+)/gi))
    assert(m[1].startsWith('#') || m[1].startsWith('data:'), 'nonlocal CSS resource');
}
function evaluateTask(task, file) {
  const checks = [];
  const check = (dimension, name, fn) => {
    try {const evidence=fn(); checks.push({dimension,name,status:'passed',...(evidence === undefined ? {} : {evidence})});}
    catch (e) {checks.push({dimension,name,status:'failed',error:e.message});}
  };
  let c, artifact, before;
  check('correctness', 'submission contract and artifact', () => {
    assert(fs.statSync(file).size <= 5*1024*1024, 'submission exceeds 5 MiB');
    before = fs.readFileSync(file); c = JSON.parse(before);
    assert.equal(c.schemaVersion, 1); assert.equal(c.task, task.id);
    assert.equal(typeof c.rationale, 'string'); assert(c.rationale.trim());
    assert.deepEqual(c.options, optionsFor(task));
    const artifactFile = localFile(path.dirname(file), c.artifact);
    assert.equal(path.extname(artifactFile), task.format === 'html' ? '.html' : '.svg');
    artifact = fs.readFileSync(artifactFile, 'utf8');
  });
  if (checks[0].status === 'passed') {
    check('autonomy', 'appropriate declared and observed route', () => {
      assert.equal(c.route, task.route);
      if (task.id !== 'revision') {
        const result=sdk.generateDiagram(c.input,c.options);
        assert.equal(result.status,'ready');
        assert.equal(result.mode,task.route);
      }
      if (task.id === 'direct') {
        assert.deepEqual(c.intent,{kind:'binomial-mass',n:2,p:0.5});
        assert.equal(sdk.generateDiagram(c.intent,c.options).status,'needs-direct-authoring');
      }
      return {rationale:c.rationale, limits:'Route inferred from submitted source; no process telemetry.'};
    });
    check('correctness', 'task semantics and mathematical oracle', () => {
      switch(task.id) {
        case 'recipe': assert.equal(c.input,'vector'); break;
        case 'midpoint': return midpoint(c.input);
        case 'revision': {
          const parent=sdk.createRevision(example('cubic-tangent'), c.options);
          assert.deepEqual(c.parent,parent.manifest); assert.deepEqual(c.patch,patch);
          const edited=sdk.reviseRevision(c.parent,c.patch);
          assert.deepEqual(c.manifest,edited.manifest);
          sdk.verifyRevision(c.manifest,artifact);
          assert.deepEqual(c.parent,parent.manifest);
          break;
        }
        case 'hybrid': assert.deepEqual(c.input,composition); break;
        case 'direct': {
          sdk.validateStaticSubset(artifact);
          assert.equal(c.input.svg,artifact);
          const r=spawnSync(process.env.PYTHON || 'python3',['-I',path.join(__dirname,'direct-oracle.py')],
            {input:artifact,encoding:'utf8',timeout:10000,maxBuffer:1024*1024});
          assert.equal(r.status,0,r.error?.message || r.stderr);
          return {oracle:r.stdout.trim()};
        }
        case 'html': assert.deepEqual(c.input,example('projection')); htmlLocal(artifact); break;
      }
    });
    check('reproducibility', 'two cold builds, actual artifact and source preservation', () => {
      const source=JSON.stringify(c);
      const build=()=>task.id === 'revision' ? sdk.rebuildRevision(c.manifest).artifact : (()=>{
        const r=sdk.generateDiagram(c.input,c.options); assert.equal(r.status,'ready');
        return r.html ?? r.svg;
      })();
      const a=build(), b=build(); assert.equal(a,b); assert.equal(artifact,a);
      assert.equal(JSON.stringify(c),source); assert.deepEqual(fs.readFileSync(file),before);
      return {artifactSha256:hash(artifact),submissionSha256:hash(before),bytes:Buffer.byteLength(artifact)};
    });
  }
  if (checks[0].status === 'failed') {
    for (const dimension of ['autonomy','reproducibility'])
      checks.push({dimension,name:'dependent checks',status:'not-run',reason:'Submission contract failed.'});
  }
  checks.push({dimension:'visualInteraction',name:'browser rendering, interaction and human visual review',status:'not-run',
    reason:'Offline Node evaluator does not launch a browser or infer aesthetics. See README browser protocol.'});
  return {task:task.id,file:path.resolve(file),passed:checks.every(c=>c.status !== 'failed'),checks};
}
function evaluate({directory, files={}, tasks=manifest.tasks.map(t=>t.id)}={}) {
  assert(tasks.length && new Set(tasks).size === tasks.length, 'select unique task IDs');
  assert(tasks.every(id=>manifest.tasks.some(t=>t.id===id)), 'unknown task ID');
  const results=tasks.map(id=>{
    const task=manifest.tasks.find(t=>t.id===id);
    const file=files[id] || (directory && path.join(directory,id+'.json'));
    if (!file) return {task:id,passed:false,checks:[
      {dimension:'correctness',name:'submission present',status:'failed',error:'missing task file'},
      ...['autonomy','reproducibility','visualInteraction'].map(dimension=>({dimension,name:'dependent checks',status:'not-run',reason:'Missing task file.'}))
    ]};
    return evaluateTask(task,file);
  });
  return {schemaVersion:1,benchmark:manifest.name,sdkVersion:require('../../package.json').version,
    scope:tasks,passed:results.every(r=>r.passed),visualInteraction:'not-run',
    dimensions:Object.fromEntries(['correctness','autonomy','reproducibility','visualInteraction'].map(d=>{
      const checks=results.flatMap(r=>r.checks.filter(c=>c.dimension===d));
      return [d,{passed:checks.filter(c=>c.status==='passed').length,failed:checks.filter(c=>c.status==='failed').length,
        notRun:checks.filter(c=>c.status==='not-run').length}];
    })),results};
}
if (require.main === module) {
  let report;
  try {
    const args=process.argv.slice(2), config={files:{}};
    for(let i=0;i<args.length;i++) {
      const flag=args[i], value=args[++i]; assert(value,'missing value for '+flag);
      if(flag==='--candidate') config.directory=value;
      else if(flag==='--tasks') config.tasks=value.split(',');
      else if(flag==='--file') {
        const split=value.indexOf('='); assert(split>0,'use --file task=path');
        const id=value.slice(0,split); assert(manifest.tasks.some(t=>t.id===id),'unknown file task');
        assert(!config.files[id],'duplicate file task'); config.files[id]=value.slice(split+1);
      } else throw Error('Unknown option '+flag);
    }
    assert(config.directory || Object.keys(config.files).length,'use --candidate DIR or --file task=path');
    report=evaluate(config);
  } catch(e) {report={schemaVersion:1,passed:false,error:e.message};}
  process.stdout.write(JSON.stringify(report,null,2)+'\n');
  if(!report.passed) process.exitCode=1;
}
module.exports={evaluate,optionsFor};
