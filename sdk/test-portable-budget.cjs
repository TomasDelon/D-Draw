const assert=require('node:assert/strict')
const {embed,unpack}=require('./drawing-document.cjs')
const record=format=>({source:{options:{format}},sdkVersion:'1',parentRevisionId:null,revisionId:'test'})
const palette='<style id="dd-shade-palette"></style>'
const big=' '.repeat(2*1024*1024)
const animation=record('animated-svg')
const svg='<svg>'+palette+big+'</svg>'
assert.equal(unpack(embed(animation,svg),'1').artifact,svg)
for(const other of [svg.replace(palette,''),svg.replace(big,'<script/>'+big),svg.repeat(3)]){
 assert.throws(()=>embed(animation,other),/limit/)
}
assert.throws(()=>embed(record('static-svg'),svg),/limit/)
assert.throws(()=>unpack(embed(animation,svg).replace(palette,''),'1'),/Invalid portable/)
assert.throws(()=>unpack(embed(animation,svg).repeat(3),'1'),/Invalid portable/)
