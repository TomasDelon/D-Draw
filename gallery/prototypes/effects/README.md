# Prototype for optional 2D effects

Run `node gallery/prototypes/effects/build.cjs` from the repository root and open `output/gallery/Effects-preview.html`. The two tabs contain four alternatives each. Card 08 has a draggable routing point.

The build inserts shared.dd into each scene before compilation. The code button shows this full input. An experimental effect(name) block marks optional SVG groups. Keep essential marks and controls outside these groups. The host can independently hide light and trail groups without touching the scene clock. Per-card overrides last until reload. Standalone SVGs show all effects by default.

Awaiting visual selection before integration into the public gallery.
