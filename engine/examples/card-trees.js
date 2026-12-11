import { circle, el, text } from "../src/core.js";
import { tree } from "../src/geometry.js";
const root = {
  at: [160, 15],
  children: [
    { at: [100, 47] },
    { at: [220, 47], children: [{ at: [190, 79] }, { at: [250, 79] }] }
  ]
};
function treeDiagram(measure) {
  const height = measure === "height";
  const title = height ? "Hauteurs calcul\xE9es de bas en haut ; le plus long chemin a deux ar\xEAtes" : "Tailles des sous-arbres : la racine compte cinq n\u0153uds";
  const values = /* @__PURE__ */ new Map();
  const drawing = tree(root, (node, size, depth) => {
    const value = height ? depth : size;
    values.set(node, value);
    const [x, y] = node.at;
    return [
      circle(x, y, 9, { class: "fshade" }),
      el("text", { x, y: y + 3.8, "text-anchor": "middle", class: "fm" }, [text(String(value))])
    ];
  }, (_parent, _child, longest) => height && longest ? { class: "fstrong" } : {});
  const caption = height ? `${values.get(root)} ar\xEAtes sur le plus long chemin` : `1 + ${root.children.map((child) => values.get(child)).join(" + ")} = ${values.get(root)}`;
  return {
    viewBox: [0, 0, 320, 105],
    title,
    attrs: { class: "card-diagram", "aria-label": title },
    children: [...drawing, el("text", { x: 160, y: 101, "text-anchor": "middle", class: "fmute" }, [text(caption)])]
  };
}
export {
  treeDiagram
};
