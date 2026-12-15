const assert = require('node:assert/strict')
const sdk = require('./index.cjs')
const machine = 'graph();layer(E);layer(O);initial(E);final(E);E->O("1");O->E("1");'
for (const theme of ['dark','light']) {
 const ink = theme === 'dark' ? '#e3e9e7' : '#223238'
 for (const suffix of ['', 'run("11")', 'nfa("11")', 'run("11");table()']) {
  for (const format of suffix ? ['static-svg','interactive-svg','animated-svg'] : ['static-svg']) {
   const {svg} = sdk.generateDiagram(machine+suffix,{theme,format})
   const body = svg.split('<script')[0]
   const rings = [...body.matchAll(/<circle [^>]+stroke="(#[\da-f]+)"[^>]+stroke-width="([^"]+)"/g)]
   assert.deepEqual(rings.map(m=>m.slice(1)),Array(3).fill([ink,'1.5']))
   assert.doesNotMatch(body,/#(?:73c6af|1c7969|82b7e5|346ea5)/)
   if(suffix)assert.match(body,/data-current-state="E"/)
  }
 }
 const explicit=sdk.generateDiagram(machine+'node(O,"O",secondary)',{theme,format:'static-svg'}).svg
 assert.match(explicit,/#(?:73c6af|1c7969)/)
}
