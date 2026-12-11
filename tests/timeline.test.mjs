import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeTimeline,sampleTimeline,createTimeline} from '../interactive/timeline.mjs';
import {descriptor,recipe} from '../interactive/recipe.mjs';
import {createInteractiveSVG} from '../interactive/export.mjs';

const cosine={duration:4,tracks:{a:[1.5,-1.5,1.5]},easing:'cosine'};
const tangent=descriptor('tangent').props;
const motion=normalizeTimeline(cosine,tangent);

test('export uses first keyframes unless explicit starting values override them',()=>{
  const xml=(params,options)=>createInteractiveSVG('tangent',params,options,'/* test */');
  const config=(params,options)=>JSON.parse(xml(params,options).match(/<metadata id="md-config">(.+?)<\/metadata>/)[1].replaceAll('&quot;','"'));
  assert.deepEqual(config({},{timeline:cosine}).params,{a:1.5});
  assert.deepEqual(config({a:0},{timeline:cosine}).params,{a:0});
  assert(!Object.hasOwn(config({},{}),'timeline'));
  assert.throws(()=>xml({},{timeline:{tracks:{a:[0,2]}}}),/Invalid timeline/);
});

test('the same sampler drives the live tangent and its exported frames',()=>{
  for(let i=0;i<=80;i++){
    const t=i/80,p=sampleTimeline(motion,t);
    assert.ok(Math.abs(p.a-1.5*Math.cos(2*Math.PI*t))<1e-8);
    if(i%20===0){
      assert.equal(2*p.a,[3,0,-3,0,3][i/20]);
      assert.deepEqual(recipe('tangent',p,'light').handles[0].at,[238+66*p.a,222-42*p.a*p.a]);
    }
  }
});

test('numeric, integer and enum tracks preserve the catalog constraints',()=>{
  const props={...descriptor('triangle-study').props,...descriptor('fourier').props};
  const tracks={apexX:[0,4],apexY:[1,3,2],construction:['angles','medians'],order:[1,31,3]};
  const timeline=normalizeTimeline({tracks},props);
  tracks.apexX[0]=12;
  assert.deepEqual(sampleTimeline(timeline,.25),{apexX:1,apexY:2,construction:'angles',order:17});
  assert.deepEqual(sampleTimeline(timeline,1),{apexX:4,apexY:2,construction:'medians',order:3});
  for(let i=0;i<=100;i++){
    const {order}=sampleTimeline(timeline,i/100);
    assert(order>=1&&order<=31&&order%2===1);
  }
});

test('timelines are optional and bad animation data fails before playback',()=>{
  assert.equal(normalizeTimeline(undefined,tangent),undefined);
  assert.equal(createTimeline({config:{}}).layout(false,100),0);
  for(const input of [null,[],{}, {duration:0},{duration:Infinity},{autoplay:1},{loop:'false'},
    {easing:'unknown'},{track:{}},{tracks:null},{tracks:{}},{tracks:{a:[1]}},{tracks:{b:[1,2]}},
    {tracks:{a:[0,NaN]}},{tracks:{a:[0,-2]}},{tracks:{a:[0,'1']}},{tracks:{labels:['auto','bad']}}]){
    assert.throws(()=>normalizeTimeline(input===null||Array.isArray(input)||!Object.keys(input).length?input:{...cosine,...input},tangent));
  }
  assert.throws(()=>normalizeTimeline({tracks:{order:[1,2]}},descriptor('fourier').props),/Invalid/);
  for(const t of [-1,1.1,Infinity,NaN,'0'])assert.throws(()=>sampleTimeline(motion,t),/progress/);
});

// A manual animation clock keeps playback and history tests independent of host timing.
function harness({reduced=false,invalid=()=>false,...options}={}){
  const frames=new Map(),history=[],errors=[],nodes={};
  let time=0,id=0,preview=false,state={params:{a:1.5},progress:0},controller;
  const win={
    performance:{now:()=>time},
    requestAnimationFrame(fn){frames.set(++id,fn);return id},
    cancelAnimationFrame(id){frames.delete(id)},
    matchMedia:()=>({matches:reduced})
  };
  const controls={ownerDocument:Object.assign(new EventTarget(),{defaultView:win}),append(){}};
  const ns=(_,attrs)=>{
    const el=Object.assign(new EventTarget(),{...attrs,style:{},append(){},
      setPointerCapture(id){this.captured=id},
      hasPointerCapture(id){return this.captured===id},
      releasePointerCapture(){this.captured=null}});
    if(attrs?.id)nodes[attrs.id]=el;
    return el;
  };
  const copy=()=>structuredClone(state);
  controller=createTimeline({
    config:{timeline:{...motion,...options}},controls,ns,attr:Object.assign,bind:(e,k,f)=>e.addEventListener(k,f),
    button:()=>({firstChild:{},lastChild:{}}),copy,coords:e=>[e.x,0],
    apply(next,opts={}){
      if(invalid(next))return false;
      state=next;preview=!!opts.preview;controller.refresh();return true;
    },
    record(previous){if(JSON.stringify(state)!==JSON.stringify(previous))history.push(previous)},
    report:error=>errors.push(error)
  });
  controller.layout(false,100);
  return {
    ...controller,copy,history,errors,preview:()=>preview,
    tick(ms){
      time+=ms;
      const batch=[...frames.values()];
      frames.clear();
      for(const fn of batch)fn(time);
    },
    emit(type,x){nodes['md-time'].dispatchEvent(Object.assign(new Event(type),{pointerId:5,x,button:0}))}
  };
}

test('play, pause, resume and replay commit one undo each and restore full quality',()=>{
  const player=harness(),{api}=player;
  assert(api.play());
  player.tick(1000);
  assert.equal(api.progress,.25);assert(player.preview());
  player.tick(1000);
  api.pause();
  assert(!api.playing);assert(!player.preview());
  assert.equal(player.copy().params.a,-1.5);
  assert.deepEqual(player.history,[{params:{a:1.5},progress:0}]);
  api.play();player.tick(2001);
  assert(!api.playing);assert(!player.preview());assert.equal(api.progress,1);
  assert.equal(player.history.length,2);
  api.replay();player.tick(1000);api.pause();
  assert.equal(api.progress,.25);assert.equal(player.history.length,3);
  assert(!api.seek(-1));assert.equal(api.progress,.25);
  assert(api.seek(.75));assert.equal(player.copy().params.a,0);
});

test('autoplay respects reduced motion, loops use elapsed time and destroy cancels pending work',()=>{
  const quiet=harness({autoplay:true,reduced:true});
  quiet.tick(16);assert(!quiet.api.playing);
  assert(quiet.api.play());
  const loop=harness({autoplay:true,loop:true});
  loop.tick(16);loop.tick(9500);
  assert(loop.api.playing);assert.equal(loop.api.progress,.375);
  loop.destroy();loop.tick(1000);
  assert(!loop.api.playing);assert(!loop.api.play());assert(!loop.api.seek(.5));
  assert.equal(loop.api.progress,.375);
});

test('scrubbing coalesces movement, handles cancellation and commits once on release',()=>{
  const player=harness();
  player.emit('pointerdown',186);player.emit('pointermove',291);player.tick(16);
  assert.equal(player.api.progress,.5);assert(player.preview());
  player.emit('pointercancel',291);
  assert.equal(player.api.progress,0);assert(!player.preview());assert.equal(player.history.length,0);
  player.emit('pointerdown',200);player.emit('pointermove',230);player.tick(16);
  player.emit('pointerup',396);player.tick(16);
  assert.equal(player.api.progress,1);assert(!player.preview());assert.equal(player.history.length,1);
});

test('a rejected intermediate parameter stops playback and preserves the last valid state',()=>{
  const player=harness({invalid:s=>s.progress>.25});
  player.api.play();player.tick(1000);player.tick(500);
  assert.equal(player.api.progress,.25);assert(!player.api.playing);assert(!player.preview());
  assert.equal(player.history.length,1);assert.match(player.errors[0],/invalid frame/);
});
