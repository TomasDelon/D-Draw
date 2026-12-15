"""Pack a regular lattice of the three directional density responses, in Å."""
import numpy as np
from scipy.ndimage import maximum_filter
from pyscf import gto
from pyscf.lib import param
from calculate import out

def pack(i,step,mode):
    data = np.load(out/f'{i}.npz')
    xyz = data['xyz']
    mol = gto.M(atom=list(zip(data['names'].tolist(),xyz)), basis='sto-3g',
                charge=int(i==4), verbose=0)
    half = np.ceil((np.abs(xyz).max(axis=0)+(3.25 if mode == "mist" else 2.25))/step).astype(int)
    axes = [np.arange(-n,n+1)*step for n in half]
    points = np.stack(np.meshgrid(*axes[::-1],indexing='ij')[::-1],axis=-1).reshape(-1,3)
    def density(coords):
        basis = mol.eval_gto('GTOval_sph',coords/param.BOHR)
        return np.stack([np.sum((basis@m)*basis,axis=1) for m in data['response']],axis=1)
    rho = np.vstack([density(block) for block in np.array_split(points,len(points)//4096+1)])
    # Square-root companding preserves weak lobes while retaining core peaks.
    codes = np.rint(np.sign(rho)*np.sqrt(abs(rho)/.004)*127)
    assert abs(codes).max()<=127
    magnitude = np.linalg.norm(rho,axis=1)
    if mode == 'mist':
        keep = magnitude > 1e-6
    else:
        strong = magnitude.reshape(tuple(2*half[::-1]+1)) > 4.8e-5
        keep = maximum_filter(strong,size=3).ravel()
    codes[~keep] = 0
    shape = 2*half+1
    assert max(shape)<256
    assert np.max(np.abs(points[keep])/half/step)<1
    with (out/f'{i}.{mode}').open('wb') as stream:
        np.asarray([*shape,round(1/step)],dtype='u1').tofile(stream)
        # Each contiguous run starts with a little-endian flat index and length.
        changes = np.flatnonzero(np.diff(np.r_[False,keep,False]))
        for start,end in changes.reshape(-1,2):
            stream.write(np.asarray([start,end-start],dtype='<u4').tobytes())
            stream.write(codes[start:end].astype('i1').tobytes())
    print(i,shape,keep.sum(),abs(rho).max())

if __name__ == '__main__':
    for i in range(1,5):
        pack(i,1/7,'mist')
        pack(i,1/12,'grid')
