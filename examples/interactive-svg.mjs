import {mkdirSync,writeFileSync} from 'node:fs';
import {interactiveSVG} from '../interactive/node.mjs';
const out=new URL('../output/interactive/',import.meta.url);
mkdirSync(out,{recursive:true});
for(const [id,p] of [['tangent',{a:.8}],['lens',{d:1.15}],['helix',{turns:2.5}],['sphere-section',{height:.38}],['riemann-study',{n:8}],['normal-area',{lo:-1,hi:1}]]){
  for(const theme of ['light','dark']){
    const result=interactiveSVG(id,p,{theme});
    writeFileSync(new URL(id+'-'+theme+'.svg',out),result);
    console.log(id,theme,Buffer.byteLength(result),'bytes');
  }
}
