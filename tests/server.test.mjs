import test from 'node:test';
import sdk from '../sdk/generation.cjs';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

test('MCP client discovers, adjusts and exports real diagrams via stdio', { timeout: 30000 }, async t => {
  const child = spawn(process.execPath, [fileURLToPath(new URL('../server.mjs', import.meta.url))], {
    stdio: ['pipe', 'pipe', 'inherit'],
  });
  t.after(() => { if (child.exitCode === null) child.kill(); });
  const lines = createInterface({ input: child.stdout })[Symbol.asyncIterator]();
  const send = value => child.stdin.write(JSON.stringify({ jsonrpc: '2.0', ...value }) + '\n');
  const read = async () => JSON.parse((await lines.next()).value);
  let id = 0;
  async function request(method, params) {
    send({ id: ++id, method, params });
    const response = await read();
    assert.equal(response.id, id);
    assert.equal(response.jsonrpc, '2.0');
    assert.equal(response.error, undefined);
    return response.result;
  }
  const call = (name, args) => request('tools/call', { name, arguments: args });
  async function first(name, args) {
    const result = await call(name, args);
    assert.ok(!result.isError, result.content[0].text?.slice(0, 240));
    return result.content[0];
  }
  const init = await request('initialize', {
    protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'test', version: '1.0.0' },
  });
  assert.equal(init.protocolVersion, '2025-06-18');
  assert.ok(init.capabilities.tools);
  send({ method: 'notifications/initialized' });
  const { tools } = await request('tools/list');
  assert.deepEqual(tools.map(x => x.name), ['get_component', 'search_examples', 'get_example', 'render_diagram', 'render_interactive', 'get_study', 'draw_study']);
  const keys = JSON.parse((await first('get_study', {})).text);
  assert.ok(keys.includes('altitude'));
  assert.deepEqual(JSON.parse((await first('get_study',{query:'conical frustum'})).text),['frustum']);
  assert.equal((await call('get_study',{query:'cone',key:'cone'})).isError,true);
  const source = (await first('get_study', { key: 'altitude' })).text;
  assert.match(source, /foot\(C,A,B\)/);
  const values = JSON.parse((await first('draw_study', { source, format: 'values', phase: .5 })).text);
  assert.ok(Math.abs(values.points.H[0]-1.8)<1e-8);
  assert.equal(values.points.H[1],-1);
  const {recoverRevision} = await import('../sdk/revision.cjs');
  const {default:motion}=await import('../sdk/motion.cjs');
  for(const direct of ['polar(cos(5*t))','cut(sphere(5),3).linked.measure(cm,2).sweep(-3,2)']){
    const observed=await first('draw_study',{source:direct,format:'values',phase:.25});
    assert.deepEqual(JSON.parse(observed.text),JSON.parse(JSON.stringify(motion.sampleDrawing(direct,.25).observations)));
    const document=await first('draw_study',{source:direct,format:'interactive'});
    assert.equal(recoverRevision(document.resource.text).manifest.source.input,direct);
  }
  assert.ok(keys.includes('case-47'));
  const best = JSON.parse((await first('get_study',{best:'case-47'})).text);
  assert.equal(best.key,'case-47');
  assert.equal(best.mode,'interactive-svg');
  assert.match(best.source,/cut\(S,H\)/);
  assert.equal((await call('get_study',{best:'case-47',key:'altitude'})).isError,true);
  const oblique = (await first('get_study',{key:'case-47'})).text;
  const section = JSON.parse((await first('draw_study',{source:oblique,format:'values'})).text);
  assert.deepEqual(section.normal,[0,.6,.8]);
  assert.ok(Math.abs(section.radius-Math.sqrt(3))<1e-8);
  const personalized = oblique+'\nstyle(H,warning)';
  const loop = await first('draw_study',{source:personalized,format:'animated'});
  assert.equal(recoverRevision(loop.resource.text).manifest.source.input,personalized);
  assert.match(loop.resource.text,/<animate /);
  assert.doesNotMatch(loop.resource.text,/<script/);
  const slider = (await first('get_study',{key:'case-07'})).text;
  const shadow = JSON.parse((await first('draw_study',{source:slider,format:'values'})).text);
  assert.deepEqual(shadow.points.H,[shadow.points.P[0],0]);
  for(const format of ['static','animated','interactive']){
    const result = await first('draw_study',{source,format,theme:'dark'});
    assert.deepEqual(result.annotations.audience,['user']);
    const {manifest} = recoverRevision(result.resource.text);
    assert.equal(manifest.source.input,source);
    assert.equal(manifest.artifact.theme,'dark');
    assert.equal(manifest.artifact.format,format+'-svg');
  }
  for(const args of [{source:'altitude.dd'},{source:'vector'},{source,phase:2},{source,path:'foo'}, {source:'A=drag(2,1);alert(0)'}])
    assert.equal((await call('draw_study',args)).isError,true);
  assert.equal((await call('get_study',{key:'../server.mjs'})).isError,true);
  const interactive = tools.find(t => t.name === 'render_interactive');
  assert.deepEqual(interactive.inputSchema.properties.id.enum, sdk.capabilities().registered.map(r => r.id));
  for (const args of [{ id: 'vector' }, { id: 'turn', theme: 'dark' }]) {
    const result = await first('render_interactive', args);
    assert.equal(result.type, 'resource');
    assert.deepEqual(result.annotations.audience, ['user']);
    assert.equal(result.resource.mimeType, 'image/svg+xml');
    assert.equal(result.resource.text, sdk.generateDiagram(args.id, { theme: args.theme ?? 'light' }).svg);
    assert.match(result.resource.text, /<script /);
  }
  for (const args of [{}, { id: 'unknown' }, { id: 'turn', theme: 'invalid' }, { id: 'turn', path: 'file.svg' }])
    assert.equal((await call('render_interactive', args)).isError, true);
  const ref=JSON.parse((await first('get_component',{name:'ParaboloidSectionStudy'})).text);assert.equal(ref.dimension,'3D');assert.match(ref.signature,/ParaboloidSectionStudy/);
  const newFigure=await first('render_diagram',{id:'riemann-study',props:{n:12,method:'right'},format:'svg'});assert.match(newFigure.resource.text,/S_\{12\}/);
  const matches = JSON.parse((await first('search_examples', { dimension: 3, query: 'TORUS' })).text).matches;
  assert.ok(matches.some(x => x.id === 'torus-cycles'));
  assert.ok(matches.every(x => x.dimension === 3 && !x.scene));
  const cards = JSON.parse((await first('search_examples', { source: 'Flashcards', kind: 'component' })).text);
  assert.ok(cards.matches.some(x => x.id === 'properties-1'));
  assert.ok(cards.matches.every(x => x.source === 'Flashcards' && x.kind === 'component'));
  const info = JSON.parse((await first('get_example', { id: 'tangent' })).text);
  assert.equal(info.props.a.default, 1);
  assert.equal(info.props.a.minimum, -1.75);
  const example = await first('render_diagram', { id: 'tangent', props: { a: -1.25 }, format: 'svg' });
  assert.equal(example.type, 'resource');
  assert.equal(example.resource.mimeType, 'image/svg+xml');
  assert.match(example.resource.text, /^<svg\b/);
  assert.match(example.resource.text, /-1\.25/);
  assert.doesNotMatch(example.resource.text, /<script|<foreignObject|NaN/);
  const image = await first('render_diagram', { id: 'roots-unity', props: { n: 9 } });
  assert.equal(image.type, 'image');
  assert.equal(image.mimeType, 'image/png');
  const bitmap = Buffer.from(image.data, 'base64');
  assert.equal(bitmap.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  assert.equal(bitmap.readUInt32BE(16), 1040);
  for (const invalid of [
    { id: '../catalog.mjs' }, { id: 'tangent', props: { a: 'x => x' } },
    { id: 'tangent', props: { a: 100 } }, { id: 'tangent', width: 999999 },
    { id: 'tangent', props: JSON.parse('{"__proto__":{"a":1}}') },
    { id: 'roots-unity', props: { n: 4.5 } }, { id: 'properties-1', path: '/tmp/file' },
    { id: 'normal-area', props: { lo: 2, hi: -2 } }, { id: 'fourier', props: { order: 4 } },
  ]) assert.equal((await call('render_diagram', invalid)).isError, true);
  child.stdin.write('{broken JSON\n' + 'z'.repeat(18000) + '\n');
  assert.equal((await read()).error.code, -32700);
  assert.equal((await read()).error.code, -32600);
  assert.deepEqual(await request('ping'), {});
  const exit = once(child, 'exit');
  child.stdin.end();
  assert.deepEqual(await exit, [0, null]);
});
