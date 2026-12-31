"""Build an allowlisted GitHub Pages tree from validated local outputs."""
import hashlib
import json
from pathlib import Path
import re
import shutil
import tempfile
from zipfile import ZipFile, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'output'
GALLERY = OUT / 'gallery'
SITE = GALLERY / 'site'
VERSION = json.loads((ROOT / 'sdk/package.json').read_text())['version']
STUDIO = OUT / 'candidate' / ('v' + VERSION)


def digest(file):
    return hashlib.sha256(file.read_bytes()).hexdigest()


def stage(target):
    package = STUDIO / f'd-draw-{VERSION}.tgz'
    manifest = (STUDIO / 'SHA256SUMS').read_text().splitlines()
    for artifact in (package, STUDIO / 'D-Draw-Studio.html'):
        if f'{digest(artifact)}  {artifact.name}' not in manifest:
            raise ValueError(f'Candidate hash mismatch for {artifact.name}')
    html = (SITE / 'index.html').read_text()
    rows = json.JSONDecoder().raw_decode(html.split('const {rows,palette,library}=')[1])[0]['rows']
    inventory = json.loads((GALLERY / 'integrity.json').read_text())
    if inventory['programs'] != len(rows) or inventory['identicalOutputs'] or inventory['sharedTitles']:
        raise ValueError('Run the atlas integrity check before staging')
    expected = set(json.loads((ROOT / 'gallery/latest.json').read_text())['added'])
    if {row['id'] for row in rows if row.get('latest')} != expected:
        raise ValueError('Wrong gallery iteration')
    (target / 'drawings').mkdir()
    (target / 'rs1').mkdir()
    paths = {r[key] for r in rows for key in ('svg', 'us') if r.get(key)}
    compiler = re.findall(r'data-url="(compiler-[a-f0-9]{64}\.bin)"', html)
    if len(compiler) != 1 or len(paths) != inventory['files']:
        raise ValueError('Missing gallery payload')
    for file in paths.union(compiler):
        match = re.fullmatch(r'(?:drawings/|compiler-)([a-f0-9]{64})\.bin', file)
        if not match or digest(SITE / file) != match[1]:
            raise ValueError('Unexpected asset or hash mismatch')
        shutil.copyfile(SITE / file, target / file)
    for name in ['index.html', '.nojekyll', 'inter-latin.woff2', 'Inter-LICENSE.txt']:
        shutil.copyfile(SITE / name, target / name)
    for src, dest in [(GALLERY / 'Novedades.html', 'latest.html'),
                      (GALLERY / 'TL.html', 'tl.html'),
                      (STUDIO / 'D-Draw-Studio.html', 'studio.html'),
                      (OUT / 'rs1/Atlas-RS1.html', 'rs1/index.html'),
                      (OUT / 'rs1/RS1-DDraw.zip', 'rs1/sources.zip')]:
        shutil.copyfile(src, target / dest)
    with ZipFile(target / 'offline.zip', 'w', ZIP_DEFLATED) as archive:
        for src, dest in [(GALLERY / 'D-Draw-Website.html', 'D-Draw.html'),
                          (target / 'studio.html', 'D-Draw-Studio.html'),
                          (package, 'd-draw-gallery.tgz'),
                          (target / 'tl.html', 'TL.html'),
                          (target / 'rs1/index.html', 'RS1.html'),
                          (ROOT / 'LICENSE', 'LICENSE'),
                          (SITE / 'Inter-LICENSE.txt', 'Inter-LICENSE.txt'),
                          (ROOT / 'sdk/THIRD-PARTY-NOTICES.md', 'THIRD-PARTY-NOTICES.md'),
                          (ROOT / 'sdk/MathJax-LICENSE.txt', 'MathJax-LICENSE.txt')]:
            archive.write(src, dest)
    (target / 'SHA256SUMS').write_text(''.join(
        digest(p) + '  ' + p.relative_to(target).as_posix() + '\n'
        for p in sorted(target.rglob('*')) if p.is_file()))
    print(len(rows), 'programs in', target)


if __name__ == '__main__':
    stage(Path(tempfile.mkdtemp(prefix='pages-', dir=OUT)))
