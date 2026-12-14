"""Run from the root with the path to the saved gallery HTML."""
import sys, re, json, subprocess, hashlib
from pathlib import Path
from xml.etree import ElementTree as ET

source = Path(sys.argv[1]).read_bytes()
folder = Path(__file__).parent
rows, originals = [], {}
for article in source.decode().split('<article ')[1:]:
    head, body = article.split('>', 1)
    body = body.split('</article>')[0]
    attr = dict(re.findall(r'([\w-]+)="([^"]*)"', head))
    name = attr['data-id']
    key = 'studio-lens' if name == 'lens' else name
    originals[key] = body[body.index('<svg'):body.rindex('</svg>')+6] if '<svg' in body else None
    rows.append(dict(key=key, title=re.search('<h3>(.*?)</h3>',body)[1], dim=attr['data-dimension'], material=attr['data-default-material']))
assert len(rows) == len(originals) == 59
script = """
import {draw,list} from './catalog.mjs'
import {writeFileSync,mkdirSync} from 'node:fs'
const catalog=list(), root='output/restoration/'
mkdirSync(root,{recursive:true})
for (const row of JSON.parse(process.argv[1])){
 const entry=catalog.find(c=>c.id===row.key)
 if(!entry)throw Error(row.key)
 const svg=draw(row.key)
 writeFileSync(root+row.key+'.svg',svg)
 console.log(JSON.stringify({...row,source:entry.source,params:Object.keys(entry.props),bytes:Buffer.byteLength(svg)}))
}
"""
data=subprocess.check_output(['node','--input-type=module','-e',script,json.dumps(rows)],text=True)
def normalized(svg):
    tree=ET.fromstring(svg)
    for el in tree.iter():
        el.attrib.pop('bis_skin_checked',None)
    return ET.canonicalize(ET.tostring(tree,encoding='unicode'))
lines=[]
for line in data.splitlines():
    row=json.loads(line)
    k=row['key']
    svg=Path('output/restoration',k+'.svg').read_text()
    assert '<svg' in svg and not re.search(r'\b(NaN|Infinity)\b',svg)
    status='external'
    generated=normalized(svg)
    if originals[k]:
        reference=normalized(originals[k])
        status='match' if reference==generated else 'review'
        if status=='review' and reference.replace(':clippath', ':clipPath')==generated:
            status='HTML case'
    lines.append(f"| {row['title']} | `{k}` | {row['dim']}D | {row['source']} | {row['material']} | {', '.join(row['params']) or '—'} | {status} |")
print(len(lines),sum(l.endswith('match |') for l in lines))
(folder/'inventory.md').write_text('# Attached gallery inventory\n\nSHA-256 `'+hashlib.sha256(source).hexdigest()+'`\n\nRoot catalog defaults with inherited styling. The comparison normalizes XML attribute order, namespaces and browser inspection attributes. External means the HTML links to separate preview files. HTML case means only the HTML spelling of the SVG clipPath tag differs. Review means the markup differs. This check does not evaluate pixels, interaction, animation or portable SDK support.\n\n| Figure | Catalog ID | View | Source | Material | Exposed catalog parameters | SVG |\n|---|---|---|---|---|---|---|\n'+'\n'.join(lines)+'\n')
