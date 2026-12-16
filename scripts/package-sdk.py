"""Package a verified SDK checkout for offline use, without publishing it."""
import argparse
import hashlib
import json
import shutil
import subprocess
import tempfile
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SDK = ROOT / 'sdk'
OUTPUT = SDK / 'output'


def run(*args, cwd=SDK):
    return subprocess.check_output(args, cwd=cwd, text=True)


def sha(data):
    return hashlib.sha256(data).hexdigest()


def archive(path, entries):
    names = set()
    with zipfile.ZipFile(path, 'w') as z:
        for name, file in sorted(entries):
            if name in names or file.is_symlink():
                raise ValueError(f'Invalid archive entry {name}')
            names.add(name)
            info = zipfile.ZipInfo(name)
            info.external_attr = (0o100755 if name.endswith('/generate-cli.cjs') else 0o100644) << 16
            z.writestr(info, file.read_bytes(), compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)
    with zipfile.ZipFile(path) as z:
        if z.testzip() or set(z.namelist()) != names:
            raise ValueError(f'Corrupt archive {path}')


def prepare(dest):
    version = json.loads((SDK / 'package.json').read_text())['version']
    prefix = 'Math-Diagrams-' + version
    run('node', 'scripts/report.cjs')
    data = json.loads(run('node', '-e', """
      const v=require('./scripts/verify.cjs');
      console.log(JSON.stringify({files:v.sourceFiles(),hash:v.check().sourceSha256}));
    """))
    report_name = f'evidence/v{version}.json'
    report = json.loads((SDK / report_name).read_text())
    if report['sourceSha256'] != data['hash']:
        raise ValueError('Source digest mismatch')
    # Additional historical evidence is identified by the repository index.
    history = run('git', 'ls-files', 'evidence/').splitlines()
    inputs = set(data['files']) | set(history) | {report_name, '.gitignore'}
    archive(dest / (prefix + '-source.zip'), [('sdk/' + p, SDK / p) for p in inputs]
            + [('scripts/modules.cjs', ROOT / 'scripts/modules.cjs')])
    shutil.copyfile(OUTPUT / 'studio/index.html', dest / 'D-Draw-Studio.html')
    archive(dest / (prefix + '-skill.zip'), [(p[7:], SDK / p) for p in inputs if p.startswith('skills/')])
    gallery = OUTPUT / 'gallery'
    index = gallery / 'examples/index.json'
    samples = [('examples/index.json', index)]
    for row in json.loads(index.read_text()):
        name = row['file']
        file = index.parent / name
        if Path(name).name != name or sha(file.read_bytes()) != row['sha256']:
            raise ValueError(f'Example checksum mismatch {name}')
        samples.append(('examples/' + name, file))
    if len(samples) != 121:
        raise ValueError('Incomplete gallery')
    notices = ['LICENSE', 'THIRD-PARTY-NOTICES.md', 'MathJax-LICENSE.txt']
    archive(dest / (prefix + '-examples.zip'), samples + [(name, SDK / name) for name in notices])
    for file in ['RELEASE.md', 'VALIDATION-1.2.md', 'profile.schema.json', report_name] + notices:
        shutil.copyfile(SDK / file, dest / Path(file).name)
    shutil.copyfile(gallery / 'Math-Diagrams.html', dest / (prefix + '.html'))
    shutil.copyfile(OUTPUT / 'verified.json', dest / 'verified.json')
    [package] = json.loads(run('npm', 'pack', '--offline', '--ignore-scripts', '--json',
                               '--pack-destination', str(dest)))
    if package['version'] != version or not (dest / package['filename']).is_file():
        raise ValueError('Unexpected package')
    # Repeat the consumer check for this exact delivered tarball.
    with tempfile.TemporaryDirectory() as folder:
        consumer = Path(folder)
        (consumer / 'package.json').write_text('{"private":true}')
        run('npm', 'install', '--offline', '--no-audit', '--no-fund', '--ignore-scripts',
            '--omit=dev', str(dest / package['filename']), cwd=consumer)
        cli = consumer / 'node_modules/.bin/math-diagrams'
        if run(str(cli), '--version', cwd=consumer).strip() != version:
            raise ValueError('Unexpected CLI version')
        sample = consumer / 'node_modules/math-diagrams-single/examples/projection.json'
        result = json.loads(run(str(cli), 'generate', str(sample), 'proof.svg', cwd=consumer))
        if result['metrics']['sha256'] != sha((consumer / 'proof.svg').read_bytes()):
            raise ValueError('Installed consumer did not reproduce the CLI hash')
    print(f'{len(inputs)} source files, {len(samples)-1} SVGs, {package["size"]} package bytes')


def manifest(folder):
    lines = [sha(f.read_bytes()) + '  ' + f.name + '\n' for f in sorted(folder.iterdir())
             if f.is_file() and f.name != 'SHA256SUMS']
    (folder / 'SHA256SUMS').write_text(''.join(lines))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('destination', type=Path, help='New directory for the release files')
    target = parser.parse_args().destination.expanduser().resolve()
    if target.exists():
        parser.error('Choose a new destination to keep prior packages intact')
    target.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=target.parent) as temp:
        staging = Path(temp) / target.name
        staging.mkdir()
        prepare(staging)
        manifest(staging)
        staging.rename(target)
