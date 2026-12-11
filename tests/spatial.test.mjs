import test from "node:test";
import assert from "node:assert/strict";
import { showcase3D } from "../engine/examples/showcase-3d.js";
import { label, renderDiagram } from "../engine/src/core.js";
import { Curve, Surface, SpatialFigure, SphereSection, Helix, TorusCycles } from "../components/spatial.mjs";

for (const [id, component] of [
  ["torus-cycles", TorusCycles], ["sphere-section", SphereSection], ["helix", Helix],
]) {
  test(id + " reproduces every original node including labels, camera and material", () => {
    const source = showcase3D.find(figure => figure.id === id);
    assert.deepEqual(component(), source.scene);
    for (const material of ["legacy", "shaded", "translucent", "wireframe"]) {
      assert.deepEqual(component({ material }), source.materialScene(material));
    }
  });
}

test("a new section follows the unit sphere and displays the requested height", () => {
  const section = height => SphereSection({ height, elevation: Math.PI / 2, material: "wireframe" });
  const width = scene => {
    const x = scene.children.filter(n => n.attrs?.stroke === "#ce934e").map(n => n.attrs.x1);
    return Math.max(...x) - Math.min(...x);
  };
  assert.ok(Math.abs(width(section(.8)) / width(section(0)) - .6) < .0001);
  assert.equal(section(-.5).children[0].tex, "x^2+y^2=1-h^2,\\quad z=h=-0.5");
});

test("turns, pitch, view and meridian affect the geometry", () => {
  const lines = scene => scene.children.filter(n => n.tag === "line").map(n => n.attrs);
  const helix = Helix({ turns: 3, pitch: .75 });
  assert.equal(helix.children[0].tex, "\\gamma(t)=(\\cos t,\\sin t,0.75(t/(2\\pi)-1.5))");
  assert.equal(lines(helix).filter(l => l.stroke === "#477eaa").length, 3 * 96);
  assert.notDeepEqual(lines(helix), lines(Helix({ turns: 3, pitch: -.75 })));
  assert.notDeepEqual(lines(helix), lines(Helix({ turns: 3, pitch: .75, azimuth: 1 })));
  const meridian = angle => lines(TorusCycles({ meridian: angle })).filter(l => l.stroke === "#3259a5");
  assert.notDeepEqual(meridian(0), meridian(Math.PI));
});

test("custom curves, surfaces, points and projected annotations share one camera", () => {
  const surface = Surface((x, y) => [x, y, x * y], { u: [-1, 1], v: [-1, 1], nu: 8, nv: 8 });
  const point = [.5, .5, .25];
  const model = Curve(t => [t, t, t * t], { domain: [-1, 1] }, surface).addPoint(point);
  const scene = SpatialFigure(model, {
    id: "demo", title: "Cross section", azimuth: .7,
    overlay: ({ project }) => [label("A", ...project(point))],
  });
  const dot = scene.children.find(n => n.tag === "circle");
  const last = scene.children.at(-1);
  assert.deepEqual([last.x, last.y], [dot.attrs.cx, dot.attrs.cy]);
  const svg = renderDiagram({ ...scene, children: scene.children.filter(n => n.kind !== "math") });
  assert.match(svg, /<path /);
  assert.match(svg, /url\(#triad-demo\)/);
  assert.doesNotMatch(svg, /NaN|Infinity/);
});

test("invalid inputs fail explicitly", () => {
  assert.throws(() => TorusCycles({ majorRadius: 1, minorRadius: 1 }), /majorRadius/);
  assert.throws(() => SphereSection({ height: -1 }), /height/);
  assert.throws(() => Helix({ turns: 0 }), /turns/);
  assert.throws(() => Helix({ pitch: Infinity }), /pitch/);
  assert.throws(() => Helix({ elevation: 2 }), /elevation/);
  assert.throws(() => Helix({ azimuth: "0" }), /azimuth/);
  assert.throws(() => Helix({ material: "glossy" }), /material/);
});
