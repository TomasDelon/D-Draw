module.exports = function level(source, api) {
  const { ink, muted, blue, gold, teal, purple, bg, line, arrow, path, dot, circle, label, expr, args } = api;
  const match = /^(region|implicit|level3)\(([\s\S]*)\)$/.exec(source.trim());
  if (!match) throw Error('Expected region, implicit or level3');
  const [, family, body] = match;
  const parts = args(body);
  const number = (value) => {
    if (!value || !Number.isFinite(Number(value))) throw Error('Expected a finite number');
    return Number(value);
  };
  const positive = (value) => {
    const n = number(value);
    if (n <= 0 || !Number.isFinite(2 * n) || !Number.isFinite(126 / n)) throw Error('Expected a positive finite bound or radius within drawing range');
    return n;
  };
  const clamp = (x, min, max) => Math.max(min, Math.min(max, x));
  const pct = (t) => t === 0 || t === 1 ? 0 : (1 - Math.cos(2 * Math.PI * t)) / 2;
  const fmt = (n) => Math.abs(n) < 0.00005 ? '0' : String(Number(n.toFixed(4)));
  const points = (count, f) => Array.from({ length: count }, (_, i) => f(i));
  const faded = (value, primitive) => primitive.replace('/>', ` opacity="${value}"/>`);
  const opacity = (value, markup) => `<g opacity="${value}">${markup}</g>`;
  const handle = (x, y) => circle(x, y, 7, gold, 1.8, bg) + dot(x, y, gold, 2.5);
  const axis = (cx, cy, span, vertical = span) => opacity(.65,
    arrow(cx - span, cy, cx + span, cy, muted, 1) + arrow(cx, cy + vertical, cx, cy - vertical, muted, 1));
  const round = (x) => Math.round(x * 10) / 10;
  const plot = (cx, cy, scale) => ([x, y]) => [round(cx + scale * x), round(cy - scale * y)];
  const arc = (cx, cy, r, a, b) => points(65, (i) => {
    const angle = a + (b - a) * i / 64;
    return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)];
  });

  if (family === 'region' && parts[0] === 'lens') {
    // BEGIN overlays
    const crossings = parts.at(-1) === 'intersections';
    if (crossings) parts.pop();
    // END overlays
    if (parts.length < 3 || parts.length > 4) throw Error('Use region(lens,radius,separation[,target])');
    const r = positive(parts[1]);
    const d0 = number(parts[2]);
    const d1 = parts[3] === undefined ? d0 : number(parts[3]);
    if (Math.min(d0, d1) < 0) throw Error('Disk separation must be nonnegative');
    const limit = Math.max(3 * r, d0, d1);
    const scale = Math.min(125 / r, 275 / (r + limit / 2));
    return {
      frame(t, state = {}) {
        const d = state.d ?? d0 + (d1 - d0) * pct(t);
        const ratio = Math.min(1, d / (2 * r));
        const angle = Math.acos(ratio);
        const area = 2 * r * r * (angle - ratio * Math.sqrt(1 - ratio * ratio));
        const contact = d > 2 * r ? 'disjoint' : d === 2 * r ? 'tangent' : 'overlap';
        const project = plot(360, 170, scale);
        const offset = d * scale / 2;
        const lens = arc(-d / 2, 0, r, -angle, angle)
          .concat(arc(d / 2, 0, r, Math.PI - angle, Math.PI + angle));
        const fill = contact === 'overlap' ? opacity(.3, path(lens.map(project), teal, 0, teal)) : '';
        const svg = fill
          + circle(360 - offset, 170, r * scale, blue) + circle(360 + offset, 170, r * scale, purple)
          + (contact === 'tangent' ? dot(360, 170, teal, 4) : '')
          + handle(360 + offset, 170)
          + label(360, 326, `Separation ${fmt(d)}   ·   Overlap area ${fmt(area)}`, ink);
        // BEGIN overlays
        if (crossings) {
          const y = r * Math.sqrt(1 - ratio * ratio);
          const intersections = d === 0 || contact === 'disjoint' ? [] : y === 0 ? [[0, 0]] : [[0, y], [0, -y]];
          const markers = y === 0 ? '' : intersections.map(p => dot(...project(p), teal, 4)).join('');
          return { svg: svg + markers, observations: { separation: d, area, contact, intersections } };
        }
        // END overlays
        return { svg, observations: { separation: d, area, contact } };
      },
      drag(x, y, state) {
        return { ...state, d: clamp(2 * (x - 360) / scale, 0, limit) };
      }
    };
  }

  if (family === 'region' && parts[0] === 'annulus') {
    if (parts.length < 3 || parts.length > 4) throw Error('Use region(annulus,outer,inner[,target])');
    const outer = positive(parts[1]);
    const inner = number(parts[2]);
    const target = parts[3] === undefined ? inner : number(parts[3]);
    if (Math.min(inner, target) < 0 || Math.max(inner, target) > outer) throw Error('Inner radius must be within the outer radius');
    const scale = 126 / outer;
    const ring = (radius) => radius
      ? `M${360 + radius} 170a${radius} ${radius} 0 1 0 ${-2 * radius} 0a${radius} ${radius} 0 1 0 ${2 * radius} 0Z`
      : '';
    return {
      frame(t, state = {}) {
        const r = state.r ?? inner + (target - inner) * pct(t);
        const area = Math.PI * (outer * outer - r * r);
        const cut = r * scale;
        const svg = ''
          + `<path d="${ring(126)}${ring(round(cut))}" fill="${teal}" fill-opacity=".29" fill-rule="evenodd"/>`
          + circle(360, 170, 126, teal, 2)
          + (r ? circle(360, 170, cut, teal, 2) : '')
          + handle(360 + cut, 170)
          + label(360, 326, `Inner radius ${fmt(r)}   ·   Region area ${fmt(area)}`, ink);
        return { svg, observations: { outerRadius: outer, innerRadius: r, area, holes: r > 0 && r < outer ? 1 : 0 } };
      },
      drag(x, y, state) {
        return { ...state, r: clamp((x - 360) / scale, 0, outer) };
      }
    };
  }

  if (family === 'region' && parts[0] === 'between') {
    const hide = parts[parts.length - 1] === 'hide';
    if (hide) parts.pop();
    if (parts.length < 8 || parts.length > 9) {
      throw Error('Use region(between,f,g,a,b,xmin,xmax,ymax[,target[,hide]])');
    }
    const watches = [];
    const f = expr(parts[1], ['x'], watches);
    const g = expr(parts[2], ['x'], watches);
    const [a0, b0, min, max] = parts.slice(3, 7).map(number);
    const bound = positive(parts[7]);
    const target = parts[8] === undefined ? b0 : number(parts[8]);
    if (!(min <= a0 && a0 <= b0 && b0 <= max && a0 <= target && target <= max && min < max)) {
      throw Error('Integral limits and target must be ordered within the x bounds');
    }
    const middle = (min + max) / 2;
    const scale = Math.min(558 / (max - min), 125 / bound);
    const project = ([x, y]) => [round(360 + (x - middle) * scale), round(166 - scale * y)];
    let base = opacity(.45, arrow(71, 166, 649, 166, muted, 1));
    if (min <= 0 && max >= 0) {
      const [x] = project([0, 0]);
      base += opacity(.45, arrow(x, 301, x, 31, muted, 1));
    }

    const read = (x) => [x, f(x), g(x)];
    const difference = ([, y, z]) => y - z;
    const known = (p) => p.slice(1).every(Number.isFinite) && Number.isFinite(difference(p));
    const runs = (lo, hi) => {
      const runs = [];
      let current = [];
      let gaps = 0;
      let inGap = false;
      let previous, previousX;
      for (const p of points(513, (i) => read(lo + (hi - lo) * i / 512))) {
        const signature = watches.map((watch) => watch(p[0]));
        const finite = known(p) && signature.every((v) => Number.isFinite(v) && v !== 0);
        const cut = previous && watches.some((watch) => api.zeroBetween(watch, previousX, p[0]) !== null);
        if (finite && cut && current.length) {
          runs.push(current);
          current = [];
          gaps++;
        }
        previous = finite ? signature : undefined;
        previousX = p[0];
        if (finite) {
          current.push(p);
          inGap = false;
        } else {
          if (current.length) runs.push(current);
          current = [];
          if (!inGap) gaps++;
          inGap = true;
        }
      }
      if (current.length) runs.push(current);
      return { runs, gaps };
    };

    const clip = (markup) => `<svg x="81" y="41" width="558" height="250" viewBox="81 41 558 250" overflow="hidden">${markup}</svg>`;
    const boundedProject = ([x, y]) => project([x, clamp(y, -100 * bound, 100 * bound)]);
    // Keep visual error below a fraction of a pixel while integrating all samples.
    function simplify(points) {
      if (points.length < 3) return points;
      const last = points.length - 1;
      const keep = new Set([0, last]);
      const pending = [[0, last]];
      while (pending.length) {
        const [start, end] = pending.pop();
        const [x, y] = points[start];
        const dx = points[end][0] - x;
        const dy = points[end][1] - y;
        const length = dx * dx + dy * dy;
        let worst = .09;
        let split = -1;
        for (let i = start + 1; i < end; i++) {
          const [px, py] = points[i];
          const t = length ? clamp(((px - x) * dx + (py - y) * dy) / length, 0, 1) : 0;
          const error = (px - x - t * dx)**2 + (py - y - t * dy)**2;
          if (error > worst) {
            worst = error;
            split = i;
          }
        }
        if (split !== -1) {
          keep.add(split);
          pending.push([start, split], [split, end]);
        }
      }
      return points.filter((_, i) => keep.has(i));
    }
    const boundary = runs(min, max).runs.map((run) =>
      path(simplify(run.map(([x, y]) => boundedProject([x, y]))), blue, 1.9)
      + path(simplify(run.map(([x, , y]) => boundedProject([x, y]))), purple, 1.9)).join('');
    const limits = (t, state) => [state.a ?? a0, state.b ?? b0 + (target - b0) * pct(t)];
    return {
      frame(t, state = {}) {
        const [a, b] = limits(t, state);
        const sampled = runs(a, b);
        let signedArea = 0;
        let area = 0;
        let fill = '';
        function addPatch(run, sign) {
          if (run.length < 2) return;
          const outline = simplify(run.map(([x, y]) => boundedProject([x, y])))
            .concat(simplify(run.slice().reverse().map(([x, , y]) => boundedProject([x, y]))));
          const color = sign >= 0 ? teal : gold;
          fill += opacity(.28, path(outline, color, 0, color));
        }
        for (const run of sampled.runs) {
          let sign = Math.sign(difference(run[0]));
          let patch = [run[0]];
          for (let i = 1; i < run.length; i++) {
            const left = run[i - 1];
            const right = run[i];
            const dl = difference(left);
            const dr = difference(right);
            const width = right[0] - left[0];
            signedArea += width * (dl + dr) / 2;
            if (dl * dr < 0) {
              const fraction = Math.abs(dl) / (Math.abs(dl) + Math.abs(dr));
              const x = left[0] + fraction * width;
              const y = left[1] + fraction * (right[1] - left[1]);
              const crossing = [x, y, y];
              patch.push(crossing);
              addPatch(patch, sign);
              patch = [crossing];
              sign = Math.sign(dr);
              area += width * (fraction * Math.abs(dl) + (1 - fraction) * Math.abs(dr)) / 2;
            } else {
              if (dr && sign && Math.sign(dr) !== sign) {
                addPatch(patch, sign);
                patch = [left];
              }
              if (dr) sign = Math.sign(dr);
              area += width * (Math.abs(dl) + Math.abs(dr)) / 2;
            }
            patch.push(right);
          }
          addPatch(patch, sign);
        }
        const [left] = project([a, 0]);
        const [right] = project([b, 0]);
        let text = hide ? '' : label(360, 332,
          `Signed integral ${fmt(signedArea)}   ·   Unsigned area ${fmt(area)}${sampled.gaps ? '   ·   Sampled gaps' : ''}`, ink);
        // BEGIN local symbols
        if (api.annotations === "symbols") {
          text += label(left, 316, 'a', gold) + label(right, 316, 'b', gold);
          for (const [fn, name, color] of [[f,'f',blue],[g,'g',purple]]) {
            for (let j=0;j<=32;j++) {
              const x=max-(max-min)*j/32, y=fn(x);
              if (!Number.isFinite(y) || Math.abs(y)>.88*bound) continue;
              const [px,py]=project([x,y]);
              text += label(px+16,py-10,name,color);
              break;
            }
          }
        }
        // END local symbols
        const svg = base + clip(fill) + clip(boundary)
          + line(left, 42, left, 291, gold, 1, '3 6') + line(right, 42, right, 291, gold, 1, '3 6')
          + handle(left, 293) + handle(right, 293) + text;
        return { svg, observations: { a, b, signedArea, area, intervals: sampled.runs.length, undefinedIntervals: sampled.gaps } };
      },
      drag(x, y, state, t, start) {
        const [a, b] = limits(start?.t ?? t, start?.state ?? state);
        const value = middle + (x - 360) / scale;
        const startValue = middle + ((start?.x ?? x) - 360) / scale;
        return Math.abs(a - startValue) < Math.abs(b - startValue)
          ? { ...state, a: clamp(value, min, b), b }
          : { ...state, a, b: clamp(value, a, max) };
      }
    };
  }

  // Adjacent cells share edge vertices. Degree-one and junction vertices
  // terminate paths so the renderer never invents a closure.
  function contour(evaluate, radius, grid) {
    const step = 2 * radius / grid;
    const coordinates = points(grid + 1, (i) => -radius + i * step);
    const values = coordinates.map((y) => coordinates.map((x) => evaluate(x, y)));
    const vertices = new Map();
    const marked = [], isolatedPoints = [];
    // An entire oval can sit between four corners of the same sign. Probe a
    // local quadratic extremum when curvature is large relative to the level.
    function extremum(p, c, z) {
      const mean=(c[0]+c[1]+c[2]+c[3])/4;
      if(Math.abs(z)>2*Math.abs(mean-z))return;
      const [x,y]=p,h=step/2;
      const l=evaluate(x-h,y),r=evaluate(x+h,y),d=evaluate(x,y-h),u=evaluate(x,y+h);
      const xx=l+r-2*z,yy=d+u-2*z,xy=(c[0]-c[1]+c[2]-c[3])/4;
      const det=xx*yy-xy*xy;
      if(!(det>0))return;
      const dx=((u-d)*xy-(r-l)*yy)/(2*det);
      const dy=((r-l)*xy-(u-d)*xx)/(2*det);
      if(Math.max(Math.abs(dx),Math.abs(dy))>1)return;
      const q=[x+h*dx,y+h*dy],v=evaluate(...q);
      if(v===0 && c.every(a=>a*xx>0)){
        const around=[[1,0],[0,1],[-1,0],[0,-1]].map(([i,j])=>evaluate(q[0]+i*h/4,q[1]+j*h/4));
        if(around.every(a=>a*xx>0)){isolatedPoints.push(q);return true}
      }
      if(!Number.isFinite(v)||v*c[0]<=0){marked.push(q);return true}
    }
    let residual = 0;
    function vertex(key, p, value) {
      if (!vertices.has(key)) {
        vertices.set(key, { p, neighbors: new Set() });
        residual = Math.max(residual, Math.abs(value));
      }
      return vertices.get(key);
    }
    function edge(x, y, X, Y) {
      let a = [coordinates[x], coordinates[y]];
      let b = [coordinates[X], coordinates[Y]];
      let fa = values[y][x];
      let fb = values[Y][X];
      if ((fa < 0) === (fb < 0)) return null;
      if (fa === 0) return vertex(`v${x},${y}`, a, 0);
      if (fb === 0) return vertex(`v${X},${Y}`, b, 0);
      const key = x === X ? `y${x},${Math.min(y, Y)}` : `x${Math.min(x, X)},${y}`;
      if (vertices.has(key)) return vertices.get(key);
      for (let i = 0; i < 22; i++) {
        const p = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        const f = evaluate(...p);
        if (!Number.isFinite(f)) return false;
        if (f === 0) return vertex(key, p, f);
        if ((f < 0) === (fa < 0)) {
          a = p;
          fa = f;
        } else {
          b = p;
          fb = f;
        }
      }
      const fraction = Math.abs(fa) / (Math.abs(fa) + Math.abs(fb));
      const p = a.map((n, i) => n + (b[i] - n) * fraction);
      const f = evaluate(...p);
      return Number.isFinite(f) && vertex(key, p, f);
    }
    function join(a, b) {
      if (a === b) return;
      a.neighbors.add(b);
      b.neighbors.add(a);
    }
    for (let y = 0; y < grid; y++) {
      for (let x = 0; x < grid; x++) {
        const corner = [values[y][x], values[y][x + 1], values[y + 1][x + 1], values[y + 1][x]];
        const p = [coordinates[x] + step / 2, coordinates[y] + step / 2];
        const center = evaluate(...p);
        if (!corner.every(Number.isFinite) || !Number.isFinite(center)) {
          marked.push(p);
          continue;
        }
        const edges = [edge(x, y, x + 1, y), edge(x + 1, y, x + 1, y + 1),
          edge(x + 1, y + 1, x, y + 1), edge(x, y + 1, x, y)];
        const active = edges.filter(Boolean);
        if (edges.includes(false)) {
          marked.push(p);
        } else if (active.length === 2) {
          join(...active);
        } else if (active.length === 4) {
          // The bilinear corner interpolant locates the candidate saddle.
          // Evaluate the actual equation there before connecting branches.
          const scale = Math.max(...corner.map(Math.abs));
          const [a, b, c, d] = corner.map((value) => value / scale);
          const mixed = a - b + c - d;
          const saddle = [coordinates[x] + step * (a - d) / mixed,
            coordinates[y] + step * (a - b) / mixed];
          const value = evaluate(...saddle);
          if (!Number.isFinite(value)) {
            marked.push(p);
          } else if (Math.abs(value) <= 1e-12 * scale) {
            marked.push(saddle);
            const middle = vertex(`c${x},${y}`, saddle, value);
            active.forEach((v) => join(v, middle));
          } else {
            const start = (value < 0) === (corner[0] < 0) ? 0 : 1;
            join(edges[start], edges[start + 1]);
            join(edges[(start + 2) % 4], edges[(start + 3) % 4]);
          }
        } else if (!active.length && extremum(p,corner,center)) {
          continue;
        } else if ((center === 0 || (center < 0) !== (corner[0] < 0))
            && !corner.every((v) => v === 0)) {
          marked.push(p);
        } else if (corner.every((v) => v === 0)) {
          marked.push(p);
        }
      }
    }

    const remaining = new Map([...vertices.values()].map((v) => [v, new Set(v.neighbors)]));
    const branches = [];
    function follow(start, next) {
      const samples = [start.p];
      let prev = start;
      while (next) {
        remaining.get(prev).delete(next);
        remaining.get(next).delete(prev);
        samples.push(next.p);
        if (next === start || next.neighbors.size !== 2) break;
        prev = next;
        next = remaining.get(next).values().next().value;
      }
      branches.push({ samples, closed: next === start && start.neighbors.size === 2 });
    }
    for (const [v, rest] of remaining) {
      if (v.neighbors.size !== 2) for (const next of rest) follow(v, next);
    }
    for (const [v, rest] of remaining) {
      for (const next of rest) follow(v, next);
    }
    return { branches, marked, isolatedPoints, residual, grid, step };
  }

  function summarize(drawing) {
    const { branches, marked, residual, grid } = drawing;
    const closedComponents = branches.filter(({ closed }) => closed).length;
    const all = branches.flatMap(({ samples }) => samples);
    const stride = Math.max(1, Math.ceil(all.length / 80));
    return {
      isolatedPoints: drawing.isolatedPoints,
      closedComponents,
      openComponents: branches.length - closedComponents,
      samples: all.filter((_, i) => i % stride === 0),
      residual,
      unresolvedCells: marked.length,
      grid
    };
  }
  function refine(evaluate, radius) {
    const coarse = contour(evaluate, radius, 31);
    const drawing = contour(evaluate, radius, 63);
    const old = summarize(coarse);
    const current = summarize(drawing);
    const topologyChanged = old.isolatedPoints.length !== current.isolatedPoints.length || old.closedComponents !== current.closedComponents || old.openComponents !== current.openComponents;
    // Compare the coarse and fine polygonal traces in both directions.
    function directed(a, b) {
      if (!a.length) return 0;
      if (!b.length) return null;
      const count = (branches) => branches.reduce((total, { samples }) => total + samples.length, 0);
      if (count(a) * count(b) > 500000) return null;
      let worst = 0;
      for (const p of a.flatMap(({ samples }) => samples)) {
        let best = Infinity;
        for (const { samples } of b) {
          for (let i = 1; i < samples.length; i++) {
            const [x, y] = samples[i - 1];
            const dx = samples[i][0] - x;
            const dy = samples[i][1] - y;
            const length = dx * dx + dy * dy;
            const t = length ? clamp(((p[0] - x) * dx + (p[1] - y) * dy) / length, 0, 1) : 0;
            best = Math.min(best, (p[0] - x - t * dx)**2 + (p[1] - y - t * dy)**2);
          }
        }
        worst = Math.max(worst, best);
      }
      return Math.sqrt(worst);
    }
    const forward = directed(coarse.branches, drawing.branches);
    const backward = directed(drawing.branches, coarse.branches);
    const refinementDrift = forward === null || backward === null ? null : Math.max(forward, backward);
    const budgetExhausted = topologyChanged || refinementDrift === null || refinementDrift > drawing.step / 2;
    return {
      drawing,
      observations: { ...current, refinementDrift, topologyChanged, budgetExhausted,
        topologyUncertain: budgetExhausted || Boolean(current.unresolvedCells) || current.residual > 1e-6 }
    };
  }
  const paths = (drawing, project, color, width) => drawing.branches.map(({ samples }) =>
    path(samples.map(project), color, width)).join('') + drawing.isolatedPoints.map(p=>dot(...project(p),color,3.8)).join('');
  const marks = (drawing, project) => opacity(.75, drawing.marked.slice(0, 100).map((p) =>
    dot(...project(p), gold, 1.8)).join(''));

  if (family === 'implicit') {
    // BEGIN overlays
    const pins = [];
    while (parts.at(-1)?.startsWith('pin(')) {
      const match = /^pin\(([^,]+),([^,]+),([A-Za-z][₀-₉0-9]?)\)$/.exec(parts.pop());
      if (!match || pins.length >= 8) throw TypeError('Use up to eight pin(x,y,label) annotations');
      pins.unshift([number(match[1]), number(match[2]), match[3]]);
    }
    // END overlays
    if (parts.length < 3 || parts.length > 4) throw Error('Use implicit(f,level,bound[,target])');
    const f = expr(parts[0], ['x', 'y']);
    const initial = number(parts[1]);
    const radius = positive(parts[2]);
    const target = parts[3] === undefined ? initial : number(parts[3]);
    const project = plot(360, 165, 124 / radius);


    return {
      frame(t, state = {}) {
        const k = state.k ?? initial + (target - initial) * pct(t);
        const { drawing, observations } = refine((x, y) => f(x, y) - k, radius);
        const counts = `${observations.closedComponents} closed   ·   ${observations.openComponents} open`;
        const cellStatus = observations.topologyUncertain
          ? `Topology uncertain   ·   ${observations.unresolvedCells} unresolved cells` : 'Topology stable between samples';
        const svg = axis(360, 165, 142)
          + paths(drawing, project, teal, 2.3) + marks(drawing, project)
          + label(146, 132, counts, ink) + label(570, 132, `Level ${fmt(k)}`, ink)
          + label(360, 318, cellStatus, observations.topologyUncertain ? gold : muted);
        // BEGIN overlays
        if (pins.length) {
          const symbols = pins.map(([x, y, text]) => {
            if (Math.max(Math.abs(x), Math.abs(y)) > radius) throw RangeError('Pin outside contour domain');
            const [u, v] = project([x, y]);
            return dot(u, v, gold, 3) + label(u, v - 14, text, ink);
          }).join('');
          return { svg: svg + symbols, observations: { level: k, ...observations, pins } };
        }
        // END overlays
        return { svg, observations: { level: k, ...observations } };
      },
      drag(x, y, state) {
        const value = f(radius * clamp((x - 360) / 124, -1, 1), radius * clamp((165 - y) / 124, -1, 1));
        return Number.isFinite(value) ? { ...state, k: value } : state;
      }
    };
  }
  if (family === 'level3') {
    if (parts.length < 4 || parts.length > 5) throw Error('Use level3(f,level,bound,height[,target])');
    const f = expr(parts[0], ['x', 'y', 'z']);
    const k = number(parts[1]);
    const radius = positive(parts[2]);
    const initial = number(parts[3]);
    const target = parts[4] === undefined ? initial : number(parts[4]);
    if (Math.max(Math.abs(initial), Math.abs(target)) > radius) throw Error('Section height outside the bounding cube');
    const fixed = points(11, (i) => radius * (-.94 + 1.88 * i / 10));
    const sliceFamilies = [
      { sections: fixed, test: (a, b, d) => f(a, b, d) - k, lift: (a, b, d) => [a, b, d] },
      { sections: fixed.filter((_, i) => i % 2 === 1), test: (a, b, d) => f(a, d, b) - k, lift: (a, b, d) => [a, d, b] },
      { sections: fixed.filter((_, i) => i % 2 === 1), test: (a, b, d) => f(d, a, b) - k, lift: (a, b, d) => [d, a, b] }
    ];
    let meshUnresolvedCells = 0;
    const mesh = sliceFamilies.flatMap(({ sections, test, lift }) => sections.flatMap((d) => {
      const drawing = contour((a, b) => test(a, b, d), radius, 23);
      meshUnresolvedCells += drawing.marked.length;
      return drawing.branches.map(({ samples }) => samples.map(([a, b]) => lift(a, b, d)));
    }));
    const cache = new Map();
    function section(height) {
      if (!cache.has(height)) {
        if (cache.size >= 12) cache.delete(cache.keys().next().value);
        cache.set(height, refine((x, y) => f(x, y, height) - k, radius));
      }
      return cache.get(height);
    }
    const verified = ({ observations }) => !observations.topologyUncertain && observations.residual <= 1e-6;
    const baseline = section(initial);
    const requested = (t, state) => state.height ?? initial + (target - initial) * pct(t);
    const flat = plot(545, 166, 112 / radius);
    const planeOutline = (h) => [[-radius, -radius, h], [radius, -radius, h], [radius, radius, h],
      [-radius, radius, h], [-radius, -radius, h]];
    const cartesian = axis(545, 166, 129);

    let surfaceKey;
    let surfaceSvg;
    function projection(state) {
      const yaw = state.yaw ?? -.66;
      const tilt = state.tilt ?? .58;
      const cy = Math.cos(yaw);
      const sy = Math.sin(yaw);
      const ct = Math.cos(tilt);
      const st = Math.sin(tilt);
      const scale = 91 / radius;
      return ([x, y, z]) => [
        round(167 + scale * (x * cy - y * sy)),
        round(166 + scale * ((x * sy + y * cy) * st - z * ct))
      ];
    }
    function resolve(t, state) {
      const height = requested(t, state);
      const wanted = section(height);
      if (!verified(wanted)) {
        const earlier = state.height === undefined ? points(8, (i) => t - (i + 1) / 144)
          .filter((phase) => phase >= 0).map((phase) => requested(phase, {})) : [state.lastHeight];
        for (const candidate of [...earlier, initial]) {
          if (candidate === undefined) continue;
          const previous = candidate === initial ? baseline : section(candidate);
          if (verified(previous)) return { height, wanted, shown: previous, h: candidate };
        }
      }
      return { height, wanted, shown: wanted, h: height };
    }
    return {
      frame(t, state = {}) {
        const { height, wanted, shown, h } = resolve(t, state);
        const retained = h !== height;
        const { drawing, observations } = shown;
        const project = projection(state);
        const camera = `${state.yaw},${state.tilt}`;
        if (camera !== surfaceKey) {
          surfaceKey = camera;
          surfaceSvg = mesh.map((branch) => faded(.38, path(branch.map(project), blue, 1.15))).join('');
        }
        const pane = planeOutline(h).map(project);
        const status = retained ? `Held section at z = ${fmt(h)}   ·   Requested z = ${fmt(height)} unresolved`
          : wanted.observations.topologyUncertain ? 'Section topology uncertain'
            : `${observations.closedComponents} closed   ·   ${observations.openComponents} open   ·   z = ${fmt(h)}`;
        const headings = label(167, 24, 'Implicit surface', ink) + label(545, 24, 'Plane section', ink);
        const svg = surfaceSvg + opacity(.14, path(pane, gold, 0, gold)) + opacity(.45, path(pane, gold, 1))
          + paths(drawing, ([x, y]) => project([x, y, h]), gold, 2.45)
          + cartesian + paths(drawing, flat, gold, 2.3) + marks(drawing, flat) + headings
          + label(360, 329, status, retained || wanted.observations.topologyUncertain ? gold : ink);
        return { svg,
          handles: [{action:'height',polygon:pane,writes:['height'],domain:[-radius,radius]}],
        observations: {
          ...observations, level: k, height: h, requestedHeight: height, retained,
          meshUnresolvedCells, requestedUnresolvedCells: wanted.observations.unresolvedCells,
          requestedBudgetExhausted: wanted.observations.budgetExhausted,
          requestedTopologyUncertain: wanted.observations.topologyUncertain
        } };
      },
      drag(x, y, state, t, start) {
        if (start?.shift) {
          return { ...state, yaw: (start.state.yaw ?? -.66) - (x - start.x) / 95,
            tilt: (start.state.tilt ?? .58) + (y - start.y) / 110 };
        }
        const previous = resolve(t, state);
        const lastHeight = verified(previous.shown) ? previous.h : state.lastHeight;
        const delta = (start.y - y) / 91;
        const c = Math.cos(start.state.tilt ?? .58);
        const change = delta / (Math.abs(c) < .3 ? Math.sign(c || 1) * .3 : c);
        return { ...state, height: clamp(requested(start.t, start.state) + radius * change, -radius, radius),
          ...(lastHeight === undefined ? {} : { lastHeight }) };
      }
    };
  }
  throw Error('Unknown level study');
};
