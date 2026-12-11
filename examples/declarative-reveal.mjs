import {writeFileSync,mkdirSync} from 'node:fs';
import {Plot2D,palette2D as ink} from '../index.mjs';
import {revealSVG} from '../interactive/reveal.mjs';
export const area=Plot2D({title:'Area between curves',formula:String.raw`A=\int_0^2(2x-x^2)\,dx=\frac{4}{3}`,x:[-1.2,2.9],y:[-1.05,5.4]},g=>[
  g.between(x=>2*x,x=>x*x,[0,2],{...ink.shade,id:'area'}),
  g.curve(x=>2*x,[-1.2,2.9],ink.blue),g.curve(x=>x*x,[-1.2,2.9],ink.orange),
  g.mark([0,0],'(0,0)',{dx:30,dy:23}),g.mark([2,4],'(2,4)',{dx:-33,dy:-12}),
  g.label('y=2x',[.59,2.18],{dx:0,attrs:{color:ink.blue.stroke}}),
  g.label('y=x^2',[1.69,1.18],{dx:0,attrs:{color:ink.orange.stroke}})
]);
export const reveal=theme=>revealSVG(area,{target:'area',show:'Show area',hide:'Hide area',theme});
if(process.argv[1]&&new URL(import.meta.url).pathname===process.argv[1]){
  mkdirSync('output',{recursive:true});writeFileSync('output/area-reveal.svg',reveal('light'));
}
