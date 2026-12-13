// Layer placement is independent of compilation. Only this process can seed
// the cache, using successful generation results from this SDK.
const {clone, digest, keysAre, plain} = require('./json-data.cjs');
const {composeHybrid} = require('./hybrid.cjs');

function buildComposition(input, options, generate) {
  if (!keysAre(input, ['kind', 'schemaVersion', 'base', 'layers']) ||
      input.kind !== 'composition' || input.schemaVersion !== 1 ||
      !Array.isArray(input.layers) || !input.layers.length || input.layers.length > 64)
    throw TypeError('Expected a version 1 composition with 1 to 64 layers');
  const {format='interactive-svg', variant, preset, ...shared} = options;
  if (!['static-svg','interactive-svg'].includes(format))
    throw TypeError('A composition requires interactive-svg or static-svg');
  if (['direct-svg','composition'].includes(input.base?.kind))
    throw TypeError('The base must be one compiled source');
  const base = generate(input.base, {...options, format, mode:'compiled'});
  const layers = input.layers.map(layer => {
    if (!plain(layer) || !Object.hasOwn(layer, 'input') ||
        Object.keys(layer).some(k=>!['input','x','y','width','height','opacity'].includes(k)))
      throw TypeError('Expected layer input and placement');
    const {input:source, ...placement} = layer;
    if (source?.kind === 'composition') throw TypeError('Nested compositions are unsupported');
    const mode = source?.kind === 'direct-svg' ? 'direct' : 'compiled';
    const artifact = generate(source, {...shared, mode, format:'static-svg'});
    return {...placement, artifact};
  });
  const result = composeHybrid(base, layers);
  result.layerWarnings = layers.flatMap(({artifact},index) =>
    (artifact.geometryWarnings ?? []).map(warning=>({index, warning})));
  return result;
}

// LRU keys include the entire canonical input and all generation options.
// Entries belong to one editing session. Never accept a cache from a manifest.
function createBuildSession({maxEntries=64, maxBytes=16 * 1024 * 1024}={},generateWith) {
  if (!Number.isSafeInteger(maxEntries) || maxEntries < 1 ||
      !Number.isSafeInteger(maxBytes) || maxBytes < 1)
    throw RangeError('Expected positive integer cache limits');
  const {generateDiagram} = require('./generation.cjs');
  const cache = new Map();
  let hits=0, misses=0, bytes=0;
  function part(input, options) {
    const key = digest({input,options});
    const previous = cache.get(key);
    if (previous) {
      hits++;
      cache.delete(key);
      cache.set(key,previous);
      return structuredClone(previous.result);
    }
    misses++;
    const result = generateDiagram(input,options);
    if (result.status !== 'ready') return result;
    const size = Buffer.byteLength(JSON.stringify(result));
    if (size <= maxBytes) {
      while (cache.size >= maxEntries || bytes + size > maxBytes) {
        const first = cache.keys().next().value;
        bytes -= cache.get(first).size;
        cache.delete(first);
      }
      bytes += size;
      cache.set(key,{size,result:structuredClone(result)});
    }
    return result;
  }
  function generate(input,options={}) {
    const data = clone({input,options});
    if (data.input?.kind !== 'composition' || data.options.mode==='direct')
      return part(data.input, data.options);
    return generateWith(data.input,data.options,part);
  }
  return Object.freeze({
    generateDiagram: generate,
    stats: () => ({hits,misses,entries:cache.size,bytes}),
    clear() {cache.clear();hits=misses=bytes=0}
  });
}

module.exports = {buildComposition, createBuildSession};
