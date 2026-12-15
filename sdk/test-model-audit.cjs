const assert = require('node:assert/strict')
const { auditModel } = require('./model-audit.cjs')
const svg = '<svg viewBox="0 0 100 100"><text id="a" x="10" y="20" font-size="10">Alpha</text><text id="b" x="12" y="20" font-size="10">Beta</text></svg>'
const warning = auditModel(svg).find(w => w.code === 'text-collision')
assert.ok(warning)
assert.deepEqual(warning.ids, ['a', 'b'])
assert.ok(warning.suggestion)
const checks = auditModel(`<svg viewBox="0 0 100 100">
  <text id="edge" x="98" y="20" font-size="10" fill="#eeeeee">Outside</text>
  <circle id="bad" cx="NaN" cy="Infinity" r="3"/>
  <path id="heavy" d="${'M0 0 '.repeat(12000)}"/>
</svg>`)
for (const [code, id] of [['clipping', 'edge'], ['low-contrast', 'edge'], ['nonfinite-value', 'bad'], ['costly-geometry', 'heavy']]) {
  const item = checks.find(w => w.code === code && w.ids.includes(id))
  assert.ok(item, `missing ${code}`)
  assert.ok(item.suggestion)
}
assert.deepEqual(auditModel('<svg viewBox="0 0 100 100"><text id="ok" x="10" y="30" fill="#000">Hi</text></svg>'), [])
assert.throws(() => auditModel(null), TypeError)
assert.ok(auditModel('<svg><circle id="overflow" cx="1e999"/></svg>').some(w => w.code === 'nonfinite-value' && w.ids.includes('overflow')))
assert.deepEqual(auditModel('<svg><script>throw new Error("executed")</script></svg>'), [])
assert.ok(auditModel('<svg>' + ' '.repeat(1000000) + '</svg>').some(w => w.code === 'audit-truncated'))
console.log('model audit tests passed')
const sdk=require('./index.cjs')
const dark=sdk.createRevision(require('./examples/verification/composition.json').Metric,{format:'static-svg',theme:'dark'})
assert.deepEqual(sdk.auditModel(dark.artifact),[])
