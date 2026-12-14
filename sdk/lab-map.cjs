module.exports = function mapping(source, api) {
  const { ink, muted, blue, gold, teal, purple, red, line, path, dot, arrow, circle, label, expr, args } = api;
  const command = /^\s*(linearMap|complexMap)\((.*)\)\s*$/s.exec(source);
  if (!command) throw Error('Use linearMap(…) or complexMap(…)');
  const input = args(command[2]);
  const tau = 2 * Math.PI;
  const eps = 1e-10;
  const origin = [0, 0];
  const e1 = [1, 0];
  const e2 = [0, 1];
  const length = ([x, y]) => Math.hypot(x, y);
  const add = ([x, y], [u, v]) => [x + u, y + v];
  const subtract = ([x, y], [u, v]) => [x - u, y - v];
  const times = ([x, y], k) => [k * x, k * y];
  const det = ([x, y], [u, v]) => x * v - y * u;
  const closeTo = (a, b) => length(subtract(a, b)) <= 12;
  const clamp = (n, lower, upper) => Math.max(lower, Math.min(upper, n));
  const canonicalZero = n => Math.abs(n) < 1e-14 ? 0 : n;
  const unsignedZero = n => n === 0 ? 0 : n;
  const dividedBy = (p, scalar) => p.map(n => n / scalar);
  const number = n => Number(n.toPrecision(4)).toString().replace(/^-/, '−');
  const coordinates = p => p ? '(' + p.map(number).join(', ') + ')' : 'undefined';
  const format = (text, x, y, color = muted) => label(x, y, text, color);
  const polar = (r, a) => times([canonicalZero(Math.cos(a)), canonicalZero(Math.sin(a))], r);
  const scalar = (raw, fallback, variables = []) =>
    raw === undefined ? () => fallback : expr(raw, variables);
  const value = n => {
    if (!Number.isFinite(n) || Math.abs(n) > 1e6) throw Error('Mapping values must be finite and within ±1,000,000');
    return n;
  };
  const measure = (raw, fallback) => value(scalar(raw, fallback)());

  function panel(cx, unit, horizontal, vertical) {
    const cy = 177;
    const project = ([x, y]) => [cx + unit * x, cy - unit * y];
    const unproject = (x, y) => [(x - cx) / unit, (cy - y) / unit];
    const clip = svg => '<svg x="' + (cx - 151) + '" y="46" width="302" height="262" viewBox="' + (cx - 151) + ' 46 302 262" overflow="hidden">' + svg + '</svg>';
    const axes = arrow(cx - 149, cy, cx + 149, cy, muted, .8)
      + arrow(cx, 306, cx, 48, muted, .8);
    const ticks = [1, -1].map(n => line(cx + unit * n, cy - 3, cx + unit * n, cy + 3, ink, 1)
      + line(cx - 3, cy - unit * n, cx + 3, cy - unit * n, ink, 1)).join('');
    const captions = format(horizontal, cx + 137, cy - 10)
      + format(vertical, cx + 18, 59)
      + format('−1', cx - unit, cy + 11);
    return { cx, unit, project, unproject, clip, captions, axes: axes + ticks };
  }

  const divider = arrow(342,177,378,177,ink,1.3);
  const lattice = [];
  for (let k = -3; k <= 3; k++) {
    lattice.push([[k / 2, -1.5], [k / 2, 1.5]], [[-1.5, k / 2], [1.5, k / 2]]);
  }
  const unitCircle = Array.from({ length: 49 }, (_, k) => polar(1, k * tau / 48));

  function tracer(view, point, color, radius = 4) {
    return point ? dot(...view.project(point), color, radius) : '';
  }

  function stretch(from, to, phase) {
    return add(from, times(subtract(to, from), phase));
  }

  function gridStroke(view, segments, color, width, opacity) {
    const d = segments.map(segment => 'M' + segment.map(point =>
      view.project(point).map(n => Number(n.toFixed(2))).join(' ')).join('L')).join('');
    return d ? '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="' + width + '" opacity="' + opacity + '"/>' : '';
  }

  if (command[1] === 'linearMap') {
    if (input.length < 4 || input.length > 6) throw Error('Use linearMap(a,b,c,d[,x,y])');
    const functions = input.slice(0, 4).map(term => scalar(term, 0, ['t']));
    const initial = [measure(input[4], .55), measure(input[5], -.65)];
    const left = panel(180, 71, 'x', 'y');
    const right = panel(540, 71, 'x′', 'y′');
    const identity = point => point;
    const chrome = divider + left.axes + right.axes;
    const headings = format('Domain', left.cx, 32, ink) + format('Image under A · same scale', right.cx, 32, ink)
      + left.captions + right.captions;

    function fixedGeometry(view, transform, columns, collapse) {
      const curve = points => points.map(p => view.project(transform(p)));
      let svg = gridStroke(view, lattice.map(segment => segment.map(transform)), muted, .8, .42);
      const square = [origin, e1, [1, 1], e2, origin];
      if (!collapse) {
        svg += '<g fill-opacity=".12">' + path(curve(square), gold, 1.4, gold) + '</g>';
        for (let i = 1; i < square.length; i++) {
          const start = square[i - 1], end = square[i];
          svg += arrow(...curve([stretch(start, end, .38), stretch(start, end, .68)]).flat(), gold, 1.3);
        }
        svg += path(curve(unitCircle), teal, 2);
      } else {
        const vertices = square.map(transform);
        const direction = length(columns[0]) >= length(columns[1]) ? columns[0] : columns[1];
        const along = p => p[0] * direction[0] + p[1] * direction[1];
        vertices.sort((a, b) => along(a) - along(b));
        svg += line(...view.project(vertices[0]), ...view.project(vertices.at(-1)), gold, 4);
        svg += line(...collapse.map(view.project).flat(), teal, 2.5);
        if (!length(direction)) svg += tracer(view, origin, teal);
      }
      columns.forEach((column, i) => {
        const color = i ? purple : blue;
        const tip = view.project(column);
        if (length(column)) svg += arrow(...view.project(origin), ...tip, color, 2);
        svg += dot(...tip, color, i ? 4 : 3.5);
        svg += label(tip[0] + (i ? 12 : 0), tip[1] + (i ? -7 : 16), (view === right ? 'A' : '') + (i ? 'e₂' : 'e₁'), color);
      });
      return svg;
    }

    function eigen(columns, scale) {
      const [[a, c], [b, d]] = columns.map(p => dividedBy(p, scale));
      const discriminant = (a - d) ** 2 + 4 * b * c;
      const tolerance = eps * ((a - d) ** 2 + Math.abs(4 * b * c));
      if (discriminant < -tolerance) return { kind: 'none', lines: [] };
      const vector = lambda => {
        const row1 = [a - lambda, b], row2 = [c, d - lambda];
        const row = length(row1) >= length(row2) ? row1 : row2;
        return times([-row[1], row[0]], 1 / length(row));
      };
      if (Math.abs(discriminant) <= tolerance) {
        const lambda = (a + d) / 2;
        if (Math.max(Math.abs(b), Math.abs(c), Math.abs(a - d)) <= eps) {
          return { kind: 'all', repeated: lambda * scale, lines: [] };
        }
        return { kind: 'repeated', repeated: lambda * scale, lines: [{ value: lambda * scale, direction: vector(lambda) }] };
      }
      const root = Math.sqrt(discriminant);
      return { kind: 'distinct', lines: [(a + d + root) / 2, (a + d - root) / 2].map(lambda =>
        ({ value: lambda * scale, direction: vector(lambda) })) };
    }

    function evaluate(t, state) {
      const [a, b, c, d] = functions.map(fn => unsignedZero(value(fn(t))));
      const columns = [state.first ?? [a, c], state.second ?? [b, d]];
      const [u, v] = columns;
      const transform = ([x, y]) => add(times(u, x), times(v, y)).map(unsignedZero);
      const scale = Math.max(...u.map(Math.abs), ...v.map(Math.abs));
      const normalized = scale ? columns.map(p => dividedBy(p, scale)) : columns;
      const normalizedArea = det(...normalized);
      const rank = Math.abs(normalizedArea) > eps ? 2 : scale ? 1 : 0;
      const signedArea = rank === 2 ? det(u, v) : 0;
      const input = state.point ?? initial;
      const image = transform(input);
      let collapse = null;
      if (rank === 1) {
        const column = length(u) >= length(v) ? u : v;
        const direction = dividedBy(column, length(column));
        const projection = p => p[0] * direction[0] + p[1] * direction[1];
        const endpoint = times(direction, Math.hypot(projection(u), projection(v)));
        collapse = [times(endpoint, -1), endpoint].map(p => p.map(unsignedZero));
      }
      if (rank === 0) collapse = [origin, origin];
      const eigenlines = eigen(columns, scale || 1);
      const orientation = rank < 2 ? 'collapsed' : normalizedArea > 0 ? 'preserved' : 'reversed';
      return { transform, scale, normalized, normalizedArea, observations: {
        columns, input, image, signedArea, area: Math.abs(signedArea), rank, orientation, collapse, eigenlines,
        inverse: rank === 2 ? 'unique' : 'nonunique', domainPixelsPerUnit: left.unit, imagePixelsPerUnit: right.unit
      } };
    }

    const domain = fixedGeometry(left, identity, [e1, e2], null);
    const eigenCaption = {
      all: 'Scalar map · every line is invariant',
      none: 'No real eigenlines',
      repeated: 'Repeated eigenvalue · one eigenline',
      distinct: 'Two real eigenlines'
    };
    function frame(t, state = {}) {
      const { transform, observations: o } = evaluate(t, state);
      const guides = o.eigenlines.lines.map(({ direction }) =>
        line(...left.project(times(direction, -3)), ...left.project(times(direction, 3)), purple, 1, '4 5')).join('');
      const svg = chrome + domain + left.clip(guides + tracer(left, o.input, red)) + headings
        + right.clip(fixedGeometry(right, transform, o.columns, o.collapse) + tracer(right, o.image, red))
        + format('p = ' + coordinates(o.input), left.cx, 327, red)
        + format(eigenCaption[o.eigenlines.kind], left.cx, 346)
        + format('Ap = ' + coordinates(o.image), right.cx, 327, red)
        + format('det A = ' + number(o.signedArea) + '  ·  '
          + (o.rank === 2 ? 'orientation ' + o.orientation : o.rank === 1 ? 'rank 1 · segment' : 'rank 0 · point'), right.cx, 346, gold);
      return { svg, observations: o };
    }

    function drag(x, y, state, t, start) {
      const from = evaluate(start.t, start.state).observations;
      const position = [start.x, start.y];
      if (closeTo(position, left.project(from.input))) {
        const delta = subtract(left.unproject(x, y), left.unproject(...position));
        return { ...state, point: add(from.input, delta) };
      }
      const hits = from.columns.map(p => length(subtract(right.project(p), position)));
      const toImage = length(subtract(right.project(from.image), position));
      if (start.shift || Math.min(...hits) <= 12 && Math.min(...hits) < toImage) {
        if (Math.min(...hits) > 12) return state;
        const column = start.shift && hits[1] <= 12 ? 1 : hits[0] < hits[1] ? 0 : 1;
        const delta = subtract(right.unproject(x, y), right.unproject(...position));
        const target = add(from.columns[column], delta);
        const fixed = evaluate(t, state).observations.columns[1 - column];
        const norm = length(fixed);
        const direction = norm ? dividedBy(fixed, norm) : origin;
        const projection = times(direction, target[0] * direction[0] + target[1] * direction[1]);
        const snapped = length(subtract(target, projection)) * right.unit <= 3 ? projection : target;
        return { ...state, [column ? 'second' : 'first']: snapped };
      }
      if (!closeTo(position, right.project(from.image))) return state;
      const { observations, scale, normalized: [u, v], normalizedArea } = evaluate(t, state);
      if (observations.rank < 2) return state;
      const target = dividedBy(add(from.image, subtract(right.unproject(x, y), right.unproject(...position))), scale);
      const point = [det(target, v) / normalizedArea, det(u, target) / normalizedArea];
      return point.every(Number.isFinite) ? { ...state, point } : state;
    }

    return { frame, drag };
  }
  const [kind, rawRadius, rawAngle, rawTurns, rawCut, rawBranch, motion = 'winding'] = input;
  if (!['square', 'sqrt', 'log'].includes(kind) || input.length > 7) {
    throw Error('Use complexMap(square|sqrt|log[,r,angle,turns,cut,branch,motion])');
  }
  const radius = measure(rawRadius, 1);
  const angle = measure(rawAngle, .45);
  const turns = measure(rawTurns, 1);
  const cut = measure(rawCut, Math.PI);
  const branch = rawBranch ?? 'principal';
  const square = kind === 'square';
  const log = kind === 'log';
  const continued = branch === 'continuation';
  if (radius < 0 || !Number.isInteger(turns)) throw Error('Use a nonnegative radius and integer winding count');
  if (log && radius === 0) throw Error('The logarithm excludes zero');
  if (!['principal', square ? 'opposite' : 'continuation'].includes(branch) || !['winding', 'roundtrip'].includes(motion)) {
    throw Error('Choose a supported branch and either winding or roundtrip');
  }
  const left = panel(180, 71, 'Re z', 'Im z');
  const logExtent = Math.max(6.6, Math.abs(cut), Math.abs(cut - tau),
    continued ? Math.max(Math.abs(angle), Math.abs(angle + tau * turns)) + 1 : 0);
  const right = panel(540, square ? 28 : log ? 126 / logExtent : 71, 'Re w', 'Im w');
  const phase = t => motion === 'roundtrip' ? 1 - Math.abs(1 - 2 * t) : t;
  const principal = a => {
    const delta = cut - a;
    const remainder = delta - tau * Math.floor(delta / tau);
    return cut - (tau - remainder < 1e-13 ? 0 : remainder);
  };
  const lift = (a, reference) => a + tau * Math.round((reference - a) / tau);
  const argument = ([x, y]) => Math.atan2(y, x);
  const imageOf = ([x, y], a) => {
    if (square) return [x * x - y * y, unsignedZero(2 * x * y)];
    const r = Math.hypot(x, y);
    if (log) return r ? [Math.log(r), a] : null;
    return polar(Math.sqrt(r), a / 2);
  };

  const ray = polar(1, cut);
  const cutView = square ? right : left;
  const rayLength = Math.min(148 / Math.abs(ray[0]), 125 / Math.abs(ray[1])) / cutView.unit;
  const cutGuide = line(...cutView.project(origin), ...cutView.project(times(ray, rayLength)), purple, 1.3, '4 5');
  const sourceGrid = gridStroke(left, lattice.filter((_, i) => !square || i !== 10), muted, .8, .45)
    + (square ? gridStroke(left, [lattice[10]], teal, 1.5, .82) : '');

  function splitGrid(a, b) {
    const [u, v] = [det(ray, a), det(ray, b)].map(canonicalZero);
    const along = ([x, y]) => x * ray[0] + y * ray[1];
    let split = null;
    if (u * v < 0) {
      const t = u / (u - v);
      if (along(stretch(a, b, t)) >= -eps) split = t;
    } else if (u === 0 && v === 0 && along(a) * along(b) < 0) {
      split = along(a) / (along(a) - along(b));
    }
    const breakpoints = split === null ? [0, 1] : [0, split, 1];
    return breakpoints.slice(1).map((end, i) => {
      let start = breakpoints[i];
      if (log && length(stretch(a, b, start)) <= eps) start += (end - start) / 160;
      if (log && length(stretch(a, b, end)) <= eps) end -= (end - start) / 160;
      const reference = principal(argument(stretch(a, b, (start + end) / 2)));
      const samples = 18;
      return Array.from({ length: samples + 1 }, (_, j) => {
        const point = stretch(a, b, start + (end - start) * j / samples);
        return imageOf(point, lift(argument(point), reference));
      });
    });
  }

  const mapped = lattice.map(([a, b]) =>
    square ? [Array.from({ length: 25 }, (_, i) => imageOf(stretch(a, b, i / 24)))] : splitGrid(a, b));
  const gridPathCount = mapped.reduce((sum, parts) => sum + parts.length, 0);
  const imageGrid = gridStroke(right, mapped.filter((_, i) => !square || i !== 10).flat(), muted, .8, .45)
    + (square ? gridStroke(right, mapped[10], teal, 1.5, .82) : '');
  const title = square ? 'z²' : log ? 'log z' : '√z';
  const chrome = divider + left.axes + right.axes + sourceGrid + cutGuide + (!continued ? imageGrid : '');
  const headings = format('Domain · z', left.cx, 32, ink) + format('Image · w = ' + title, right.cx, 32, ink)
    + left.captions + right.captions;
  const loopCloses = motion === 'roundtrip' || !continued || (log ? turns === 0 : turns % 2 === 0);

  const gridProbe = square ? [[1, -1], [1, 0], [1, 1]].map(p => imageOf(p)) : null;

  function evaluate(t, state) {
    const authoredAngle = angle + tau * turns * phase(t);
    const input = state.point ?? polar(radius, authoredAngle);
    const principalAngle = length(input) ? principal(argument(input)) : null;
    const liftedAngle = state.angle ?? authoredAngle;
    const selectedAngle = continued ? liftedAngle : principalAngle;
    const image = imageOf(input, selectedAngle);
    const sheet = continued && principalAngle !== null ? Math.round((liftedAngle - principalAngle) / tau) : 0;
    const preimages = square ? length(input) ? [input, times(input, -1).map(unsignedZero)] : [origin] : null;
    return { input, image, preimages, gridProbe, gridPathCount, branch, cut,
      principalAngle, liftedAngle, sheet, loopCloses,
      inverseBranch: square ? branch : null,
      inverse: square ? preimages.length === 2 ? 'two preimages' : 'one preimage' : null,
      domainPixelsPerUnit: left.unit, imagePixelsPerUnit: right.unit };
  }

  function frame(t, state = {}) {
    const o = evaluate(t, state);
    const other = o.preimages?.[1];
    let grid = '';
    if (continued) {
      const transform = log ? 'translate(0 ' + (-right.unit * tau * o.sheet).toFixed(2) + ')'
        : 'rotate(' + (o.sheet % 2 ? 180 : 0) + ' 540 177)';
      grid = right.clip(o.sheet ? '<g transform="' + transform + '">' + imageGrid + '</g>' : imageGrid);
    }
    const mode = square
      ? (branch === 'principal' ? 'Principal' : 'Opposite') + ' inverse root · dashed cut'
      : continued ? 'Continuation · sheet ' + number(o.sheet) : 'Principal value';
    const svg = chrome + headings + grid + left.clip(tracer(left, o.input, red)
      + (other ? circle(...left.project(other), 4, red, 1.25) : ''))
      + right.clip(tracer(right, o.image, red))
      + format('z = ' + coordinates(o.input), left.cx, 327, red)
      + format(square ? other ? '−z = ' + coordinates(other) : 'One preimage at the origin' : 'Dashed ray · branch cut', left.cx, 346, purple)
      + format('w = ' + coordinates(o.image), right.cx, 327, red)
      + format(mode, right.cx, 346, purple);
    return { svg, observations: o };
  }

  function drag(x, y, state, t, start) {
    const from = evaluate(start.t, start.state);
    const position = [start.x, start.y];
    const offset = (view, p) => add(p, subtract(view.unproject(x, y), view.unproject(...position)));
    const selected = (from.preimages ?? [from.input]).find(p => closeTo(position, left.project(p)));
    if (selected) {
      const point = offset(left, selected);
      const reference = state.angle ?? from.liftedAngle;
      if (log && length(point) < eps) return state;
      return { ...state, point, angle: length(point) ? lift(argument(point), reference) : reference };
    }
    if (!square || !closeTo(position, right.project(from.image))) return state;
    const target = offset(right, from.image);
    const theta = principal(argument(target)) / 2 + (branch === 'opposite' ? Math.PI : 0);
    return { ...state, point: polar(Math.sqrt(length(target)), theta), angle: theta };
  }

  return { frame, drag };
};
