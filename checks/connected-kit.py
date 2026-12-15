"""Pack only outputs listed by the current guide run. Run from repository root."""
from pathlib import Path
import hashlib
import json
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

out = Path('output/dd')
files = {'Studio.html': Path('sdk/output/studio/index.html'),
         'visual-roles.json': Path('sdk/examples/verification/visual-roles.json')}
for sheet, studies in {
    'Acoustics': ['echo'],
    'Drafting': ['drawing','local','tiling','symbol','field','hinge'],
    'Engineering': ['flow','pipeline','slice','layers','exploded','map']
}.items():
    files[sheet+'.html'] = out / (sheet+'.html')
    for study in studies:
        for suffix in ['.dd','.svg']:
            name = sheet.lower()+'/'+study+suffix
            files[name] = out / name
for theme in ['light', 'dark']:
    for mode in ['interactive', 'animated']:
        name = f'derive-{theme}-{mode}-svg.svg'
        files[name] = out / name
for name in ['placed-320.pdf', 'placed-640.pdf', 'placed.log', 'family-cost.json']:
    files[name] = out / name
files['Mechanisms.html'] = out / 'Mechanisms.html'
files['mechanism.log'] = out / 'mechanism.log'
for study in ['slider','gears','belt']:
    for suffix in ['.dd','.svg']:
        name = 'mechanisms/' + study + suffix
        files[name] = out / name
files['Controls.html'] = out / 'Controls.html'
for study in ['feedback','state','alias','filter','crossing']:
    for suffix in ['.dd','.svg']:
        name = 'controls/' + study + suffix
        files[name] = out / name
files['Molecular.html'] = out / 'Molecular.html'
for study in ['bridge','fused','stereo','form','alternate','spatial','reaction','crystal','vacancy']:
    for suffix in ['.dd','.svg']:
        name = 'molecular/' + study + suffix
        files[name] = out / name
files['Topology.html'] = out / 'Topology.html'
for study in ['torus','mobius','cycles','charts','curvature','sphere','triangle','disk','intervals','basis']:
    for suffix in ['.dd','.svg']:
        name = 'topology/' + study + suffix
        files[name] = out / name
files['Light.html'] = out / 'Light.html'
for study in ['dipole','refraction','internal','virtual','real','interference','simultaneity','wave','spin','spectrum','nodes','crystal','transit']:
    for suffix in ['.dd','.svg']:
        name = 'light/' + study + suffix
        files[name] = out / name
files['Mechanics.html'] = out / 'Mechanics.html'
for study in ['components','couple','rolling','collision','springs','binary','volume','trajectories','linked']:
    for suffix in ['.dd','.svg']:
        name = 'mechanics/' + study + suffix
        files[name] = out / name
for name in ['Roles.html', 'roles-dark.png', 'roles-light.png', 'notation-studio.log',
             'compact-playback.log', 'studio-export.log', 'offline-formats.log', 'ink.log', 'sizes.json']:
    files[name] = out / name
for name in ['Science.html', 'Connected.html', 'release-checks.log', 'suites-final.log', 'critical15.log', 'depth15.log', 'tube-order.log', 'edits.log', 'pixels.log', 'cache.log', 'restore.log', 'layout.json']:
    files[name] = out / name
for name in ['accessible-automaton.svg', 'linked-molecule.svg', 'tangent-clearance.svg', 'motion.html', 'access38.log']:
    files[name] = out / name
for name in ['transfer.md', 'criteria.md', 'transfer.json', 'luna.json']:
    files['checks/author-results/' + name] = Path('checks/author-results') / name
for name in ['transfer38', 'luna38']:
    files[name + '/grade.json'] = out / name / 'grade.json'
for name in ['AUTHOR-TRIAL.md', 'VISUAL-BASELINE.md', 'ENGINE-TRADEOFFS.md', 'DELIVERY-250.md', 'ILLUSTRATION-ROADMAP.md', 'COMPILER-EXCEPTIONS.md', 'SCIENTIFIC-PARITY-150.md']:
    files['docs/' + name] = Path('docs') / name
archive, = (out / 'release').glob('*.tgz')
files[archive.name] = archive
files['connected.json'] = Path('sdk/examples/verification/connected.json')
for name in json.loads(files['connected.json'].read_text()):
    for version in ['edit', 'original']:
        for mode in ['static', 'interactive', 'animated']:
            path = f'{name}-{version}-{mode}-svg.svg'
            files['connected/' + path] = out / path
files['reference/baseline.json'] = out / 'reference/baseline.json'
for record in json.loads(files['reference/baseline.json'].read_text()):
    for item in record['pair']:
        name = 'reference/' + item['file']
        files[name] = out / name
        assert hashlib.sha256(files[name].read_bytes()).hexdigest() == item['sha256']
studies = json.loads((out / 'guides.json').read_text())
for item in studies:
    base = 'science/' + item['id']
    for suffix in ['.dd', '.svg'] + (['-animated.svg'] if item['moving'] else []):
        files[base + suffix] = out / (base + suffix)
    assert files[base+'.dd'].read_text() == item['source']
dest = out / 'D-Draw-offline.zip'
with ZipFile(dest, 'w') as package:
    hashes = []
    for name, path in sorted(files.items()):
        data = path.read_bytes()
        hashes.append(hashlib.sha256(data).hexdigest() + '  ' + name)
        package.writestr(ZipInfo(name), data, compress_type=ZIP_DEFLATED)
    package.writestr(ZipInfo('SHA256SUMS'), '\n'.join(hashes)+'\n')
with ZipFile(dest) as package:
    assert package.testzip() is None
    for line in package.read('SHA256SUMS').decode().splitlines():
        digest, name = line.split('  ', 1)
        assert hashlib.sha256(package.read(name)).hexdigest() == digest
print(len(files), 'files verified', dest)
