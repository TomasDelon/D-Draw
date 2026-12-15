import { line, path, circle } from "./core.js";
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => Math.hypot(...a);
const unit = (a) => {
  const n = norm(a);
  if (n < 1e-12) throw new Error("Zero direction");
  return mul(a, 1 / n);
};
const mean = (a) => mul(a.reduce(add, [0, 0, 0]), 1 / a.length);
const round = (v) => Number(v.toFixed(3));
function check(v) {
  if (!v.every(Number.isFinite)) throw Error("Nonfinite 3D point");
  return v;
}
function camera({ azimuth: a, elevation: b }) {
  const right = [-Math.sin(a), Math.cos(a), 0];
  const up = [-Math.sin(b) * Math.cos(a), -Math.sin(b) * Math.sin(a), Math.cos(b)];
  const toward = [Math.cos(b) * Math.cos(a), Math.cos(b) * Math.sin(a), Math.sin(b)];
  return { right, up, toward, coordinates: (p) => [dot(p, right), -dot(p, up), dot(p, toward)] };
}
function linspace(a, b, n) {
  if (!Number.isInteger(n) || n < 1 || n > 2048 || !Number.isFinite(a + b)) throw Error("Invalid sample range");
  return Array.from({ length: n + 1 }, (_, i) => i === n ? b : a + (b - a) * i / n);
}
const palettes = {
  blue: ["#557483", "#668894", "#789ca8", "#8eafb9", "#a4c0c8", "#bdd1d5"],
  teal: ["#487c78", "#58918a", "#6ba49c", "#82b6aa", "#9cc5bc", "#b7d6cf"],
  violet: ["#6d6788", "#80799c", "#918bac", "#a59fbc", "#b8b2cd", "#d0c9dc"],
  gold: ["#8b7352", "#a28b64", "#b59e78", "#c7b38f", "#d9c8a9", "#e7d9c0"],
  neutral: ["#5e6773", "#747e89", "#89949f", "#a0abb4", "#b5bec6", "#cdd3d8"]
};
const light = unit([0.25, -0.5, 1]);
const baseColors = {
  blue: [62, 116, 146],
  teal: [47, 126, 113],
  violet: [109, 87, 151],
  gold: [151, 109, 54],
  neutral: [100, 113, 129]
};
function tone(palette, intensity) {
  const c = baseColors[palette] ?? baseColors.blue;
  return "#" + c.map((v) => Math.max(0, Math.min(255, Math.round(v * intensity))).toString(16).padStart(2, "0")).join("");
}
import { packSpatialModel, refineParameterGrid } from "./spatial-model.js";
class Scene3D {
  sources = [];
  faces = [];
  segments = [];
  dots = [];
  samples = [];
  addSurface(fn, o) {
    let nu = o.nu ?? 36, nv = o.nv ?? 24;
    if (nu * nv > 24e3) throw Error("Surface mesh is too large");
    let us = linspace(...o.u, nu), vs = linspace(...o.v, nv);
    if (o.adaptive) {
      [us, vs] = refineParameterGrid(fn, us, vs, o.adaptive);
      nu = us.length - 1;
      nv = vs.length - 1;
    }
    const grid = us.map((u) => vs.map((v) => check(fn(u, v))));
    this.samples.push(...grid.flat());
    const mu = o.meshU ?? 6, mv = o.meshV ?? 4;
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const points = [grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]];
      const n = cross(sub(points[1], points[0]), sub(points[3], points[0]));
      const n2 = cross(sub(points[2], points[1]), sub(points[0], points[1]));
      const n3 = norm(n) > 1e-10 ? n : n2;
      if (!o.triangles && norm(n3) < 1e-10) continue;
      const edges = [];
      if (mv > 0 && j % mv === 0) edges.push(0);
      if (mu > 0 && i === nu - 1) edges.push(1);
      if (mv > 0 && j === nv - 1) edges.push(2);
      if (mu > 0 && i % mu === 0) edges.push(3);
      const alternateEdges = mu === 0 && mv === 0 ? [...j % 3 === 0 ? [0] : [], ...i % 12 === 0 ? [3] : []] : edges;
      const band = (u, v) => [...j % v === 0 ? [0] : [], ...i === nu - 1 ? [1] : [], ...j === nv - 1 ? [2] : [], ...i % u === 0 ? [3] : []];
      const sparseEdges = band(Math.max(2, 2 * (mu || 12)), Math.max(2, 2 * (mv || 3)));
      const denseEdges = band(Math.max(1, Math.floor((mu || 12) / 2)), Math.max(1, Math.floor((mv || 3) / 2)));
      if (o.triangles) {
        // Pair adjacent cells through shared grid vertices. Skip polar caps'
        // zero-area halves and assign each interior diagonal to one face.
        for (const [indices, drawEdges] of [
          [[0, 1, 2], [0, ...(i === nu - 1 ? [1] : []), 2]],
          [[0, 2, 3], [...(j === nv - 1 ? [1] : []), 2]]
        ]) {
          const tri = indices.map(k => points[k]);
          const normal = cross(sub(tri[1], tri[0]), sub(tri[2], tri[0]));
          if (norm(normal) < 1e-10) continue;
          this.faces.push({ points: tri, normal: unit(normal), edges: drawEdges,
            alternateEdges: drawEdges, sparseEdges: drawEdges, denseEdges: drawEdges,
            palette: o.palette ?? "blue", opacity: o.opacity ?? 1, material: o.material });
        }
        continue;
      }
      this.faces.push({ points, normal: unit(n3), edges, alternateEdges, sparseEdges, denseEdges, palette: o.palette ?? "blue", opacity: o.opacity ?? 1, material: o.material, meshWidth: o.meshWidth, meshOpacity: o.meshOpacity });
    }
    this.sources.push({ fn, o });
    return this;
  }
  addPolyline(points, attrs = {}, bias = 0) {
    points.forEach((p) => this.samples.push(check(p)));
    for (let i = 1; i < points.length; i++) this.segments.push({ a: points[i - 1], b: points[i], attrs, bias });
    return this;
  }
  addCurve(fn, o) {
    return this.addPolyline(linspace(...o.domain, o.segments ?? 180).map(fn), o.attrs, o.bias);
  }
  addSegment(a, b, attrs = {}, bias = 0) {
    return this.addPolyline([a, b], attrs, bias);
  }
  addPoint(p, r = 3, attrs = { fill: "currentColor", stroke: "none" }) {
    this.samples.push(check(p));
    this.dots.push({ p, r, attrs });
    return this;
  }
  // A local orthonormal tube frame. The reference axis changes only if needed.
  addTube(fn, o) {
    const span = o.domain[1] - o.domain[0], h = Math.abs(span) * 1e-5;
    const tube = (t, v) => {
      const center = fn(t), tangent = unit(sub(fn(t + h), fn(t - h)));
      const ref = Math.abs(tangent[2]) < 0.92 ? [0, 0, 1] : [0, 1, 0];
      const n = unit(cross(tangent, ref)), b = cross(tangent, n);
      return add(center, mul(add(mul(n, Math.cos(v)), mul(b, Math.sin(v))), o.radius));
    };
    return this.addSurface(tube, { u: o.domain, v: [0, 2 * Math.PI], nu: o.segments ?? 144, nv: o.radial ?? 12, meshU: 0, meshV: 0, palette: o.palette ?? "teal" });
  }
  preview() {
    if (this.faces.length <= 550) return this;
    const low = new Scene3D();
    for (const { fn, o } of this.sources) {
      const nu = o.nu ?? 36, nv = o.nv ?? 24;
      const coarseU = Math.min(nu, Math.max(6, Math.ceil(nu / 2))), coarseV = Math.min(nv, Math.max(6, Math.ceil(nv / 2)));
      const stride = (step, ratio) => step === 0 ? 0 : Math.max(1, Math.round(step * ratio));
      low.addSurface(fn, { ...o, adaptive: void 0, nu: coarseU, nv: coarseV, meshU: stride(o.meshU ?? 6, coarseU / nu), meshV: stride(o.meshV ?? 4, coarseV / nv) });
    }
    low.segments = this.segments;
    low.dots = this.dots;
    low.samples = this.samples;
    return low;
  }
  toInteractive(c) {
    const m = packSpatialModel(this.faces, this.segments, this.dots, c);
    if (this.faces.length > 550) {
      const low = this.preview();
      m.levels = { coarse: packSpatialModel(low.faces, this.segments, this.dots, c) };
    }
    return m;
  }
  render(c, box, options = {}) {
    if (!this.samples.length) throw Error("Empty 3D scene");
    const cam = camera(c), [x,y,w,h] = box;
    let cx,cy,s;
    if (options.frame) {
      // A world-space bounding sphere keeps scale and target independent of camera angle.
      const {center,radius}=options.frame;
      if (!Array.isArray(center)||center.length!==3||!center.every(Number.isFinite)||!Number.isFinite(radius)||radius<=0)
        throw RangeError("Expected finite frame center and positive radius");
      [cx,cy]=cam.coordinates(center);
      s=Math.min(w,h)/(2*radius);
    } else {
      const ps=this.samples.map(cam.coordinates);
      const xs=ps.map(p=>p[0]),ys=ps.map(p=>p[1]);
      const xmin=Math.min(...xs),xmax=Math.max(...xs),ymin=Math.min(...ys),ymax=Math.max(...ys);
      cx=(xmin+xmax)/2;cy=(ymin+ymax)/2;
      s=Math.min(w/Math.max(1e-9,xmax-xmin),h/Math.max(1e-9,ymax-ymin));
    }
    const perspective = c.projection === "perspective";
    const center = options.frame?.center ?? [0, 0, 0];
    const radius = options.frame?.radius ?? 1;
    const targetDepth = dot(center, cam.toward);
    const distance = c.distance * radius, near = c.near * radius;
    const cameraDepth = p => distance + targetDepth - dot(p, cam.toward);
    const clipSegment = (a, b) => {
      if (!perspective) return [a, b];
      const da = cameraDepth(a), db = cameraDepth(b);
      if (da < near && db < near) return null;
      if (da < near || db < near) {
        const t = (near - da) / (db - da);
        const intersection = add(a, mul(sub(b, a), t));
        return da < near ? [intersection, b] : [a, intersection];
      }
      return [a, b];
    };
    const clipFace = points => {
      if (!perspective) return points;
      const result = [];
      for (let i = 0; i < points.length; i++) {
        const a = points[i], b = points[(i + 1) % points.length];
        const da = cameraDepth(a), db = cameraDepth(b);
        if (da >= near) result.push(a);
        if ((da < near) !== (db < near)) result.push(add(a, mul(sub(b, a), (near - da) / (db - da))));
      }
      return result;
    };
    const project = (p) => {
      const a = cam.coordinates(p);
      const factor = perspective ? distance / Math.max(near, cameraDepth(p)) : 1;
      return [round(x + w / 2 + (a[0] - cx) * s * factor), round(y + h / 2 + (a[1] - cy) * s * factor)];
    };
    const illumination = c.lighting;
    const lightDirection = illumination ? unit(illumination.direction) : light;
    const depth = (p) => dot(p, cam.toward);
    const draw = [];
    for (const f of this.faces) {
      const clipped = clipFace(f.points);
      if (clipped.length < 3) continue;
      const pts = clipped.map(project), d = pts.map(([x2, y2], i) => (i ? "L" : "M") + x2 + " " + y2).join(" ") + " Z";
      const mode = options.material ?? f.material ?? "legacy";
      const palette = palettes[f.palette] ?? palettes.blue;
      const facing = dot(f.normal, cam.toward) < 0 ? mul(f.normal, -1) : f.normal;
      const intensity = 0.36 + 0.64 * Math.max(0, dot(facing, lightDirection));
      const nodes = [];
      if (mode === "legacy") {
        const color = palette[Math.min(palette.length - 1, Math.floor(intensity * palette.length))];
        nodes.push(path(d, { fill: color, stroke: color, "stroke-width": 0.65, "fill-opacity": f.opacity, "stroke-opacity": f.opacity }));
        for (const i of f.edges) { const edge = clipSegment(f.points[i], f.points[(i + 1) % f.points.length]); if (edge) nodes.push(line(...project(edge[0]), ...project(edge[1]), { stroke: "#233c49", "stroke-width": 0.6, "stroke-opacity": 0.43 * f.opacity })); }
      } else {
        const lambert = Math.max(0, dot(facing, lightDirection));
        const color = tone(f.palette, illumination ? illumination.ambient + illumination.diffuse * lambert : 0.5 + 0.82 * lambert);
        const opacity = Math.max(0, Math.min(1, f.opacity * (options.opacity ?? (mode === "translucent" ? 0.24 : 1))));
        if (mode !== "wireframe") nodes.push(path(d, { fill: color, stroke: mode === "translucent" ? "none" : color, "stroke-width": mode === "translucent" ? 0 : 0.42, "fill-opacity": opacity, "stroke-opacity": opacity, "data-material": mode }));
        const meshColor = mode === "shaded" ? "#192d3a" : tone(f.palette, 1.24);
        const meshOpacity = options.meshOpacity ?? f.meshOpacity ?? (mode === "shaded" ? 0.48 : mode === "translucent" ? 0.78 : 0.86);
        const meshWidth = options.meshWidth ?? f.meshWidth ?? (mode === "shaded" ? 0.62 : 0.87);
        for (const i of mode === "shaded" ? f.edges : f.alternateEdges) { const edge = clipSegment(f.points[i], f.points[(i + 1) % f.points.length]); if (edge) nodes.push(line(...project(edge[0]), ...project(edge[1]), { stroke: meshColor, "stroke-width": meshWidth, "stroke-opacity": meshOpacity, "data-mesh": "true" })); }
      }
      draw.push({ z: depth(mean(f.points)), nodes });
    }
    const lineDepth = !perspective && this.faces.length && this.segments.length && options.curveDepth
      ? options.curveDepth(this.faces,cam,s,cx,cy) : (point,bias) => depth(point)+bias;
    for (const l of this.segments) { const edge = clipSegment(l.a, l.b); if (edge) draw.push({ z: lineDepth(mean(edge),l.bias), nodes: [line(...project(edge[0]), ...project(edge[1]), l.attrs)] }); }
    for (const p of this.dots) if (!perspective || cameraDepth(p.p) >= near) draw.push({ z: depth(p.p) + 5e-3, nodes: [circle(...project(p.p), p.r, p.attrs)] });
    draw.sort((a, b) => a.z - b.z);
    return { nodes: draw.flatMap((item) => item.nodes), project, scale: s, camera: cam, clearance: perspective ? p => cameraDepth(p) - near : null };
  }
}
const torus = (R = 2, r = 0.7) => (u, v) => [(R + r * Math.cos(v)) * Math.cos(u), (R + r * Math.cos(v)) * Math.sin(u), r * Math.sin(v)];
const sphere = (r = 1) => (u, v) => [r * Math.cos(v) * Math.cos(u), r * Math.cos(v) * Math.sin(u), r * Math.sin(v)];
const mobius = (R = 2, width = 0.7) => (u, v) => [(R + v * width * Math.cos(u / 2)) * Math.cos(u), (R + v * width * Math.cos(u / 2)) * Math.sin(u), v * width * Math.sin(u / 2)];
const trefoil = (t) => [(2 + Math.cos(3 * t)) * Math.cos(2 * t), (2 + Math.cos(3 * t)) * Math.sin(2 * t), Math.sin(3 * t)];
const klein = (u, v) => {
  const a = 2.2 + Math.cos(u / 2) * Math.sin(v) - Math.sin(u / 2) * Math.sin(2 * v);
  return [a * Math.cos(u), a * Math.sin(u), Math.sin(u / 2) * Math.sin(v) + Math.cos(u / 2) * Math.sin(2 * v)];
};
export {
  Scene3D,
  add,
  camera,
  cross,
  dot,
  klein,
  linspace,
  mobius,
  mul,
  norm,
  sphere,
  sub,
  torus,
  trefoil,
  unit
};
