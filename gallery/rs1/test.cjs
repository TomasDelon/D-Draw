const assert=require('node:assert/strict')
const sdk=require('../../sdk')
const measure=require('../../sdk/typeset.cjs')
const {conventions,series}=require('./series.cjs')
const custom={...conventions[0],A:'P',B:'Q',C:'R',M:'z',sig:'s_{@}',priv:'d_{@}',pub:'e_{@}',shared:'k_{@#}',session:'k_j'}
for(const n of [...conventions,custom]){
 const rows=series(n,measure)
 assert.equal(rows.length,12)
 for(const {source} of rows){
  const {svg}=sdk.generateDiagram(source,{theme:'dark',format:'static-svg'})
  assert.doesNotMatch(svg,/NaN|undefined|<text|<script/)
  assert.match(svg,/data-mml-node/)
 }
}
const items=series(custom,measure)
assert.match(items[10].source,/s_\{Q\}/)
assert.match(items[10].source,/e_\{R\}/)
assert.match(items[5].source,/k_\{PQ\}/)
assert.throws(()=>series({...custom,A:'Q'},measure))
assert.throws(()=>series({...custom,sig:'a'},measure))
assert.throws(()=>series({...custom,M:'";circle(1,2,3)'},measure))
console.log('48 D Draw renders passed')
