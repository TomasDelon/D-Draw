// Local MCP over newline-delimited JSON-RPC. Only trusted renderers run. Drawing inputs are data.
import sdk from './sdk/generation.cjs';
import studies from './sdk/studies.cjs';
import revisions from './sdk/revision.cjs';
import motion from './sdk/motion.cjs';
import { once } from 'node:events';
import { list, draw } from './catalog.mjs';
import { png } from './raster.mjs';
import {describeComponent} from './component-reference.mjs';

const catalog = list();
const entries = new Map(catalog.map(item => [item.id, item]));
const versions = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];
const integer = (minimum, maximum) => ({ type: 'integer', minimum, maximum });
const choices = (...values) => ({ type: typeof values[0], enum: values });
const id = { type: 'string', minLength: 1, maxLength: 100 };
const tool = (name, description, properties, required = []) => ({
  name, description, inputSchema: { type: 'object', properties, required, additionalProperties: false },
  annotations: { readOnlyHint: true, openWorldHint: false },
});
const tools = [
  tool('get_component','Read reusable JavaScript SVG component signatures. Omit name for the compact list.',{name:{type:'string',maxLength:100}}),
  tool('search_examples', 'Find figures by topic, dimension or source. Choose Gallery for original illustrations, Flashcards for compact figures and kind component for reusable functions.', {
    query: { type: 'string', maxLength: 160 }, dimension: choices(2, 3),
    source: choices('Gallery', 'Flashcards', 'Workbench'),
    kind: choices('gallery', 'component', 'card'), limit: integer(1, 25), offset: integer(0, 10000),
  }),
  tool('get_example', 'Look up one figure, its adjustable props, their defaults and valid ranges.', { id }, ['id']),
  tool('render_diagram', 'Render a named figure. PNG for chat, SVG for editable vector export. Call again with changed props for a variant.', {
    id, props: { type: 'object', description: 'Only the keys from get_example. Omitted values use the original defaults.' },
    theme: { ...choices('light', 'dark', 'inherit'), default: 'light' },
    format: { ...choices('png', 'svg'), default: 'png' }, width: { ...integer(320, 2080), default: 1040 },
  }, ['id']),
  tool('render_interactive', 'Return a standalone scripted SVG from a D Draw recipe. Open as a browser document for interaction.', {
    id: choices(...sdk.capabilities().registered.map(recipe => recipe.id)),
    theme: { ...choices('light', 'dark'), default: 'light' },
  }, ['id']),
  tool('get_study', 'Use best for one matching source and recommended mode, query for matching keys or key for source.', { key: id, query: id, best: id }),
  tool('draw_study', 'Compile D Draw text, e.g. tangent(sin,0);move(P,2). Use values to inspect a phase without receiving SVG. SVG includes source and settings.', {
    source: { type: 'string', minLength: 1, maxLength: 8192 },
    format: { ...choices('static','interactive','animated','values'), default: 'static' },
    phase: { type: 'number', minimum: 0, maximum: 1, description: 'Only for values, default 0.' },
    theme: { ...choices('light','dark'), default: 'light' },
  }, ['source']),
];

const object = x => x !== null && typeof x === 'object' && !Array.isArray(x);
function validate(args, properties, required = []) {
  if (!object(args)) throw Error('Expected an object.');
  for (const key of required) if (!Object.hasOwn(args, key)) throw Error('Missing ' + key);
  for (const [key, value] of Object.entries(args)) {
    if (!Object.hasOwn(properties, key)) throw Error('Unknown argument: ' + key.slice(0, 60));
    const spec = properties[key];
    const valid = spec.type === 'object' ? object(value)
      : spec.type === 'string' ? typeof value === 'string' && value.length >= (spec.minLength ?? 0)
        && value.length <= (spec.maxLength ?? 160)
      : Number.isFinite(value) && (spec.type === 'number' || Number.isInteger(value))
        && value >= (spec.minimum ?? -Infinity) && value <= (spec.maximum ?? Infinity);
    if (!valid || (spec.enum && !spec.enum.includes(value))) throw Error('Invalid ' + key + '. Check its allowed values.');
  }
}
const text = value => ({ type: 'text', text: JSON.stringify(value) });
const normalize = str => str.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
function search({ query = '', dimension, kind, source, offset = 0, limit = 10 }) {
  const words = normalize(query).trim().split(/\s+/);
  const hits = catalog.filter(x => {
    if ((dimension && x.dimension !== dimension) || (kind && x.kind !== kind) || (source && x.source !== source)) return false;
    const haystack = normalize([x.id, x.component, x.title, x.description, x.category, x.kind, x.source, x.dimension + 'D'].join(' '));
    return words.every(word => haystack.includes(word));
  });
  const matches = hits.slice(offset, offset + limit).map(({ id, title, dimension, kind, source, props }) =>
    ({ id, title, dimension, kind, source, props: Object.keys(props ?? {}) }));
  return { total: hits.length, matches, nextOffset: offset + limit < hits.length ? offset + limit : null };
}

async function call({ name, arguments: args = {} }) {
  const spec = tools.find(t => t.name === name);
  if (!spec) throw Error('Unknown tool.');
  validate(args, spec.inputSchema.properties, spec.inputSchema.required);
  if (name === 'get_component') return [text(describeComponent(args.name))];
  if (name === 'search_examples') return [text(search(args))];
  if (name === 'get_study' && args.best !== undefined) {
    if (args.key !== undefined || args.query !== undefined) throw Error('Use best alone.');
    return [text(studies.bestStudy(args.best))];
  }
  if (name === 'get_study' && args.query !== undefined) {
    if (args.key !== undefined) throw Error('Use either query or key.');
    return [text(studies.findStudies(args.query))];
  }
  if (name === 'get_study') return [args.key ? { type: 'text', text: studies.readStudy(args.key) } : text(studies.allKeys)];
  if (name === 'draw_study') {
    const { source, format = 'static', theme = 'light', phase } = args;
    if (format === 'values') return [text(motion.sampleDrawing(source, phase ?? 0, { theme }).observations)];
    if (phase !== undefined) throw Error('Use phase with values only.');
    const options = { format: format + '-svg', theme };
    if (format === 'interactive' && !source.startsWith('cut(')) options.compress = false;
    const { manifest, artifact } = revisions.createRevision(source, options);
    return [{ type: 'resource', annotations: { audience: ['user'] }, resource: {
      uri: 'math-diagrams://study/' + manifest.revisionId + '.svg',
      mimeType: 'image/svg+xml', text: revisions.shareRevision(manifest, artifact),
    } }];
  }
  if (name === 'render_interactive') {
    const { id, theme = 'light' } = args;
    const { svg } = sdk.generateDiagram(id, { mode: 'compiled', theme });
    return [{ type: 'resource', annotations: { audience: ['user'] }, resource: {
      uri: 'math-diagrams://interactive/' + encodeURIComponent(id) + '.svg?theme=' + theme,
      mimeType: 'image/svg+xml', text: svg,
    } }];
  }
  const item = entries.get(args.id);
  if (!item) throw Error('Unknown id. Use search_examples to find an illustration.');
  if (name === 'get_example') return [text(item)];
  const { id, props = {}, theme = 'light', format = 'png', width = 1040 } = args;
  // draw() validates per-figure keys, types, ranges and geometric constraints.
  const svg = draw(id, props, { theme });
  if (format === 'svg') return [{ type: 'resource', resource: {
    uri: 'math-diagrams://figures/' + encodeURIComponent(id) + '.svg?' + new URLSearchParams({ theme, ...props }),
    mimeType: 'image/svg+xml', text: svg,
  } }];
  const buffer = await png(svg, width).catch(() => {
    throw Error("PNG export requires FFmpeg with librsvg. Use format 'svg' for a vector export.");
  });
  return [{ type: 'image', mimeType: 'image/png', data: buffer.toString('base64') }];
}

function failure(id, code, message) { return { jsonrpc: '2.0', id, error: { code, message } }; }
async function reply(line) {
  let request;
  try { request = JSON.parse(line); } catch { return failure(null, -32700, 'Parse error'); }
  if (!object(request) || request.jsonrpc !== '2.0' || typeof request.method !== 'string')
    return failure(null, -32600, 'Invalid request');
  const { method, id, params = {} } = request;
  if (id === undefined) return; // Notifications, including notifications/initialized.
  if (!Number.isSafeInteger(id) && typeof id !== 'string') return failure(null, -32600, 'Invalid request id');
  if (!object(params)) return failure(id, -32602, 'Invalid params');
  const ok = result => ({ jsonrpc: '2.0', id, result });
  switch (method) {
    case 'initialize':
      return ok({ protocolVersion: versions.includes(params.protocolVersion) ? params.protocolVersion : versions[0],
        capabilities: { tools: {} }, serverInfo: { name: 'math-diagrams', version: '0.4.0' } });
    case 'ping': return ok({});
    case 'tools/list': return ok({ tools });
    case 'tools/call':
      try { return ok({ content: await call(params) }); }
      catch (error) {
        return ok({ isError: true, content: [{ type: 'text', text: String(error.message).slice(0, 240) }] });
      }
    default: return failure(id, -32601, 'Method not found');
  }
}

// Bound buffered input even without a newline. Serialize jobs and honor backpressure.
process.stdin.setEncoding('utf8');
let pending = '', tooLong = false;
for await (const chunk of process.stdin) {
  const parts = chunk.split('\n');
  for (const [i, part] of parts.entries()) {
    tooLong ||= pending.length + part.length > 16384;
    if (!tooLong) pending += part;
    if (i === parts.length - 1) break;
    const response = tooLong ? failure(null, -32600, 'Input too large') : pending.trim() && await reply(pending);
    pending = '';
    tooLong = false;
    if (response && !process.stdout.write(JSON.stringify(response) + '\n')) await once(process.stdout, 'drain');
  }
}
