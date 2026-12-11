// The apex is free inside a box. A horizontal drag leaves the area unchanged.
import {Figure2D, MathLabel, Point, palette2D as ink} from '../components/planar.mjs';
import {line} from '../engine/src/core.js';
import {polyline} from '../engine/src/geometry.js';
import {parameter,numberTemplate} from '../interactive/definition.mjs';

const exact=numberTemplate(['S=\\frac{4h}{2}=',''],[{decimals:2}]);
const approx=numberTemplate(['S=\\frac{4h}{2}\\approx',''],[{decimals:2}]);

export const area = h => 2 * h; // fixed base of length 4
export default {
  labelMode:'numeric',numericLabels:[exact.spec,approx.spec],
  id: 'triangle-area-custom', title: 'Triangle area',
  description: 'Move C horizontally or vertically. Only the perpendicular height changes the area.',
  props: {x: parameter('Apex x', .5, -1.5, 1.5, .05), h: parameter('Height', 2, .8, 3.2, .05)},
  build({x,h}) {
    const p = ([u,v]) => [260 + 58*u, 246 - 58*v];
    const A=p([-2,0]), B=p([2,0]), C=p([x,h]), H=p([x,0]);
    const scene=Figure2D({id:'triangle-area-custom',title:'Triangle area',
      formula:(Number(area(h).toFixed(2))===area(h)?exact:approx)(area(h).toFixed(2))}, () => [
      polyline([A,B,C],true,{...ink.blue,fill:'#528ebc','fill-opacity':.14}),
      line(...H,...C,ink.orange),
      polyline([p([x+.16,0]),p([x+.16,.16]),p([x,.16])],false,ink.axis),
      Point(A),Point(B),Point(C),Point(H,2.4),
      MathLabel('A',A[0]-12,A[1]+17),MathLabel('B',B[0]+12,B[1]+17),
      MathLabel('C',C[0],C[1]-15),MathLabel('h',H[0]+15,(C[1]+H[1])/2,16),
      MathLabel('4',260,275)
    ]);
    return {...scene,handles:[{parameter:'x',parameters:['x','h'],at:C,
      fromPoint:([u,v])=>[(u-260)/58,(246-v)/58]}]};
  }
};
