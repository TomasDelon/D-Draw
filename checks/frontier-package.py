"""Assemble the offline examples after both frontier checks have passed."""
import hashlib
import json
import os
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

out = Path(os.environ.get("DDRAW_OUT", "output/frontier"))
examples = Path(os.environ.get("DDRAW_CASES", "sdk/examples/verification/frontier.json"))
files = {
    "Frontier.html": out / "Frontier.html",
    "Studio.html": Path("sdk/output/studio/index.html"),
    "SDK.tgz": next((out / "build").glob("*.tgz")),
    examples.name: examples,
    "Model.md": Path("sdk/skills/math-diagrams/references/model.md"),
    "README.md": Path(os.environ.get("DDRAW_README", "docs/FRONTIER.md")),
}
for name, source in json.loads(examples.read_text()).items():
    assert (out / (name + ".dd")).read_text() == source
    for suffix in (".dd", ".svg", "-static.svg", "-animated.svg"):
        f = out / (name + suffix)
        files["drawings/" + f.name] = f
        if suffix.endswith(".svg"):
            assert b'id="dd-source"' in f.read_bytes(), f
archive = out / os.environ.get("DDRAW_ARCHIVE", "D-Draw-Frontier.zip")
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
