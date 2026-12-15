"""Pack a deterministic point cloud of the three directional density derivatives."""
import numpy as np
from pyscf import gto
from pyscf.lib import param
from calculate import out
for i in range(1,5):
    data=np.load(out/f'{i}.npz')
    xyz=data['xyz']
    mol=gto.M(atom=list(zip(data['names'].tolist(),xyz)),basis='sto-3g',charge=int(i==4),verbose=0)
    rng=np.random.default_rng(i)
    p=rng.uniform(xyz.min(0)-2,xyz.max(0)+2,(360000,3))
    def eval_rho(coords):
        basis=mol.eval_gto('GTOval_sph',coords/param.BOHR)
        return np.stack([np.sum((basis@m)*basis,axis=1) for m in data['response']],axis=1)
    rho=np.vstack([eval_rho(block) for block in np.array_split(p,90)])
    mag=np.linalg.norm(rho,axis=1)
    # Importance sample with a compressed magnitude for simultaneous visibility of diffuse and dense regions.
    weights=mag**.65
    sel=rng.choice(len(p),48000,p=weights/weights.sum(),replace=False)
    packed=np.column_stack([p[sel]*3200,rho[sel]/mag[sel,None]*32000])
    assert abs(packed).max()<32767
    np.rint(packed).astype('<i2').tofile(out/f'{i}.bin')
    print(i,mag.max(),np.mean(rho,axis=0))
