"""Package the current atlas without obsolete files from older builds."""
import json
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

out = Path(__file__).resolve().parents[2] / "output" / "rs1"
sources = out / "sources"
manifest = json.loads((sources / "index.json").read_text())
programs = sorted({entry["file"] for entry in manifest["index"]})
with ZipFile(out / "RS1-DDraw.zip", "w", ZIP_DEFLATED) as archive:
    for name in ["index.json", *programs]:
        archive.write(sources / name, name)
print(len(programs), "programs")
