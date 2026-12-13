// Construct a shared mathematical graph. No SVG parsing or script evaluation.
const {clone, digest, hex, plain, keysAre} = require('./json-data.cjs');
const {verifyRevision, rebuildRevision} = require('./revision.cjs');
const {validateConstruction} = require('./validate-construction.cjs');
const {listDiagrams, configuredSpec} = require('./compiler.cjs');

const fields = ['points', 'shapes', 'readouts', 'presets'];
const check = (condition, message) => { if (!condition) throw TypeError(message) };

function validate(input) {
  check(plain(input) && input.kind === 'construction', 'Expected a construction specification');
  const {schemaVersion = 1, kind, ...data} = input;
  check(schemaVersion === 1, 'Unsupported construction schema version');
  check(!listDiagrams().some(d => d.id === data.id), 'Custom ID conflicts with catalog');
  validateConstruction(data);
}

// Direct references only. A free point's domain.center is a coordinate pair.
function dependencies(node) {
  return [node.point, node.center, node.link, ...(node.points ?? []), ...(node.line ?? [])]
    .filter(id => id !== undefined);
}

function select(graph, selection) {
  const {points} = graph;
  const shapes = graph.shapes ?? [], readouts = graph.readouts ?? [], presets = graph.presets ?? [];
  if (selection === undefined) return {points, shapes, readouts, presets};
  check(plain(selection) && Object.keys(selection).every(k => fields.includes(k)), 'Invalid component selection');

  const nodes = new Map([...points, ...shapes].map(n => [n.id, n]));
  const included = new Set();
  function include(id) {
    if (included.has(id)) return;
    const node = nodes.get(id);
    check(node, 'Unknown construction reference ' + id);
    included.add(id);
    dependencies(node).forEach(include);
    if (node.showWhen) {
      for (const s of shapes) if (s.toggle === node.showWhen) include(s.id);
    }
  }

  function pick(field, items, key) {
    const ids = selection[field] === undefined ? [] : selection[field];
    check(Array.isArray(ids), 'Expected selection array for ' + field);
    const selected = new Set(ids);
    const result = items.filter((item, index) => selected.has(key(item, index)));
    check(result.length === ids.length, 'Unknown or duplicate selection in ' + field);
    return result;
  }
  for (const n of pick('points', points, p => p.id)) include(n.id);
  for (const n of pick('shapes', shapes, s => s.id)) include(n.id);
  const readings = pick('readouts', readouts, (_, i) => i);
  for (const q of readings) dependencies(q).forEach(include);
  const states = pick('presets', presets, preset => preset.name);
  for (const p of states) {
    Object.keys(p.points).forEach(include);
    if (p.reveal && p.reveal !== 'none') {
      for (const s of shapes) if (s.toggle === p.reveal || s.showWhen === p.reveal) include(s.id);
    }
  }
  check(included.size, 'Empty component selection');
  // Retain topological order, drawing order and the original readout order.
  return {
    points: points.filter(n => included.has(n.id)),
    shapes: shapes.filter(n => included.has(n.id)),
    readouts: readings,
    presets: states
  };
}

function extractComponent(manifest, selection) {
  const {revisionId} = verifyRevision(manifest);
  let {input, options} = manifest.source;
  if (typeof input === 'string' && options.variant === 'configured') {
    // A catalog revision pins an ID, so check that this SDK still reproduces it.
    rebuildRevision(manifest);
    input = configuredSpec(input);
  }
  validate(input);
  const subset = select(input, selection === undefined ? undefined : clone(selection));
  const data = clone({schemaVersion: 1, kind: 'construction-component', sourceRevisionId: revisionId, ...subset});
  return {...data, sha256: digest(data)};
}

function appendInstance(out, instance, prefixes, groups) {
  check(plain(instance) && Object.keys(instance).every(k => ['prefix', 'bindings', 'component'].includes(k)),
    'Invalid component instance');
  const {component, prefix, bindings = {}} = instance;
  check(typeof prefix === 'string' && /^[A-Za-z][A-Za-z0-9_-]{0,39}$/.test(prefix), 'Invalid component prefix');
  check(!prefixes.has(prefix), 'Duplicate component prefix ' + prefix);
  prefixes.add(prefix);
  check(keysAre(component, ['kind', 'schemaVersion', 'sourceRevisionId', ...fields, 'sha256'])
    && component.kind === 'construction-component' && component.schemaVersion === 1
    && hex(component.sourceRevisionId) && fields.every(k => Array.isArray(component[k]))
    && component.points.length, 'Invalid construction component');
  const {sha256, ...data} = component;
  check(sha256 === digest(data), 'Component integrity mismatch');

  const inputs = new Set(component.points.filter(n => ['fixed', 'free'].includes(n.type)).map(n => n.id));
  const available = new Set(out.points.map(n => n.id));
  check(plain(bindings), 'Expected point bindings');
  const bound = new Map(Object.entries(bindings));
  check(bound.size === new Set(bound.values()).size, 'Conflicting point bindings');
  for (const [local, target] of bound) {
    check(inputs.has(local), 'Only local fixed or free points can be bound');
    check(available.has(target), 'Unknown binding target ' + target);
  }

  const prefixId = id => prefix + '_' + id;
  const ids = new Map();
  for (const node of [...component.points, ...component.shapes]) {
    check(!ids.has(node.id), 'Duplicate component ID ' + node.id);
    ids.set(node.id, bound.get(node.id) ?? prefixId(node.id));
  }
  const ref = id => {
    check(ids.has(id), 'Dangling component reference ' + id);
    return ids.get(id);
  };
  const localGroups = new Set(component.shapes.map(n => n.toggle).filter(Boolean));
  for (const group of localGroups) {
    check(!groups.has(prefixId(group)), 'Reveal group collision ' + prefixId(group));
    groups.add(prefixId(group));
  }
  function groupRef(id) {
    check(localGroups.has(id), 'Unknown component reveal group ' + id);
    return prefixId(id);
  }
  function remap(node) {
    const result = {...node};
    for (const k of ['id', 'point', 'center', 'link']) if (k in node) result[k] = ref(node[k]);
    for (const k of ['points', 'line']) if (k in node) result[k] = node[k].map(ref);
    for (const k of ['toggle', 'showWhen']) if (k in node) result[k] = groupRef(node[k]);
    return result;
  }
  for (const p of component.points) {
    if (!bound.has(p.id)) out.points.push(remap({label: p.id, ...p}));
  }
  for (const s of component.shapes) out.shapes.push(remap(s));
  for (const q of component.readouts) out.readouts.push(remap(q));
  for (const p of component.presets) {
    const points = Object.fromEntries(Object.entries(p.points).map(([id, xy]) => [ref(id), xy]));
    const preset = {...p, name: prefix + ' ' + p.name, points};
    if (p.reveal !== undefined && p.reveal !== 'none') preset.reveal = groupRef(p.reveal);
    out.presets.push(preset);
  }
}

function composeConstruction(baseSpec, instances) {
  const out = clone(baseSpec);
  check(plain(out) && out.kind === 'construction', 'Expected a construction base');
  for (const key of fields) {
    if (out[key] === undefined) out[key] = [];
    check(Array.isArray(out[key]), 'Expected base array for ' + key);
  }
  check(Array.isArray(instances) && instances.length, 'Expected component instances');
  const prefixes = new Set(), groups = new Set(out.shapes.map(n => n.toggle).filter(Boolean));
  for (const instance of clone(instances)) appendInstance(out, instance, prefixes, groups);
  // Re-run the SDK's mathematical checks on the actual substituted domains.
  validate(out);
  return out;
}

module.exports = {extractComponent, composeConstruction};
