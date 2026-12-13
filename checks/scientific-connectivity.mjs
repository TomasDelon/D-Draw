import {mkdirSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {performance} from 'node:perf_hooks';
import {inline} from '../render.mjs';
import {allShowcases} from '../examples/scientific/connectivity-showcases.mjs';
import {renderGraph} from '../examples/scientific/connectivity.mjs';
const out=resolve(process.argv[2]??'output/scientific-connectivity');
mkdirSync(out,{recursive:true});
const rows=[],sections=[];
for(const create of allShowcases){
 const graph=create(),figures=[];
 for(const theme of ['light','dark']){
  const start=performance.now(),{artifact}=renderGraph(graph,theme);
  const ms=performance.now()-start;
  const name=graph.id+'-'+theme+'.svg';
  writeFileSync(join(out,name),artifact.svg);
  rows.push({id:graph.id,theme,nodes:graph.nodes.length,edges:graph.edges.length,bytes:artifact.metrics.bytes,sha256:artifact.metrics.sha256,renderAndValidateMs:Math.round(ms*10)/10});
  figures.push('<div class="figure"><div class="theme">'+theme+'</div>'+inline(artifact.svg,graph.id+'-'+theme)+'</div>');
 }
 sections.push('<section><h2>'+graph.title+'</h2><div class="pair">'+figures.join('')+'</div><p>'+graph.description+'</p></section>');
}
const html='<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Math Diagrams | Connectivity pilot</title><style>body{font:15px system-ui,sans-serif;max-width:1120px;margin:36px auto;padding:0 20px;background:#fcfcfc;color:#223238}h1{font-size:23px}h2{font-size:16px;margin:0 0 8px}section{margin:28px 0}.pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}.figure{border:1px solid #d9e2e1;border-radius:8px;overflow:hidden}.figure svg{width:100%;height:auto;display:block}.theme{font-size:12px;padding:8px 12px;color:#647478}p{font-size:13px;color:#647478}@media(max-width:680px){.pair{grid-template-columns:1fr}}</style><h1>Connectivity showcase</h1>'+sections.join('')+'</html>';
writeFileSync(join(out,'connectivity.html'),html);
writeFileSync(join(out,'report.json'),JSON.stringify(rows,null,2)+'\n');
console.log(JSON.stringify({out,rows},null,2));
