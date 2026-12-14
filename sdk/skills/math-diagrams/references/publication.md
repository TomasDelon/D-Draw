# Publication and recovery

For a signed plane offset and radius in the authored units, use `cut(sphere(5),3).linked.inverse.measure(cm,2).sweep(-3,2)`. Choose mm, cm, m, km, μm or nm and zero to four decimals. Display rounding uses ≈. Units label lengths already expressed in that unit. Geometry and observations retain their original precision. Omit .measure for a quiet figure.

Use the SDK to set one application or project style. Store settings with a portable revision. Supply the returned settings in a JSON file as the fourth argument after draw to reuse them in the CLI.

```js
const {publicationProfile,createRevision,shareRevision}=require('./index.cjs')
const settings={profiles:{project:publicationProfile('gray')}}
const result=createRevision('oscillation(exp(-t/6),3*t,15)',{...settings,format:'static-svg'})
const svg=shareRevision(result.manifest,result.artifact)
```

Choose screen, dark, print or gray. Illustration overrides take precedence over project settings. Check the actual output for each family. Use the SDK for profile recovery. Studio imports plain source when a custom profile cannot be reconstructed.

```sh
node generate-cli.cjs review 'A=(0,0);B=(8,1);segment(A,B);view(-2,2,-2,2)' --fit
```

Review compiles a static drawing and returns JSON. It never writes files. With --fit a clipped initial point permits one retry per affected drawing, replacing only a single explicit planar viewport with fit(). Unknown point names can receive a case correction proposal. Never assume a proposed relationship is intended. Partial panels retain each child's source and report per-panel errors. Partial and invalid results exit with status 1. A valid compile does not prove visual clearance or mathematical correctness.
