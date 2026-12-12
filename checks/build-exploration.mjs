import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {compileRecipe} from '../interactive/custom.mjs';
import {compileRegistered} from '../interactive/registered.mjs';

const base=new URL('../examples/exploration/',import.meta.url);
const output=new URL('../output/exploration/',import.meta.url);
mkdirSync(output,{recursive:true});
const catalog={};
for(const [id,name] of Object.entries({triangle:'custom-triangle-reveal.mjs',vector:'vector-projection-study',secant:'custom-secant-limit.mjs',sphere:'sphere-section'})){
  const r=name.endsWith('.mjs')?await compileRecipe(new URL('../'+name,base)):await compileRegistered(name);
  const bytes=Buffer.from(r.svg());
  writeFileSync(new URL(id+'.svg',output),bytes);
  catalog[id]={sha256:createHash('sha256').update(bytes).digest('hex'),gzip:gzipSync(bytes,{level:9}).toString('base64')};
}
const read=name=>readFileSync(new URL(name,base),'utf8');
const html=read('index.html').replace('/*CSS*/',()=>read('style.css')).replace('/*DATA*/',()=>"'use strict';\nconst embedded="+JSON.stringify(catalog)+';\n')
  .replace('/*SCRIPTS*/',()=>['presentation','runtime','originals','studies','geometry','spatial','numerics','waves','quantities','gallery'].map(id=>read(id+'.js')).join('\n;\n'));
writeFileSync(new URL('Math-Diagrams.html',output),html);
console.log('Standalone gallery',Buffer.byteLength(html),'bytes');
