import test from 'node:test';
import assert from 'node:assert/strict';
import {area,reveal} from '../examples/declarative-reveal.mjs';
import {revealSVG} from '../interactive/reveal.mjs';
import {svg} from '../render.mjs';
test('reveal produces a native SVG with no script and does not change the source scene',()=>{
  const before=svg(area,{theme:'light'}),xml=reveal('light');
  assert.match(xml,/href="#md-reveal-on"/);
  assert.match(xml,/href="#md-reveal-off"/);
  assert.match(xml,/:target/);
  assert.doesNotMatch(xml,/<script\b|<foreignObject\b/);
  assert.equal(svg(area,{theme:'light'}),before);
  assert.throws(()=>revealSVG(area,{target:'missing'}),/exactly one/);
});
