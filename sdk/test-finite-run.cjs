const assert=require('node:assert/strict');
const {sampleDrawing,generateDiagram}=require('./index.cjs');
for(const damping of [0,.4]){
 const source='pendulum(65,1,'+damping+',4,.04,9.81,1)';
 const release=sampleDrawing(source,0);
 assert.equal(release.observations.kinetic,0);
 assert.equal(release.observations.loopCloses,false);
 assert.doesNotMatch(release.svg,/M566 243L566 243/);
 assert.match(release.svg,/stroke-linecap="butt"/);
 assert.match(generateDiagram(source,{format:'animated-svg'}).svg,/repeatCount="indefinite"/);
 const svg=generateDiagram(source+'.once()',{format:'animated-svg'}).svg;
 assert.doesNotMatch(svg,/repeatCount="indefinite"/);
 assert.match(svg,/begin="6s" fill="freeze"/);
}
console.log('PASS finite pendulum trajectories and exact energy baselines');
