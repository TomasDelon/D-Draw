import { circle, label, line, rect } from "../src/core.js";
import { areaUnder, arrow, arrowMarker, disk, diskIntersection, plane, plot, polyline, transform, tree } from "../src/geometry.js";
const dashed = { "stroke-dasharray": "5 4", "stroke-opacity": 0.5 };
const shade = { fill: "currentColor", "fill-opacity": 0.09 };
const dot = { fill: "currentColor", stroke: "none" };
const heavy = { "stroke-width": 2.1 };
function figure(id, title, description, draw) {
  const markerId = "arrow-" + id;
  return {
    id,
    title,
    description,
    scene: {
      viewBox: [0, 0, 520, 254],
      title,
      description,
      attrs: {
        role: "img",
        "aria-label": title,
        stroke: "currentColor",
        fill: "none",
        "stroke-width": 1.3,
        "stroke-linecap": "round",
        "stroke-linejoin": "round"
      },
      children: [arrowMarker(markerId), ...draw(markerId)]
    }
  };
}
const gaussian = figure(
  "normal",
  "Gaussian density",
  "Fractions, radicals, exponents and Greek symbols, positioned inside a mathematical plot.",
  (marker) => {
    const baseline = 212, center = 260, unit = 61, peak = 130;
    const normalizer = Math.sqrt(2 * Math.PI);
    const project = plane([center, baseline], unit, peak * normalizer);
    const density = (x) => Math.exp(-x * x / 2) / normalizer;
    const ticks = [-3, -2, -1, 1, 2, 3].flatMap((n) => {
      const [x] = project([n, 0]);
      return [line(x, baseline - 4, x, baseline + 4), label(String(n), x, 233, { fontSize: 13 })];
    });
    return [
      arrow([32, baseline], [489, baseline], marker),
      arrow([center, 226], [center, 48], marker),
      plot({ fn: density, domain: [-3.3, 3.3], segments: 132, project, precision: 2 }, heavy),
      line(center, baseline - peak, 55, baseline - peak, dashed),
      label("\\frac{1}{\\sqrt{2\\pi}}", 49, baseline - peak + 4, { fontSize: 17, anchor: "end" }),
      label("\\varphi(x)=\\frac{1}{\\sqrt{2\\pi}}e^{-x^2/2}", 260, 30, { fontSize: 23 }),
      ...ticks,
      label("0", center, 233, { fontSize: 13 }),
      label("x", 500, 216, { fontSize: 16 }),
      label("\\varphi(x)", 270, 60, { fontSize: 14, anchor: "start" })
    ];
  }
);
const ball = figure("ball", "Open ball", "Norms, subscripts, set-builder notation and inequalities.", () => {
  const center = [171, 141], inside = [202, 107], outside = [271, 160];
  const [x, y] = center, radius = 75;
  return [
    label("B(x,r)=\\{y\\in\\mathbb R^2:\\|y-x\\|_2<r\\}", 260, 30, { fontSize: 20 }),
    disk({ center, radius }, { ...shade, "stroke-dasharray": "5 4" }),
    line(x, y, x + radius, y, heavy),
    line(x, y, ...inside, dashed),
    ...[center, inside, outside].map((point) => circle(...point, 3.5, dot)),
    label("x", x - 7, y + 20, { fontSize: 18 }),
    label("y", inside[0] + 4, inside[1] - 10, { fontSize: 18 }),
    label("z", outside[0] + 11, outside[1] + 6, { fontSize: 18 }),
    label("r", x + 40, y - 9, { fontSize: 17 }),
    label("\\|y-x\\|_2<r", 374, 112, { fontSize: 19 }),
    label("\\|z-x\\|_2>r", 374, 171, { fontSize: 19 }),
    label("\\partial B(x,r)\\cap B(x,r)=\\varnothing", 171, 237, { fontSize: 15 })
  ];
});
const integral = figure(
  "integral",
  "Definite integral",
  "Integral signs, limits and a fraction directly in the diagram.",
  (marker) => {
    const ox = 64, oy = 210, dx = 225, dy = 140;
    const parabola = { fn: (x) => x * x, project: plane([ox, oy], dx, dy), segments: 80, precision: 2 };
    return [
      arrow([ox - 10, oy], [482, oy], marker),
      arrow([ox, oy + 11], [ox, 44], marker),
      areaUnder({ ...parabola, domain: [0, 1] }, 0, { ...shade, stroke: "none" }),
      plot({ ...parabola, domain: [0, 1.08] }, heavy),
      line(ox + dx, oy, ox + dx, oy - dy, dashed),
      line(ox, oy - dy, ox + dx, oy - dy, dashed),
      label("\\int_0^1 x^2\\,\\mathrm dx=\\frac{1}{3}", 260, 30, { fontSize: 23 }),
      label("1", ox + dx, 232, { fontSize: 15 }),
      label("0", ox - 12, oy + 20, { fontSize: 15 }),
      label("1", ox - 12, oy - dy + 5, { fontSize: 15, anchor: "end" }),
      label("x", 497, 215, { fontSize: 17 }),
      label("y", ox + 19, 50, { fontSize: 17 }),
      label("y=x^2", 346, 91, { fontSize: 18 }),
      label("A=\\frac13", 229, 190, { fontSize: 18 })
    ];
  }
);
const matrix = figure(
  "matrix",
  "Linear transformation",
  "A genuine matrix expression, vector labels and map notation.",
  (marker) => {
    const from = plane([96, 194], 54), to = plane([358, 194], 54);
    const shear = [[1, 1], [0, 1]];
    const entries = shear.map((row) => row.join("&")).join("\\\\");
    const square = [[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]];
    const basis = [[1, 0], [0, 1]];
    return [
      label("A=\\begin{pmatrix}" + entries + "\\end{pmatrix}", 260, 37, { fontSize: 22 }),
      arrow([66, 194], [196, 194], marker),
      arrow([96, 206], [96, 91], marker),
      arrow([328, 194], [503, 194], marker),
      arrow([358, 206], [358, 91], marker),
      polyline(square.map(from), true, shade),
      polyline(square.map((p) => to(transform(shear, p))), true, shade),
      ...basis.map((v) => arrow(from([0, 0]), from(v), marker, heavy)),
      ...basis.map((v) => arrow(to([0, 0]), to(transform(shear, v)), marker, heavy)),
      arrow([217, 150], [302, 150], marker),
      label("v\\mapsto Av", 259, 138, { fontSize: 17 }),
      label("e_1", 130, 217, { fontSize: 16 }),
      label("e_2", 80, 156, { fontSize: 16 }),
      label("Ae_1", 385, 217, { fontSize: 16 }),
      label("Ae_2", 406, 132, { fontSize: 16 }),
      label("\\mathbb R^2", 110, 243, { fontSize: 15 }),
      label("\\mathbb R^2", 409, 243, { fontSize: 15 })
    ];
  }
);
const probability = figure(
  "probability",
  "Set intersection",
  "Set operators and conditional probability fractions.",
  () => {
    const a = { center: [205, 141], radius: 70 };
    const b = { center: [315, 141], radius: 70 };
    return [
      label("P(A\\mid B)=\\frac{P(A\\cap B)}{P(B)}", 260, 30, { fontSize: 23 }),
      rect(74, 58, 372, 166, { rx: 4, "stroke-opacity": 0.55 }),
      disk(a),
      disk(b),
      ...diskIntersection(a, b, "prob-clip", shade),
      label("A", 160, 105, { fontSize: 18 }),
      label("B", 360, 105, { fontSize: 18 }),
      label("\\Omega", 431, 82, { fontSize: 17 }),
      line(260, 141, 260, 184, dashed),
      label("A\\cap B", 260, 205, { fontSize: 18 }),
      label("P(B)>0", 260, 246, { fontSize: 15 })
    ];
  }
);
const recursion = figure(
  "recursion",
  "Recursive tree size",
  "Typeset subscripts, function notation and recursively computed labels.",
  () => {
    const root = { at: [260, 73], children: [
      { at: [154, 134] },
      { at: [366, 134], children: [{ at: [314, 197] }, { at: [418, 197] }] }
    ] };
    return [
      label("s(T)=1+s(T_1)+s(T_2)", 260, 27, { fontSize: 23 }),
      ...tree(root, ({ at: [x, y] }, size) => [
        circle(x, y, 18, { fill: "var(--figure-bg,#ffffff)" }),
        label(String(size), x, y + 5, { fontSize: 19 })
      ]),
      label("T", 260, 105, { fontSize: 15 }),
      label("T_1", 154, 163, { fontSize: 15 }),
      label("T_2", 366, 163, { fontSize: 15 }),
      label("1+1+3=5", 260, 243, { fontSize: 20 })
    ];
  }
);
const gallery = [gaussian, ball, integral, matrix, probability, recursion];
export {
  gallery
};
