const test=require('node:test')
const assert=require('node:assert/strict')
const sdk=require('../sdk')
const source=require('node:fs').readFileSync(__dirname+'/studies/emission.dd','utf8').trim()

test('a level edit changes the gap and the outgoing wave in ordinary model source',()=>{
  assert.doesNotMatch(source,/energyLevels|transition|spectralLine/)
  for(const a of [2,3.5]){
    const input=source.replace('param(a,2)','param(a,'+a+')')
    const {L2,L4,T,W}=sdk.sampleDrawing(input,0).observations.objects
    const [start,end]=T.lines[0]
    assert.ok(T.arrow)
    assert.equal(start[1],8)
    assert.equal(end[1],a)
    for(const [level,y] of [[L2,a],[L4,8]])assert.ok(level.lines[0].every(p=>p[1]===y))
    const [origin,step]=W.lines[0]
    assert.ok(Math.abs((step[1]-origin[1])-.22*Math.sin(2*Math.PI*step[0]*(8-a)/6))<1e-10)
    const {artifact:svg,manifest}=sdk.createRevision(input,{theme:'dark',format:'static-svg'})
    for(const text of ['E_1','E_2','E_3','E_4','hν=E_4-E_2'])assert.ok(svg.includes(text))
    assert.equal(sdk.rebuildRevision(manifest).artifact,svg)
  }
  assert.equal(require.cache[require.resolve('../sdk/prior-spectrum.cjs')],undefined)
})

test('old spectrum drawings retain their original revision identities',()=>{
  const input='model();E=energyLevels(0,2,5,8);T=transition(E,4,2,2);F=spectralLine(T);show(E,T);panel(F)'
  for(const [format,id] of [['static-svg','5719be81cb925ce8dbd88ca392adc864666365037c86f90487672d61727e8b45'],['interactive-svg','222ad56981880604d45e4f62d528ff68873796e69cd26cfcff71586e1f3c579e']])
    assert.equal(sdk.createRevision(input,{format,theme:'dark'}).manifest.revisionId,id)
})
