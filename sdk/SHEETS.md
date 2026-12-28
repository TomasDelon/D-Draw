# A handout from your own files

Save two examples, change one release angle, and export a single HTML file.

```sh
ddraw start lab-pendulum-forces gravity.dd
ddraw start lab-double-pendulum pair.dd a=2.1
ddraw sheet motion.html gravity.dd pair.dd
```

Open the file directly in a modern browser. Drag the release point. Open the corner code button for the source and downloads. The SVG download contains the original compiled drawing. It does not record your pointer gesture. To share a different initial configuration, change the input in the file and compile a new handout.

Use `--es` for Spanish. Interactive SVG is the default. Format switches apply to subsequent files. Use `--static` for stills, `--animated` for script-free animation and `--interactive` for direct gestures.

```sh
ddraw sheet variants.html --es --static gravity.dd --interactive pair.dd
```

The host page uses a small script to load visible drawings into separate sandboxed frames. Scrolling far away and returning restarts them. It works offline and needs no install on the recipient's machine. Static and animated downloads have no script. Use a fresh output name. A failed compilation identifies the file and leaves no partial output. Use 1–64 files of up to 8192 source characters each and a total of up to 32 MiB of compiled SVG.

## Node API

```js
const fs = require('node:fs')
const { compileSheet } = require('math-diagrams-single')
const source = fs.readFileSync('pair.dd','utf8')
const html = compileSheet([
  { source, title: 'Release' },
  { source, title: 'Poster', format: 'static-svg' }
], { title: 'Motion', lang: 'en' })
fs.writeFileSync('comparison.html', html, { flag: 'wx' })
```

The HTML carries the trimmed source with LF line endings. Pass only material you want to share, including source comments. Use the full atlas for authoring in the browser. The handout is for exploring and downloading a small set of files.
