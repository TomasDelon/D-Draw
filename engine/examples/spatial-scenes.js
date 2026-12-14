import { label, circle } from "../src/core.js";
import { arrow, arrowMarker } from "../src/geometry.js";
import { Scene3D, add, mul, cross, unit, sphere, torus, mobius, trefoil, klein } from "../src/geometry3d.js";
const pi = Math.PI, tau = 2 * pi;
const blue = { stroke: "#477eaa", "stroke-width": 2.5 }, gold = { stroke: "#ce934e", "stroke-width": 2.5 }, teal = { stroke: "#459d94", "stroke-width": 2.4 };
const muted = { stroke: "currentColor", "stroke-opacity": 0.42, "stroke-width": 1, "stroke-dasharray": "4 4" };
const defaultCamera = { azimuth: -0.92, elevation: 0.44 };
const m = (tex, x, y, fontSize = 17) => label(tex, x, y, { fontSize });
export function figure(id, title, description, category, formula, s, initial = defaultCamera, overlay) {
  const glass = /* @__PURE__ */ new Set(["viviani","spherical-spiral","cone-spiral","hyperboloid","sphere-grid", "sphere-section", "cylindrical-helix", "mobius", "torus-cycles", "torus-knot", "klein", "sphere-geodesic"]);
  const materialDefault = glass.has(id) ? "translucent" : id === "triangulated-sphere" ? "wireframe" : "shaded";
  let preview;
  function materialScene(material, cam = initial, zoom = 1, moving = false, tracks) {
    if (moving && !preview) preview = s.preview();
    const model = moving ? preview : s;
    const r = model.render(cam, [260-192*zoom, 163.5-106.5*zoom, 384*zoom, 213*zoom], { material });
    if (tracks) {
      // Use the full-resolution geometry, projected through the same camera as the poster.
      if (id !== "triangulated-sphere" && s.segments.length) {
        let previous, track;
        for (const {a,b,attrs} of s.segments) {
          if (a !== previous) {
            track = {points:[r.project(a)],color:attrs.stroke};
            tracks.push(track);
          }
          track.points.push(r.project(b));
          previous = b;
        }
      } else {
        const {fn,o} = s.sources[0];
        const points = [];
        for(let i=0;i<=240;i++){
          const t=o.u[0]+(o.u[1]-o.u[0])*i/240;
          const p=o.meshU===0 ? mul(add(fn(t,0),fn(t,pi)),.5) : fn(t,(o.v[0]+o.v[1])/2);
          points.push(r.project(p));
        }
        tracks.push({points,color:"#ce934e"});
      }
    }
    const origin = [34, 262];
    const marker = "triad-" + id;
    const triad = [arrowMarker(marker)];
    // Tilt the full-length guide first. Scaling an already rounded unit
    // projection can move the endpoint by one ulp between math libraries.
    const length = 23, tilt = length * Math.sin(cam.elevation);
    const x = Math.cos(cam.azimuth), y = Math.sin(cam.azimuth);
    for (const [dx, dy, t] of [[-length*y, tilt*x, "x"], [length*x, tilt*y, "y"], [0, -length*Math.cos(cam.elevation), "z"]]) {
      const end = [origin[0] + dx, origin[1] + dy];
      triad.push(arrow(origin, end, marker, { "stroke-opacity": 0.55, "stroke-width": 0.9 }), label(t, end[0] + 7 * Math.sign(dx || 1), end[1] + (dy < 0 ? -3 : 10), { fontSize: 11, attrs: { opacity: 0.65 } }));
    }
    return { viewBox: [0, 0, 520, 300], title, description, attrs: { stroke: "currentColor", fill: "none", "stroke-width": 1.15, "stroke-linecap": "round", "stroke-linejoin": "round" }, children: [m(formula, 260, 32, 20), ...r.nodes, ...triad, ...overlay?.(r) ?? []] };
  }
  return { id, title, description, category, dimension: 3, get scene(){return materialScene(materialDefault)}, materialScene, materialDefault, camera:initial, spatialModel: () => ({ ...s.toInteractive(initial), id, title, description, formula: id === "helix" ? String.raw`\gamma_s(t)=(\cos t,\sin t,(1-s)(t/(2\pi)-5/4)),\quad s\in[0,1]` : formula }) };
}
export function surface(fn, u, v, palette = "blue", nu = 36, nv = 24) {
  return new Scene3D().addSurface(fn, { u, v, nu, nv, meshU: 6, meshV: 4, palette });
}
function pointLabel(r, p, tex, dx = 13, dy = -8) {
  const [x, y] = r.project(p);
  return [circle(x, y, 3, { fill: "currentColor", stroke: "none" }), m(tex, x + dx, y + dy, 15)];
}
export function spatialFigures(id) {
const figures = [];
const push = (f) => figures.push(f);
const bowl = (x, y) => [x, y, (x * x + y * y) / 2];
if (!id || id === "paraboloid") push(figure("paraboloid", "Elliptic paraboloid", "A smooth graph over a square domain, with sampled surface normals and parameter grid.", "Surfaces", "z=\\frac{x^2+y^2}{2}", surface(bowl, [-1.6, 1.6], [-1.6, 1.6])));
if (!id || id === "saddle") push(figure("saddle", "Hyperbolic paraboloid", "Opposite principal curvatures; the saddle has both rising and falling sections.", "Surfaces", "z=\\frac{x^2-y^2}{2}", surface((x, y) => [x, y, (x * x - y * y) / 2], [-1.7, 1.7], [-1.7, 1.7], "violet")));
if (!id || id === "sphere-grid") push(figure("sphere-grid", "Sphere", "Longitude and latitude curves on an orthogonally projected sphere.", "Surfaces", "x^2+y^2+z^2=1", surface(sphere(), [0, tau], [-pi / 2, pi / 2], "blue", 72, 36), { azimuth: -0.7, elevation: 0.34 }));
if (!id || id === "cone") push(figure("cone", "Circular cone", "A ruled surface; the rings and generating lines are computed from its parametrization.", "Surfaces", "x^2+y^2=z^2,\\quad z\\geq0", surface((u, v) => [v * Math.cos(u), v * Math.sin(u), v], [0, tau], [0, 2], "gold", 60, 24)));
if (!id || id === "tangent-plane") {
  const s = surface(bowl, [-1.6, 1.6], [-1.6, 1.6], "blue");
  const p = [0.7, -0.3, 0.29];
  s.addSurface((u, v) => [p[0] + u, p[1] + v, p[2] + p[0] * u + p[1] * v], { u: [-1.1, 1.1], v: [-1.05, 1.05], nu: 12, nv: 12, meshU: 12, meshV: 12, palette: "gold", opacity: 0.44 }).addPoint(p, 4);
  push(figure("tangent-plane", "Tangent plane", "The plane is computed from the partial derivatives at the marked surface point.", "Multivariable calculus", "z=z_0+x_0(x-x_0)+y_0(y-y_0)", s, { azimuth: -1.04, elevation: 0.46 }, (r) => pointLabel(r, p, "P", 14, -13)));
}
if (!id || id === "sphere-section") {
  const s = surface(sphere(), [0, tau], [-pi / 2, pi / 2], "blue", 72, 36);
  const h = 0.38, rad = Math.sqrt(1 - h * h);
  s.addSurface((u, v) => [u, v, h], { u: [-1.18, 1.18], v: [-1.18, 1.18], nu: 16, nv: 16, meshU: 16, meshV: 16, palette: "gold", opacity: 0.28 });
  s.addCurve((t) => [rad * 1.005 * Math.cos(t), rad * 1.005 * Math.sin(t), h + 3e-3], { domain: [0, tau], segments: 160, attrs: gold, bias: 0.012 });
  push(figure("sphere-section", "Plane section of a sphere", "The intersection with z = h is a circle of radius \u221A(1 \u2212 h\xB2).", "Multivariable calculus", "x^2+y^2=1-h^2,\\quad z=h", s, { azimuth: -0.8, elevation: 0.35 }));
}
if (!id || id === "orthogonal-projection") {
  const s = new Scene3D();
  const a = [1.6, 0.1, 0.4], b = [-0.3, 1.35, 0.8], p = add(mul(a, 0.5), mul(b, 0.48)), n = unit(cross(a, b)), q = add(p, mul(n, 1.25));
  s.addSurface((u, v) => add(mul(a, u), mul(b, v)), { u: [-0.4, 1.1], v: [-0.4, 1.1], nu: 16, nv: 16, meshU: 4, meshV: 4, palette: "teal", opacity: 0.8 });
  const O = [0, 0, 0];
  s.addSegment(O, a, blue, 0.025).addSegment(O, b, gold, 0.025).addSegment(p, q, { ...muted, "stroke-width": 1.8 }).addPoint(q, 4).addPoint(p, 3);
  push(figure("orthogonal-projection", "Orthogonal projection", "A point, its orthogonal projection onto a plane, and two spanning vectors.", "Linear algebra", "q-p\\perp\\operatorname{span}(a,b)", s, { azimuth: -1.2, elevation: 0.48 }, (r) => [...pointLabel(r, a, "a", 13, 8), ...pointLabel(r, b, "b", -13, -7), ...pointLabel(r, q, "q", 12, -8), ...pointLabel(r, p, "p", 10, 16)]));
}
const helix = (t) => [Math.cos(t), Math.sin(t), t / (2 * pi) - 1.25];
if (!id || id === "helix") {
  const s = new Scene3D().addCurve(helix, { domain: [0, 5 * pi], segments: 240, attrs: { ...blue, "stroke-width": 2.8 } }).addSegment([0, 0, -1.45], [0, 0, 1.45], muted);
  push(figure("helix", "Circular helix", "A spatial curve with constant radius and constant vertical pitch.", "Spatial curves", "\\gamma(t)=(\\cos t,\\sin t,t/(2\\pi)-5/4)", s, { azimuth: -0.75, elevation: 0.23 }));
}
if (!id || id === "cylindrical-helix") {
  const s = surface((u, v) => [Math.cos(u), Math.sin(u), v], [0, tau], [-1.25, 1.25], "neutral", 72, 30);
  s.addCurve((t) => [1.012 * Math.cos(t), 1.012 * Math.sin(t), t / (2 * pi) - 1.25], { domain: [0, 5 * pi], segments: 280, attrs: { ...gold, "stroke-width": 3 }, bias: 0.015 });
  push(figure("cylindrical-helix", "Curve on a cylinder", "The helix is plotted on the cylinder itself, with depth-ordered occlusion.", "Spatial curves", "x^2+y^2=1,\\quad z=t/(2\\pi)-5/4", s, { azimuth: -0.7, elevation: 0.21 }));
}
if (!id || id === "trefoil") {
  const s = new Scene3D().addTube(trefoil, { domain: [0, tau], segments: 192, radial: 14, radius: 0.2, palette: "teal" });
  push(figure("trefoil", "Trefoil knot", "A smooth tube follows the exact closed trefoil parametrization, separating over- and under-crossings.", "Topology", "\\gamma(t)=((2+\\cos3t)\\cos2t,\\ (2+\\cos3t)\\sin2t,\\ \\sin3t)", s, { azimuth: -0.6, elevation: 0.77 }));
}
if (!id || id === "lissajous") {
  const s = new Scene3D().addTube((t) => [Math.sin(3 * t + 0.4), Math.sin(4 * t), Math.sin(5 * t + 0.9)], { domain: [0, tau], segments: 240, radial: 10, radius: 0.035, palette: "violet" });
  push(figure("lissajous", "Spatial Lissajous curve", "Three independent oscillations form a closed space curve.", "Spatial curves", "\\gamma(t)=(\\sin(3t+0.4),\\sin4t,\\sin(5t+0.9))", s, { azimuth: -0.86, elevation: 0.4 }));
}
if (!id || id === "mobius") {
  const s = surface(mobius(), [0, tau], [-1, 1], "violet", 96, 20);
  s.addCurve((t) => mobius()(t, 1), { domain: [0, 2 * tau], segments: 260, attrs: { ...gold, "stroke-width": 2 }, bias: 9e-3 });
  push(figure("mobius", "M\xF6bius strip", "One half twist produces a non-orientable surface with a single boundary component.", "Topology", "(u,v)\\sim(u+2\\pi,-v)", s, { azimuth: -0.85, elevation: 0.61 }));
}
if (!id || id === "torus-cycles") {
  const tor = torus(), s = surface(tor, [0, tau], [0, tau], "blue", 84, 40);
  const outer = torus(2, 0.716);
  s.addCurve((t) => outer(t, 0), { domain: [0, tau], segments: 220, attrs: { ...gold, "stroke-width": 2.8 }, bias: 0.012 });
  s.addCurve((t) => outer(0.85, t), { domain: [0, tau], segments: 170, attrs: { stroke: "#3259a5", "stroke-width": 2.9 }, bias: 0.014 });
  push(figure("torus-cycles", "Torus and fundamental cycles", "A longitude and a meridian generate the two independent fundamental cycles.", "Topology", "\\pi_1(T^2)\\cong\\mathbb Z\\times\\mathbb Z", s, { azimuth: -0.65, elevation: 0.69 }));
}
if (!id || id === "torus-knot") {
  const tor = torus(), s = surface(tor, [0, tau], [0, tau], "neutral", 84, 40), outer = torus(2, 0.721);
  s.addCurve((t) => outer(2 * t, 3 * t), { domain: [0, tau], segments: 420, attrs: { stroke: "#a96b35", "stroke-width": 3 }, bias: 0.018 });
  push(figure("torus-knot", "Torus knot (2,3)", "A closed curve winds twice longitudinally and three times meridionally.", "Topology", "\\gamma(t)=X(2t,3t),\\quad X\\colon T^2\\to\\mathbb R^3", s, { azimuth: -0.8, elevation: 0.72 }));
}
if (!id || id === "klein") push(figure("klein", "Klein bottle", "A standard immersion in three-dimensional space. The surface necessarily intersects itself.", "Topology", "K\\looparrowright\\mathbb R^3", surface(klein, [0, tau], [0, tau], "violet", 100, 48), { azimuth: -1.05, elevation: 0.42 }));
if (!id || id === "sphere-geodesic") {
  const s = surface(sphere(), [0, tau], [-pi / 2, pi / 2], "blue", 72, 36);
  const a = [1, 0, 0], b = unit([0, 1, 0.65]);
  const great = (t) => add(mul(a, 1.008 * Math.cos(t)), mul(b, 1.008 * Math.sin(t)));
  s.addCurve(great, { domain: [0, tau], segments: 220, attrs: gold, bias: 0.012 });
  const p = great(-0.6), q = great(0.85);
  s.addPoint(p, 4).addPoint(q, 4);
  push(figure("sphere-geodesic", "Great-circle geodesic", "A plane through the center cuts the sphere along a great circle.", "Differential geometry", "\\gamma(t)=a\\cos t+b\\sin t,\\quad a\\perp b", s, { azimuth: 0.1, elevation: 0.34 }));
}
if (!id || id === "frenet") {
  const s = new Scene3D(), c = (t2) => [Math.cos(t2), Math.sin(t2), 0.28 * t2];
  s.addCurve(c, { domain: [-pi, pi], segments: 180, attrs: { ...blue, "stroke-width": 2.5 } });
  const t = 0.38, p = c(t), T = unit([-Math.sin(t), Math.cos(t), 0.28]), N = [-Math.cos(t), -Math.sin(t), 0], B = cross(T, N);
  const basis = [[T, "T", blue], [N, "N", gold], [B, "B", teal]];
  basis.forEach(([v, _, style]) => s.addSegment(p, add(p, mul(v, 0.95)), { ...style, "stroke-width": 3 }, 0.02));
  s.addPoint(p, 3.8);
  push(figure("frenet", "Frenet frame", "The tangent, principal normal and binormal are computed from the helix, not manually drawn.", "Differential geometry", "T=\\frac{\\gamma'}{\\|\\gamma'\\|},\\qquad B=T\\times N", s, { azimuth: -1.05, elevation: 0.24 }, (r) => {
    const nodes = [];
    for (const [v, t2, style] of basis) {
      const end = add(p, mul(v, 0.95)), q = r.project(end), start = r.project(p);
      nodes.push(arrowMarker("frenet-" + t2), arrow(start, q, "frenet-" + t2, style), label(t2, q[0] + (t2 === "N" ? -13 : 13), q[1] - 10, { fontSize: 17 }));
    }
    return nodes;
  }));
}
if (!id || id === "triangulated-sphere") {
  const s = new Scene3D().addSurface(sphere(), { u: [0, tau], v: [-pi / 2, pi / 2], nu: 24, nv: 12, meshU: 1, meshV: 1, palette: "teal" });
  const R = sphere(1.005);
  for (let i = 0; i < 24; i++) for (let j = 0; j < 12; j++) {
    const u = i * tau / 24, v = -pi / 2 + j * pi / 12;
    s.addSegment(R(u, v), R(u + tau / 24, v + pi / 12), { stroke: "#233c49", "stroke-width": 0.75, "stroke-opacity": 0.52 }, 6e-3);
  }
  push(figure("triangulated-sphere", "Triangulated sphere", "A sampled spherical mesh with diagonal edges connecting adjacent vertices.", "Topology", "\\chi(S^2)=2", s, { azimuth: -0.9, elevation: 0.38 }));
}
return figures;
}
