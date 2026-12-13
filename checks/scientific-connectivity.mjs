import {mkdirSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {performance} from 'node:perf_hooks';
import {createRequire} from 'node:module';
import {inline} from '../render.mjs';
import {allShowcases} from '../examples/scientific/connectivity-showcases.mjs';
import {renderGraph} from '../examples/scientific/connectivity.mjs';
const require=createRequire(import.meta.url);
const {defaultProfile}=require('../sdk/profiles.cjs');
const design=defaultProfile();
const out=resolve(process.argv[2]??'output/scientific-connectivity');
mkdirSync(out,{recursive:true});
// A caller may choose an existing directory. Only write the named outputs of
// this invocation. The manifest defines the current gallery, never a glob.
const escape=text=>text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const rows=[],sections=[];
for(const create of allShowcases){
 const graph=create(),start=performance.now(),{artifact}=renderGraph(graph,'light');
 const ms=performance.now()-start,name=graph.id+'.svg';
 writeFileSync(join(out,name),artifact.svg);
 rows.push({id:graph.id,nodes:graph.nodes.length,edges:graph.edges.length,bytes:artifact.metrics.bytes,sha256:artifact.metrics.sha256,renderAndValidateMs:Math.round(ms*10)/10});
 sections.push('<section><h2>'+escape(graph.title)+'</h2><figure class="figure" data-example="'+graph.id+'">'+inline(artifact.svg,graph.id)+'</figure><p>'+escape(graph.description)+'</p></section>');
}
const cssVars=palette=>Object.entries(palette).map(([key,value])=>'--md-'+key+':'+value).join(';');
const html='<!doctype html><html lang="en" data-theme="light"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Math Diagrams | Connectivity showcase</title><style>:root{color-scheme:light;'+cssVars(design.palette.light)+'} :root[data-theme="dark"]{color-scheme:dark;'+cssVars(design.palette.dark)+'}*{box-sizing:border-box}body{font:15px system-ui,sans-serif;max-width:1120px;margin:36px auto;padding:0 20px;background:var(--md-paper);color:var(--md-ink);transition:background-color .16s,color .16s}header{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-bottom:26px}h1{font-size:23px;margin:0}h2{font-size:16px;margin:0 0 8px}section{margin:28px 0}.figure{margin:0;border:1px solid var(--md-grid);border-radius:8px;overflow:hidden;background:var(--md-paper)}.figure > svg{width:100%;height:auto;display:block}p{font-size:13px;color:var(--md-muted)}button{flex-shrink:0;border:1px solid var(--md-grid);border-radius:7px;background:transparent;color:var(--md-ink);padding:8px 13px;font:inherit;cursor:pointer}@media (max-width:480px){body{margin:16px auto;padding:0 8px}header{gap:6px}h1{font-size:18px}}@media (prefers-reduced-motion:reduce){body{transition:none}}button:focus-visible{outline:2px solid var(--md-primary);outline-offset:3px}</style><header><h1>Connectivity showcase</h1><button id="theme-toggle" type="button" aria-pressed="false">Dark mode</button></header>'+sections.join('')+'<script>const root=document.documentElement,button=document.getElementById("theme-toggle");button.addEventListener("click",()=>{const dark=root.dataset.theme!=="dark";root.dataset.theme=dark?"dark":"light";button.textContent=dark?"Light mode":"Dark mode";button.setAttribute("aria-pressed",String(dark));});</script></html>';
writeFileSync(join(out,'connectivity.html'),html);
writeFileSync(join(out,'report.json'),JSON.stringify(rows,null,2)+'\n');
console.log(JSON.stringify({out,count:rows.length,rows},null,2));
