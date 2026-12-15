const assert = require('node:assert/strict')
const fs = require('node:fs')
const sdk = require(process.env.DDRAW_SDK || '../sdk')
const {prefix, dfa} = require('../sdk/test-description.cjs')
const out = 'output/dd/'
fs.mkdirSync(out, {recursive:true})
for (const [name, source] of [
  ['accessible-automaton', prefix + dfa],
  ['linked-molecule', require('../sdk/test-molecular-geometry.cjs').spatial],
  ['tangent-clearance', 'tangent(sin,0);move(P,1)']
]) {
  const r = sdk.createRevision(source, {format:'interactive-svg', theme:'dark'})
  const svg = sdk.shareRevision(r.manifest, r.artifact)
  assert.equal(sdk.recoverRevision(svg).artifact, r.artifact)
  fs.writeFileSync(out + name + '.svg', svg)
}
const picture = sdk.motionPicture(require('../sdk/test-derivation.cjs'), {
  theme:'dark', alt:'Successive steps in an algebraic derivation'
})
fs.writeFileSync(out + 'motion.html', '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Derivation</title><style>body{display:grid;place-items:center;min-height:100vh;margin:0;background:#101010}img{max-width:100%;height:auto}</style><body>' + picture + '</body></html>')
