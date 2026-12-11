import {Curve, Figure2D, MathLabel, Point, Vector, palette2D as ink} from '../components/planar.mjs';
import {line} from '../engine/src/core.js';
import {parameter} from '../interactive/definition.mjs';

const f = x => x * x - 2;
const midpoint = (lo, hi) => (lo + hi) / 2;
const maxStep = 6;

export function bisection(step) {
  if (!Number.isInteger(step) || step < 0 || step > maxStep) {
    throw new RangeError('Expected an integer step from 0 to 6');
  }
  let lo = 1, hi = 2;
  for (let k = 0; k < step; k++) {
    const mid = midpoint(lo, hi);
    if (f(mid) > 0) hi = mid;
    else lo = mid;
  }
  return {lo, hi, mid: midpoint(lo, hi)};
}

export const timeline = {duration: 7, tracks: {step: [0, 1, 2, 3, 4, 5, 6]}};

const id = 'bisection-method';
const title = 'Bisection of the positive root';
const description = 'The bracket has a negative left endpoint and a positive right endpoint. The green segment shows the half that keeps the sign change.';
const px = x => 54 + 350 * (x - 0.85);
const project = ([x, y]) => [px(x), 137 - 35 * y];

export default {
  id, title, description,
  labelMode: 'discrete', clickStep:'step',
  props: {step: parameter('Bisection step', 0, 0, maxStep, 1, 'integer')},
  build({step}) {
    const {lo, hi, mid} = bisection(step);
    const keepLeft = f(mid) > 0;
    const [left, right] = keepLeft ? [lo, mid] : [mid, hi];
    const axisY = 137, railY = 192;
    const tick = (x, y, attrs) => line(px(x), y - 5, px(x), y + 5, attrs);

    return Figure2D({id, title, description, formula: 'f(x)=x^2-2'}, marker => [
      Vector([43, axisY], [493, axisY], marker, ink.axis),
      MathLabel('x', 505, axisY + 4, 14),
      ...[1, 2].flatMap(x => [
        tick(x, axisY, ink.axis),
        MathLabel(String(x), px(x), axisY - 10, 14)
      ]),
      Curve(f, [0.9, 2.08], project, ink.blue, 64),
      line(px(mid), railY, ...project([mid, f(mid)]), ink.dash),
      Point(project([mid, f(mid)]), 3.2, {fill: ink.orange.stroke, stroke: 'none', 'data-role': 'midpoint'}),
      line(px(lo), railY, px(hi), railY, {...ink.axis, 'stroke-width': 3, 'data-role': 'bracket'}),
      line(px(left), railY, px(right), railY, {...ink.green, 'stroke-width': 3, 'stroke-linecap': 'butt'}),
      tick(lo, railY, ink.axis),
      tick(hi, railY, ink.axis),
      tick(mid, railY, {...ink.orange, 'stroke-width': 1.4}),
      MathLabel(String.raw`\text{Step }${step}\qquad [\ell,h]=[${lo},\,${hi}]`, 260, 222, 17),
      MathLabel(String.raw`m=${mid}\qquad f(m)${keepLeft ? '>' : '<'}0`, 260, 247, 17),
      MathLabel(String.raw`\text{Keep the ${keepLeft ? 'left' : 'right'} half } ${keepLeft ? '[\\ell,m]' : '[m,h]'}`, 260, 275, 17, {color: ink.green.stroke})
    ]);
  }
};
