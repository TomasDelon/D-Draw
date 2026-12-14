# Scientific drawing candidate

CLI GIFs now use white paper for translucent fills. Append `transparent` after the width and frame rate to select binary transparency.

Keep your current package alongside this candidate. Extract SDK.tgz in a fresh directory and run `node package/generate-cli.cjs help geometry`. The math-diagrams skill retains its legacy directory name. Existing compact sources still use the same commands. No runtime npm installation is required.

Try `A=(-3,0);B=(3,0);C=drag(1,4,-5,5,1,6);triangle(A,B,C);I=incenter(A,B,C);circle(I,foot(I,A,B))`. Add `H=altitude(C,A,B).extend` as a separate statement for exterior feet. Use `optics(1.5,1,25,60,1,mirror)` for pure reflection and `waves(1,1,odd(7)).details()` for seven odd terms.

Recover the source with `node package/generate-cli.cjs source Tangents-interactive.svg`. Preserve the original SVG and sidecar before editing. A plain SVG without revision metadata needs its original source. See DRAWING-GRAMMAR.md for diagnostics and skills/math-diagrams/references/intent.md for local edits.

Open interactive SVGs directly in a browser. Image embeds disable scripts. Animated SVG runs without scripts in supported viewers. Near degeneracies, centers can leave the frame and labels may overlap. Numerical sampling cannot certify arbitrary singularities. Test existing revisions before switching. To roll back, restore the previous package and its original files. New expressions can require this candidate.
