'use strict';

module.exports = function local(source, api) {
  const { ink, muted, blue, gold, teal, purple, red, line, path, dot, arrow, circle, label, expr, args } = api;
  const call = source.trim().match(/^(frenet|tangentPlane)\s*\(([\s\S]*)\)$/);
  if (!call) throw Error('Use frenet(...) or tangentPlane(...)');
  const fields = args(call[2]);
  const add = (a, b) => a.map((value, i) => value + b[i]);
  const mul = (a, k) => a.map(value => value * k);
  const sub = (a, b) => add(a, mul(b, -1));
  const cross = ([x, y, z], [X, Y, Z]) => [y * Z - z * Y, z * X - x * Z, x * Y - y * X];
  const inner = (a, b) => a.reduce((sum, value, i) => sum + value * b[i], 0);
  const length = a => Math.hypot(...a);
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  const mix = (a, b, t) => a + (b - a) * t;
  const sample = (lo, hi, count, fn) => Array.from({ length: count + 1 }, (_, i) => fn(mix(lo, hi, i / count)));
  const finite = value => value != null && value.every(Number.isFinite);
  const radians = degrees => degrees * Math.PI / 180;
  const print = x => Math.abs(x) < 0.00005 ? '0' : String(Number(x.toPrecision(4)));
  const xy = values => values.map(print).join(', ');
  const number = field => {
    const value = expr(field, [])();
    if (!Number.isFinite(value)) throw Error('Use finite constants for geometry controls and domains');
    return value;
  };
  const bounds = (lo, hi) => {
    if (!(hi > lo) || !Number.isFinite(hi - lo)) throw Error('Domain bounds must be finite and increasing');
    return [lo, hi];
  };
  const pointIn = (p, lo, hi) => {
    if (p < lo || p > hi) throw Error('The initial point must be inside the domain');
    return p;
  };
  const phase = t => t === 1 ? 0 : t;
  const orbit = (x, y, start, defaultTilt = 0.54) => ({
    ...start.state,
    yaw: (start.state.yaw ?? -0.57) - (x - start.x) / 115,
    tilt: (start.state.tilt ?? defaultTilt) + (y - start.y) / 115
  });

  function derivatives(fn, p, lo, hi) {
    const h = Math.min((hi - lo) / 8, (hi - lo) * 0.0005);
    let offset = -2;
    let first = [1, -8, 0, 8, -1];
    let second = [-1, 16, -30, 16, -1];
    if (p - 2 * h < lo) {
      offset = 0;
      first = [-25, 48, -36, 16, -3];
      second = [35, -104, 114, -56, 11];
    } else if (p + 2 * h > hi) {
      offset = -4;
      first = [3, -16, 36, -48, 25];
      second = [11, -56, 114, -104, 35];
    }
    const center = fn(p);
    if (!finite(center)) return [null, null];
    const values = Array.from({ length: 5 }, (_, i) => fn(clamp(p + (i + offset) * h, lo, hi)));
    if (!values.every(finite)) return [null, null];
    const weighted = (weights, divisor) => center.map((value, i) =>
      values.reduce((sum, row, j) => sum + weights[j] * (row[i] - value), 0) / divisor);
    return [weighted(first, 12 * h), weighted(second, 12 * h ** 2)];
  }

  function drawingSpace(points, width, height, cx, cy, defaultTilt = 0.54) {
    const valid = points.filter(finite);
    if (!valid.length) throw Error('The expression has no finite samples in its domain');
    const center = [0, 1, 2].map(i => {
      const coords = valid.map(point => point[i]);
      return Math.min(...coords) / 2 + Math.max(...coords) / 2;
    });
    const radius = Math.max(1e-8, ...valid.map(point => length(sub(point, center))));
    const scale = Math.min(width, height) / (2 * radius);
    return state => {
      const yaw = state.yaw ?? -0.57;
      const tilt = state.tilt ?? defaultTilt;
      return point => {
        if (!finite(point)) return null;
        const [x, y, z] = sub(point, center);
        const u = Math.cos(yaw) * x - Math.sin(yaw) * y;
        const v = Math.sin(yaw) * x + Math.cos(yaw) * y;
        return [cx + scale * u, cy + scale * (Math.sin(tilt) * v - Math.cos(tilt) * z)];
      };
    };
  }

  function trace(points, color, width, dash) {
    let svg = '';
    let run = [];
    for (const point of [...points, null]) {
      if (finite(point)) run.push(point);
      else {
        if (run.length > 1) svg += path(run, color, width, 'none', dash);
        run = [];
      }
    }
    return svg;
  }

  function frenet() {
    if (fields.length < 6 || fields.length > 7) throw Error('Use frenet(x(t),y(t),z(t),min,max,t0[,guides])');
    const xyz = fields.slice(0, 3).map(field => expr(field, ['t']));
    const curve = t => xyz.map(fn => fn(t));
    const [lo, hi, initial, initialGuides = 3] = fields.slice(3).map(number);
    bounds(lo, hi);
    pointIn(initial, lo, hi);
    if (!Number.isInteger(initialGuides) || initialGuides < 0 || initialGuides > 3) throw Error('Frenet guides must be an integer from 0 to 3');
    const points = sample(lo, hi, 120, curve);
    const tilt = 0.87;
    const projector = api.annotations === 'details' ? drawingSpace(points, 430, 225, 228, 166, tilt)
      : drawingSpace(points, 640, 274, 360, 180, tilt);
    const typicalSpeed = points.reduce((sum, p, i) => i && finite(p) && finite(points[i - 1])
      ? sum + length(sub(p, points[i - 1])) : sum, 0) / (hi - lo);
    const parameterAt = (t, state) => {
      if (state.parameter !== undefined) return state.parameter;
      const q = phase(t);
      const turn = (1 - Math.cos(2 * Math.PI * q)) / 2;
      const loop = mix(initial, hi, turn);
      return initial === hi ? mix(initial, lo, turn) : loop;
    };
    function frame(t, state = {}) {
      const parameter = parameterAt(t, state);
      const point = curve(parameter);
      const [velocity, acceleration] = derivatives(curve, parameter, lo, hi);
      const speed = finite(velocity) ? length(velocity) : 0;
      const guides = state.guides ?? initialGuides;
      const tangent = speed > typicalSpeed * 1e-7 ? mul(velocity, 1 / speed) : null;
      const turn = tangent && finite(acceleration) ? sub(acceleration, mul(tangent, inner(tangent, acceleration))) : null;
      const curvature = turn ? length(turn) / speed ** 2 : null;
      const normal = curvature > 1e-8 / Math.max(1, typicalSpeed * (hi - lo)) ? mul(turn, 1 / length(turn)) : null;
      const binormal = normal ? cross(tangent, normal) : null;
      const circleRadius = normal ? 1 / curvature : null;
      const circleCenter = normal ? add(point, mul(normal, circleRadius)) : null;
      const diagnostic = !finite(point) ? 'Curve undefined here'
        : !velocity ? 'Derivative unavailable · frame undefined'
          : !tangent ? 'Stationary point · frame undefined'
          : !turn ? 'Second derivative unavailable' : !normal ? 'Zero curvature · N, B and circle undefined' : null;
      const project = projector(state);
      const p = project(point);
      const axisLength = Math.max(1e-8, typicalSpeed * (hi - lo) * 0.075);
      let svg = trace(points.map(project), muted, 1.35);
      if (guides === 3 && circleCenter) {
        const angle = circleRadius > 2.5 * axisLength ? Math.min(Math.PI, 1.5 * axisLength / circleRadius) : Math.PI;
        const arc = sample(-angle, angle, 48, a => project(add(point,
          add(mul(normal, 2 * Math.sin(a / 2) ** 2 * circleRadius), mul(tangent, Math.sin(a) * circleRadius)))));
        svg += trace(arc, purple, 1.25, '4 3');
      }
      for (const [vector, color, name, visible] of [
        [tangent, blue, 'T', guides >= 1], [normal, gold, 'N', guides >= 2], [binormal, teal, 'B', guides >= 2]
      ]) {
        if (!vector || !visible) continue;
        const end = project(add(point, mul(vector, axisLength)));
        svg += arrow(...p, ...end, color, 2) + label(end[0] + 8, end[1] - 8, name, color);
      }
      if (p) svg += circle(...p, 7, gold, 1.5) + dot(...p, ink, 3);
      svg += label(585, 88, 'Frenet frame', ink)
        + label(585, 119, 't = ' + print(parameter), ink)
        + label(585, 146, curvature === null ? 'κ unavailable' : 'κ = ' + print(normal ? curvature : 0), purple);
      if (diagnostic) {
        const [message, detail] = diagnostic.split(' · ');
        svg += label(585, 189, message, red);
        if (detail) svg += label(585, 210, detail, red);
      } else {
        if (guides >= 1) svg += label(585, 181, 'Tangent', blue);
        if (guides >= 2) svg += label(585, 204, 'Normal', gold) + label(585, 227, 'Binormal', teal);
        if (guides === 3) svg += label(585, 250, 'Osculating circle', purple);
      }
      return {
        svg,
        handles: p ? [{action:'point',at:p,hit:20,writes:['parameter'],domain:[lo,hi],branch:'nearest'}] : [],
        observations: { parameter, point: finite(point) ? point : null, tangent, normal, binormal,
          curvature: normal ? curvature : curvature === null ? null : 0, circleCenter, circleRadius, diagnostic }
      };
    }

    function drag(x, y, state, t, start) {
      if (start.shift) return orbit(x, y, start, tilt);
      const project = projector(start.state);
      const previous = parameterAt(start.t, start.state);
      const selection = project(curve(previous));
      if (!selection || length(sub(selection, [start.x, start.y])) > 20) return state;
      const target = add(selection, [x - start.x, y - start.y]);
      const reference = state.parameter ?? previous;
      let best = reference;
      let distance = Infinity;
      for (let i = 1; i < points.length; i++) {
        const a = project(points[i - 1]);
        const b = project(points[i]);
        if (!a || !b) continue;
        const delta = sub(b, a);
        const fraction = clamp(inner(sub(target, a), delta) / (inner(delta, delta) || 1), 0, 1);
        const parameter = mix(lo, hi, (i - 1 + fraction) / (points.length - 1));
        const score = length(sub(target, add(a, mul(delta, fraction)))) + 8 * Math.abs(parameter - reference) / (hi - lo);
        if (score < distance) {
          distance = score;
          best = parameter;
        }
      }
      return { ...state, parameter: best };
    }
    return { frame, drag, advance:state=>({...state,guides:((state.guides ?? initialGuides)+1)%4}) };
  }

  function tangentPlane() {
    const parametric = fields.length === 10 || fields.length === 11;
    if (!parametric && fields.length !== 8 && fields.length !== 9) {
      throw Error('Use tangentPlane(z,uMin,uMax,vMin,vMax,u0,v0,angleDegrees[,stage])');
    }
    const offset = parametric ? 3 : 1;
    const functions = fields.slice(0, offset).map(field => expr(field, ['x', 'y']));
    const surface = (u, v) => parametric ? functions.map(fn => fn(u, v)) : [u, v, functions[0](u, v)];
    const [uMin, uMax, vMin, vMax, u0, v0, angle0, stage0 = 0] = fields.slice(offset).map(number);
    const domain = { u: bounds(uMin, uMax), v: bounds(vMin, vMax) };
    pointIn(u0, uMin, uMax);
    pointIn(v0, vMin, vMax);
    if (!Number.isInteger(stage0) || stage0 < 0 || stage0 > 2) throw Error('Surface stage must be 0, 1 or 2');
    const du = uMax - uMin;
    const dv = vMax - vMin;
    const mesh = [
      ...sample(uMin, uMax, 10, u => sample(vMin, vMax, 28, v => surface(u, v))),
      ...sample(vMin, vMax, 10, v => sample(uMin, uMax, 28, u => surface(u, v)))
    ];
    const grid = sample(uMin, uMax, 27, u => sample(vMin, vMax, 27, v => surface(u, v)));
    const points = grid.flat().filter(finite);
    const projector = drawingSpace(mesh.flat(), 440, 296, 224, 173);
    // Paint translucent coordinate strips. A fixed camera reuses the same mesh.
    let cachedCamera, cachedSurface;
    function surfaceInk(project,state) {
      const key = [state.yaw,state.tilt].join(',');
      if (key === cachedCamera) return cachedSurface;
      const strips = [];
      for(let i=1;i<grid.length;i++){
        const pair=grid[i-1].concat(grid[i].slice().reverse());
        if(pair.every(finite))strips.push(path(pair.map(project),blue,0,blue));
      }
      cachedSurface = '<g opacity=".18">'+strips.join('')+'</g><g opacity=".68">'+
        mesh.map(row => trace(row.map(project),blue,.85)).join('')+'</g>';
      cachedCamera=key;
      return cachedSurface;
    }
    const range = i => {
      const values = points.map(p => p[i]);
      return [Math.min(...values), Math.max(...values)];
    };
    const [x0, x1] = range(0);
    const [y0, y1] = range(1);
    const [z0, z1] = range(2);
    const horizontalSpan = Math.max(Math.hypot(x1 - x0, y1 - y0), 1e-8);
    const verticalSpan = Math.max(z1 - z0, horizontalSpan * 0.18);
    const sectionY = z => 243 - 64 * (z - (z0 + z1) / 2) / verticalSpan;
    const planeRadius = horizontalSpan * 0.09;
    const unit = 112 / Math.max(du,dv);
    const slide = (u, v) => [578 + unit * (u-(uMin+uMax)/2), 101 - unit * (v-(vMin+vMax)/2)];
    const domainFraction = (offset, span) => {
      if (offset <= 2.5) return 0;
      if (offset >= span - 2.5) return 1;
      if (Math.abs(offset - span / 2) <= 2.5) return 0.5;
      return offset / span;
    };
    const domainPoint = (x, y) => [mix(uMin, uMax, domainFraction(x-slide(uMin,vMin)[0],unit*du)),
      mix(vMin, vMax, domainFraction(slide(uMin,vMin)[1]-y,unit*dv))];

    function coordinates(t, state) {
      const q = phase(t);
      const trip = q * 3;
      const stops = [[u0, v0], [uMin, vMax], [uMax, vMin], [u0, v0]];
      const segment = Math.floor(trip);
      const fraction = (1 - Math.cos((trip - segment) * Math.PI)) / 2;
      const [u, v] = stops[segment].map((p, i) => mix(p, stops[segment + 1][i], fraction));
      const stage = q >= 0.32 && q < 0.82 ? 2 : q >= 0.12 && q < 0.93 ? 1 : 0;
      return [state.u ?? u, state.v ?? v, state.angle ?? radians((angle0 % 360) + q * 360),
        state.stage ?? Math.max(stage0, stage)];
    }

    function contours(grid, value) {
      const levels = grid.map(row => row.map(p => finite(p) ? value(p) : NaN));
      const links = new Map();
      const intersections = new Map();
      const edgePoint = ([i, j], [k, l]) => {
        const a = levels[i][j];
        const b = levels[k][l];
        if ((a < 0) === (b < 0)) return null;
        if (!a) return grid[i][j];
        if (!b) return grid[k][l];
        const key = [i + ',' + j, k + ',' + l].sort().join(':');
        if (!intersections.has(key)) {
          intersections.set(key, grid[i][j].map((p, index) => mix(p, grid[k][l][index], a / (a - b))));
        }
        return intersections.get(key);
      };
      function connect(a, b) {
        if (a === b) return;
        if (!links.has(a)) links.set(a, new Set());
        if (!links.has(b)) links.set(b, new Set());
        links.get(a).add(b);
        links.get(b).add(a);
      }
      for (let i = 1; i < grid.length; i++) {
        for (let j = 1; j < grid[i].length; j++) {
          const indices = [[i - 1, j - 1], [i, j - 1], [i, j], [i - 1, j]];
          const values = indices.map(([a, b]) => levels[a][b]);
          if (!finite(values)) continue;
          const hits = indices.map((pair, index) => edgePoint(pair, indices[(index + 1) % 4])).filter(Boolean);
          if (hits.length === 2) connect(...hits);
          else if (hits.length === 4) {
            const middle = values.reduce((sum, p) => sum + p, 0) / 4;
            const start = (middle < 0) === (values[0] < 0) ? 0 : 1;
            for (const index of [start, start + 2]) connect(hits[index], hits[(index + 1) % 4]);
          }
        }
      }
      const paths = [];
      const follow = (start, next) => {
        const route = [start];
        let current = start;
        while (next) {
          links.get(current).delete(next);
          links.get(next).delete(current);
          route.push(next);
          current = next;
          const remaining = links.get(current);
          next = current !== start && remaining.size === 1 ? remaining.values().next().value : null;
        }
        paths.push(route);
      };
      for (const [start, neighbors] of links) {
        if (neighbors.size !== 2) for (const next of neighbors) follow(start, next);
      }
      for (const [start, neighbors] of links) {
        for (const next of neighbors) follow(start, next);
      }
      return paths;
    }

    function throughPoint(u, v) {
      const include = (lo, hi, point) => {
        const samples = sample(lo, hi, 27, p => p);
        if (!samples.includes(point)) samples.push(point);
        return samples.sort((a, b) => a - b);
      };
      const rows = include(vMin, vMax, v);
      return include(uMin, uMax, u).map(U => rows.map(V => surface(U, V)));
    }

    function graphSection(u, v, [dx, dy]) {
      const interval = (p, d, lo, hi) => Math.abs(d) < 1e-12 ? [-Infinity, Infinity]
        : [(lo - p) / d, (hi - p) / d].sort((a, b) => a - b);
      const [a, b] = interval(u, dx, uMin, uMax);
      const [c, d] = interval(v, dy, vMin, vMax);
      const lo = Math.max(a, c);
      const hi = Math.min(b, d);
      const at = distance => surface(clamp(u + dx * distance, uMin, uMax), clamp(v + dy * distance, vMin, vMax));
      return [sample(lo, 0, 18, at).concat(sample(0, hi, 18, at).slice(1))];
    }

    function directionHandle(u, v, angle) {
      const center = slide(u, v);
      let offset = [Math.cos(angle), -Math.sin(angle)];
      if (center[0] + offset[0] * 26 < 487 || center[0] + offset[0] * 26 > 668
        || center[1] + offset[1] * 26 < 46 || center[1] + offset[1] * 26 > 162) offset = mul(offset, -1);
      return add(center, mul(offset, 26));
    }

    function frame(t, state = {}) {
      const [u, v, angle, stage] = coordinates(t, state);
      const point = surface(u, v);
      const [partialU] = derivatives(x => surface(x, v), u, uMin, uMax);
      const [partialV] = derivatives(y => surface(u, y), v, vMin, vMax);
      const perpendicular = partialU && partialV ? cross(partialU, partialV) : null;
      const normalLength = perpendicular ? length(perpendicular) : 0;
      const normal = perpendicular && normalLength > Math.max(
        length(partialU) * length(partialV) * 1e-8, horizontalSpan ** 2 / du / dv * 1e-10
      ) ? mul(perpendicular, 1 / normalLength) : null;
      const gradient = normal && Math.abs(normal[2]) > 1e-8 ? normal.slice(0, 2).map(p => p === 0 ? 0 : -p / normal[2]) : null;
      const steepness = gradient ? length(gradient) : null;
      const steepestDirection = steepness > 1e-8 ? mul(gradient, 1 / steepness) : null;
      const direction = [Math.cos(angle), Math.sin(angle)];
      const boundary = [];
      if (u === uMin) boundary.push('uMin');
      if (u === uMax) boundary.push('uMax');
      if (v === vMin) boundary.push('vMin');
      if (v === vMax) boundary.push('vMax');
      const signedDistance = p => inner(sub(p.slice(0, 2), point.slice(0, 2)), direction);
      const sliceGrid = gradient && (stage === 2 || parametric && boundary.length) ? throughPoint(u, v) : null;
      let section = [];
      if (gradient) {
        if (!parametric) section = graphSection(u, v, direction);
        else if (sliceGrid) {
          section = contours(sliceGrid, p => (p[1] - point[1]) * direction[0] - (p[0] - point[0]) * direction[1]);
        }
      }
      let sectionSides = null;
      if (gradient) {
        const distances = section.flat().filter(finite).map(signedDistance);
        const epsilon = 1e-8 * horizontalSpan;
        const forward = !boundary.length || distances.some(s => s > epsilon);
        const backward = !boundary.length || distances.some(s => s < -epsilon);
        sectionSides = forward && backward ? 'both' : forward ? 'forward' : backward ? 'backward' : 'none';
      }
      const directionalSlope = gradient && sectionSides !== 'none' ? inner(gradient, direction) : null;
      const diagnostic = !finite(point) ? 'Surface undefined here' : !normal ? 'Rank loss · tangent plane undefined'
        : !gradient ? 'Vertical tangent plane · slope undefined'
          : sectionSides === 'none' ? 'Slice direction leaves the domain'
            : !steepestDirection ? 'Zero gradient · no unique uphill direction' : null;
      const project = projector(state);
      const p = project(point);
      const d = slide(u, v);
      let svg = surfaceInk(project,state);
      if (p && normal && stage >= 1) {
        const a = mul(partialU, planeRadius / length(partialU));
        const b = mul(cross(normal, a), 0.86);
        const corners = [add(a, b), sub(a, b), mul(add(a, b), -1), sub(b, a), add(a, b)];
        svg += '<g fill-opacity="0.15">' + path(corners.map(q => project(add(point, q))), blue, 1.2, blue) + '</g>';
      }
      if (p && gradient && stage === 2) {
        const levels = contours(sliceGrid, q => q[2] - point[2]);
        svg += levels.map(segment => trace(segment.map(project), teal, 1.8)).join('');
        svg += section.map(segment => trace(segment.map(project), purple, 1.8)).join('');
      }
      if (p && normal && stage >= 1) {
        const tip = project(add(point, mul(normal, planeRadius)));
        if (length(sub(tip, p)) > 1) svg += arrow(...p, ...tip, blue, 2) + label(tip[0] + 8, tip[1] - 6, 'n', blue);
        if (steepestDirection) {
          const uphill = [...steepestDirection, steepness];
          const tip = project(add(point, mul(uphill, planeRadius / length(uphill))));
          if (length(sub(tip, p)) > 1) svg += arrow(...p, ...tip, gold, 2);
        }
      }
      if (p) svg += circle(...p, 7, gold, 1.5) + dot(...p, ink, 3);
      svg += label(579, 24, 'Parameter domain', ink)
        + path([[uMin,vMin],[uMin,vMax],[uMax,vMax],[uMax,vMin],[uMin,vMin]].map(p=>slide(...p)), muted, 0.8)
        + label(672, 151, parametric ? 'u' : 'x', muted)
        + label(487, 61, parametric ? 'v' : 'y', muted);
      if (stage === 2 && gradient) {
        const handle = directionHandle(u, v, angle);
        const tip = add(d, [26 * direction[0], -26 * direction[1]]);
        if(!parametric){
          const level = contours(sliceGrid, q=>q[2]-point[2]);
          svg += level.map(segment=>trace(segment.map(q=>slide(...q)),teal,1.3)).join('');
          svg += section.map(segment=>trace(segment.map(q=>slide(...q)),purple,1.3)).join('');
        }
        svg += arrow(...d, ...tip, purple, 1.4);
        if (length(sub(handle, tip)) > 1) svg += line(...d, ...handle, purple, 0.8, '3 3');
        svg += circle(...handle, 4.5, purple, 1.5);
      }
      svg += circle(...d, 6, gold, 1.4) + dot(...d, ink, 2.7);
      const coordinatesText = '(' + xy([u, v]) + ')';
      svg += label(579, 175, boundary.length ? coordinatesText + ' · boundary' : coordinatesText, ink);
      if (!api.legacy && boundary.length && stage===2) {
        const bounds='['+print(uMin)+', '+print(uMax)+'] × ['+print(vMin)+', '+print(vMax)+']';
        svg+=label(578,321,bounds,ink);
        if(sectionSides==='forward'||sectionSides==='backward')svg+=label(578,342,sectionSides==='forward'?'s ≥ 0':'s ≤ 0',purple);
      }
      if (stage === 1 && gradient) {
        svg += label(579, 222, '∇f = (' + xy(gradient) + ')', gold);
        if (steepestDirection) svg += label(579, 246, 'Steepest ascent', gold);
      }
      if (stage === 2 && directionalSlope !== null) {
        const sectionSpan = Math.abs(direction[0]) * (x1 - x0) + Math.abs(direction[1]) * (y1 - y0);
        const k = 80 / Math.max(sectionSpan, horizontalSpan * 0.08);
        const plot = point => finite(point) ? [578 + k * signedDistance(point), sectionY(point[2])] : null;
        const pY = sectionY(point[2]);
        const tangentReach = Math.min(sectionSpan / 5, verticalSpan / (Math.abs(directionalSlope) || 1) / 3);
        const lower = sectionSides === 'forward' ? 0 : -tangentReach;
        const upper = sectionSides === 'backward' ? 0 : tangentReach;
        svg += label(579, 200, 'Vertical section', ink)
          + arrow(488, pY, 670, pY, muted, .9)
          + arrow(578, 285, 578, 205, muted, .9)
          + label(668, pY + 4, 's', muted)
          + section.map(segment => trace(segment.map(plot), purple, 1.7)).join('')
          + line(578 + k * lower, sectionY(point[2] + lower * directionalSlope),
            578 + k * upper, sectionY(point[2] + upper * directionalSlope), gold, 1.2, '4 3')
          + dot(578, pY, ink, 3) + label(579, 298, 'Directional slope = ' + print(directionalSlope), purple);
      }
      if (stage === 2 && gradient) {
        svg += label(220, 300, 'Level curve', teal) + label(342, 300, 'Vertical slice', purple);
        if (steepestDirection) svg += label(94, 300, 'Steepest ascent', gold);
      }
      if (diagnostic) {
        const [message, detail] = diagnostic.split(' · ');
        svg += label(224, 320, detail ? message + ' · ' + detail : message, red);
      }
      return {
        svg,
        handles: [p && {action:'point',at:p,hit:20,writes:['u','v'],domain,branch:'local'}, {action:'domain',at:d,hit:12,writes:['u','v'],domain}, stage===2 && gradient && {action:'direction',at:directionHandle(u,v,angle),hit:12,writes:['angle']}].filter(Boolean),
        observations: { u, v, point: finite(point) ? point : null, domain, boundary, stage,
          partialU, partialV, normal, gradient, steepestDirection, steepestSlope: steepness,
          direction, directionalSlope, sectionSides, diagnostic }
      };
    }

    function drag(x, y, state, t, start) {
      if (start.shift) return orbit(x, y, start);
      const [u, v, angle, stage] = coordinates(start.t, start.state);
      const d = slide(u, v);
      const target = [x, y];
      if (stage === 2 && length(sub(directionHandle(u, v, angle), [start.x, start.y])) < 12) {
        const [dx, dy] = sub(target, d);
        const handle = directionHandle(u, v, angle);
        const reverses = inner(sub(handle, d), [Math.cos(angle), -Math.sin(angle)]) < 0;
        if (Math.hypot(dx, dy) < 4) return state;
        return { ...state, u, v, angle: Math.atan2(-dy, dx) + (reverses ? Math.PI : 0) };
      }
      if (start.x >= 487 && start.x <= 668 && start.y >= 40 && start.y <= 163) {
        const [nextU, nextV] = domainPoint(x, y);
        return { ...state, u: nextU, v: nextV };
      }
      const project = projector(start.state);
      const p = project(surface(u, v));
      if (!p || length(sub(p, [start.x, start.y])) > 20) return state;
      const desired = add(p, [x - start.x, y - start.y]);
      const [refU, refV] = coordinates(t, state);
      let best = [refU, refV];
      let bestScore = Infinity;
      function consider(U, V) {
        const candidate = project(surface(U, V));
        if (!candidate) return;
        const score = length(sub(candidate, desired)) + 15 * Math.hypot((U - refU) / du, (V - refV) / dv);
        if (score < bestScore) {
          bestScore = score;
          best = [U, V];
        }
      }
      consider(refU, refV);
      for (const U of sample(uMin, uMax, 22, p => p)) {
        for (const V of sample(vMin, vMax, 22, p => p)) consider(U, V);
      }
      for (let resolution = 22; resolution < 2800; resolution *= 2) {
        const [U, V] = best;
        for (const a of [-1, 0, 1]) {
          for (const b of [-1, 0, 1]) {
            consider(clamp(U + a * du / resolution, uMin, uMax), clamp(V + b * dv / resolution, vMin, vMax));
          }
        }
      }
      return { ...state, u: best[0], v: best[1] };
    }
    return { frame, drag, advance:(state,t)=>({...state,stage:(coordinates(t,state)[3]+1)%3}) };
  }

  return call[1] === 'frenet' ? frenet() : tangentPlane();
};
