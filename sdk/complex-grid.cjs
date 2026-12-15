'use strict';

// A deliberately small expression language: no property access, calls to arbitrary
// functions, implicit multiplication, or dynamically generated JavaScript.
const FUNCTIONS = new Set(['exp', 'sin', 'cos', 'log', 'sqrt']);
const LIMIT = 256;

function parse(source) {
  if (typeof source !== 'string' || source.length === 0 || source.length > LIMIT) throw new Error('Invalid complex expression length');
  const tokens = source.match(/(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|[A-Za-z]+|\*\*|[^\s]/g) || [];
  if (tokens.length > LIMIT) throw new Error('Complex expression is too long');
  let pos = 0, depth = 0;
  function expression(min = 0) {
    if (++depth > 64) throw new Error('Complex expression is too deeply nested');
    let t = tokens[pos++], node;
    if (t === '+' || t === '-') node = ['unary', t, expression(25)];
    else if (t === '(') {
      node = expression();
      if (tokens[pos++] !== ')') throw new Error('Expected closing parenthesis');
    } else if (t && /^(?:\d|\.)/.test(t)) {
      const n = Number(t);
      if (!Number.isFinite(n)) throw new Error('Invalid number');
      node = ['number', n];
    } else if (t === 'z' || t === 'i' || t === 'pi' || t === 'e') node = ['symbol', t];
    else if (FUNCTIONS.has(t)) {
      if (tokens[pos++] !== '(') throw new Error('Expected function parenthesis');
      const arg = expression();
      if (tokens[pos++] !== ')') throw new Error('Expected closing parenthesis');
      node = ['call', t, arg];
    } else throw new Error('Unexpected token in complex expression');
    while (true) {
      const op = tokens[pos];
      const precedence = op === '+' || op === '-' ? 10 : op === '*' || op === '/' ? 20 : op === '^' || op === '**' ? 30 : -1;
      if (precedence < min) break;
      pos++;
      node = ['binary', op, node, expression(precedence + (precedence === 30 ? 0 : 1))];
    }
    depth--;
    return node;
  }
  const result = expression();
  if (pos !== tokens.length) throw new Error('Unexpected token in complex expression');
  return result;
}

const mul = (a, b) => [a[0]*b[0]-a[1]*b[1], a[0]*b[1]+a[1]*b[0]];
function evaluate(node, z, cuts) {
  const type = node[0];
  if (type === 'number') return [node[1], 0];
  if (type === 'symbol') return node[1] === 'z' ? z : node[1] === 'i' ? [0, 1] : [node[1] === 'pi' ? Math.PI : Math.E, 0];
  if (type === 'unary') {
    const a = evaluate(node[2], z, cuts);
    return node[1] === '-' ? [-a[0], -a[1]] : a;
  }
  if (type === 'call') {
    const a = evaluate(node[2], z, cuts), x = a[0], y = a[1];
    switch (node[1]) {
      case 'exp': { const m = Math.exp(x); return [m*Math.cos(y), m*Math.sin(y)]; }
      case 'sin': return [Math.sin(x)*Math.cosh(y), Math.cos(x)*Math.sinh(y)];
      case 'cos': return [Math.cos(x)*Math.cosh(y), -Math.sin(x)*Math.sinh(y)];
      case 'log': case 'sqrt': {
        cuts.push(a);
        const angle = Math.atan2(y, x), r = Math.hypot(x, y);
        if (node[1] === 'log') return [Math.log(r), angle];
        const m = Math.sqrt(r); return [m*Math.cos(angle/2), m*Math.sin(angle/2)];
      }
    }
  }
  const a = evaluate(node[2], z, cuts), b = evaluate(node[3], z, cuts);
  switch (node[1]) {
    case '+': return [a[0]+b[0], a[1]+b[1]];
    case '-': return [a[0]-b[0], a[1]-b[1]];
    case '*': return mul(a, b);
    case '/': { const d = b[0]*b[0]+b[1]*b[1]; return [(a[0]*b[0]+a[1]*b[1])/d, (a[1]*b[0]-a[0]*b[1])/d]; }
    default: {
      // Integer powers are single-valued, including on the negative real axis.
      if (b[1] === 0 && Number.isInteger(b[0]) && Math.abs(b[0]) <= 1024) {
        let n = Math.abs(b[0]), base = a, out = [1, 0];
        while (n) { if (n % 2) out = mul(out, base); base = mul(base, base); n = Math.floor(n/2); }
        if (b[0] < 0) { const d = out[0]*out[0]+out[1]*out[1]; out = [out[0]/d, -out[1]/d]; }
        return out;
      }
      cuts.push(a);
      const r = Math.hypot(...a), angle = Math.atan2(a[1], a[0]);
      const real = b[0]*Math.log(r)-b[1]*angle, imag = b[1]*Math.log(r)+b[0]*angle, m = Math.exp(real);
      return [m*Math.cos(imag), m*Math.sin(imag)];
    }
  }
}

function grid(expression, radius = 2, count = 9) {
  if (!Number.isFinite(radius) || radius <= 0 || radius > 1e6) throw new RangeError('radius must be positive and at most 1000000');
  if (!Number.isInteger(count) || count < 2 || count > 40) throw new RangeError('count must be an integer from 2 to 40');
  const tree = parse(expression), lines = [], samples = 256;
  function sample(x, y) {
    const cuts = [], value = evaluate(tree, [x, y], cuts);
    return { value, cuts, valid: value.every(Number.isFinite) && Math.hypot(...value) <= 1e6 };
  }
  function crosses(a, b) {
    return a.cuts.some((p, i) => {
      const q = b.cuts[i];
      if (!q || !p.every(Number.isFinite) || !q.every(Number.isFinite)) return true;
      // Crossing the negative real ray changes the principal argument by 2π.
      return Math.abs(Math.atan2(p[1], p[0]) - Math.atan2(q[1], q[0])) > Math.PI;
    });
  }
  for (let axis = 0; axis < 2; axis++) for (let line = 0; line < count; line++) {
    const fixed = -radius + 2*radius*line/(count-1);
    let run = [], prev = null;
    const flush = () => { if (run.length > 1) lines.push(run); run = []; };
    for (let j = 0; j <= samples; j++) {
      const variable = -radius + 2*radius*j/samples;
      const current = axis === 0 ? sample(variable, fixed) : sample(fixed, variable);
      if (!current.valid) { flush(); prev = null; continue; }
      if (prev) {
        const midVariable = variable - radius/samples;
        const mid = axis === 0 ? sample(midVariable, fixed) : sample(fixed, midVariable);
        const distance = Math.hypot(current.value[0]-prev.value[0], current.value[1]-prev.value[1]);
        const deviation = Math.hypot(mid.value[0]-(current.value[0]+prev.value[0])/2, mid.value[1]-(current.value[1]+prev.value[1])/2);
        const scale = 1 + Math.min(Math.hypot(...prev.value), Math.hypot(...current.value));
        if (!mid.valid || crosses(prev, mid) || crosses(mid, current) || distance > 4*scale || deviation > 2*scale) flush();
      }
      run.push([current.value[0], current.value[1], 0]);
      prev = current;
    }
    flush();
  }
  return lines;
}

// Mesh cells use a fixed upper bound so untrusted input cannot create huge output.
function mesh(expression, radius, n, surface, component) {
  if (!Number.isFinite(radius) || radius <= 0 || radius > 1e6) throw new RangeError('radius must be positive and at most 1000000');
  if (!Number.isInteger(n) || n < 2 || n > 100) throw new RangeError('n must be an integer from 2 to 100');
  const tree = parse(expression), faces = [], colors = [], points = [];
  const twoSheets = surface && tree[0] === 'call' && tree[1] === 'sqrt' && tree[2][0] === 'symbol' && tree[2][1] === 'z';
  function sample(x, y) {
    const cuts = [], value = evaluate(tree, [x, y], cuts);
    return { x, y, value, cuts, valid: value.every(Number.isFinite) && Math.hypot(...value) <= 1e6 };
  }
  function crosses(a, b) {
    return a.cuts.some((p, i) => {
      const q = b.cuts[i];
      return !q || !p.every(Number.isFinite) || !q.every(Number.isFinite) ||
        Math.abs(Math.atan2(p[1], p[0]) - Math.atan2(q[1], q[0])) > Math.PI;
    });
  }
  function color(value) {
    const hue = (Math.atan2(value[1], value[0]) / (2 * Math.PI) + 1) % 1;
    const light = 0.35 + 0.45 * (1 - 1 / (1 + Math.log1p(Math.hypot(...value))));
    const f = k => {
      const a = (k + hue * 12) % 12;
      return Math.round(255 * (light - Math.min(light, 1-light) * Math.max(-1, Math.min(a-3, 9-a, 1)))).toString(16).padStart(2, '0');
    };
    return '#' + f(0) + f(8) + f(4);
  }
  for (let y = 0; y <= n; y++) {
    const row = [];
    for (let x = 0; x <= n; x++) row.push(sample(-radius + 2*radius*x/n, -radius + 2*radius*y/n));
    points.push(row);
  }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const a = points[y][x], b = points[y][x+1], c = points[y+1][x+1], d = points[y+1][x];
    for (const triangle of [[a,b,c], [a,c,d]]) {
      const center = sample((triangle[0].x+triangle[1].x+triangle[2].x)/3, (triangle[0].y+triangle[1].y+triangle[2].y)/3);
      if (!center.valid || triangle.some(p => !p.valid || crosses(p, center)) || triangle.some((p, i) => crosses(p, triangle[(i+1)%3]))) continue;
      const makeFace = sign => triangle.map(p => [p.x, p.y, surface ? sign * p.value[component === 'real' ? 0 : 1] : 0]);
      faces.push(makeFace(1));
      if (surface && twoSheets) faces.push(makeFace(-1));
      if (!surface) colors.push(color(center.value));
    }
  }
  return surface ? faces : { faces, colors };
}

function domain(expression, radius = 2, n = 40) {
  return mesh(expression, radius, n, false);
}

function sheets(expression, radius = 2, n = 40, component = 'imaginary') {
  if (component !== 'real' && component !== 'imaginary') throw new Error('component must be real or imaginary');
  return mesh(expression, radius, n, true, component);
}

module.exports = { grid, domain, sheets, parse, evaluate };
