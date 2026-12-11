import test from 'node:test';
import assert from 'node:assert/strict';
import {checkLabels,svg} from '../index.mjs';
import {customProvider} from '../interactive/definition.mjs';
import {handlePatch} from '../interactive/handles.mjs';
import {normalizeTimeline,sampleTimeline} from '../interactive/timeline.mjs';
import incline,{weight,timeline as inclineMotion} from '../examples/custom-incline.mjs';
import dfa,{trace,timeline as dfaMotion} from '../examples/custom-dfa.mjs';
import rc,{tau,voltage,timeline as rcMotion} from '../examples/custom-rc.mjs';

const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,a+' differs from '+b);
test('The inclined-plane components reconstruct the same vertical weight at every angle',()=>{
  for(let angle=0;angle<=90;angle++){
    const {downhill:d,inward:n,parallel,normal}=weight(angle);
    close(Math.hypot(...d),1);close(Math.hypot(...n),1);close(d[0]*n[0]+d[1]*n[1],0);
    close(parallel*d[0]+normal*n[0],0);close(parallel*d[1]+normal*n[1],1);
  }
  close(weight(30).parallel,.5);
  assert.equal(weight(0).parallel,0);assert.equal(weight(90).normal,0);
  assert.throws(()=>weight(91),RangeError);
});
test('DFA consumes one symbol per transition and recognizes exactly the suffix ab',()=>{
  for(let len=0;len<=8;len++){
    for(let n=0;n<2**len;n++){
      const word=Array.from({length:len},(_,i)=>n&(1<<i)?'a':'b').join('');
      const states=trace(word);
      assert.equal(states.length,len+1);
      states.forEach((q,i)=>assert.equal(q===2,word.slice(0,i).endsWith('ab')));
    }
  }
  assert.throws(()=>trace('abc'),RangeError);
  const timeline=normalizeTimeline(dfaMotion,dfa.props);
  for(let i=0;i<=7;i++){
    const p=sampleTimeline(timeline,i/7);
    assert.equal(p.step,i);
    const active=dfa.build(p).children.filter(n=>n.attrs?.['data-edge']&&n.attrs['stroke-width']>3);
    assert.equal(active.length,i===0?0:1);
  }
  assert.match(dfa.build({step:7}).children.at(-1).tex,/Word accepted/);
});
test('A 1 kOhm, 1 mF circuit charges to 63.2 percent of 5 V in one second',()=>{
  assert.equal(tau,1);close(voltage(0),0);close(voltage(tau),5*(1-1/Math.E));
  for(let i=0;i<50;i++)assert(voltage(i/10)<voltage((i+1)/10)&&voltage((i+1)/10)<5);
  assert.throws(()=>voltage(-1),RangeError);
});
for(const [definition,motion] of [[incline,inclineMotion],[dfa,dfaMotion],[rc,rcMotion]]){
  test(definition.id+' has a reversible handle, a valid motion and readable labels in both themes',()=>{
    const {id,props}=definition,provider=customProvider(definition);
    const [key]=Object.keys(props),p=props[key],timeline=normalizeTimeline(motion,props);
    assert.deepEqual(provider.describe().handles,[key]);
    const base=provider.recipe(id).handles[0];
    for(let i=0;i<=8;i++)provider.recipe(id,sampleTimeline(timeline,i/8));
    for(const v of [p.minimum,p.default,p.maximum]){
      const scene=provider.recipe(id,{[key]:v});
      assert.deepEqual(handlePatch(base,scene.handles[0].at,props),{[key]:v});
      assert.deepEqual(checkLabels(scene).issues,[]);
      for(const theme of ['light','dark'])assert.doesNotMatch(svg(scene,{theme}),/NaN|Infinity|merror/);
    }
    assert.throws(()=>provider.recipe(id,{[key]:p.maximum+p.step}),RangeError);
  });
}
