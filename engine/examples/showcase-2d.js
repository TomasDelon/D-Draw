import { label, line, circle, rect, path, el } from "../src/core.js";
import { arrow, arrowMarker, plane, plot, polyline, areaUnder } from "../src/geometry.js";
const pi = Math.PI;
const blue = { stroke: "#528ebc", "stroke-width": 2.3 }, orange = { stroke: "#cd9256", "stroke-width": 2.2 }, green = { stroke: "#58a398", "stroke-width": 2.2 }, purple = { stroke: "#9b86c8", "stroke-width": 2.1 };
const faint = { stroke: "currentColor", "stroke-opacity": 0.18, "stroke-width": 0.8 }, axis = { stroke: "currentColor", "stroke-opacity": 0.55, "stroke-width": 1.1 };
const dash = { stroke: "currentColor", "stroke-opacity": 0.43, "stroke-dasharray": "4 4" };
const mark = { fill: "currentColor", stroke: "none" };
const m = (tex, x, y, fontSize = 17, attrs = {}) => label(tex, x, y, { fontSize, attrs });
const text = (s, x, y) => m("\\text{" + s + "}", x, y, 13, { opacity: 0.7 });
const figs = [];
function figure(id, title, description, category, formula, draw) {
  const marker = "arrow-" + id;
  figs.push({ id, title, description, category, dimension: 2, scene: { viewBox: [0, 0, 520, 300], title, description, attrs: { stroke: "currentColor", fill: "none", "stroke-width": 1.2, "stroke-linecap": "round", "stroke-linejoin": "round" }, children: [arrowMarker(marker), m(formula, 260, 32, 20), ...draw(marker)] } });
}
function graph(marker, origin, xUnit, yUnit, xr, yr, step = 1) {
  const p = plane(origin, xUnit, yUnit), nodes = [];
  for (let x = Math.ceil(xr[0] / step) * step; x <= xr[1] + 1e-8; x += step) {
    if (Math.abs(x) < 1e-8) continue;
    nodes.push(line(...p([x, yr[0]]), ...p([x, yr[1]]), faint));
  }
  for (let y = Math.ceil(yr[0] / step) * step; y <= yr[1] + 1e-8; y += step) {
    if (Math.abs(y) < 1e-8) continue;
    nodes.push(line(...p([xr[0], y]), ...p([xr[1], y]), faint));
  }
  nodes.push(arrow(p([xr[0], 0]), p([xr[1], 0]), marker, axis), arrow(p([0, yr[0]]), p([0, yr[1]]), marker, axis));
  const X = p([xr[1], 0]), Y = p([0, yr[1]]);
  nodes.push(m("x", X[0] + 10, X[1] + 12, 13), m("y", Y[0] - 10, Y[1] + 1, 13));
  return { p, nodes };
}
function fun(fn, domain, p, attrs = blue, segments = 160) {
  return plot({ fn, domain, project: p, segments, precision: 3 }, attrs);
}
function param(fn, domain, p, attrs = blue, n = 160) {
  return polyline(Array.from({ length: n + 1 }, (_, i) => p(fn(domain[0] + (domain[1] - domain[0]) * i / n))), false, attrs);
}
function pt(p, r = 3.6, attrs = mark) {
  return circle(...p, r, attrs);
}
figure("tangent", "Derivative and tangent", "The tangent slope is computed from f'(1); the point lies exactly on both curves.", "Analysis", "f(x)=x^2,\\quad f'(1)=2", (marker) => {
  const { p, nodes } = graph(marker, [238, 222], 66, 42, [-2.8, 3.8], [-1.2, 3.8]);
  const f = (x) => x * x, a = 1, slope = 2;
  return [...nodes, fun(f, [-1.86, 1.86], p), fun((x) => f(a) + slope * (x - a), [-0, 2.3], p, orange), pt(p([a, f(a)])), m("P(1,1)", p([1, 1])[0] + 30, p([1, 1])[1] + 2, 15), m("y=2x-1", 385, 95, 16), m("f(x)", 117, 100, 16)];
});
figure("taylor", "Taylor approximation", "Near zero, cubic and quintic Taylor polynomials approximate sin(x).", "Analysis", "\\sin x\\approx x-\\frac{x^3}{3!}+\\frac{x^5}{5!}", (marker) => {
  const { p, nodes } = graph(marker, [260, 160], 62, 67, [-3.4, 3.4], [-1.55, 1.55]);
  const sin = Math.sin, t3 = (x) => x - x ** 3 / 6, t5 = (x) => t3(x) + x ** 5 / 120;
  return [...nodes, fun(sin, [-3.25, 3.25], p, blue), fun(t3, [-2.9, 2.9], p, { ...orange, "stroke-dasharray": "5 3" }), fun(t5, [-3.15, 3.15], p, green), m("\\sin x", 95, 61, 15, { color: blue.stroke }), m("T_3", 220, 61, 15, { color: orange.stroke }), m("T_5", 310, 61, 15, { color: green.stroke })];
});
figure("critical-points", "Stationary points", "A cubic has a local maximum at \u22121 and a local minimum at 1.", "Analysis", "f(x)=x^3-3x,\\quad f'(x)=3(x^2-1)", (marker) => {
  const { p, nodes } = graph(marker, [260, 165], 85, 35, [-2.4, 2.4], [-3, 3]);
  return [...nodes, fun((x) => x ** 3 - 3 * x, [-2.08, 2.08], p), ...[-1, 1].flatMap((x) => {
    const y = x ** 3 - 3 * x, q = p([x, y]);
    return [pt(q), line(q[0] - 28, q[1], q[0] + 28, q[1], orange), m(x === -1 ? "(-1,2)" : "(1,-2)", q[0] + (x === -1 ? -34 : 35), q[1] + (x === -1 ? -12 : 20), 15)];
  })];
});
figure("fourier", "Fourier partial sum", "A truncated odd-harmonic Fourier series approximates a square wave.", "Analysis", "S_5(x)=\\frac4\\pi\\left(\\sin x+\\frac{\\sin3x}{3}+\\frac{\\sin5x}{5}\\right)", (marker) => {
  const { p, nodes } = graph(marker, [260, 165], 63, 68, [-3.6, 3.6], [-1.5, 1.5]);
  const square = (x) => Math.sign(Math.sin(x)), sum = (x) => 4 / pi * (Math.sin(x) + Math.sin(3 * x) / 3 + Math.sin(5 * x) / 5);
  return [...nodes, ...[[-3.4, -pi], [-pi, 0], [0, pi], [pi, 3.4]].map(([a, b]) => line(...p([a, square((a + b) / 2)]), ...p([b, square((a + b) / 2)]), { ...orange, "stroke-dasharray": "6 4" })), fun(sum, [-3.4, 3.4], p), m("S_5", 443, 96, 16, { color: blue.stroke })];
});
figure("newton", "Newton iteration", "The tangent at x\u2080 meets the x-axis at the next Newton iterate.", "Numerical analysis", "x_{n+1}=x_n-\\frac{f(x_n)}{f'(x_n)}", (marker) => {
  const { p, nodes } = graph(marker, [85, 224], 142, 35, [-0.3, 2.8], [-2.05, 4.7]);
  const f = (x) => x * x - 2, x0 = 2, x1 = x0 - f(x0) / (2 * x0), P = p([x0, f(x0)]);
  return [...nodes, fun(f, [0, 2.58], p), fun((x) => f(x0) + 2 * x0 * (x - x0), [1.05, 2.65], p, orange), line(...P, ...p([x0, 0]), dash), pt(P), pt(p([x1, 0]), 4, { fill: orange.stroke, stroke: "none" }), m("x_0", p([x0, 0])[0] + 8, 248, 16), m("x_1", p([x1, 0])[0] - 10, 248, 16), m("\\sqrt2", p([Math.sqrt(2), 0])[0] - 22, 207, 14)];
});
figure("slope-field", "Slope field", "Line elements follow y\u2032 = x \u2212 y; three exact solution curves share the field.", "Differential equations", "y'=x-y,\\qquad y=x-1+Ce^{-x}", (marker) => {
  const { p, nodes } = graph(marker, [260, 167], 67, 42, [-3.2, 3.2], [-2.65, 2.65]);
  const field = [];
  for (let x = -3; x <= 3; x += 0.5) for (let y = -2.4; y <= 2.4 + 1e-9; y += 0.6) {
    const q = p([x, y]), dx = 67, dy = -42 * (x - y), n = Math.hypot(dx, dy);
    field.push(line(q[0] - 6 * dx / n, q[1] - 6 * dy / n, q[0] + 6 * dx / n, q[1] + 6 * dy / n, { stroke: "currentColor", "stroke-opacity": 0.26, "stroke-width": 1.2 }));
  }
  const curves = [];
  for (const [C, style] of [[0.25, blue], [1, orange], [2, green]]) {
    let pts = [];
    for (let i = 0; i <= 320; i++) {
      const x = -3 + 6 * i / 320, y = x - 1 + C * Math.exp(-x);
      if (Math.abs(y) <= 2.65) pts.push(p([x, y]));
      else if (pts.length) {
        curves.push(polyline(pts, false, style));
        pts = [];
      }
    }
    if (pts.length) curves.push(polyline(pts, false, style));
  }
  return [...nodes, ...field, ...curves];
});
figure("phase-portrait", "Harmonic oscillator", "The vector field is tangent to the energy contours, which are closed orbits.", "Differential equations", "\\dot{x}=y,\\quad\\dot{y}=-x,\\quad x^2+y^2=C", (marker) => {
  const { p, nodes } = graph(marker, [260, 169], 43, 43, [-4.5, 4.5], [-2.65, 2.65]);
  const field = [];
  for (let x = -4; x <= 4; x++) for (let y = -2; y <= 2; y++) {
    if (x === 0 && y === 0) continue;
    const q = p([x, y]), n = Math.hypot(x, y), dx = 17 * y / n, dy = 17 * x / n;
    field.push(arrow([q[0] - dx / 2, q[1] - dy / 2], [q[0] + dx / 2, q[1] + dy / 2], marker, { ...axis, "stroke-opacity": 0.35 }));
  }
  return [...nodes, ...field, ...[0.9, 1.6, 2.3].map((r) => circle(...p([0, 0]), r * 43, blue)), pt(p([0, 0])), m("E", 372, 100, 15)];
});
figure("complex-plane", "Polar form of a complex number", "A complex number is represented by its Cartesian coordinates, magnitude and argument.", "Complex analysis", "z=a+bi=re^{i\\theta}", (marker) => {
  const { p, nodes } = graph(marker, [210, 213], 70, 70, [-1.9, 3.4], [-0.7, 2.2]);
  const a = 2, b = 1.5, q = p([a, b]), o = p([0, 0]);
  const angle = Math.atan2(b, a);
  return [...nodes, line(...q, ...p([a, 0]), dash), line(...q, ...p([0, b]), dash), arrow(o, q, marker, blue), pt(q), param((t) => [0.55 * Math.cos(t), 0.55 * Math.sin(t)], [0, angle], p, orange, 40), m("\\theta", o[0] + 52, o[1] - 14, 16), m("r", 291, 154, 17), m("z", q[0] + 14, q[1] - 10, 18), m("a", q[0], 232, 16), m("b", o[0] - 13, q[1] + 4, 16)];
});
figure("complex-square", "Complex squaring map", "The square map sends straight coordinate lines to parabolic arcs, illustrating conformal geometry away from zero.", "Complex analysis", "w=z^2=(x^2-y^2)+2ixy", (marker) => {
  const p = plane([126, 167], 78), q = plane([394, 167], 48), nodes = [];
  const sq = ([x, y]) => [x * x - y * y, 2 * x * y];
  for (let k = -1; k <= 1.001; k += 0.25) {
    const style = { stroke: k === 0 ? "currentColor" : "#528ebc", "stroke-opacity": k === 0 ? 0.8 : 0.55, "stroke-width": k === 0 ? 1.5 : 1 };
    nodes.push(line(...p([k, -1]), ...p([k, 1]), style), param((t) => sq([k, t]), [-1, 1], q, style, 70));
    const other = { stroke: k === 0 ? "currentColor" : "#cd9256", "stroke-opacity": k === 0 ? 0.8 : 0.55, "stroke-width": k === 0 ? 1.5 : 1 };
    nodes.push(line(...p([-1, k]), ...p([1, k]), other), param((t) => sq([t, k]), [-1, 1], q, other, 70));
  }
  return [...nodes, arrow([231, 167], [283, 167], marker, axis), m("z", 126, 274, 17), m("w", 394, 274, 17), m("z\\mapsto z^2", 257, 150, 13)];
});
figure("roots-unity", "Roots of unity", "The six sixth roots of unity form a regular hexagon in the complex plane.", "Complex analysis", "z_k=e^{2\\pi ik/6},\\qquad k=0,\\ldots,5", (marker) => {
  const p = plane([260, 170], 91), pts = Array.from({ length: 6 }, (_, k) => [Math.cos(k * pi / 3), Math.sin(k * pi / 3)]);
  return [arrow([137, 170], [391, 170], marker, axis), arrow([260, 285], [260, 54], marker, axis), circle(...p([0, 0]), 91, axis), polyline(pts.map(p), true, blue), ...pts.flatMap((v, k) => {
    const a = p(v), b = p([v[0] * 1.17, v[1] * 1.17]);
    return [pt(a), m("z_" + k, b[0], b[1] + 4, 14)];
  })];
});
figure("eigenvectors", "Eigenvectors and eigenvalues", "A diagonal linear map stretches e\u2081 by 2 and compresses e\u2082 by 1/2.", "Linear algebra", "A=\\begin{pmatrix}2&0\\\\0&1/2\\end{pmatrix}", (marker) => {
  const p = plane([130, 179], 69), q = plane([372, 179], 52);
  return [
    arrow([39, 179], [222, 179], marker, axis),
    arrow([130, 261], [130, 85], marker, axis),
    arrow([255, 179], [486, 179], marker, axis),
    arrow([372, 261], [372, 85], marker, axis),
    circle(130, 179, 69, { ...blue, fill: "#528ebc", "fill-opacity": 0.08 }),
    el("ellipse", { cx: 372, cy: 179, rx: 104, ry: 26, ...blue, fill: "#528ebc", "fill-opacity": 0.08 }),
    arrow(p([0, 0]), p([1, 0]), marker, orange),
    arrow(p([0, 0]), p([0, 1]), marker, green),
    arrow(q([0, 0]), q([2, 0]), marker, orange),
    arrow(q([0, 0]), q([0, 0.5]), marker, green),
    m("e_1", 209, 197, 15),
    m("e_2", 143, 106, 15),
    m("2e_1", 474, 201, 15),
    m("\\tfrac12e_2", 385, 145, 15),
    arrow([226, 133], [264, 133], marker, axis),
    m("A", 246, 122, 16)
  ];
});
figure("regression", "Least-squares regression", "The fitted line is calculated from the displayed data; residuals are shown vertically.", "Statistics", "\\widehat y=\\widehat\\beta_0+\\widehat\\beta_1x", (marker) => {
  const data = [[0.3, 1.1], [0.8, 1.6], [1.3, 1.4], [1.8, 2.4], [2.3, 2], [2.8, 3.1], [3.3, 2.9], [3.8, 3.8], [4.3, 3.4], [4.8, 4.3], [5.3, 4]];
  const n = data.length, mx = data.reduce((s, p2) => s + p2[0], 0) / n, my = data.reduce((s, p2) => s + p2[1], 0) / n, b = data.reduce((s, [x, y]) => s + (x - mx) * (y - my), 0) / data.reduce((s, [x]) => s + (x - mx) ** 2, 0), a = my - b * mx;
  const { p, nodes } = graph(marker, [57, 254], 77, 39, [-0.1, 5.75], [-0.1, 5.1]);
  return [...nodes, fun((x) => a + b * x, [0, 5.55], p, orange), ...data.flatMap(([x, y]) => [line(...p([x, y]), ...p([x, a + b * x]), dash), pt(p([x, y]), 3.7, { fill: blue.stroke, stroke: "none" })]), m("\\widehat y=" + a.toFixed(2) + "+" + b.toFixed(2) + "x", 340, 72, 16)];
});
figure("normal-area", "Normal probability", "The shaded area is the probability that a standard normal variable falls between \u22121 and 1.", "Probability", "P(-1\\leq Z\\leq1)=\\int_{-1}^{1}\\varphi(x)\\,dx", (marker) => {
  const p = plane([260, 250], 61, 440), f = (x) => Math.exp(-x * x / 2) / Math.sqrt(2 * pi);
  const spec = { fn: f, domain: [-1, 1], project: p, segments: 100, precision: 3 };
  return [arrow([30, 250], [491, 250], marker, axis), arrow([260, 260], [260, 53], marker, axis), areaUnder(spec, 0, { fill: "#528ebc", "fill-opacity": 0.31, stroke: "none" }), fun(f, [-3.55, 3.55], p), ...[-1, 1].flatMap((x) => [line(...p([x, 0]), ...p([x, f(x)]), dash), m(String(x), p([x, 0])[0], 271, 15)]), m("\\approx0.6827", 260, 202, 18), m("z", 500, 267, 15)];
});
figure("histogram", "Histogram and density", "The bars are normalized by sample count and bin width; a Gaussian reference density is overlaid.", "Statistics", "h_j=\\frac{n_j}{n\\Delta x},\\quad\\sum_jh_j\\Delta x=1", (marker) => {
  const samples = [-2.6, -2.1, -1.8, -1.5, -1.4, -1.2, -1.1, -0.9, -0.9, -0.8, -0.7, -0.6, -0.5, -0.4, -0.3, -0.25, -0.2, -0.12, 0, 0.05, 0.1, 0.15, 0.22, 0.3, 0.38, 0.45, 0.5, 0.56, 0.64, 0.78, 0.85, 0.98, 1.1, 1.25, 1.4, 1.62, 1.9, 2.3, 2.55];
  const start = -3, step = 0.6, bins = Array(10).fill(0);
  samples.forEach((x) => bins[Math.floor((x - start) / step)]++);
  const p = plane([260, 251], 65, 385);
  return [arrow([41, 251], [488, 251], marker, axis), arrow([260, 260], [260, 54], marker, axis), ...bins.map((n, j) => {
    const [x, y] = p([start + j * step, n / samples.length / step]);
    return rect(x + 1, y, 65 * step - 2, 251 - y, { fill: "#528ebc", "fill-opacity": 0.26, stroke: "#528ebc", "stroke-opacity": 0.75 });
  }), fun((x) => Math.exp(-x * x / 2) / Math.sqrt(2 * pi), [-3.3, 3.3], p, orange), ...[-3, -2, -1, 0, 1, 2, 3].map((x) => m(String(x), p([x, 0])[0], 270, 13))];
});
figure("probability-tree", "Probability tree", "Conditional probabilities are carried along branches and multiplied along paths.", "Probability", "P(A\\cap B)=P(A)P(B\\mid A)", (marker) => {
  const root = [48, 167], a = [220, 112], b = [220, 225], ends = [[425, 76], [425, 148], [425, 201], [425, 272]], nodes = [];
  const branches = [[root, a, "0.6"], [root, b, "0.4"], [a, ends[0], "0.7"], [a, ends[1], "0.3"], [b, ends[2], "0.2"], [b, ends[3], "0.8"]];
  branches.forEach(([s, t, lab], i) => {
    nodes.push(line(...s, ...t, i === 0 || i === 2 ? blue : axis), m(lab, (s[0] + t[0]) / 2, (s[1] + t[1]) / 2 - 7, 16));
  });
  return [...nodes, ...[root, a, b, ...ends].map((p) => pt(p, 3)), m("A", 220, 101, 16), m("A^c", 220, 247, 16), ...ends.map((p, i) => m(i % 2 ? "B^c" : "B", p[0] + 19, p[1] + 5, 16)), m("0.42", 480, 80, 15, { color: blue.stroke }), m("0.18", 480, 152, 15), m("0.08", 480, 205, 15), m("0.32", 480, 276, 15)];
});
figure("shortest-path", "Weighted graph", "A shortest path is highlighted; its total edge weight is five.", "Graph theory", "d(A,D)=\\min_{p:A\\leadsto D}\\sum_{e\\in p}w(e)=5", (marker) => {
  const v = { A: [72, 166], B: [255, 89], C: [255, 243], D: [448, 166] };
  const edges = [["A", "B", 2, -8, -10], ["A", "C", 4, -8, 18], ["B", "D", 3, 6, -10], ["C", "D", 2, 6, 18], ["B", "C", 3, 18, 0]];
  const selected = (a, b) => a === "A" && b === "B" || a === "B" && b === "D";
  return [...edges.flatMap(([a, b, w, dx, dy]) => {
    const p = v[a], q = v[b], style = selected(a, b) ? { ...blue, "stroke-width": 3 } : axis;
    return [line(...p, ...q, style), m(String(w), (p[0] + q[0]) / 2 + dx, (p[1] + q[1]) / 2 + dy, 17)];
  }), ...Object.entries(v).flatMap(([s, p]) => [circle(...p, 19, { fill: "var(--figure-bg,#ffffff)", stroke: "currentColor", "stroke-width": 1.4 }), m(s, p[0], p[1] + 6, 20)])];
});
figure("automaton", "Deterministic finite automaton", "This automaton accepts binary words containing an even number of ones.", "Theoretical computer science", "L=\\{w\\in\\{0,1\\}^*:|w|_1\\equiv0\\pmod2\\}", (marker) => {
  const a = [153, 175], b = [367, 175], ar = { "marker-end": "url(#" + marker + ")", ...blue };
  return [
    arrow([54, 175], [125, 175], marker, axis),
    path("M177 162 C235 106 285 106 343 162", ar),
    path("M343 190 C285 245 235 245 177 190", ar),
    path("M135 154 C88 65 212 65 171 154", { "marker-end": "url(#" + marker + ")", ...axis }),
    path("M349 154 C302 65 426 65 385 154", { "marker-end": "url(#" + marker + ")", ...axis }),
    circle(...a, 27),
    circle(...a, 22),
    circle(...b, 27),
    m("q_0", 153, 181, 20),
    m("q_1", 367, 181, 20),
    m("0", 153, 78, 17),
    m("0", 367, 78, 17),
    m("1", 260, 115, 17),
    m("1", 260, 245, 17)
  ];
});
figure("pascal", "Pascal's triangle", "Each interior coefficient is computed as the sum of the two above it.", "Combinatorics", "\\binom nk=\\binom{n-1}{k-1}+\\binom{n-1}{k}", (marker) => {
  const rows = [[1]];
  for (let n = 1; n < 6; n++) rows.push(Array.from({ length: n + 1 }, (_, k) => (rows[n - 1][k - 1] ?? 0) + (rows[n - 1][k] ?? 0)));
  const pos = (n, k) => [260 + (k - n / 2) * 66, 71 + n * 40];
  const nodes = [];
  for (let n = 1; n < rows.length; n++) for (let k = 0; k <= n; k++) {
    if (k > 0) nodes.push(line(...pos(n - 1, k - 1), ...pos(n, k), faint));
    if (k < n) nodes.push(line(...pos(n - 1, k), ...pos(n, k), faint));
  }
  for (let n = 0; n < rows.length; n++) for (let k = 0; k <= n; k++) {
    const p = pos(n, k), highlight = n === 5 && k === 2 || n === 4 && (k === 1 || k === 2);
    nodes.push(circle(...p, 15, { fill: highlight ? "#528ebc" : "var(--figure-bg,#ffffff)", "fill-opacity": 1, stroke: highlight ? "#528ebc" : "currentColor", "stroke-opacity": 0.65 }), m(String(rows[n][k]), p[0], p[1] + 5, 16, highlight ? { color: "#ffffff" } : {}));
  }
  return nodes;
});
figure("sierpinski", "Sierpi\u0144ski triangle", "Repeatedly removing the middle triangle produces a self-similar fractal.", "Fractal geometry", "S=\\bigcup_{k=1}^3f_k(S),\\qquad\\dim_H S=\\frac{\\log3}{\\log2}", () => {
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const recur = (a, b, c, n) => {
    if (n === 0) return [polyline([a, b, c], true, { fill: "#6ba49c", stroke: "none" })];
    const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a);
    return [...recur(a, ab, ca, n - 1), ...recur(ab, b, bc, n - 1), ...recur(ca, bc, c, n - 1)];
  };
  return recur([260, 58], [127, 288], [393, 288], 5);
});
const showcase2D = figs;
export {
  showcase2D
};
