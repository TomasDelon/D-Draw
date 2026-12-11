function el(tag, attrs = {}, children = []) {
  return { kind: "element", tag, attrs, children };
}
function raw(svg) {
  return { kind: "raw", svg };
}
function text(value) {
  return { kind: "text", value };
}
function group(children, attrs = {}) {
  return el("g", attrs, children);
}
function path(d, attrs = {}) {
  return el("path", { d, ...attrs });
}
function line(x1, y1, x2, y2, attrs = {}) {
  return el("line", { x1, y1, x2, y2, ...attrs });
}
function circle(cx, cy, r, attrs = {}) {
  return el("circle", { cx, cy, r, ...attrs });
}
function rect(x, y, width, height, attrs = {}) {
  return el("rect", { x, y, width, height, ...attrs });
}
function embeddedSvg(source, x, y, width, height, attrs = {}) {
  const href = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(source);
  return el("image", { x, y, width, height, href, ...attrs });
}
function label(tex, x, y, options = {}) {
  return { ...options, kind: "math", tex, x, y };
}
function xmlText(value) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function xmlAttribute(value) {
  return xmlText(value).replace(/"/g, "&quot;").replace(/\r/g, "&#13;").replace(/\n/g, "&#10;").replace(/\t/g, "&#9;");
}
function xmlName(value) {
  if (!/^[A-Za-z_][A-Za-z0-9_.:-]*$/.test(value)) {
    throw new Error(`Invalid SVG name: ${value}`);
  }
  return value;
}
function finite(value, name) {
  if (!Number.isFinite(value)) throw new Error(`Expected a finite ${name}`);
  return value;
}
function attributes(attrs) {
  let result = "";
  for (const key of Object.keys(attrs).sort()) {
    const value = attrs[key];
    if (value == null) continue;
    if (typeof value === "number") finite(value, key);
    result += ` ${xmlName(key)}="${xmlAttribute(String(value))}"`;
  }
  return result;
}
function checkPrecision(value) {
  if (value !== void 0 && (!Number.isInteger(value) || value < 0 || value > 100)) {
    throw new RangeError("Placement precision must be an integer between 0 and 100");
  }
}
function labelViewport(math, node, size, box, precision) {
  let width = finite(math.width * size, "label width");
  let above = finite(math.height * size, "label ascent");
  let height = finite(above + math.depth * size, "label height");
  if (width < 0 || height < 0) throw new Error("Math SVG dimensions must be nonnegative");
  const close = (a, b) => Math.abs(a - b) <= 1e-10 * Math.max(1, Math.abs(a), Math.abs(b));
  if (precision !== void 0 && close(box[2] / 1e3, math.width) && close(-box[1] / 1e3, math.height) && close((box[1] + box[3]) / 1e3, math.depth)) {
    const scale = size / 1e3;
    width = box[2] * scale;
    above = -box[1] * scale;
    height = box[3] * scale;
  }
  const anchor = node.anchor ?? "middle";
  const offset = { start: 0, middle: width / 2, end: width }[anchor];
  const x = finite(node.x - offset, "label x");
  const y = finite(node.y - above, "label y");
  const format = (n) => precision === void 0 ? n : n.toFixed(precision);
  return { width: format(width), height: format(height), x: format(x), y: format(y), "aria-hidden": true };
}
function sizedMathSvg(math, node, size, precision) {
  const svg = math.svg;
  const opening = /^\s*<svg\b((?:[^<>"']|"[^"]*"|'[^']*')*)>/.exec(svg);
  if (!opening) throw new Error("The math renderer must return a complete SVG element");
  const keep = [];
  let box;
  const rootAttributes = /\s+([^\s=/>]+)\s*=\s*("[^"]*"|'[^']*')/gy;
  const source = opening[1].trimEnd();
  let index = 0;
  while (index < source.length) {
    const pair = rootAttributes.exec(source);
    if (!pair) throw new Error("Invalid attribute on the math SVG");
    index = rootAttributes.lastIndex;
    const name = pair[1];
    if (name === "viewBox") box = pair[2].slice(1, -1).trim().split(/[\s,]+/).map(Number);
    if (!["width", "height", "x", "y", "aria-hidden"].includes(name)) keep.push(pair[0]);
  }
  if (!box || box.length !== 4 || !box.every(Number.isFinite) || box[2] < 0 || box[3] < 0) {
    throw new Error("The math SVG needs a valid viewBox for scaling");
  }
  const placement = attributes(labelViewport(math, node, size, box, precision));
  return `<svg${keep.join("")}${placement}>${svg.slice(opening[0].length)}`;
}
function renderLabel(node, renderMath, defaultPrecision) {
  if (!renderMath) throw new Error("A math renderer is required for TeX labels");
  const size = finite(node.fontSize ?? 16, "font size");
  if (size <= 0) throw new Error("Font size must be positive");
  const precision = node.placementPrecision ?? defaultPrecision;
  checkPrecision(precision);
  const math = renderMath(node.tex, node.display ?? false);
  const svg = sizedMathSvg(math, node, size, precision);
  const attrs = { role: "img", "aria-label": node.tex, ...node.attrs, "data-tex": node.tex };
  return `<g${attributes(attrs)}>${svg}</g>`;
}
function renderNode(node, renderMath, labelPrecision) {
  switch (node.kind) {
    case "text":
      return xmlText(node.value);
    case "raw":
      return node.svg;
    case "math":
      return renderLabel(node, renderMath, labelPrecision);
    case "element": {
      const tag = xmlName(node.tag);
      const children = node.children.map((child) => renderNode(child, renderMath, labelPrecision)).join("");
      return `<${tag}${attributes(node.attrs)}>${children}</${tag}>`;
    }
    default:
      throw new Error("Unknown diagram node");
  }
}
function sceneScope(diagram) {
  const source = JSON.stringify(diagram);
  let hash = 2166136261;
  for (let i = 0; i < source.length; i++) {
    hash = Math.imul(hash ^ source.charCodeAt(i), 16777619);
  }
  return `diagram-${(hash >>> 0).toString(36)}`;
}
function renderDiagram(diagram, renderMath, options = {}) {
  if ("source" in diagram) return diagram.source;
  checkPrecision(options.labelPlacementPrecision);
  const box = diagram.viewBox;
  if (box.length !== 4 || box[2] <= 0 || box[3] <= 0) throw new Error("Invalid diagram viewBox");
  const viewBox = box.map((value) => finite(value, "viewBox coordinate")).join(" ");
  const attrs = attributes({
    xmlns: "http://www.w3.org/2000/svg",
    "xmlns:xlink": "http://www.w3.org/1999/xlink",
    role: diagram.title ? "img" : void 0,
    ...diagram.attrs,
    viewBox
  });
  const title = diagram.title === void 0 ? "" : `<title>${xmlText(diagram.title)}</title>`;
  const desc = diagram.description === void 0 ? "" : `<desc>${xmlText(diagram.description)}</desc>`;
  const meta = diagram.metadata === void 0 ? "" : `<metadata>${xmlText(JSON.stringify(diagram.metadata))}</metadata>`;
  let labelIndex = 0;
  let scope = options.idPrefix;
  if (scope !== void 0 && !/^[A-Za-z_][A-Za-z0-9_.-]*$/.test(scope)) {
    throw new Error("Use a valid SVG ID prefix");
  }
  const scopedMath = renderMath && ((tex, display) => {
    scope ??= sceneScope(diagram);
    return renderMath(tex, display, `${scope}-label-${++labelIndex}`);
  });
  const body = diagram.children.map((node) => renderNode(node, scopedMath, options.labelPlacementPrecision)).join("");
  return `<svg${attrs}>${title}${desc}${meta}${body}</svg>`;
}
export {
  circle,
  el,
  embeddedSvg,
  group,
  label,
  line,
  path,
  raw,
  rect,
  renderDiagram,
  renderNode,
  text
};
