"""Assemble the offline examples after both frontier checks have passed."""
import hashlib
import json
import os
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

out = Path(os.environ.get("DDRAW_OUT", "output/frontier"))
examples = Path("sdk/examples/verification/frontier.json")
files = {
    "Frontier.html": out / "Frontier.html",
    "Studio.html": Path("sdk/output/studio/index.html"),
    "SDK.tgz": next((out / "build").glob("*.tgz")),
    "frontier.json": examples,
    "Model.md": Path("sdk/skills/math-diagrams/references/model.md"),
    "README.md": Path("docs/FRONTIER.md"),
}
for name, source in json.loads(examples.read_text()).items():
    assert (out / (name + ".dd")).read_text() == source
    for suffix in (".dd", ".svg", "-static.svg", "-animated.svg"):
        f = out / (name + suffix)
        files["drawings/" + f.name] = f
        if suffix.endswith(".svg") and b'id="dd-source"' not in f.read_bytes():
            manifest = Path(str(f) + ".json")
            record = json.loads(manifest.read_text())
            assert record["source"]["input"] == source
            assert hashlib.sha256(f.read_bytes()).hexdigest() == record["artifact"]["sha256"]
            files["drawings/" + manifest.name] = manifest
archive = out / "D-Draw-Frontier.zip"
with ZipFile(archive, "w", ZIP_DEFLATED) as z:
    sums = []
    for key, f in sorted(files.items()):
        data = f.read_bytes()
        z.writestr(key, data)
        sums.append(hashlib.sha256(data).hexdigest() + "  " + key)
    z.writestr("SHA256SUMS", "\n".join(sums) + "\n")
with ZipFile(archive) as z:
    assert z.testzip() is None
print(archive, archive.stat().st_size)
