const assert = require('node:assert/strict')
const fs = require('node:fs')
const { generateDiagram } = require('node:module').createRequire(__dirname + '/sdk/generation.cjs')('./generation.cjs')
const { input, options, artifact, route } = JSON.parse(fs.readFileSync('midpoint.json', 'utf8'))

function compile(spec) {
  const result = generateDiagram(spec, options)
  assert.equal(result.mode, route)
  assert.deepEqual(result.geometryWarnings, [])
  assert.deepEqual(result.profileCoverage.unsupported, [])
  return result.svg
}

const svg = compile(input)
assert.equal(compile(input), svg)
function circles(source) {
  const poster = source.split('<script')[0]
  const points = Array.from(poster.matchAll(/<circle cx="([^"]+)" cy="([^"]+)"/g),
    ([, x, y]) => [Number(x), Number(y)])
  assert.equal(points.length, 3)
  return points
}

// Calibrate the equal-scale SVG frame from the initial horizontal unit radii.
const [left, right] = circles(svg)
const scale = (right[0] - left[0]) / 2
assert.ok(scale > 0)
const origin = [left[0] + scale, left[1]]
const cases = [
  input.points.slice(0, 2).map(p => p.initial),
  [[-2,-2],[2,2]], [[2,-2],[-2,2]], [[2,2],[2,-2]],
  [[1.75,-0.5],[-0.125,1.25]], [[0,0],[0,0]], [[-2,2],[-2,2]]
]
for (const [a,b] of cases) {
  const spec = structuredClone(input)
  spec.points[0].initial = a
  spec.points[1].initial = b
  const source = compile(spec)
  const [A,B,M] = circles(source).map(([x,y]) =>
    [(x-origin[0])/scale, (origin[1]-y)/scale])
  for (const i of [0,1]) {
    assert.ok(Math.abs(A[i]-a[i]) < 1e-12 && Math.abs(B[i]-b[i]) < 1e-12)
    assert.ok(Math.abs(2*M[i]-a[i]-b[i]) < 1e-12)
  }
  const half = Math.hypot(a[0]-b[0],a[1]-b[1])/2
  assert.ok(Math.abs(Math.hypot(M[0]-A[0],M[1]-A[1])-half) < 1e-12)
  const displayed = source.match(/>AM [≈=] ([\d.]+)<\/tspan>/)[1]
  assert.equal(displayed, half.toFixed(3))
}
if (!fs.existsSync(artifact)) fs.writeFileSync(artifact, svg, {flag:'wx'})
assert.deepEqual(fs.readFileSync(artifact), Buffer.from(svg))
console.log('Two identical builds, saved bytes verified,', cases.length, 'cases passed')
