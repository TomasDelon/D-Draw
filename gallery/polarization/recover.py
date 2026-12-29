"""Generate editable, bounded D Draw response samples from the archived field grids."""
import json
import math
import struct
from pathlib import Path

root = Path(__file__).resolve().parent
output = root.parents[1] / 'sdk/examples/verification/recovered'


def compress(file, count):
    data = file.read_bytes()
    nx, ny, nz, density = data[:4]
    cells = {}
    pos = 4
    while pos < len(data):
        start, length = struct.unpack_from('<II', data, pos)
        pos += 8
        for index in range(start, start + length):
            xyz = [index % nx, index // nx % ny, index // (nx * ny)]
            xyz = [(x - (n - 1) / 2) / density for x, n in zip(xyz, (nx, ny, nz))]
            v = [q * abs(q) for q in struct.unpack_from('bbb', data, pos)]
            pos += 3
            # A spatial bin retains the vector sum and the magnitude-weighted center.
            key = tuple(round(x / .64) for x in xyz)
            cell = cells.setdefault(key, [0.] * 7)
            weight = math.hypot(*v)
            for i in range(3):
                cell[i] += xyz[i] * weight
                cell[i + 3] += v[i]
            cell[6] += weight
    top = sorted(cells.values(), key=lambda c: -math.hypot(*c[3:6]))[:count]
    scale = math.hypot(*top[0][3:6])
    return [[round(x * 100 / c[6]) for x in c[:3]] +
            [round(x * 999 / scale) for x in c[3:6]] for c in top]


def column(name, values):
    if len(values) > 40:
        keys = [name + str(j) for j in range(0, len(values), 40)]
        return ''.join(column(key, values[j*40:j*40+40]) for j,key in enumerate(keys)) + name + '=concat(' + ','.join(keys) + ')\n'
    return name + '=list(' + ','.join(map(str, values)) + ')\n'


def build(i, name, label):
    data = json.loads((root / f'data/{i}.json').read_text())
    scale = int(194 / (max(math.hypot(*p) for p in data['xyz']) + .6))
    s = f'''scene(720,550,1)
// Reduced response samples. Field direction follows the screen horizontal.
camera(-.24,1.14,{scale},0,0,0)
E=drag(96,-130,130)
'''
    for key, col in zip('XYZ', zip(*data['xyz'])):
        s += column(key, [round(x, 2) for x in col])
    s += column('R', [round(scale * (.19 if a == 'H' else .35), 1) for a in data['names']])
    s += column('K', [['C', 'H', 'O', 'N', 'Li'].index(a) for a in data['names']])
    for key, col in zip(['U', 'V'], zip(*data['bonds'])):
        s += column(key, col)
    s += '''C=radial(.34,.28,.74,stop(0,#c6deec),stop(1,#223142))
H=radial(.34,.28,.74,stop(0,#ffffff),stop(1,#86939d))
O=radial(.34,.28,.74,stop(0,#ffcdc1),stop(1,#a63c30))
N=radial(.34,.28,.74,stop(0,#9ecbff),stop(1,#254593))
Li=radial(.34,.28,.74,stop(0,#e1b8ff),stop(1,#7540a5))
'''
    network = ''
    for a, b, *_ in data['contacts']:
        network += f'''dash(4,6)
 path(none,#ffc47c,2,1,M(project(item(X,{a}),item(Y,{a}),item(Z,{a}))),L(project(item(X,{b}),item(Y,{b}),item(Z,{b}))))
end()
'''
    network += f'links3(X,Y,Z,R,K,U,V,{max(3,scale//8)},#9eacb4,C,H,O,N,Li)\n'
    for key, col in zip(['dx', 'dy', 'dz', 'vx', 'vy', 'vz'], zip(*compress(root / f'data/{i}.mist', 154))):
        s += column(key, col)
    s += r'''plus=radial(.5,.5,.5,stop(0,#66cbff,.87),stop(.53,#499eff,.36),stop(1,#407cff,0))
minus=radial(.5,.5,.5,stop(0,#ffd583,.87),stop(.53,#ff9e54,.36),stop(1,#ff8e47,0))
scale=SCALE
each(j,size(dx))
 p=project(item(dx,j)/100,item(dy,j)/100,item(dz,j)/100)
 response=project(item(vx,j),item(vy,j),item(vz,j))
 signed=(response.x-360)*E/(scale*999*130)
 alpha=min(.8,1.2*sqrt(abs(signed)))
 circle(p.x,p.y,scale*.93,plus,none,0,alpha*(signed>0))
 circle(p.x,p.y,scale*.93,minus,none,0,alpha*(signed<0))
end()
NETWORKtex("LABEL",360,39,29,#edf3fe)
handle(E,x)
 path(none,#79dbc0,3,1,M(360,505),l(E,0))
 path(none,#79dbc0,3,abs(E)>4,M(360+E-10*E/max(1,abs(E)),499),L(360+E,505),L(360+E-10*E/max(1,abs(E)),511))
 circle(360+E,505,14,#79dbc0,none,0,0)
 tex("\vec E",360+E,478,26,#79dbc0)
end()
observe(field,E/130)
'''.replace('SCALE', str(scale)).replace('LABEL', label).replace('NETWORK', network)
    assert len(s) <= 8192, len(s)
    (output / (name + '.dd')).write_text(s)


if __name__ == '__main__':
    for i, (name, label) in enumerate([
        ('formic-response', r'(\mathrm{HCOOH})_2'),
        ('caffeine-response', r'\mathrm{C}_8\mathrm{H}_{10}\mathrm{N}_4\mathrm{O}_2'),
        ('stilbene-response', r'\mathrm{Me}_2\mathrm{N}{-}\mathrm{Ph}{-}\mathrm{CH}{=}\mathrm{CH}{-}\mathrm{Ph}{-}\mathrm{NO}_2'),
        ('crown-response', r'\mathrm{Li}^+\!\cdot\!\mathrm{C}_8\mathrm{H}_{16}\mathrm{O}_4')
    ], 1):
        build(i, name, label)
