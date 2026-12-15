"""Bundle the outputs of checks/centers.cjs, then check a clean extraction."""
from pathlib import Path
import os, tempfile, hashlib, subprocess, zipfile

out = Path(os.environ.get("DDRAW_OUT", "output/100"))
assets = {"SDK.tgz": next((out/"build").glob("*.tgz")).read_bytes(),
          "Studio.html": Path("sdk/output/studio/index.html").read_bytes(),
          "MIGRATION.md": Path("sdk/MIGRATION.md").read_bytes()}
for name in ("Euler", "Tangents", "Incircle", "Mirror", "Series"):
    for suffix in (".html", "-interactive.svg", "-static.svg", "-animated.svg"):
        assets[name+suffix] = (out/(name+suffix)).read_bytes()
    assets[name+".dd"] = subprocess.check_output(["node", "-e", """
const sdk=require('./build/package'),fs=require('fs');
process.stdout.write(sdk.recoverRevision(fs.readFileSync(process.argv[1],'utf8')).manifest.source.input)
""", name+"-interactive.svg"], cwd=out)
if os.environ.get("DDRAW_SCIENCE"):
    examples = Path("sdk/examples/verification")
    for name, source in {
        "Rotation": (examples/"lessons150/rotation.dd").read_text(),
        "Helix": (examples/"retired/GC16.dd").read_text(),
        "Section": (examples/"retired/GC17.dd").read_text(),
        "Normal": "surface(x*y,-2,2).normal(1,.5,1.5).wireframe",
    }.items():
        assets[name+".dd"] = source.strip().encode()
        for mode in ("static", "interactive", "animated"):
            if name == "Normal" and mode == "animated":
                continue
            assets[name+"-"+mode+".svg"] = subprocess.check_output(["node","-e","""
const sdk=require('./build/package')
const r=sdk.createRevision(process.argv[1],{format:process.argv[2]+'-svg'})
process.stdout.write(sdk.shareRevision(r.manifest,r.artifact))
""",source.strip(),mode],cwd=out)
if os.environ.get("DDRAW_MODELS"):
    assets["Models.html"] = (out/"Models.html").read_bytes()
    assets["models.json"] = Path("sdk/examples/verification/models.json").read_bytes()
if os.environ.get("DDRAW_COMPOSITION"):
    for filename in ("Composition.html", "Projection.gif", "Projection.mp4"):
        assets[filename] = (out/filename).read_bytes()
    assets["composition.json"] = Path("sdk/examples/verification/composition.json").read_bytes()
    assets["domains.json"] = Path("sdk/examples/verification/domains.json").read_bytes()
    assets["AUTHORING-MODELS.md"] = Path("sdk/skills/math-diagrams/references/model.md").read_bytes()
if os.environ.get("DDRAW_ORBIT"):
    for name in ("distance", "crossing", "shell"):
        for suffix in (".dd", "-animated.svg"):
            assets[name+suffix] = (out/(name+(".dd" if suffix==".dd" else ".svg"))).read_bytes()
assets["SHA256SUMS"] = "".join(f"{hashlib.sha256(data).hexdigest()}  {name}\n"
                              for name,data in sorted(assets.items())).encode()
archive = out/"D-Draw-Science.zip"
with zipfile.ZipFile(archive,"w") as bundle:
    for name,data in sorted(assets.items()):
        bundle.writestr(zipfile.ZipInfo(name),data,compress_type=zipfile.ZIP_DEFLATED)
with tempfile.TemporaryDirectory() as clean:
    with zipfile.ZipFile(archive) as bundle:
        bundle.extractall(clean)
    for args in (["sha256sum","-c","SHA256SUMS","--quiet"],["tar","xf","SDK.tgz"],
                 ["node","package/generate-cli.cjs","help","geometry"],
                 ["node","-e",Path("checks/offline100.cjs").read_text()]):
        subprocess.run(args,cwd=clean,check=True,env={"PATH":__import__("os").environ["PATH"]})
print(archive,hashlib.sha256(archive.read_bytes()).hexdigest())
