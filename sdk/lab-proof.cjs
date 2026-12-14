module.exports = function proof(source, api) {
  const match = /^proof\(\s*(pythagorean|triangleArea)\s*\)$/.exec(source.trim());
  if (!match) throw TypeError('Expected proof(pythagorean) or proof(triangleArea)');
  const kind = match[1];
  const { ink, muted, blue, teal, purple, gold, path, label } = api;
  const colors = [blue, teal, purple, gold];
  const epsilon = 1e-9;
  const subtract = ([x, y], [u, v]) => [x - u, y - v];
  const cross = ([x, y], [u, v]) => x * v - y * u;
  const dot = ([x, y], [u, v]) => x * u + y * v;
  const edges = polygon => polygon.map((p, i) => subtract(polygon[(i + 1) % polygon.length], p));
  const lengths = polygon => edges(polygon).map(edge => Math.hypot(...edge));
  const area = polygon => Math.abs(polygon.slice(1, -1).reduce((sum, p, i) =>
    sum + cross(subtract(p, polygon[0]), subtract(polygon[i + 2], polygon[0])), 0)) / 2;
  const near = (a, b) => Math.abs(a - b) <= epsilon;
  const box = (x, y, w, h = w) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  const pose = (x, y, angle = 0) => [x, y, angle];
  const piece = (shape, from, to = from) => ({ shape, from, to });
  function rigid({ shape, from, to }, progress) {
    const [dx, dy, angle] = from.map((value, i) => value + (to[i] - value) * progress);
    const c = Math.cos(angle), s = Math.sin(angle);
    return shape.map(([x, y]) => [dx + c * x - s * y, dy + s * x + c * y]);
  }
  function disjoint(a, b) {
    // A separating axis can also certify two convex pieces that touch at a seam.
    return [...edges(a), ...edges(b)].some(([x, y]) => {
      const axis = [-y, x];
      const p = a.map(v => dot(v, axis)), q = b.map(v => dot(v, axis));
      return Math.max(...p) <= Math.min(...q) + epsilon || Math.max(...q) <= Math.min(...p) + epsilon;
    });
  }
  function partition(boundary, tiles) {
    const sides = edges(boundary);
    return tiles.every((tile, i) =>
      tile.every(p => sides.every((side, j) => cross(side, subtract(p, boundary[j])) >= -epsilon))
      && tiles.slice(0, i).every(other => disjoint(tile, other)))
      && near(tiles.reduce((sum, tile) => sum + area(tile), 0), area(boundary));
  }
  function square(polygon, side) {
    const sides = edges(polygon);
    return lengths(polygon).every(length => near(length, side))
      && sides.every((edge, i) => near(dot(edge, sides[(i + 1) % 4]), 0));
  }
  function pythagorean() {
    const a = 3, b = 4, side = a + b, target = 10;
    const shape = [[0, 0], [a, 0], [0, b]];
    const pieces = [
      piece(shape, pose(0, 0), pose(target, a)),
      piece(shape, pose(side, 0, Math.PI / 2), pose(target + side, 0, Math.PI / 2)),
      piece(shape, pose(side, side, Math.PI), pose(target + a, side, Math.PI)),
      piece(shape, pose(0, side, 3 * Math.PI / 2), pose(target + a, a, 3 * Math.PI / 2))
    ];
    const initialBoundary = box(0, 0, side), finalBoundary = box(target, 0, side);
    const c2 = [[a, 0], [side, a], [b, side], [0, b]];
    const a2 = box(target, 0, a), b2 = box(target + a, a, b);
    const c = lengths(shape)[1];
    const residualAreas = [area(c2), area(a2), area(b2)];
    return {
      pieces, initialBoundary, finalBoundary, title: 'Pythagorean dissection',
      scale: 31, offset: [96.5, 65], conclusion: 'c² = a² + b²',
      reveal: [{ polygon: c2, at: [3.5, 3.5], text: 'c²' }],
      finish: [{ polygon: a2, at: [11.5, 1.5], text: 'a²' },
        { polygon: b2, at: [15, 5], text: 'b²' }],
      checks: {
        initialPartition: partition(initialBoundary, [...pieces.map(p => rigid(p, 0)), c2]),
        finalPartition: partition(finalBoundary, [...pieces.map(p => rigid(p, 1)), a2, b2]),
        residualSquares: square(c2, c) && square(a2, a) && square(b2, b),
        equalResidualAreas: near(residualAreas[0], residualAreas[1] + residualAreas[2]),
        residualAreas
      }
    };
  }
  function triangleArea() {
    const base = 5, height = 3, skew = 1.5;
    const shape = [[0, 0], [base, 0], [skew, height]];
    const fixed = pose(0, 0);
    const pieces = [piece(shape, fixed), piece(shape, pose(10, 0), pose(base + skew, height, Math.PI))];
    const finalBoundary = [[0, 0], [base, 0], [base + skew, height], [skew, height]];
    const sides = edges(finalBoundary);
    const altitude = [[skew, 0], [skew, height]];
    const parallelogramArea = area(finalBoundary);
    const triangleArea = area(shape);
    return {
      pieces, finalBoundary, title: 'Area of a triangle',
      scale: 34, offset: [105, 88], conclusion: 'Triangle area = ½ × base × height',
      reveal: [], finish: [], altitude, baseAt: [base / 2, -.55], heightAt: [1.05, 1.25],
      checks: {
        finalPartition: partition(finalBoundary, pieces.map(p => rigid(p, 1))),
        parallelogram: [0, 1].every(i => near(Math.hypot(...sides[i].map((v, j) => v + sides[i + 2][j])), 0)),
        perpendicularAltitude: near(dot(sides[0], subtract(altitude[1], altitude[0])), 0),
        areaMatchesBaseHeight: near(parallelogramArea, base * height),
        areaDoubles: near(parallelogramArea, 2 * triangleArea),
        base, height, parallelogramArea, triangleArea
      }
    };
  }
  const construction = kind === 'pythagorean' ? pythagorean() : triangleArea();
  const { pieces, scale, offset, initialBoundary, finalBoundary } = construction;
  // Holds on either side of the rigid move give the two layouts time to read.
  const steps = [[0, 'setup'], [.125, 'reveal'], [.25, 'rigid'], [.75, 'pause'], [.875, 'conclusion']];
  const screen = ([x, y]) => [offset[0] + x * scale, offset[1] + y * scale];
  const polygon = (points, color, width, fill = 'none') =>
    path([...points, points[0]].map(screen), color, width, fill);
  const mark = ({ polygon: points, at, text }) =>
    polygon(points, blue, 1.6) + label(...screen(at), text, blue);
  const baseline = pieces.map(({ shape }) => ({ lengths: lengths(shape), area: area(shape) }));
  function frame(t) {
    const step = steps.findLastIndex(([start]) => t >= start);
    const stage = steps[step][1];
    const fraction = Math.max(0, Math.min(1, (t - steps[2][0]) / (steps[3][0] - steps[2][0])));
    const progress = fraction * fraction * (3 - 2 * fraction);
    const polygons = pieces.map(p => rigid(p, progress));
    const metrics = polygons.map((points, i) => {
      const measuredLengths = lengths(points), measuredArea = area(points);
      return {
        vertices: points, lengths: measuredLengths, area: measuredArea,
        lengthError: Math.max(...measuredLengths.map((length, j) => Math.abs(length - baseline[i].lengths[j]))),
        areaError: Math.abs(measuredArea - baseline[i].area)
      };
    });
    let svg = label(360, 26, construction.title, ink);
    if (initialBoundary) svg += polygon(initialBoundary, muted, 1.4);
    if (step >= 1) svg += polygon(finalBoundary, muted, 1.4);
    polygons.forEach((points, i) => {
      svg += '<g fill-opacity=".16">' + polygon(points, colors[i], 1.65, colors[i]) + '</g>';
    });
    const revealed = step >= 1;
    const concluded = step >= 4;
    if (revealed) {
      svg += construction.reveal.map(mark).join('');
      if (construction.altitude) {
        svg += path(construction.altitude.map(screen), ink, 1, 'none', '4 3')
          + label(...screen(construction.baseAt), 'b', ink)
          + label(...screen(construction.heightAt), 'h', ink);
      }
    }
    if (concluded) {
      svg += construction.finish.map(mark).join('')
        + label(360, 323, construction.conclusion, ink);
    }
    return {
      svg: '<g pointer-events="none">' + svg + '</g>',
      handles: [],
      observations: {
        kind, stage, progress, revealed, concluded, loopCloses: false,
        pieces: metrics, rigid: metrics.every(p => p.lengthError <= epsilon && p.areaError <= epsilon),
        endpointChecks: { ...construction.checks }
      }
    };
  }
  return { frame, drag: (_x, _y, state = {}) => state, poster: 1 };
};
