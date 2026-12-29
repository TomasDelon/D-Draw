const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {spawnSync} = require('node:child_process');
const {diagnoseError} = require('./diagnostics.cjs');
const {generateDiagram, prepareDirect, validateDirectSVG} = require('./generation.cjs');
const {resolveProfile} = require('./profiles.cjs');
const {createRevision, reviseRevision, verifyRevision, rebuildRevision} = require('./revision.cjs');
let count = 0;
function check(message, code, stage) {
  const a = diagnoseError(message);
  assert.equal(a.code, code, String(message));
  assert.equal(a.stage, stage);
  assert.equal(a.known, code !== 'MD_UNKNOWN');
  assert.deepEqual(Object.keys(a), ['schemaVersion', 'code', 'stage', 'known', 'explanation', 'nextStep', 'reference']);
  assert.equal(a.schemaVersion, 1);
  assert.deepEqual(a, diagnoseError(message));
  assert.deepEqual(a, diagnoseError(new Error(message)));
  assert(JSON.stringify(a).length < 1100);
  assert(fs.existsSync(path.join(__dirname, a.reference)));
  count++;
  return a;
}
const cases = [
  ['MD_DRAWING_REFERENCE', 'authoring', ['Drawing line 2: Unknown point Secret (define it first)']],
  ['MD_DRAWING_MODIFIER', 'authoring', ['Drawing line 1: Unknown modifier .secret']],
  ['MD_NEEDS_DIRECT_AUTHORING', 'authoring', ['needs-direct-authoring']],
  ['MD_UNSUPPORTED_CAPABILITY', 'capability', ['Unsupported mathematical family: secret', 'Unsupported profile settings for vector: precision.angles', 'Direct mode accepts complete SVG documents; package them in a compatible host separately']],
  ['MD_UNKNOWN_RECIPE', 'selection', ['Unknown registered diagram: secret', 'Unknown diagram secret', 'No configured alternative for secret']],
  ['MD_UNKNOWN_PRESET', 'selection', ['Unknown preset secret for vector', 'Unknown preset secret']],
  ['MD_PROFILE_MISMATCH', 'configuration', ['Direct SVG does not attest the requested profile, theme and format; regenerate or explicitly submit against the matching profile']],
  ['MD_PROFILE_CONFIGURATION', 'configuration', ['Unknown setting profile.secret', 'Invalid setting profile.theme', 'profile.palette must be a plain object', 'Ink and paper must have a contrast ratio of at least 4.5 in light', 'contextOpacity must be at least unrelatedOpacity', 'Invalid hostTheme', 'Invalid profile layers', 'Unknown generation option', 'Unknown generation mode or format', 'Invalid variant', 'Configured variant requires a registered ID', 'Direct artifact cannot enter compiled mode']],
  ['MD_POINT_DOMAIN', 'schema', ['Point domain outside viewport', 'Point domain may leave the visible y range; widen viewport or narrow domain', 'Vector outside its domain', 'Initial point outside its constraint', 'Initial point outside viewport: secret', 'Snap point outside domain', 'Preset outside point domain', 'Preset outside domain', 'Unknown point domain', 'Invalid point domain', 'Expected increasing point domain', 'Fixed point domain must equal initial x', 'Projection line may collapse; use separated point domains', 'Inversion domain may meet its center', 'Expected positive radial domain', 'Point outside domain: secret', 'Curve point outside domain: secret']],
  ['MD_SCHEMA', 'schema', ['Unsupported diagram schema version', 'Expected a data-only diagram specification', 'Invalid curve study', 'Invalid construction spec', 'Invalid projection spec', 'Invalid vector initial value', 'Invalid coordinate', 'Expected increasing range', 'Expected increasing x range', 'Unknown sphere section field', 'Expected finite number', 'Invalid ID', 'Unsupported point operator', 'Unsupported readout', 'Point dependency must be defined earlier: secret', 'Unexpected end of JSON input', 'Unexpected token s in JSON at position 1']],
  ['MD_DIRECT_TRUST', 'direct-validation', ['Browser audit requires explicit review of the authored script; structural validation does not establish trust']],
  ['MD_DIRECT_VALIDATION', 'direct-validation', ['Direct SVG validation failed: secret', 'Invalid direct SVG submission', 'Expected a direct SVG document of at most 5 MiB']],
  ['MD_PYTHON_UNAVAILABLE', 'runtime', ['Direct structural validator unavailable: spawnSync python3 ENOENT', 'Browser audit unavailable: spawnSync python3 ENOENT', 'Direct structural validator unavailable: spawnSync /secret/python ENOENT']],
  ['MD_DIRECT_VALIDATOR', 'direct-validation', ['Direct structural validator unavailable: spawnSync python3 ETIMEDOUT', 'Direct structural validator failed: secret']],
  ['MD_BROWSER_UNAVAILABLE', 'runtime', ["browserType.launch: Executable doesn't exist at /secret", "Executable doesn't exist at /secret", "Browser audit failed: browserType.launch: Executable doesn't exist at /secret", "ModuleNotFoundError: No module named 'playwright'", "Browser audit failed: Traceback (most recent call last):\n  File \"/secret/audit-browser.py\", line 4, in <module>\nModuleNotFoundError: No module named 'playwright'\n", "Cannot find package 'playwright' imported from /secret"]],
  ['MD_REVISION_PATCH', 'revision', ['Invalid JSON pointer', 'Invalid revision patch path', 'Invalid array index', 'Array index out of bounds', 'Patch path crosses a non-container', 'Patch path does not exist: secret', 'Invalid patch operation', 'Patch must retain input and options', 'Patch does not change the source', 'Expected 1–128 patch operations', 'Expected 1 to 128 patch arrays']],
  ['MD_REVISION_INTEGRITY', 'revision', ['Revision integrity mismatch', 'Artifact integrity mismatch']],
  ['MD_REVISION_REBUILD', 'revision', ['Rebuild does not reproduce the recorded revision', 'SDK version mismatch; explicit migration required']],
  ['MD_REVISION_MANIFEST', 'revision', ['Invalid revision manifest', 'Invalid revision source', 'Invalid artifact metadata', 'Expected artifact bytes', 'Revision options must use compiled mode', 'Unexpected revision artifact']],
  ['MD_UNKNOWN', 'unknown', ['', 'ENOENT: open /secret', 'permission denied', 'Python failed mysteriously', 'browser crashed', 'Unknown source family', 'Something about a preset', 'prefix Unsupported mathematical family: secret', 'Invalid title is a guess', 'Direct SVG validation succeeded']]
];
for (const [code, stage, messages] of cases) for (const message of messages) {
  assert(!JSON.stringify(check(message, code, stage)).includes('secret'));
}
for (const value of [null, undefined, 7, {}, {message: 42}, Object.create(null)]) assert.equal(diagnoseError(value).code, 'MD_UNKNOWN');
const hostile = Object.freeze({get message() {throw Error('getter invoked')}, toString() {throw Error('coercion invoked')}});
assert.equal(diagnoseError(hostile).code, 'MD_UNKNOWN');
assert.equal(diagnoseError('unknown', hostile).code, 'MD_UNKNOWN');
assert.equal(diagnoseError('x'.repeat(1000000)).code, 'MD_UNKNOWN');
assert.equal(diagnoseError(new SyntaxError('private script'), {stage:'direct-validation'}).code, 'MD_DIRECT_SYNTAX');
assert.equal(diagnoseError(new SyntaxError('private script')).code, 'MD_UNKNOWN');
const error = Object.freeze(new Error('Unsupported mathematical family: private'));
const context = Object.freeze({status:'needs-direct-authoring', intent:Object.freeze({svg:'private'}), stage:'private'});
const before = JSON.stringify({error, context});
const diagnosed = diagnoseError(error, context);
assert.equal(diagnosed.code, 'MD_NEEDS_DIRECT_AUTHORING');
assert.equal(JSON.stringify({error, context}), before);
diagnosed.code = 'changed';
assert.equal(diagnoseError(error, context).code, 'MD_NEEDS_DIRECT_AUTHORING');

// Exercise actual producers so the catalog cannot silently drift from their errors.
function failure(fn, code) {
  let caught;
  try {fn()} catch (e) {caught=e}
  assert(caught, 'expected failure');
  assert.equal(diagnoseError(caught).code, code, caught.message);
  count++;
}
failure(()=>generateDiagram('missing'), 'MD_UNKNOWN_RECIPE');
failure(()=>generateDiagram({kind:'inversion'}, {mode:'compiled'}), 'MD_UNSUPPORTED_CAPABILITY');
failure(()=>generateDiagram('vector', {preset:'missing'}), 'MD_UNKNOWN_PRESET');
failure(()=>generateDiagram({...require('./examples/projection.json'), vector:{...require('./examples/projection.json').vector, initial:[99,0]}}), 'MD_POINT_DOMAIN');
failure(()=>generateDiagram({schemaVersion:9}), 'MD_SCHEMA');
failure(()=>resolveProfile({theme:'missing'}), 'MD_PROFILE_CONFIGURATION');
failure(()=>validateDirectSVG('<svg/>'), 'MD_DIRECT_VALIDATION');
const revision = createRevision('vector', {format:'static-svg'});
failure(()=>reviseRevision(revision.manifest, [{op:'replace',path:'/source',value:1}]), 'MD_REVISION_PATCH');
const tampered = structuredClone(revision.manifest);tampered.source.input='secant';
failure(()=>verifyRevision(tampered), 'MD_REVISION_INTEGRITY');
failure(()=>verifyRevision(revision.manifest, 'changed'), 'MD_REVISION_INTEGRITY');
const {digest} = require('./json-data.cjs');
function rehash(manifest) {
  const {revisionId, ...fields} = manifest;
  manifest.revisionId = digest(fields);
  return manifest;
}
const differentSDK = structuredClone(revision.manifest);differentSDK.sdkVersion='0.0.0';rehash(differentSDK);
failure(()=>rebuildRevision(differentSDK), 'MD_REVISION_REBUILD');
const differentArtifact = structuredClone(revision.manifest);differentArtifact.artifact.bytes++;rehash(differentArtifact);
failure(()=>rebuildRevision(differentArtifact), 'MD_REVISION_REBUILD');
failure(()=>require('./audit.cjs').auditSVG('private', {}), 'MD_DIRECT_TRUST');
assert.equal(prepareDirect().status, 'needs-direct-authoring');
assert.equal(typeof rebuildRevision(revision.manifest).artifact, 'string');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'md-diagnostics-'));
const cli = (args, env={}) => spawnSync(process.execPath, [path.join(__dirname,'generate-cli.cjs'), ...args], {encoding:'utf8', env:{...process.env,...env}, cwd:dir});
const jsonError = (args, code, status=1, env={}) => {
  const result = cli(args, env);
  assert.equal(result.status, status, result.stderr);
  const d = JSON.parse(result.stderr);
  assert.equal(d.code, code, result.stderr);
  assert.equal(d.schemaVersion, 1);
  return result;
};
// Intentionally leave fixtures in the OS temp directory; tests never delete files.
const output = path.join(dir,'out.svg');
const defaultFailure = cli(['generate','missing',output]);
assert.equal(defaultFailure.status, 1);
assert.equal(defaultFailure.stdout, '');
assert.equal(defaultFailure.stderr, 'Unknown registered diagram: missing\n');
for (const args of [['--json-errors','generate','missing',output], ['generate','missing',output,'--json-errors']]) {
  assert.equal(jsonError(args,'MD_UNKNOWN_RECIPE').stdout, defaultFailure.stdout);
}
const diagnostic = cli(['diagnose','Unknown preset private']);
assert.equal(diagnostic.status, 0);assert.equal(diagnostic.stderr, '');
assert.deepEqual(JSON.parse(diagnostic.stdout), diagnoseError('Unknown preset private'));
assert.equal(cli(['diagnose','mysterious']).status, 0);
assert.equal(JSON.parse(cli(['diagnose','mysterious']).stdout).code, 'MD_UNKNOWN');
jsonError(['--json-errors','diagnose'], 'MD_UNKNOWN');
const spec = path.join(dir,'spec.json');fs.writeFileSync(spec, JSON.stringify({kind:'inversion'}));
const normalDirect = cli(['generate',spec,output]);
const jsonDirect = jsonError(['generate',spec,output,'--json-errors'],'MD_NEEDS_DIRECT_AUTHORING',3);
assert.equal(normalDirect.status, 3);assert.equal(normalDirect.stderr, '');assert.equal(jsonDirect.stdout, normalDirect.stdout);
assert(!fs.existsSync(output));
const svg = path.join(dir,'input.svg');fs.writeFileSync(svg,'<svg/>');
const absentPython = path.join(dir,'missing-python');
jsonError(['--json-errors','static-subset',svg], 'MD_PYTHON_UNAVAILABLE',1,{PYTHON:absentPython});
jsonError(['--json-errors','static-subset',svg], 'MD_DIRECT_VALIDATION');
assert.equal(fs.readFileSync(svg,'utf8'), '<svg/>');
const settings = path.join(dir,'settings.json');fs.writeFileSync(settings,'{"theme":"missing"}');
jsonError(['--json-errors','generate','vector',output,settings], 'MD_PROFILE_CONFIGURATION');
const manifest = path.join(dir,'manifest.json');fs.writeFileSync(manifest, JSON.stringify(tampered));
jsonError(['--json-errors','revision-verify',manifest], 'MD_REVISION_INTEGRITY');
assert.deepEqual(JSON.parse(fs.readFileSync(manifest,'utf8')), tampered);
fs.writeFileSync(settings,'{"reviewed":false}');
jsonError(['--json-errors','audit',svg,settings], 'MD_DIRECT_TRUST');
const snapshot = path.join(dir,'snapshot.json'), checks = path.join(dir,'checks.json');
fs.writeFileSync(snapshot,'{}');fs.writeFileSync(checks,JSON.stringify([{name:'false equality',left:1,right:2}]));
const reportDefault = cli(['verify-state',snapshot,checks]);
const reportJSON = jsonError(['--json-errors','verify-state',snapshot,checks], 'MD_UNKNOWN');
assert.equal(reportDefault.status,1);assert.equal(reportDefault.stderr,'');assert.equal(reportJSON.stdout,reportDefault.stdout);
const author = prepareDirect();
const authorManifest = path.join(dir,'author.json');
fs.writeFileSync(authorManifest, JSON.stringify({kind:'direct-svg',id:'authored',profileHash:author.profileHash,theme:author.theme,format:author.format}));
fs.writeFileSync(svg,'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><title>Private title</title><circle r="1"/><script>const = ;</script></svg>');
jsonError(['--json-errors','accept',svg,authorManifest,output], 'MD_DIRECT_SYNTAX');
fs.writeFileSync(settings,'{"theme":"dark"}');
jsonError(['--json-errors','accept',svg,authorManifest,output,settings], 'MD_PROFILE_MISMATCH');
fs.writeFileSync(settings,'{"secret":');
jsonError(['--json-errors','generate','vector',output,settings], 'MD_SCHEMA');
assert(!fs.existsSync(output));
jsonError(['--json-errors','not-a-command'], 'MD_UNKNOWN',2);
assert.equal(cli(['not-a-command']).status, 2);
for (const command of ['--help','--version','capabilities','schema']) {
  const a=cli([command]), b=cli(['--json-errors',command]);
  assert.equal(a.status,0,a.stderr);assert.deepEqual([a.stdout,a.stderr,a.status],[b.stdout,b.stderr,b.status]);
}
const a=cli(['generate','vector',output]), saved=fs.readFileSync(output);
const b=cli(['--json-errors','generate','vector',output]);
assert.equal(a.status,0,a.stderr);assert.deepEqual([a.stdout,a.stderr,a.status],[b.stdout,b.stderr,b.status]);
assert.deepEqual(fs.readFileSync(output),saved);
assert.equal(require('math-diagrams-single/diagnostics').diagnoseError, diagnoseError);
console.log(`PASS diagnostics: ${count} catalog and producer cases, CLI modes, privacy, determinism and no mutation`);

// Drawing diagnostics refer to the unmodified source, even on CRLF lines.
const {diagnoseDrawing} = require('./diagnostics.cjs');
for (const [source, code, token] of [
  ['A=(0,0);segment(A,B)', 'MISSING_REFERENCE', 'B'],
  ['A=mid(B,C);B=(0,0);C=(1,0)', 'FORWARD_REFERENCE', 'B'],
  ['A=mid(B,C);B=mid(A,C);C=(0,0)', 'CIRCULAR_REFERENCE', 'B'],
  ['A=(0,0);B=(1,0);edge=segment(A,B)\r\nC=mid(edge,A)', 'WRONG_REFERENCE_TYPE', 'edge'],
  ['A=(0,0).hid', 'INVALID_MODIFIER', '.hid']
]) {
  const d = diagnoseDrawing(source);
  assert.equal(d.code, code);
  assert.equal(source.slice(d.span.start, d.span.end), token);
}
const correction = 'A=(0,0).hid';
const fix = diagnoseDrawing(correction).suggestion;
assert.equal(fix.replacement, '.hide');
assert.equal(diagnoseDrawing(correction.slice(0,fix.span.start)+fix.replacement+correction.slice(fix.span.end)), null);
assert.equal(diagnoseDrawing('A=(0,0).xyz').suggestion, undefined);
const tooMany = 'A=(0,0);' + 'axes();'.repeat(128);
const limit = diagnoseDrawing(tooMany);
assert.equal(limit.code, 'EXPANSION_LIMIT');
assert.equal(tooMany.slice(limit.span.start,limit.span.end), 'axes()');
assert.equal(diagnoseDrawing('A=(0,0)'), null);
const expanded='def(spokes,A,B)\r\n'+'segment(A,B);'.repeat(12)+'\r\nend()\r\nA=(0,0);B=(1,1);'+Array.from({length:11},(_,i)=>'use(spokes,P'+i+',A,B)').join(';');
const overflow=diagnoseDrawing(expanded);
assert.equal(overflow.code,'EXPANSION_LIMIT');
assert.equal(expanded.slice(overflow.span.start,overflow.span.end),'use(spokes,P10,A,B)');
const longInput='A=(0,0);#'+'x'.repeat(9000);
assert.deepEqual(diagnoseDrawing(longInput).span,{start:8192,end:longInput.length});

// Scene ordinals count both newlines and unquoted semicolons. Editor
// positions are UTF-16 offsets into the original, unnormalized text.
for(const [bad,good,code] of [
 [String.raw`tex("\badCommand",15,40,12,#eeeeee)`,String.raw`tex("\theta",15,40,12,#eeeeee)`,'INVALID_TEX'],
 ['x=drag(1,2,3)','x=drag(2,2,3)','INVALID_DOMAIN'],
 ['each(i,10000000)','each(i,2)','EXPANSION_LIMIT']
]){
 const prefix='scene(300,200,1);tex("A;B",12,48,18,#ffffff)\r\n// example\n  '
 const suffix=bad.startsWith('each')?' ;circle(i,20,2,#ffffff);end()':' ;circle(5,20,2,#ffffff)'
 const source=prefix+bad+suffix
 const d=diagnoseDrawing(source)
 assert.equal(d.code,code)
 assert.equal(d.line,3)
 assert.equal(source.slice(d.span.start,d.span.end),bad)
 assert.ok(d.hint)
 assert.equal(diagnoseDrawing(source.slice(0,d.span.start)+good+source.slice(d.span.end)),null)
}
const nested='scene(320,200,1);group(0,0,0,1,1);\n  circle(badName,12,10,#ffffff);end()'
const missing=diagnoseDrawing(nested)
assert.equal(nested.slice(missing.span.start,missing.span.end),'badName')
const domainError='F=plot(x^2,5,-5);show(F)'
const domain=diagnoseDrawing(domainError)
assert.equal(domain.code,'INVALID_DOMAIN')
assert.equal(domainError.slice(domain.span.start,domain.span.end),'F=plot(x^2,5,-5)')
const unclosed='scene(320,200,1);u=drag(2,1,3);handle(u,x);circle(u,5,3,#ffffff)'
const opener=diagnoseDrawing(unclosed)
assert.equal(opener.code,'UNCLOSED_BLOCK')
assert.equal(unclosed.slice(opener.span.start,opener.span.end),'handle(u,x)')
assert.equal(diagnoseDrawing(unclosed+';end()'),null)
