// The original 520×300 gallery components, with ordinary functions for new work.
// Graphic coordinates in Figure2D are pixels. Plot2D callbacks use math coordinates.
import { label, line, circle, rect, group, el } from '../engine/src/core.js';
import { arrow, arrowMarker, plane, plot, polyline, areaUnder } from '../engine/src/geometry.js';

import {anchor,placeLabels} from './placement.mjs';

const styles = {
  blue:   { stroke: '#528ebc', 'stroke-width': 2.3 },
  orange: { stroke: '#cd9256', 'stroke-width': 2.2 },
  green:  { stroke: '#58a398', 'stroke-width': 2.2 },
  purple: { stroke: '#9b86c8', 'stroke-width': 2.1 },
  faint:  { stroke: 'currentColor', 'stroke-opacity': .18, 'stroke-width': .8 },
  axis:   { stroke: 'currentColor', 'stroke-opacity': .55, 'stroke-width': 1.1 },
  dash:   { stroke: 'currentColor', 'stroke-opacity': .43, 'stroke-dasharray': '4 4' },
  mark:   { fill: 'currentColor', stroke: 'none' },
  shade:  { fill: '#528ebc', 'fill-opacity': .31, stroke: 'none' }
};
for (const value of Object.values(styles)) Object.freeze(value);
export const palette2D = Object.freeze(styles);
const { blue, orange, faint, axis, dash, mark, shade } = palette2D;
const { PI: pi, abs } = Math;
const number = (name, value, min, max, whole = false) => {
  if (!Number.isFinite(value) || value < min || value > max || (whole && !Number.isInteger(value))) {
    throw new RangeError(name + ' must be ' + (whole ? 'an integer ' : '') + 'between ' + min + ' and ' + max);
  }
};
function interval(pair) {
  if (!Array.isArray(pair) || pair.length !== 2 || !pair.every(Number.isFinite) ||
      !(pair[0] < pair[1]) || !Number.isFinite(pair[1] - pair[0])) {
    throw new RangeError('Expected a finite, increasing interval');
  }
  return pair;
}
function position(point) {
  if (!Array.isArray(point) || point.length !== 2 || !point.every(Number.isFinite)) {
    throw new RangeError('Expected two finite coordinates');
  }
  return point;
}

export function MathLabel(tex, x, y, fontSize = 17, attrs = {}) {
  position([x, y]);
  return label(tex, x, y, { fontSize, attrs });
}
export function Point(at, radius = 3.6, attrs = mark) {
  number('radius', radius, 0, Number.MAX_VALUE);
  return circle(...position(at), radius, attrs);
}
export function Vector(from, to, marker, attrs = blue) {
  return arrow(position(from), position(to), marker, attrs);
}
function sampling(fn, domain, project, segments) {
  number('segments', segments, 1, 16384, true);
  return { fn, domain: interval(domain), project, segments, precision: 3 };
}
export function Curve(fn, domain, project, attrs = blue, segments = 160) {
  return plot(sampling(fn, domain, project, segments), attrs);
}
export function Area(fn, domain, project, attrs = shade, baseline = 0, segments = 100) {
  return areaUnder(sampling(fn, domain, project, segments), baseline, attrs);
}

// Trace both sides at the same abscissae. Separate intervals at discontinuities.
export function Between(f, h, domain, project, attrs = shade, segments = 160) {
  const {domain:[a,b]} = sampling(f,domain,project,segments);
  const upper=[],lower=[];
  for(let i=0;i<=segments;i++){
    const x=i===segments?b:a+(b-a)*(i/segments);
    for(const [fn,out] of [[f,upper],[h,lower]]){
      const y=fn(x);
      if(!Number.isFinite(y))throw new RangeError('Nonfinite function at x = '+x);
      out.push(position(project([x,y])).map(v=>+v.toFixed(3)));
    }
  }
  return polyline(upper.concat(lower.reverse()),true,{'fill-rule':'evenodd',...attrs});
}

export function Figure2D({ id = 'figure', title = '', description = '', formula = '' }, draw) {
  if (!/^[a-zA-Z_][\w.-]*$/.test(id)) throw new RangeError('Expected a valid figure id');
  const marker = 'arrow-' + id;
  return {
    viewBox: [0, 0, 520, 300], title, description,
    attrs: { stroke: 'currentColor', fill: 'none', 'stroke-width': 1.2,
      'stroke-linecap': 'round', 'stroke-linejoin': 'round' },
    children: [arrowMarker(marker), ...(formula ? [MathLabel(formula, 260, 32, 20)] : []), ...draw(marker)]
  };
}

// Build an equally spaced grid and return functions bound to the same projection.
export function Axes({ marker, x = [-3, 3], y = [-2, 2], step = 1, origin, units } = {}) {
  interval(x);
  interval(y);
  number('step', step, Number.MIN_VALUE, Number.MAX_VALUE);
  const [ux, uy] = position(units ?? [432 / (x[1]-x[0]), 210 / (y[1]-y[0])]);
  if (ux <= 0 || uy <= 0) throw new RangeError('Units must be positive');
  const p = plane(position(origin ?? [44 - x[0]*ux, 60 + y[1]*uy]), ux, uy);
  const nodes = [];
  function grid([lo, hi], draw) {
    const first = Math.ceil(lo / step), last = Math.floor(hi / step + 1e-10);
    if (![first, last].every(Number.isSafeInteger) || last - first > 500) {
      throw new RangeError('Too many grid lines. Increase step.');
    }
    for (let i = first; i <= last; i++) if (i) nodes.push(draw(i * step));
  }
  grid(x, t => line(...p([t, y[0]]), ...p([t, y[1]]), faint));
  grid(y, t => line(...p([x[0], t]), ...p([x[1], t]), faint));
  const x0 = Math.min(Math.max(0, x[0]), x[1]), y0 = Math.min(Math.max(0, y[0]), y[1]);
  const X = p([x[1], y0]), Y = p([x0, y[1]]);
  if (marker === undefined) {
    marker = 'arrow-axes';
    nodes.unshift(arrowMarker(marker));
  }
  nodes.push(Vector(p([x[0], y0]), X, marker, axis), Vector(p([x0, y[0]]), Y, marker, axis),
    MathLabel('x', X[0]+10, X[1]+12, 13), MathLabel('y', Y[0]-10, Y[1]+1, 13));
  return {
    nodes, p, marker,
    unproject(point) {
      const [x,y]=position(point),[ox,oy]=p([0,0]);
      return [(x-ox)/ux,(oy-y)/uy];
    },
    curve: (fn, domain = x, attrs, segments) => Curve(fn, domain, p, attrs, segments),
    area: (fn, domain = x, attrs, baseline, segments) => Area(fn, domain, p, attrs, baseline, segments),
    parametric(fn,domain,attrs=blue,segments=180,closed=false) {
      const {domain:[a,b]}=sampling(fn,domain,p,segments);
      return polyline(Array.from({length:segments+1},(_,i)=>{
        const t=i===segments?b:a+(b-a)*(i/segments);
        return p(position(fn(t))).map(v=>+v.toFixed(3));
      }),closed,attrs);
    },
    between: (f,h,domain=x,attrs,segments)=>Between(f,h,domain,p,attrs,segments),
    mark(at,tex='('+at.join(',')+')',{radius=3.6,attrs,dx,dy,fontSize=16}={}) {
      const [u,v]=p(position(at)),n=MathLabel(tex,u+(dx??14),v+(dy??-10),fontSize);
      if(dx===undefined&&dy===undefined)n[anchor]=[u,v];
      return [Point([u,v],radius,attrs),n];
    },
    point: (at, radius, attrs) => Point(p(at), radius, attrs),
    vector: (from, to, attrs) => Vector(p(from), p(to), marker, attrs),
    guide: (from, to, attrs = dash) => line(...p(from), ...p(to), attrs),
    label(tex, at, { dx = 16, dy = -5, fontSize = 16, attrs } = {}) {
      const [u, v] = p(at);
      return MathLabel(tex, u + dx, v + dy, fontSize, attrs);
    }
  };
}

// Example: Plot2D({formula:'f(x)=x^2'}, g => [g.area(x=>x*x,[0,1]), g.curve(x=>x*x)]).
export function Plot2D(options, draw) {
  return Figure2D(options, marker => {
    const g = Axes({ ...options, marker });
    const children = draw(g).flat(Infinity);
    placeLabels(children,g.nodes,options.formula);
    const clip = marker + '-plot';
    const [xmin, xmax] = options.x ?? [-3, 3], [ymin, ymax] = options.y ?? [-2, 2];
    const [x, y] = g.p([xmin, ymax]), [right, bottom] = g.p([xmax, ymin]);
    const viewport = el('clipPath', { id: clip }, [rect(x, y, right-x, bottom-y)]);
    return [...g.nodes, el('defs', {}, [viewport]),
      group(children.filter(n => n.kind !== 'math'), { 'clip-path': 'url(#' + clip + ')' }),
      ...children.filter(n => n.kind === 'math')];
  });
}

const rounded = (value, precision = 4) => +value.toFixed(precision);
const parabola = x => x*x;

// Label the moving tangent without painting over the curve, axes, or another label.
// Candidate positions stay near their feature and share the gallery's margins.
function tangentLabels(g, a, domain, tangent, pointText, lineText) {
  const samples = [], boxes = [];
  const sign = a < 0 ? -1 : 1;
  const onLine = u => domain[0] + u*(domain[1]-domain[0]);
  for (let i=0; i<=256; i++) {
    const t = i/256, x = 1.86*(2*t-1);
    samples.push(g.p([x,parabola(x)]), g.p([onLine(t),tangent(onLine(t))]),
      [238,62+210*t], [53+435*t,222]);
  }
  function place(s, width, candidates, size = 15, attrs = {}) {
    for (const [x,y] of candidates) {
      const l=x-width/2-4, r=x+width/2+4, top=y-size-2, bottom=y+7;
      if (l<12 || r>508 || top<50 || bottom>276) continue;
      if (boxes.some(b => b.l<r && b.r>l && b.top<bottom && b.bottom>top)) continue;
      if (samples.some(([u,v]) => u>l && u<r && v>top && v<bottom)) continue;
      boxes.push({l,r,top,bottom});
      return MathLabel(s,x,y,size,attrs);
    }
  }
  const [px, py] = g.p([a,parabola(a)]);
  function nearPoint(text, width) {
    const offsets = [3,-15,24,-30,39].flatMap(dy => [sign,-sign].map(side =>
      [px + side*(width/2+10), py+dy]));
    return place(text,width,[...offsets, [px,py-18], [px,py+29]]);
  }
  const point = nearPoint(pointText,8*pointText.length) ?? nearPoint('P',13);
  const curve = place('f(x)',32,[[94,100],[380,97],[90,143],[389,147],[68,82]],16,{color:blue.stroke});
  const candidates = [];
  for (const y of [94,136,178,74,247,115,155,266]) {
    for (const x of [421,112,335,160,404,98]) candidates.push([x,y]);
  }
  const width = Math.min(158,10.2*lineText.length+20);
  const equation = place(lineText,width,candidates,16,{color:orange.stroke})
    ?? place(lineText,width*14/16,candidates,14,{color:orange.stroke});
  if (!point || !equation || !curve) throw new Error('No free label position on the tangent plot');
  return [point,equation,curve];
}

export function Tangent({ a = 1, labels = 'original', stable = false } = {}) {
  number('a', a, -1.75, 1.75);
  const slope = 2*a, height = parabola(a), tangent = x => height + slope*(x-a);
  const short = rounded(a, 2) === a;
  const formula = short
    ? "f(x)=x^2,\\quad f'(" + rounded(a) + ')=' + rounded(slope)
    : "f(x)=x^2,\\quad f'(a)=2a,\\quad a\\approx " + rounded(a);
  let handle;
  const scene = Figure2D({
    id: 'tangent', title: 'Derivative and tangent', formula,
    description: "The tangent slope is computed from f'(" + a + "); the point lies exactly on both curves."
  }, marker => {
    const g = Axes({marker, origin: [238, 222], units: [66, 42], x: [-2.8, 3.8], y: [-1.2, 3.8]});
    const [px, py] = g.p([a, height]);
    // Keep the precise gallery crop for its original contact point.
    handle={parameter:'a',at:[px,py],fromPoint:p=>g.unproject(p)[0]};
    const originalCrop = a === 1 && !stable;
    const domain = originalCrop ? [0, 2.3] : [-2.63, 3.6];
    if (!originalCrop && slope) {
      const [start, end] = [(-1.05+height)/slope, (3.6+height)/slope].sort((a,b) => a-b);
      domain[0] = Math.max(domain[0], start);
      domain[1] = Math.min(domain[1], end);
    }
    const drawing = [...g.nodes, g.curve(parabola, [-1.86, 1.86]), g.curve(tangent, domain, orange), Point([px, py])];
    if (a === 1 && !stable && labels === 'original') return [...drawing, MathLabel('P(1,1)', px+30, py+2, 15),
      MathLabel('y=2x-1', 385, 95, 16), MathLabel('f(x)', 117, 100, 16)];
    const pointText = short ? 'P(' + rounded(a) + ',' + rounded(height) + ')' : 'P(a,a^2)';
    const lineText = !short ? 'y=2ax-a^2' : !a ? 'y=0' :
      'y=' + (slope === 1 ? '' : slope === -1 ? '-' : rounded(slope)) + 'x-' + rounded(height);
    return [...drawing, ...tangentLabels(g,a,domain,tangent,pointText,lineText)];
  });
  return stable ? {...scene,handles:[handle]} : scene;
}

export function RootsOfUnity({ n = 6 } = {}) {
  number('n', n, 3, 24, true);
  return Figure2D({
    id: 'roots-unity', title: 'Roots of unity',
    description: n === 6 ? 'The six sixth roots of unity form a regular hexagon in the complex plane.'
      : 'The ' + n + ' roots form a regular polygon on the complex unit circle.',
    formula: 'z_k=e^{2\\pi ik/' + n + '},\\qquad k=0,\\ldots,' + (n-1)
  }, marker => {
    const p = plane([260,170],91);
    const roots = Array.from({length:n}, (_, k) => [Math.cos(k*pi/(n/2)), Math.sin(k*pi/(n/2))]);
    const labels = roots.flatMap(([x,y], k) => {
      const [u,v] = p([1.17*x,1.17*y]);
      const vertical = n !== 6 && abs(x) < 1e-8, horizontal = n !== 6 && abs(y) < 1e-8;
      return [Point(p([x,y])), MathLabel('z_' + (k < 10 ? k : '{'+k+'}'),
        u + (vertical ? 10 : 0), v + (horizontal ? -6 : 4), n > 18 ? 12 : 14)];
    });
    return [Vector([137,170], [391,170], marker, axis), Vector([260,285], [260,54], marker, axis),
      circle(...p([0,0]),91,axis), polyline(roots.map(p),true,blue), ...labels];
  });
}

export function Fourier({ order = 5 } = {}) {
  number('order', order, 1, 31, true);
  if (!(order % 2)) throw new RangeError('Order must be odd');
  const subscript = order < 10 ? String(order) : '{' + order + '}';
  const formula = order === 5
    ? 'S_5(x)=\\frac4\\pi\\left(\\sin x+\\frac{\\sin3x}{3}+\\frac{\\sin5x}{5}\\right)'
    : 'S_' + subscript + '(x)=\\frac4\\pi\\sum_{j=0}^{' + (order-1)/2 + '}\\frac{\\sin((2j+1)x)}{2j+1}';
  return Figure2D({
    id: 'fourier', title: 'Fourier partial sum', formula,
    description: 'A truncated odd-harmonic Fourier series approximates a square wave.'
  }, marker => {
    const g = Axes({marker, origin:[260,165], units:[63,68], x:[-3.6,3.6], y:[-1.5,1.5]});
    function sum(x) {
      let total = 0;
      for (let k=1; k<=order; k+=2) total += Math.sin(k*x)/k;
      return 4/pi*total;
    }
    const square = [[-3.4,-pi],[-pi,0],[0,pi],[pi,3.4]].map(([a,b])=>{
      const y = Math.sign(Math.sin((a+b)/2));
      return g.guide([a,y], [b,y], {...orange,'stroke-dasharray':'6 4'});
    });
    return [...g.nodes, ...square, g.curve(sum, [-3.4,3.4], blue, Math.max(160, order*20)),
      MathLabel('S_'+subscript, order === 5 ? 443 : 479, order === 5 ? 96 : 76, 16, {color:blue.stroke})];
  });
}

const density = x => Math.exp(-x*x/2)/Math.sqrt(2*pi);
function probability(a, b) {
  // Composite Simpson's rule on the finite interval. Far finer than four decimals require.
  const dx = (b-a)/512;
  let s = density(a) + density(b);
  for (let k=1; k<512; k++) s += (k%2 ? 4 : 2) * density(a + k*dx);
  return s*dx/3;
}

export function NormalArea({ lo = -1, hi = 1, interactive = false } = {}) {
  number('lo', lo, -3.5, 3.5);
  number('hi', hi, -3.5, 3.5);
  interval([lo,hi]);
  const standard = lo === -1 && hi === 1;
  const exact = lo === rounded(lo,3) && hi === rounded(hi,3);
  const [a,b] = exact ? [String(lo),String(hi)] : ['a','b'];
  const origin=[260,250], ux=61, p=plane(origin,ux,440);
  // Keep adjacent bounds individually reachable, including in the thin tails.
  const lift=interactive?Math.max(0,34-(hi-lo)*ux):0;
  const scene=Figure2D({
    id: 'normal-area', title: 'Normal probability',
    description: 'The shaded area is the probability that a standard normal variable falls between ' +
      (standard ? '−1' : lo) + ' and ' + hi + '.',
    formula: 'P(' + a + '\\leq Z\\leq' + (exact ? b : ' '+b) + ')=\\int_{' + a + '}^{' + b + '}\\varphi(x)\\,dx'
  }, marker => {
    const close = (hi-lo)*ux < (exact ? 50 : 94);
    const limits = [lo,hi].flatMap((x,i) => [
      line(...p([x,0]), ...p([x,Math.max(density(x),i*lift/440)]), dash),
      MathLabel((i ? b : a) + (exact ? '' : '\\approx' + rounded(x)),
        exact ? p([x,0])[0] : Math.max(56,Math.min(464,p([x,0])[0])), close && i ? 289 : 271, 15)
    ]);
    const prob = probability(lo,hi);
    const result = prob < .00005 ? '<0.0001' : '\\approx'+prob.toFixed(4);
    return [Vector([30,250],[491,250],marker,axis), Vector([260,260],[260,53],marker,axis),
      Area(density,[lo,hi],p), Curve(density,[-3.55,3.55],p), ...limits,
      MathLabel(result, standard && !interactive ? 260 : 389, standard && !interactive ? 202 : 108, 18), MathLabel('z',500,267,15)];
  });
  if(interactive){
    const fromPoint=([x])=>(x-origin[0])/ux;
    // Stay strictly on the correct side of the other bound, even if that
    // bound was supplied as a continuous value between two slider stops.
    function limit(other,lower,{minimum,maximum,step}){
      const index=(other-minimum)/step;
      const i=lower?Math.ceil(index-1e-9)-1:Math.floor(index+1e-9)+1;
      const edge=+(minimum+i*step).toFixed(10);
      return lower?Math.max(minimum,edge):Math.min(maximum,edge);
    }
    scene.handles=[
      {parameter:'lo',at:p([lo,0]),fromPoint,constrain:(value,prop)=>Math.min(value,limit(hi,true,prop))},
      {parameter:'hi',at:p([hi,lift/440]),fromPoint,constrain:(value,prop)=>Math.max(value,limit(lo,false,prop))}
    ];
  }
  return scene;
}
