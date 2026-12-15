const fs=require('node:fs'),path=require('node:path')
const root=path.resolve('output/150/release')
const sdk=require(root+'/build/package')
const cases=require(root+'/build/package/examples/verification/scientific150.json')
const figures=[
 ['Latitude','Drag the plane, then move the amber point on the right.','cut(sphere(1),.42).linked.marker(32)',716],
 ['Trefoil knot','Rotate to inspect the three crossings.',cases.trefoil[0].replace('0,90','-40,58'),520],
 ['Möbius strip','Follow the single boundary around the twist.',cases.mobius[0],520],
 ['Torus','Rotate to compare the two cycles.',cases['torus-cycles'][0],520],
 ['Saddle surface','Drag vertically to look underneath.',cases.saddle[0],520],
 ['Frenet frame','Drag the point along the helix.',cases.frenet[0]+'.details()',720],
 ['Changing slope','Watch the tangent and derivative move together.',cases.derivative[0],720,'animated-svg']
]
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const css=`*{box-sizing:border-box}main{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:22px 14px}article:first-child,article:nth-child(n+6){grid-column:1/-1}figure{margin:0;background:#101010;border-radius:var(--radius,12px);overflow:hidden}iframe,img{border:0;width:100%;display:block}h2{font:500 19px Georgia,serif;margin:10px 0 4px}small,summary,a,button{font:13px/1.5 system-ui;color:var(--muted-foreground,#abb5be)}b{font:12px monospace;color:#429e97;margin-right:10px}summary,a,button{cursor:pointer}details{margin-top:7px}pre{white-space:pre-wrap;overflow-wrap:anywhere;font:13px/1.6 monospace}a,button{color:#80ccc5;background:none;border:0;padding:0;margin-right:16px}@media(max-width:540px){main{grid-template-columns:1fr}}`
const data=figures.map(([title,hint,input,w,format='interactive-svg'])=>{
 const r=sdk.createRevision(input,{theme:'dark',format})
 const svg=sdk.shareRevision(r.manifest,r.artifact)
 if(sdk.recoverRevision(svg).manifest.source.input!==input)throw Error(title)
 const encode=s=>'data:image/svg+xml;base64,'+Buffer.from(s).toString('base64')
 return {title,hint,input,ratio:svg.match(/viewBox="0 0 (\S+) (\S+)"/).slice(1).join('/'),url:encode(svg),poster:encode(sdk.generateDiagram(input,{theme:'dark',format:'static-svg'}).svg)}
})
for(const offline of [true,false]){
 const parts=data.slice(0,offline?7:5).map(({title,hint,input,ratio,url,poster},i)=>{
 const art=offline?'<iframe title="'+title+'" src="'+url+'" style="aspect-ratio:'+ratio+'"></iframe>':'<img alt="'+title+'" src="'+poster+'">'
 return '<article><figure>'+art+'</figure><h2><b>0'+(i+1)+'</b>'+title+'</h2>'+(offline?'<small>'+hint+'</small><details><summary>Source &amp; export</summary><pre>'+esc(input)+'</pre><a download="'+title+'.svg">Save SVG</a><button>Restart</button></details>':'')+'</article>'
 })
 fs.writeFileSync(root+(offline?'/D-Draw.html':'/sheet.html'),'<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>D Draw · Mathematical studies</title><style>'+css+(offline?'body{background:#090b0d;color:#edf1f3;max-width:980px;margin:32px auto;padding:0 18px}':'')+'</style><main>'+parts.join('')+'</main>'+(offline?`<script>for(const card of document.querySelectorAll('article')){const f=card.querySelector('iframe');card.querySelector('a').href=f.src;card.querySelector('button').onclick=()=>f.src=f.src}</script>`:''))
}
