// Share the original 320-unit flashcard grid, marker, and native text helpers.
import {cardParts} from '../engine/examples/cards.mjs';
import {el, text} from '../engine/src/core.js';
import css from '../engine/examples/card-style.mjs';
const {M, R, C, A, fig, fill, muted} = cardParts;

export function Card(scene) {
  return {...scene, children:[el('style',{},[text(css)]),...scene.children]};
}
export function CardFigure(title, height, nodes) {
  if (!Number.isFinite(height) || height<=0) throw new RangeError('Positive height required');
  const base=fig(title,height,'');
  return Card({...base, children:[base.children[0],...nodes]});
}
export function CardLabel(value,x,y,cls='fm') {
  return el('text',{x,y,'text-anchor':'middle',class:cls},[text(String(value))]);
}
function integer(n,min,max) {
  if(!Number.isInteger(n)||n<min||n>max) throw new RangeError('Expected an integer in ['+min+', '+max+']');
}
export function CayleyTable({n=3}={}) {
  integer(n,2,8);
  const w=Math.min(24, Math.floor(174/(n+1)));
  const center = Math.max(79, (n+1)*w/2+12);
  const sx=center-(n+1)*w/2, sy=20, shift=(n-3)*10;
  let b=M(center,13,'ℤ/'+n+'ℤ, +',muted);
  for(let i=0;i<=n;i++)for(let j=0;j<=n;j++) {
    const header=i===0||j===0, sum=(i+j-2)%n;
    const cell=header?'faintfill':sum===0?'fshade':'fthin';
    b+=R(sx+j*w,sy+i*20,w,20,'class="'+cell+'"');
    const v=i===0&&j===0?'+':i===0?j-1:j===0?i-1:sum;
    b+=M(sx+j*w+w/2,sy+i*20+14,v);
  }
  const x=n<=4?225:251;
  return Card(fig('Exemple de groupe : addition modulo '+n+', neutre 0 et inverses',108+2*shift,
    b+M(x,45+shift,'e = 0')+M(x,67+shift,'1 + '+(n-1)+' = 0')+
    M(x,87+shift,n===2?'0 + 0 = 0':(n-1)+' + 1 = 0',muted)));
}
export function Translations({a=1,b=2}={}) {
  integer(a,-9,9);integer(b,-9,9);
  const signed=x=>x>=0?'+'+x:'−'+(-x);
  return Card(fig('Les deux translations '+signed(a)+' et '+signed(b)+' commutent dans les entiers',100,
    A(74,21,217,21)+A(74,80,217,80)+A(64,31,64,69)+A(228,31,228,69)+
    [[64,21,0],[228,21,a],[64,80,b],[228,80,a+b]].map(([x,y,s])=>C(x,y,s<=-10?12:10,fill)+M(x,y+4,s)).join('')+
    M(146,15,signed(a))+M(146,74,signed(a))+M(45,53,signed(b))+M(249,53,signed(b))));
}
