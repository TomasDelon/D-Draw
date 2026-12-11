// Components extracted from the gallery's showcase-3d. Each builder owns its
// geometry. The shared projection keeps faces and curves in one depth order.
import { label } from "../engine/src/core.js";
import { arrow, arrowMarker } from "../engine/src/geometry.js";
import { Scene3D, sphere, torus } from "../engine/src/geometry3d.js";
import {interactionObject} from '../interactive/objects.mjs';

const tau = 2 * Math.PI;
const gold = { stroke: "#ce934e", "stroke-width": 2.5 };
const blue = { stroke: "#477eaa", "stroke-width": 2.5 };
const muted = { stroke: "currentColor", "stroke-opacity": .42, "stroke-width": 1, "stroke-dasharray": "4 4" };
const materials = ["shaded", "translucent", "wireframe", "legacy"];

function finite(name, value) {
  if (!Number.isFinite(value)) throw new TypeError(name + " must be a finite number");
}

// Keep the formula symbolic when an exact decimal would be too long to fit.
const shortDecimal = n => /^-?\d+(?:\.\d+)?$/.test(String(n)) && String(n).length <= 7;

/** A surface, ready for more .addCurve(), .addPoint() or .addSurface() calls. */
export function Surface(fn, options, scene = new Scene3D()) {
  return scene.addSurface(fn, { nu: 36, nv: 24, meshU: 6, meshV: 4, palette: "blue", ...options });
}

/** A parametric curve. Pass the same scene as the surface for shared projection. */
export function Curve(fn, options, scene = new Scene3D()) {
  return scene.addCurve(fn, { attrs: blue, ...options });
}

export function OrientationTriad(camera, id, origin = [34, 262]) {
  const marker = "triad-" + id;
  const nodes = [arrowMarker(marker)];
  const axes = [[[1, 0, 0], "x"], [[0, 1, 0], "y"], [[0, 0, 1], "z"]];
  const placed = [];
  for (const [axis, name] of axes) {
    const [dx, dy] = camera.coordinates(axis);
    const end = [origin[0] + 23 * dx, origin[1] + 23 * dy];
    const x = end[0] + 7 * Math.sign(dx || 1);
    let y = end[1] + (dy < 0 ? -3 : 10);
    // If the camera aligns with a pair of axes, keep their names distinct.
    while (placed.some(([a, b]) => Math.hypot(x - a, y - b) < 10)) y -= 12;
    placed.push([x, y]);
    nodes.push(
      arrow(origin, end, marker, { "stroke-opacity": .55, "stroke-width": .9 }),
      label(name, x, y, { fontSize: 11, attrs: { opacity: .65 } }),
    );
  }
  return nodes;
}

/** Wrap any engine Scene3D in the gallery viewport. All angles are in radians.
 *  overlay receives { project, camera, scale, nodes } and returns SVG nodes.
 */
export function SpatialFigure(scene, {
  id = "spatial", title, description, formula, azimuth = -.92, elevation = .44,
  material = "shaded", triad = true, overlay, viewport = [68, 57, 384, 213], frame,
} = {}) {
  finite("azimuth", azimuth);
  finite("elevation", elevation);
  if (Math.abs(elevation) > Math.PI / 2) throw new RangeError("elevation must be between -π/2 and π/2");
  if (!materials.includes(material)) throw new RangeError("Unknown 3D material");
  if (typeof id !== "string" || !/^[a-zA-Z0-9_.-]+$/.test(id)) throw new TypeError("Invalid figure identifier");
  if(!Array.isArray(viewport)||viewport.length!==4||!viewport.every(Number.isFinite)||viewport[2]<=0||viewport[3]<=0)throw RangeError('Invalid viewport');
  const view = scene.render({ azimuth, elevation }, viewport, { material,frame });
  return {
    viewBox: [0, 0, 520, 300], title, description,
    attrs: {
      stroke: "currentColor", fill: "none", "stroke-width": 1.15,
      "stroke-linecap": "round", "stroke-linejoin": "round",
    },
    children: [
      ...(formula ? [label(formula, 260, 32, { fontSize: 20 })] : []),
      ...view.nodes,
      ...(triad ? OrientationTriad(view.camera, id) : []),
      ...(overlay?.(view) ?? []),
    ],
  };
}

/** Longitude and meridian on a ring torus. Rotate the meridian independently. */
export function TorusCycles({ majorRadius = 2, minorRadius = .7, meridian = .85, preview=false, fixedFrame=false, ...options } = {}) {
  finite("majorRadius", majorRadius);
  finite("minorRadius", minorRadius);
  finite("meridian", meridian);
  if (!(majorRadius > minorRadius && minorRadius > 0)) throw new RangeError("Require majorRadius > minorRadius > 0");
  const scene = Surface(torus(majorRadius, minorRadius), { u: [0, tau], v: [0, tau], nu: preview?22:84, nv: preview?12:40 });
  // The gallery lifts the ink slightly off the mesh to avoid z-fighting.
  const lift = Math.min(.016, minorRadius * .05, (majorRadius - minorRadius) * .05);
  const outer = torus(majorRadius, minorRadius + lift);
  scene.addCurve(t => outer(t, 0), {
    domain: [0, tau], segments: preview?80:220, attrs: { ...gold, "stroke-width": 2.8 }, bias: .012,
  }).addCurve(t => outer(meridian, t), {
    domain: [0, tau], segments: preview?60:170, attrs: { stroke: "#3259a5", "stroke-width": 2.9 }, bias: .014,
  });
  return SpatialFigure(scene, {
    id: "torus-cycles", title: "Torus and fundamental cycles",
    description: "A longitude and a meridian generate the two independent fundamental cycles.",
    formula: "\\pi_1(T^2)\\cong\\mathbb Z\\times\\mathbb Z",
    azimuth: -.65, elevation: .69, material: "translucent",
    ...(fixedFrame?{frame:{center:[0,0,0],radius:majorRadius+minorRadius+lift}}:{}), ...options,
  });
}

/** Cut the unit sphere at z = height. The curve is recomputed at every height. */
export function SphereSection({ height = .38, stable = false, preview=false, fixedFrame=false, interactive=false, ...options } = {}) {
  finite("height", height);
  if (Math.abs(height) >= 1) throw new RangeError("A circular section requires -1 < height < 1");
  const scene = Surface(sphere(), { u: [0, tau], v: [-Math.PI / 2, Math.PI / 2], nu: preview?24:72, nv: preview?12:36 });
  // Include both extreme plane positions in the framing bounds to prevent zooming during motion.
  if(stable) for(const z of [-.95,.95]) for(const u of [-1.18,1.18]) for(const v of [-1.18,1.18])
    scene.addPoint([u,v,z],0,{stroke:'none',fill:'none'});
  const radius = Math.sqrt(1 - height * height);
  scene.addSurface((u, v) => [u, v, height], {
    u: [-1.18, 1.18], v: [-1.18, 1.18], nu: preview?8:16, nv: preview?8:16,
    meshU: preview?8:16, meshV: preview?8:16, palette: "gold", opacity: .28,
  });
  scene.addCurve(t => [radius * 1.005 * Math.cos(t), radius * 1.005 * Math.sin(t), height + .003], {
    domain: [0, tau], segments: preview?80:160, attrs: gold, bias: .012,
  });
  let handle,plane;
  const figure=SpatialFigure(scene, {
    id: "sphere-section", title: "Plane section of a sphere",
    description: "The intersection with z = h is a circle of radius √(1 − h²)." +
      (height === .38 ? "" : " Here h = " + height + "."),
    formula: "x^2+y^2=1-h^2,\\quad z=h" + (height !== .38 && shortDecimal(height) ? "=" + height : ""),
    azimuth: -.8, elevation: .35, material: "translucent",
    ...(fixedFrame?{frame:{center:[0,0,0],radius:Math.hypot(1.18,1.18,.95)}}:{}), ...options,
    ...(interactive?{overlay:view=>{
      const {project}=view;
      const corners=[[-1.18,-1.18],[1.18,-1.18],[1.18,1.18],[-1.18,1.18]];
      const a=project([0,0,0]),b=project([0,0,1]),axis=b.map((v,i)=>v-a[i]);
      const length2=axis[0]**2+axis[1]**2;
      // Near the poles the projected z axis is ambiguous. Retain the slider.
      if(length2>=12**2){
        const at=project([1.18,1.18,height]);
        handle={parameter:'height',at,fromPoint:p=>height+((p[0]-at[0])*axis[0]+(p[1]-at[1])*axis[1])/length2};
        plane=interactionObject('cutting-plane',corners.map(([x,y])=>project([x,y,height])),{closed:true,drag:'height',label:'Drag the cutting plane along the vertical axis'});
      }
      return options.overlay?.(view)??[];
    }}:{})
  });
  if(handle){figure.handles=[handle];figure.objects=[plane]}
  return figure;
}

/** Unit-radius helix centered about z = 0. Pitch is the rise per revolution. */
export function Helix({ turns = 2.5, pitch = 1, fixedFrame=false, ...options } = {}) {
  finite("turns", turns);
  finite("pitch", pitch);
  if (!(turns > 0 && turns <= 16)) throw new RangeError("Require 0 < turns ≤ 16");
  if (pitch === 0) throw new RangeError("A helix needs a nonzero pitch");
  const extent = Math.abs(pitch) * turns / 2 + .2;
  const scene = Curve(t => [Math.cos(t), Math.sin(t), pitch * (t / tau - turns / 2)], {
    domain: [0, turns * tau], segments: Math.max(48, Math.ceil(96 * turns)), attrs: { ...blue, "stroke-width": 2.8 },
  }).addSegment([0, 0, -extent], [0, 0, extent], muted);
  const original = turns === 2.5 && pitch === 1;
  const vertical = shortDecimal(pitch) && shortDecimal(turns / 2)
    ? (pitch === 1 ? "" : pitch === -1 ? "-" : pitch) + "(t/(2\\pi)-" + (turns / 2) + ")"
    : "p(t/(2\\pi)-N/2)";
  return SpatialFigure(scene, {
    id: "helix", title: "Circular helix",
    description: original ? "A spatial curve with constant radius and constant vertical pitch."
      : "A unit-radius helix with N = " + turns + " turns and vertical pitch p = " + pitch + ".",
    formula: original ? "\\gamma(t)=(\\cos t,\\sin t,t/(2\\pi)-5/4)"
      : "\\gamma(t)=(\\cos t,\\sin t," + vertical + ")",
    azimuth: -.75, elevation: .23,
    ...(fixedFrame?{frame:{center:[0,0,0],radius:Math.max(extent,Math.hypot(1,Math.abs(pitch)*turns/2))}}:{}), ...options,
  });
}
