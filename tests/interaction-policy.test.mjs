import test from 'node:test';
import assert from 'node:assert/strict';
import {interactionMode,validateClickStep,planInteraction,cycleStep,progressForValue} from '../interactive/interaction.mjs';
import {createInteractiveSVG} from '../interactive/export.mjs';

const props={x:{minimum:0,maximum:10,step:1,type:'number'},y:{minimum:0,maximum:10,step:1,type:'number'},
  step:{minimum:0,maximum:6,step:1,type:'integer'},kind:{enum:['a','b','c']}};
const plan=options=>planInteraction({mode:'minimal',controls:['x','y','step','kind'],props,...options});
test('direct handles suppress every redundant coordinate control',()=>{
  assert.deepEqual(plan({handles:[{parameter:'x',parameters:['x','y']}],clickStep:'step'}),{parameters:['kind'],timeline:false});
  assert.deepEqual(plan({mode:'toolbar',handles:[{parameter:'x'}],clickStep:'step'}),{parameters:['x','y','step','kind'],timeline:false});
});
test('orbit hides camera parameters but keeps unrelated parameters',()=>{
  assert.deepEqual(plan({controls:['azimuth','elevation','x'],orbit:true}),{parameters:['x'],timeline:false});
});
test('directly manipulable timelines need no playhead; a full-domain single track supplies its own parameter control',()=>{
  const timeline={tracks:{x:[0,10]}};
  assert.deepEqual(plan({controls:['x'],handles:[{parameter:'x'}],timeline}),{parameters:[],timeline:false});
  assert.deepEqual(plan({controls:['x'],timeline}),{parameters:[],timeline:true});
  assert.deepEqual(plan({controls:['x'],timeline:{tracks:{x:[1,9]}}}),{parameters:['x'],timeline:true});
  assert.deepEqual(plan({controls:['x','y'],timeline:{tracks:{x:[0,10],y:[0,10]}}}),{parameters:['x','y'],timeline:true});
});
test('click step is opt-in and wraps a finite discrete domain',()=>{
  assert.equal(validateClickStep('step',props),'step');
  assert.equal(validateClickStep('kind',props),'kind');
  assert.throws(()=>validateClickStep('x',props),RangeError);
  assert.throws(()=>validateClickStep('missing',props),RangeError);
  assert.equal(cycleStep(props.step,6,1),0);
  assert.equal(cycleStep(props.step,0,-1),6);
  assert.equal(cycleStep(props.kind,'c',1),'a');
  assert.equal(cycleStep(props.kind,'a',-1),'c');
});
test('single-track progress is inverted only for unambiguous trajectories',()=>{
  assert.equal(progressForValue({tracks:{x:[0,10]}},2.5),.25);
  assert.equal(progressForValue({tracks:{x:[10,5,0]}},7.5),.25);
  assert.equal(progressForValue({tracks:{step:[0,1,2,3,4,5,6]}},3),.5);
  assert.equal(progressForValue({tracks:{kind:['a','b','c']}},'c'),1);
  assert.equal(progressForValue({tracks:{x:[0,10,0]}},2),undefined);
  assert.equal(progressForValue({tracks:{x:[0,10],y:[0,10]}},2),undefined);
  assert(Math.abs(progressForValue({tracks:{x:[0,10]},easing:'cosine'},5)-.5)<1e-12);
});
test('new SVG documents default to minimal interaction, toolbar is opt-in',()=>{
  assert.equal(interactionMode(),'minimal');
  assert.throws(()=>interactionMode('invalid'),RangeError);
  const a=createInteractiveSVG('tangent',{}, {},'/* runtime */');
  const b=createInteractiveSVG('tangent',{}, {interaction:'toolbar'},'/* runtime */');
  assert(a.includes('&quot;interaction&quot;:&quot;minimal&quot;'));
  assert(b.includes('&quot;interaction&quot;:&quot;toolbar&quot;'));
});
