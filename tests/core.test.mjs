import assert from "node:assert/strict";
import test from "node:test";
import {
  circle, el, embeddedSvg, group, label, path, raw, renderDiagram, text,
} from "../engine/src/core.js";
import { createMathRenderer, renderMath } from "../engine/src/mathjax.js";

const scene = (...children) => ({ viewBox: [0, -5, 160, 110], children });

test("native SVG is copied exactly, including XML, metadata and namespaces", () => {
  const source = '<?xml version="1.0"?>\r\n<svg xmlns="http://www.w3.org/2000/svg" xmlns:ex="urn:example"><metadata><ex:a k="v"/></metadata></svg>\n';
  assert.equal(renderDiagram({ source }), source);
});

test("an independent SVG with its own declaration and IDs can be layered between shapes", () => {
  const original = '<?xml version="1.0"?><svg xmlns="http://www.w3.org/2000/svg"><g id="p"><title>σ</title></g></svg>';
  const source = scene(el("defs", {}, [path("M0 0", { id: "p" })]),
    embeddedSvg(original, 4, 6, 70, 40), circle(50, 30, 10));
  const xml = renderDiagram(source);
  const encoded = xml.match(/href="data:image\/svg\+xml;charset=utf-8,([^"]+)"/)[1];
  assert.equal(decodeURIComponent(encoded), original);
  assert.ok(xml.indexOf("<defs") < xml.indexOf("<image") && xml.indexOf("<image") < xml.indexOf("<circle"));
  assert.equal(xml.split('id="p"').length - 1, 1);
});

test("custom SVG, reusable primitives and nested groups keep paint order", () => {
  const nativeFragment = '<defs><clipPath id="crop"><rect width="50" height="40"/></clipPath></defs>';
  const source = {
    ...scene(
      raw(nativeFragment),
      group([circle(20, 20, 5), path("M0 0L20 20")], { "clip-path": "url(#crop)" }),
      el("use", { "xlink:href": "#crop", "data-custom": false }),
      el("custom:note", { "custom:message": 'x < y & "z"' }, [text("x < y & z")]),
    ),
    attrs: { "xmlns:custom": "urn:note" },
    title: "A & B",
    description: "A < B",
    metadata: { source: "<T>" },
  };
  const xml = renderDiagram(source);
  assert.equal(renderDiagram(source), xml);
  assert.ok(xml.includes('xmlns:xlink="http://www.w3.org/1999/xlink"'));
  assert.ok(xml.includes('<title>A &amp; B</title><desc>A &lt; B</desc>'));
  assert.ok(xml.includes('<metadata>{"source":"&lt;T&gt;"}</metadata>'));
  assert.ok(xml.includes(nativeFragment));
  assert.ok(xml.includes('data-custom="false"'));
  assert.ok(xml.includes('custom:message="x &lt; y &amp; &quot;z&quot;"'));
  assert.ok(xml.includes('>x &lt; y &amp; z</custom:note>'));
  const marks = [nativeFragment, '<g clip-path=', '<circle ', '<path ', '<use ', '<custom:note '];
  const positions = marks.map(mark => xml.indexOf(mark));
  assert.ok(positions.every((position, i) => position >= 0 && (!i || position > positions[i - 1])));
});

test("baseline anchors use math extents and preserve the original glyph viewBox", () => {
  const glyph = '<svg data-title="width=\'2ex\' >" viewBox="-20 -800 1200 1000" width="1ex" height="2ex"><path d="M0 0h1"/></svg>';
  const math = () => ({ svg: glyph, width: 1.2, height: 0.8, depth: 0.2 });
  const draw = anchor => renderDiagram(scene(label("x", 30, 40, { fontSize: 10, anchor })), math);
  for (const [anchor, x] of [["start", 30], ["middle", 24], ["end", 18]]) {
    const xml = draw(anchor);
    assert.ok(xml.includes(`height="10" width="12" x="${x}" y="32"`));
    assert.ok(xml.includes('data-title="width=\'2ex\' >" viewBox="-20 -800 1200 1000"'));
    assert.ok(!xml.includes('width="1ex"'));
  }
  const detached = renderDiagram(scene(label("=", 0, 0, { fontSize: 10 })), () => ({
    svg: glyph, width: 1, height: 0.6, depth: -0.2,
  }));
  assert.ok(detached.includes('height="4" width="10" x="-5" y="-6"'));
});

test("legacy label placement rounds native font units and supports an individual override", () => {
  const math = () => ({ svg: '<svg viewBox="0 -111 423 700"></svg>', width: 0.423, height: 0.111, depth: 0.589 });
  const sample = precision => label("x", 30, 48, { fontSize: 8.5, placementPrecision: precision });
  const source = scene(group([sample(), sample(1)]));
  const xml = renderDiagram(source, math, { labelPlacementPrecision: 3 });
  const scale = 8.5 / 1000;
  const expected = (n) => `height="${(700 * scale).toFixed(n)}" width="${(423 * scale).toFixed(n)}" x="${(30 - 423 * scale / 2).toFixed(n)}" y="${(48 - 111 * scale).toFixed(n)}"`;
  assert.ok(xml.includes(expected(3)) && xml.includes(expected(1)));
  assert.ok(renderDiagram(scene(sample()), math).includes('width="3.5955"'));
  const differentUnits = () => ({ ...math(), svg: '<svg viewBox="0 -1 4 7"></svg>' });
  assert.ok(renderDiagram(scene(sample(3)), differentUnits).includes('width="3.595"'));
  for (const precision of [-1, 0.5, 101, NaN]) {
    assert.throws(() => renderDiagram(source, math, { labelPlacementPrecision: precision }), /precision/i);
  }
  assert.throws(() => renderDiagram(scene(sample(-1)), math), /precision/i);
});

test("bad viewport, invalid label metrics and missing math renderer fail visibly", () => {
  assert.throws(() => renderDiagram({ ...scene(), viewBox: [0, 0, 0, 50] }), /viewBox/);
  const mathScene = scene(label("x", 1, 2));
  assert.throws(() => renderDiagram(mathScene), /math renderer/i);
  const glyph = '<svg viewBox="0 0 1 1"></svg>';
  assert.throws(() => renderDiagram(mathScene, () => ({ svg: glyph, width: Infinity, height: 1, depth: 0 })), /width/);
  assert.throws(() => renderDiagram(mathScene, () => ({ svg: "<svg></svg>", width: 1, height: 1, depth: 0 })), /viewBox/);
});

test("reused formulae are scoped per placement, including identical inline instances", () => {
  const tex = String.raw`\href{#sample}{\cssId{sample}{x}}`;
  const source = scene(label(tex, 30, 20), group([label(tex, 60, 40)]));
  const first = renderDiagram(source, renderMath, { idPrefix: "first" });
  const second = renderDiagram(source, renderMath, { idPrefix: "second" });
  assert.equal(first, renderDiagram(source, renderMath, { idPrefix: "first" }));
  const ids = xml => [...xml.matchAll(/\sid="([^"]+)"/g)].map(match => match[1]);
  const firstIDs = ids(first);
  const secondIDs = ids(second);
  assert.ok(firstIDs.length >= 2, "TeX-authored IDs should survive the renderer");
  assert.equal(new Set(firstIDs).size, firstIDs.length);
  assert.ok(secondIDs.every(id => !firstIDs.includes(id)));
  const hrefs = [...first.matchAll(/\s(?:xlink:)?href="#([^"]+)"/g)].map(match => match[1]);
  assert.ok(hrefs.length >= 2, "Fragment links survive export");
  assert.ok(hrefs.every(id => firstIDs.includes(id)), "Every internal link points to an emitted local ID");
  assert.equal(first.split('data-tex=').length - 1, 2);
});

test("MathJax emits standalone paths, preserves TeX, and rejects invalid input", () => {
  const tex = String.raw`\frac{a_1}{\sqrt{b}}`;
  const data = renderMath(tex, false);
  assert.ok(data.width > 0 && data.height > 0 && data.height + data.depth > 0);
  assert.match(data.svg, /<path\b/);
  assert.doesNotMatch(data.svg, /<foreignObject\b|<use\b[^>]+(?:xlink:)?href="https?:/);
  assert.deepEqual(renderMath(tex, false), data);
  assert.ok(renderDiagram(scene(label("x<y", 20, 20)), renderMath).includes('data-tex="x&lt;y"'));
  assert.throws(() => renderMath(String.raw`\diagramUnknownCommand`, false), /diagramUnknownCommand/);
  assert.throws(() => renderMath(String.raw`\frac{1}{`, false));
});

test("one author's macro set leaves other renderers independent", () => {
  const configured = createMathRenderer({ macros: { diagramPair: ["(#1,#1)", 1] } });
  const formula = String.raw`\diagramPair{x}`;
  assert.match(configured(formula, false).svg, /<path\b/);
  assert.throws(() => renderMath(formula, false), /diagramPair/);
  const other = createMathRenderer({ macros: { diagramPair: ["#1", 1] } });
  assert.ok(other(formula, false).width < configured(formula, false).width);
});
