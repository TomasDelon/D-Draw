"""Restricted static artwork oracle. Reads SVG on stdin; never runs SVG code."""
import sys
import xml.etree.ElementTree as ET

root = ET.fromstring(sys.stdin.read())
ns = '{http://www.w3.org/2000/svg}'
assert root.tag == ns + 'svg' and root.attrib == {'viewBox': '0 0 300 160'}
assert not (root.text or '').strip()
children = list(root)
assert all(not (n.tail or '').strip() for n in children)
assert len(children) == 7
assert children[0].tag == ns + 'title' and not children[0].attrib
assert (children[0].text or '').strip() and not list(children[0])
# Independent convolution of two Bernoulli distributions.
pmf = [1.0]
for _ in range(2):
    pmf = [0.5 * (pmf[k] if k < len(pmf) else 0) +
           0.5 * (pmf[k-1] if k else 0) for k in range(len(pmf)+1)]
assert sum(pmf) == 1 and sum(k*p for k, p in enumerate(pmf)) == 1
by_id = {n.get('id'): n for n in children[1:]}
assert len(by_id) == 6
for k, p in enumerate(pmf):
    bar = by_id[f'bar-{k}']
    assert bar.tag == ns + 'rect' and not list(bar) and not (bar.text or '').strip()
    expected = {'id': f'bar-{k}', 'x': 30+80*k, 'y': 140-200*p,
                'width': 40, 'height': 200*p, 'fill': '#315b91'}
    assert set(bar.attrib) == set(expected)
    for key, value in expected.items():
        assert (abs(float(bar.get(key))-value) <= 1e-8 if isinstance(value, (int, float))
                else bar.get(key) == value), (key, value)
    label = by_id[f'label-{k}']
    assert label.tag == ns + 'text' and not list(label)
    assert label.attrib == {'id': f'label-{k}', 'x': str(50+80*k), 'y': '155',
                            'fill': '#111111', 'text-anchor': 'middle'}
    assert (label.text or '').strip() == str(p)
print('Bernoulli convolution, rendered heights, labels, normalization and mean verified')
