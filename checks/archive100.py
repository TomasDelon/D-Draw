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
