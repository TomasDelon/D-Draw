const path=require('node:path'),fs=require('node:fs');
const target=path.resolve(process.argv[2]||'sdk');
const {generateDiagram}=require(target);
const {readStudy}=require(path.join(target,'studies.cjs'));
const out=path.resolve(process.argv[3]||'output/b');
const pairs=require(path.join(out,'edits.json'));
const pages={
 Start:['cycle-local-saddle','physicslab-critical-angle','waves(1,0,odd(4))'],
 Experiments:pairs.map(p=>p.a),
 Variations:pairs.map(p=>p.b),
 Analysis:['sine-jet','cycle-local-helix','cycle-level-quartic-cut','physicslab-oscillator','cycle-level-cassini','cycle-level-between']
};
for(const [title,keys] of Object.entries(pages)){
 const content=keys.map(key=>{
  const source=key.includes('(')?key:readStudy(key);
  return '<article>'+generateDiagram(source,{theme:'dark',format:'interactive-svg'}).svg+'</article>';
 }).join('');
 const html='<!doctype html><html lang="en"><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>D Draw · '+title+'</title><style>*{box-sizing:border-box}body{margin:0;background:#101010}main{max-width:880px;margin:auto}article{background:#101010}article+article{border-top:1px solid #293237}article>svg{display:block;width:100%;height:auto;outline:0}article>svg:focus-visible{outline:1px solid #efae61;outline-offset:-3px}</style><main>'+content+'</main></html>';
 fs.writeFileSync(path.join(out,title+'.html'),html);
}
