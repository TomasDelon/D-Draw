// Move the input cursor by one cell to consume exactly one symbol.
import {DirectedGraph} from '../components/network.mjs';
import {MathLabel,palette2D as ink} from '../components/planar.mjs';
import {line,rect} from '../engine/src/core.js';
import {parameter} from '../interactive/definition.mjs';

const word='babbaab';
const next=[{a:1,b:0},{a:1,b:2},{a:1,b:0}];
export const timeline={duration:word.length,tracks:{step:[0,word.length]}};
export function trace(input){
  if(typeof input!=='string'||/[^ab]/.test(input))throw RangeError('Expected a word over {a,b}');
  const states=[0];
  for(const letter of input)states.push(next[states.at(-1)][letter]);
  return states;
}

const id='dfa-run',title='Words ending in ab';
const description='Move the cursor through the input. The bold arrow shows the latest transition. A double circle marks acceptance.';
export default {
  labelMode:'discrete',
  id,title,description,props:{step:parameter('Symbols read',3,0,word.length,1,'integer')},
  build({step}){
    const prefix=word.slice(0,step),states=trace(prefix),current=states.at(-1);
    const scene=DirectedGraph({id,title,description,formula:'L=\\{a,b\\}^{*}ab'},({state,edge,loop})=>{
      const nodes=next.map((_,i)=>state('q_'+i,[100+i*160,169],{
        initial:i===0,final:i===2,r:25,
        attrs:{'data-state':i,...(i===current?{...ink.orange,'stroke-width':3.3,fill:ink.orange.stroke,'fill-opacity':.24}:{})}
      }));
      next.forEach((row,i)=>{
        for(const [letter,j] of Object.entries(row)){
          const active=i===states.at(-2)&&letter===prefix.at(-1);
          const attrs={'data-edge':i+letter,...(active?{...ink.orange,'stroke-width':3.2}:{...ink.axis,'stroke-width':1.6})};
          if(i===j)loop(nodes[i],letter,{size:44,attrs});
          else edge(nodes[i],nodes[j],letter,{attrs,bend:i===2&&j===0?70:i+j===3?24:0,offset:13});
        }
      });
    });
    const x=k=>260+34*(k-word.length/2);
    for(let i=0;i<word.length;i++){
      scene.children.push(rect(x(i)+2,48,30,28,{rx:4,stroke:'none',fill:ink.blue.stroke,'fill-opacity':i<step ? .23 : .045}),
        MathLabel(word[i],x(i+.5),68,19,{opacity:i<step?1:.55}));
    }
    const verdict=(step===word.length?'Word':'Prefix')+(current===2?' accepted':' rejected');
    scene.children.push(line(x(step),47,x(step),81,ink.orange),
      MathLabel('\\delta^*(q_0,'+(prefix||'\\varepsilon')+')=q_'+current+'\\qquad\\text{'+verdict+'}',260,284,17));
    scene.handles=[{parameter:'step',at:[x(step),83],fromPoint:([u])=>(u-x(0))/34}];
    return scene;
  }
};
