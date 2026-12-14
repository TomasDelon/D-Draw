"""Bundle the frozen candidate and an independent rollback. No private trials."""
from hashlib import sha256
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import xml.etree.ElementTree as ET
import json

root = Path(__file__).resolve().parents[1]
d = root / 'output/finish'
previous = root / 'output/signals/D-Draw-Linked-Functions.zip'
reference = root / 'output/v2/D-Draw-2.0-rc1.zip'
package = next((d / 'candidate').glob('*.tgz'))
out = d / 'D-Draw-Experimental.zip'
assert sha256(previous.read_bytes()).hexdigest() == 'c2961dd7c6c6d814287ee7cd8bdd4958ab2baa8c05d48d43d6ab67ae1369f25a'
assert sha256(package.read_bytes()).hexdigest() in (d / 'freeze.txt').read_text()
assert (d / 'recovery.log').read_text().endswith('PASS 258 prior SVGs and 12 source versus embedded edits\n')
assert '64/64 figure/view combinations passed' in (d / 'verify.log').read_text()
assert 'PASS offline editor and portable round trips 600' in (d / 'full.log').read_text()
with ZipFile(out,'w',ZIP_DEFLATED,compresslevel=7) as z, ZipFile(previous) as old:
    for name in old.namelist():
        if name.endswith('.tgz') or name in ('README.md','Studio.html') or name.startswith(('evidence/','references/')):
            continue
        z.writestr(name, old.read(name))
    z.write(d / 'Trefoil.html','Trefoil.html')
    z.write(root / 'sdk/output/studio/index.html','Studio.html')
    z.write(package,'candidate/'+package.name)
    z.write(reference,'rollback/'+reference.name)
    z.write(d / 'README.md','README.md')
    z.writestr('Quick-start.md',(root/'docs/EXPERIMENTAL.md').read_text().replace('../sdk/skills/math-diagrams/',''))
    for f in (d/'candidate/package/skills/math-diagrams').rglob('*'):
        if f.is_file():
            z.write(f,f.relative_to(d/'candidate/package/skills/math-diagrams'))
    for f in sorted((d/'publication').iterdir()):
        if f.suffix in ('.dd','.svg'):
            z.write(f,'publication/'+f.name)
    for name in ('freeze.txt','performance.json','performance-repeat.json','qualification.json','verify.log','mcp.log','ledger.log','frames.log','recovery.log'):
        z.write(d/name,'evidence/'+name)
    z.write(d/'ledger.md','evidence/compatibility.md')
    z.write(root/'.scratch/geometry/performance-c.md','evidence/performance-c.md')
    z.write(root/'.scratch/geometry/decision.md','evidence/decision.md')
    for f in sorted((d/'frames').glob('*/*/movie.gif')):
        z.write(f,'decoded/'+f.parent.parent.name+'-'+f.parent.name+'.gif')
    z.writestr('SHA256SUMS',''.join(sha256(z.read(name)).hexdigest()+'  '+name+'\n' for name in sorted(z.namelist())))
with ZipFile(out) as z:
    assert z.testzip() is None
    assert len(set(z.namelist()))==len(z.namelist())
    for name in z.namelist():
        if name.endswith('.svg'):
            doc = ET.fromstring(z.read(name))
            assert bool(doc.findall('.//{*}script')) == ('interactive' in name), name
    for ext,count in [('.dd',51),('.svg',279),('.gif',31)]:
        assert sum(name.endswith(ext) for name in z.namelist()) == count
    for line in z.read('SHA256SUMS').decode().splitlines():
        digest,name=line.split('  ',1)
        assert sha256(z.read(name)).hexdigest()==digest
digest = sha256(out.read_bytes()).hexdigest()
(d/'SHA256SUMS').write_text(digest+'  '+out.name+'\n')
print(out.name,out.stat().st_size,digest)
