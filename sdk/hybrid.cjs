// Compose trusted compiler output with independent, script-free insets.
// Artifacts, including the base program, must come from the current SDK.
// A matching hash detects corruption. It cannot establish authorship.
const {createHash} = require('node:crypto');
const {validateDirectSVG, validateStaticSubset} = require('./generation.cjs');
const sha = text => createHash('sha256').update(text).digest('hex');
const plain = value => value != null && Object.getPrototypeOf(value) === Object.prototype;
const xml = text => text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const limit = 5 * 1024 * 1024;

function record(value, name) {
  if (!plain(value) || Reflect.ownKeys(value).some(key => {
    const d = Object.getOwnPropertyDescriptor(value, key);
    return typeof key !== 'string' || !d.enumerable || !Object.hasOwn(d, 'value');
  })) throw TypeError('Expected a plain ' + name + ' record');
}

// Repeated placements should not start a Python process per instance.
// Cache only successful XML checks, separated by validator and output format.
// Recompute hashes and inspect all placement and profile data on every call.
const validations = new Map();
function inspect(a) {
  const key = [a.mode, a.format, a.metrics.sha256].join(':');
  if (validations.has(key)) return validations.get(key);
  // Native posters retain metadata and MathJax attributes, so the stricter
  // authored subset is unsuitable here. Still check XML, references and scripts.
  const {title, viewBox} = a.mode === 'direct'
    ? validateStaticSubset(a.svg) : validateDirectSVG(a.svg, {format:a.format});
  const info = {title, viewBox};
  if (title.length <= 1024) {
    if (validations.size >= 128) validations.delete(validations.keys().next().value);
    validations.set(key, info);
  }
  return info;
}

function artifactInfo(a, base) {
  record(a, 'generation result');
  if (a.status !== 'ready' || !(a.mode === 'compiled' || (!base && a.mode === 'direct')) ||
      !(a.format === 'static-svg' || (base && a.format === 'interactive-svg')) ||
      typeof a.svg !== 'string' || typeof a.id !== 'string' || !a.id ||
      typeof a.title !== 'string' || !['light','dark'].includes(a.theme) ||
      typeof a.profileHash !== 'string' || !/^[a-f0-9]{64}$/.test(a.profileHash)) {
    throw TypeError(base ? 'Expected a compiled SVG base' : 'Expected a static SVG layer');
  }
  record(a.metrics, 'metrics');
  const bytes = Buffer.byteLength(a.svg);
  if (bytes > limit || a.metrics.bytes !== bytes || sha(a.svg) !== a.metrics.sha256)
    throw Error('SVG exceeds the size limit or fails its integrity check');
  const info = inspect(a);
  if (a.mode === 'direct') return info;
  const [x,y,w,h] = info.viewBox;
  if (x !== 0 || y !== 0 || a.width !== w || a.height !== h ||
      !a.svg.includes('<g id="md-poster">') || !a.svg.endsWith('</svg>'))
    throw Error('Invalid compiled SVG poster or dimensions');
  return info;
}

function placement(layer, base) {
  record(layer, 'placement');
  const {artifact, x, y, width, height, opacity=1} = layer;
  if (Object.keys(layer).some(k => !['artifact','x','y','width','height','opacity'].includes(k)))
    throw TypeError('Unknown layer placement field');
  if (![x,y,width,height,opacity].every(Number.isFinite) ||
      x < 0 || y < 0 || width <= 0 || height <= 0 || x + width > base.width ||
      y + height > base.height || opacity <= 0 || opacity > 1)
    throw RangeError('Place each layer inside the base viewBox with opacity in (0,1]');
  const info = artifactInfo(artifact, false);
  if (artifact.theme !== base.theme || artifact.profileHash !== base.profileHash)
    throw Error('Layer theme and profile must match the base');
  // Image documents give each author an independent ID and style scope.
  const data = Buffer.from(artifact.svg).toString('base64');
  return '<image x="'+x+'" y="'+y+'" width="'+width+'" height="'+height+
    '" opacity="'+opacity+'" preserveAspectRatio="xMidYMid meet" href="data:image/svg+xml;base64,'+
    data+'"><title>'+xml(info.title)+'</title></image>';
}

function composeHybrid(base, layers) {
  if (!Array.isArray(layers) || layers.length < 1 || layers.length > 64)
    throw RangeError('Expected 1 to 64 static layers');
  artifactInfo(base, true);
  // The compiler closes the poster immediately before the stylesheet or root
  // close. Insert the same single overlay in both versions, leaving JS intact.
  const tail = base.format === 'static-svg' ? '</g></svg>' : '</g><style><![CDATA[';
  const end = base.format === 'static-svg' ? base.svg.lastIndexOf(tail) : base.svg.indexOf(tail);
  if (end < 0 || end < base.svg.indexOf('<g id="md-poster">'))
    throw Error('Missing compiled poster boundary');
  let group = '<g data-md-hybrid="" pointer-events="none">';
  let bytes = base.metrics.bytes + Buffer.byteLength(group + '</g>');
  for (let i=0; i<layers.length; ++i) {
    const image = placement(layers[i], base);
    bytes += Buffer.byteLength(image);
    if (bytes > limit) throw RangeError('Hybrid SVG exceeds 5 MiB');
    group += image;
  }
  group += '</g>';
  const svg = base.svg.slice(0,end) + group + base.svg.slice(end);
  const {id,title,format,theme,profileHash,themeResolution,width,height,profileCoverage,geometryWarnings} = base;
  return {status:'ready', mode:'hybrid', id,title,format,theme,profileHash,themeResolution,
    width,height,profileCoverage,geometryWarnings,svg,
    metrics:{bytes,sha256:sha(svg),layers:layers.length,baseSha256:base.metrics.sha256}};
}
module.exports = {composeHybrid};
