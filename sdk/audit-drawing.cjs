'use strict'

// Inspect sampled output without assuming that all drawing families share a model.
function auditDrawing(input, options = {}) {
  if (!options || typeof options !== 'object' || Array.isArray(options)) throw new TypeError('Expected an options object')
  const phases = options.phases === undefined ? [0, .25, .5, .75, 1] : options.phases
  if (!Array.isArray(phases) || !phases.length || phases.length > 32 || phases.some(t => !Number.isFinite(t) || t < 0 || t > 1)) throw new TypeError('phases must contain 1 to 32 finite numbers between 0 and 1')
  if (options.seamTolerance !== undefined && (!Number.isFinite(options.seamTolerance) || options.seamTolerance < 0)) throw new TypeError('seamTolerance must be a nonnegative finite number')
  if (options.loop !== undefined && typeof options.loop !== 'boolean') throw new TypeError('loop must be a boolean')
  let sampler
  const { compileSampler, auditModel } = require('./index.cjs')
  const validity = [], warnings = [], samples = [], seen = new Set()
  const metrics = { requestedSamples: phases.length, sampled: 0, failedSamples: 0, maxSvgBytes: 0, holes: 0, maxMotion: 0 }
  function warn(code, suggestion, extra = {}) {
    const key = JSON.stringify([code, extra.phase, extra.ids, extra.path])
    if (!seen.has(key) && warnings.length < 500) { seen.add(key); warnings.push({ code, suggestion, ...extra }) }
  }
  function inspect(value, phase) {
    let visited = 0
    const stack = [[value, 'observations']]
    while (stack.length && visited++ < 20000) {
      const [v, path] = stack.pop()
      if (typeof v === 'number' && !Number.isFinite(v)) warn('nonfinite-observation', 'Repair the calculation producing this value.', { phase, path })
      else if (v && typeof v === 'object') {
        if (v.status === 'unstable' && v.diagnostic) warn('unstable-network', v.diagnostic, {phase, path})
        if (path === 'observations' && Array.isArray(v.layoutWarnings)) {
          for(const d of v.layoutWarnings)warn('graph-layout',d.reason+'. Shorten the label, change its pin or choose a free route.',{phase,ids:[d.edge]})
        }
        if (path === 'observations' && Array.isArray(v.diagnostics)) {
          for (const d of v.diagnostics) if (d?.site && d.message) warn('site-diagnostic', d.message, {phase, ids:[d.site]})
        }
        const entries = Object.entries(v)
        for (let i = Math.min(entries.length, 20000) - 1; i >= 0; i--) stack.push([entries[i][1], path + '.' + entries[i][0]])
      }
    }
    if (stack.length) warn('audit-truncated', 'Inspect a smaller observation set.', { phase })
  }
  function pointMap(points) {
    if (!points || typeof points !== 'object') return new Map()
    return new Map(Object.entries(points).filter(([, p]) => Array.isArray(p) && p.length >= 2 && p.every(Number.isFinite)))
  }
  function distance(a, b) {
    let max = 0
    for (const [id, p] of a) { const q = b.get(id); if (q && p.length === q.length) max = Math.max(max, Math.hypot(...p.map((v, i) => v - q[i]))) }
    return max
  }
  for (const phase of phases) {
    let sample
    try { sample = (sampler ??= compileSampler(input, options.sampleOptions || {}))(phase) }
    catch (error) { metrics.failedSamples++; warn('sample-failed', String(error.message || error).slice(0, 240), { phase }); continue }
    if (!sample || typeof sample.svg !== 'string' || !sample.observations || typeof sample.observations !== 'object') {
      metrics.failedSamples++; warn('unsupported-sample', 'This drawing did not produce SVG and observations for inspection.', { phase }); continue
    }
    metrics.sampled++
    const bytes = Buffer.byteLength(sample.svg, 'utf8')
    metrics.maxSvgBytes = Math.max(metrics.maxSvgBytes, bytes)
    if (bytes > 1000000) warn('large-svg', 'Reduce geometry or sampling density to improve portability.', { phase, bytes })
    if (/<(?:image|script|use)\b[^>]*(?:href|src)\s*=\s*["']\s*(?:https?:|\/\/|file:)/i.test(sample.svg)) warn('external-resource', 'Embed or remove external resources for portable output.', { phase })
    for (const issue of auditModel(sample.svg)) warn(issue.code, issue.suggestion, { phase, ids: issue.ids })
    inspect(sample.observations, phase)
    const o = sample.observations
    if (o.topologyUncertain) {
      validity.push({phase, state:'uncertain'})
      warn('uncertain-topology', 'Refine the domain or check small and singular components independently.', {phase})
    } else if (Number.isInteger(o.openComponents) && Number.isInteger(o.closedComponents)) {
      const n = o.openComponents + o.closedComponents
      validity.push({phase, state:n > 1 ? 'multiple' : n ? 'single trace' : 'no traces'})
    } else if (o.type === 'point' && o.radius === 0) validity.push({phase, state:'tangent'})
    else if (o.type === 'empty') validity.push({phase, state:'empty'})
    const holes = sample.observations.holes
    if (Array.isArray(holes) && holes.length) { metrics.holes += holes.length; warn('geometry-gaps', 'Inspect the reported holes and decide whether the gaps are intended.', { phase, count: holes.length }) }
    const points = pointMap(sample.observations.points)
    const objects = Object.entries(sample.observations.objects || {})
    for (const [id, object] of objects) {
      const state = object?.contact === 'tangent' ? 'tangent' : object?.type === 'pair' ? 'multiple'
        : ['empty','coincident'].includes(object?.type) ? object.type : null
      if (state) validity.push({phase, id, state})
      if (object?.points?.length === 1 && Array.isArray(object.points[0]) && object.points[0].every(Number.isFinite))
        points.set('object.' + id, object.points[0])
    }
    const surfaces = objects.filter(([,o]) => o?.faces?.length && !o.flat)
    if (surfaces.length > 1 && surfaces.some(([,o]) => o.faces.length > 1) && !sample.svg.includes('data-facet='))
      warn('mesh-order', 'Inspect intersecting surfaces. Try paintOrder(split) for small meshes.', {ids: surfaces.map(([id]) => id)})
    samples.push({phase, points})
  }
  for (let i = 1; i < samples.length; i++) metrics.maxMotion = Math.max(metrics.maxMotion, distance(samples[i - 1].points, samples[i].points))
  if (options.loop) {
    const start = samples.find(s => s.phase === 0), end = samples.find(s => s.phase === 1)
    if (!start || !end) warn('seam-unchecked', 'Include successful samples at phases 0 and 1 to check the loop seam.')
    else {
      const common = [...start.points.keys()].filter(k => end.points.has(k))
      if (!common.length) warn('seam-unchecked', 'No comparable point observations are available at the loop endpoints.')
      else { const delta = distance(start.points, end.points); metrics.seamDistance = delta; if (delta > (options.seamTolerance ?? 1e-3)) warn('animation-seam', 'Align the first and last animation frames.', { distance: delta }) }
    }
  }
  return { ok: warnings.length === 0, warnings, metrics, validity }
}
module.exports = { auditDrawing }
