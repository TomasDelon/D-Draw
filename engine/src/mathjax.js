import {liteAdaptor,LiteElement,HTMLHandler,TeX,AllPackages,TeXFont,SVG} from "../../vendor/mathjax.mjs";
import { el, renderNode, text } from "./core.js";
const adaptor = liteAdaptor();
const handler = new HTMLHandler(adaptor);
const defaultPackages = AllPackages.filter((name) => !["noerrors", "noundefined"].includes(name));
function xmlNode(node, ids, scope) {
  const attrs = {};
  for (const { name, value } of adaptor.allAttributes(node)) {
    let result = value;
    if (scope && ids.size) {
      const scoped = (id) => ids.has(id) ? scope + "-" + id : id;
      if (name === "id") result = scoped(value);
      else if ((name === "href" || name === "xlink:href") && value.startsWith("#")) {
        result = "#" + scoped(value.slice(1));
      } else if (["aria-labelledby", "aria-labeledby", "aria-describedby"].includes(name)) {
        result = value.split(/\s+/).map(scoped).join(" ");
      } else {
        result = value.replace(
          /url\((['"]?)#([^'")]+)\1\)/g,
          (_, quote, id) => `url(${quote}#${scoped(id)}${quote})`
        );
      }
    }
    attrs[name] = result;
  }
  const children = adaptor.childNodes(node).map((child) => child instanceof LiteElement ? xmlNode(child, ids, scope) : text(adaptor.value(child)));
  return el(adaptor.kind(node), attrs, children);
}
function collectIds(node, ids) {
  const id = adaptor.getAttribute(node, "id");
  if (id) ids.add(id);
  for (const child of adaptor.childNodes(node)) {
    if (child instanceof LiteElement) collectIds(child, ids);
  }
}
function typeset(tex, display, options) {
  const input = new TeX({
    ...options.texOptions,
    packages: [...options.packages ?? defaultPackages],
    ...options.macros && { macros: options.macros }
  });
  const output = new SVG({ font:new TeXFont(), fontCache: "none" });
  const doc = handler.create("", { InputJax: input, OutputJax: output });
  const ex = 8;
  const xHeight = output.font.params.x_height;
  const pixelsPerEm = ex / xHeight;
  const containerWidth = options.containerWidthEm === void 0 ? 1e3 : options.containerWidthEm * pixelsPerEm;
  const container = doc.convert(tex, { display, em: 16, ex, containerWidth });
  const root = adaptor.tags(container, "svg")[0];
  if (!root) throw new Error("MathJax produced no SVG");
  const error = adaptor.tags(root, "g").find((g) => adaptor.getAttribute(g, "data-mml-node") === "merror");
  if (error) {
    const title = adaptor.tags(error, "title")[0];
    throw new Error(title ? adaptor.textContent(title) : adaptor.textContent(error));
  }
  let width, height, depth;
  const box = adaptor.getAttribute(root, "viewBox");
  if (box) {
    const [, y, w, h] = String(box).trim().split(/\s+/).map(Number);
    width = w / 1e3;
    height = -y / 1e3;
    depth = (y + h) / 1e3;
  } else {
    const exLength = (value) => {
      if (!/^-?(?:\d+\.?\d*|\.\d+)ex$/.test(value)) throw new Error("Invalid MathJax length " + value);
      return Number.parseFloat(value) * xHeight;
    };
    const total = exLength(adaptor.getAttribute(root, "height"));
    depth = -exLength(adaptor.getStyle(root, "vertical-align"));
    height = total - depth;
    const minimum = adaptor.getStyle(root, "min-width");
    width = Math.max(containerWidth / pixelsPerEm, minimum ? exLength(minimum) : 0);
    adaptor.setAttribute(root, "viewBox", `0 0 ${width * pixelsPerEm} ${total * pixelsPerEm}`);
  }
  if (![width, height, depth].every(Number.isFinite)) throw new Error("Invalid MathJax SVG metrics");
  adaptor.removeAttribute(root, "style");
  adaptor.setAttribute(root, "overflow", "visible");
  adaptor.setAttribute(root, "xmlns:xlink", "http://www.w3.org/1999/xlink");
  const ids = /* @__PURE__ */ new Set();
  collectIds(root, ids);
  const serialize = (scope) => renderNode(xmlNode(root, ids, scope));
  const result = Object.freeze({ svg: serialize(), width, height, depth });
  return { result, scopedSvg: ids.size ? serialize : void 0 };
}
function createMathRenderer(options = {}) {
  if (options.containerWidthEm !== void 0 && (!Number.isFinite(options.containerWidthEm) || options.containerWidthEm <= 0)) {
    throw new RangeError("containerWidthEm must be positive and finite");
  }
  const config = {
    ...options,
    packages: [...options.packages ?? defaultPackages],
    macros: options.macros && structuredClone(options.macros),
    texOptions: options.texOptions && { ...options.texOptions }
  };
  const cache = /* @__PURE__ */ new Map();
  return (tex, display = false, scope) => {
    const key = (display ? "D" : "I") + tex;
    let template = cache.get(key);
    if (!template) {
      try {
        template = typeset(tex, display, config);
      } catch (cause) {
        throw new Error(`MathJax failed for ${JSON.stringify(tex)}: ${cause instanceof Error ? cause.message : String(cause)}`);
      }
      // Keep long-lived preview sessions bounded when formulae change on each frame.
      if (cache.size >= 768) cache.delete(cache.keys().next().value);
      cache.set(key, template);
    }
    return scope && template.scopedSvg ? { ...template.result, svg: template.scopedSvg(scope) } : template.result;
  };
}
const renderMath = createMathRenderer();
export {
  createMathRenderer,
  renderMath
};
