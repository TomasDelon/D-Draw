const assert=require('node:assert/strict');
const sdk=require(process.env.DDRAW_SDK||'../output/100/build/package');
for(const [theme,blue,gold] of [['light','#346ea5','#bd7431'],['dark','#82b7e5','#e4ae72']]){
 const draw=input=>sdk.generateDiagram(input,{theme,format:'static-svg'}).svg;
 const base=draw('fn(x^2)');
 assert.doesNotMatch(base,/<text|<line|<rect[^>]*stroke=/);
 const paths=base.match(/<path[^>]+>/g);
 assert.equal(paths.length,5);
 assert.equal(paths.filter(p=>p.includes('stroke-width="0.55"')&&!p.includes('fill="none"')).length,2);
 assert.ok(paths[4].includes(blue));
 const tangent=draw('fn(x^2).tangent(1).symbols()');
 assert.ok(tangent.includes(gold)&&tangent.includes(blue));
 assert.match(tangent,/>τ<\/text>/);
 assert.doesNotMatch(draw('A=(0,0);B=(1,1);segment(A,B)'),/<text/);
}
