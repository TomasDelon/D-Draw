const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const expected=[
 s=>s.replace('C=(1,4)','C=(-1,5)'),
 s=>s.replace('circle(O,2)','circle(O,3)').replaceAll('contact(P,O,2,','contact(P,O,3,'),
 s=>s.replace(',25,',',40,'),
 s=>s.replace('odd(5)','odd(7)'),
 s=>s.replace('tangent(2)','tangent(-2)'),
 s=>s.replace('plane(2,1,2,9)','plane(2,1,2,12)')
];
for(const trial of ['trial','retest']){
 const rows=require('../output/100/'+trial+'/scores.json');
 let count=0;
 for(const row of rows.filter(r=>r.phase==='first'&&r.verified)){
  const edit=rows.find(r=>r.model===row.model&&r.phase==='edit'&&r.id===row.id);
  const manifest=r=>JSON.parse(fs.readFileSync(path.resolve('output/100',trial,r.model,path.basename(r.file,'.svg')+'.json'),'utf8'));
  const a=manifest(row),b=manifest(edit);
  assert.equal(b.source.input,expected[row.id-1](a.source.input));
  assert.deepEqual(b.source.options,a.source.options);
  assert.equal(b.artifact.profileHash,a.artifact.profileHash);count++;
 }
 console.log(trial,count,'verified edit pairs of',rows.length/2,'assigned');
}
