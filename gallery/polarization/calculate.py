"""Generate fixed-geometry linear density responses. Run from repository root."""
import json
from pathlib import Path
import numpy as np
from pyscf import gto, scf
from rdkit import Chem
from rdkit.Chem import AllChem

out = Path('output/gallery/fields')
out.mkdir(parents=True, exist_ok=True)

def geometry(smiles):
    if not smiles:
        # Idealized planar centrosymmetric formic acid dimer, two O-H...O contacts.
        xyz=np.array([[-2.00,0,0],[-1.40,1.05,0],[-1.34,-1.16,0],[-.37,-1.13,0],[-3.09,0,0]])
        bonds=[[0,1,2],[0,2,1],[2,3,1],[0,4,1]]
        return list('COOHH')*2,np.vstack((xyz,-xyz)),bonds+[[i+5,j+5,k] for i,j,k in bonds],[[3,6],[8,1]]
    crown=smiles.startswith('O1')
    mol=Chem.AddHs(Chem.MolFromSmiles(smiles+('.[Li+]' if crown else '')))
    assert AllChem.EmbedMolecule(mol,randomSeed=73)==0
    assert AllChem.MMFFOptimizeMolecule(mol,maxIters=2000)==0
    atoms=[a.GetSymbol() for a in mol.GetAtoms()]
    bonds=[[b.GetBeginAtomIdx(),b.GetEndAtomIdx(),b.GetBondTypeAsDouble()] for b in mol.GetBonds()]
    contacts=[]
    if crown:
        oxy=[i for i,a in enumerate(atoms) if a=='O']
        li=atoms.index('Li')
        conf=mol.GetConformer()
        center=conf.GetPositions()[oxy].mean(0)
        conf.SetAtomPosition(li,center+[0,0,1.5])
        ff=AllChem.MMFFGetMoleculeForceField(mol,AllChem.MMFFGetMoleculeProperties(mol),ignoreInterfragInteractions=False)
        contacts=[[i,li] for i in oxy]
        for i in oxy:
            ff.MMFFAddDistanceConstraint(i,li,False,1.95,2.2,100)
        assert ff.Minimize(maxIts=3000)==0
        dist=np.linalg.norm(conf.GetPositions()-conf.GetPositions()[li],axis=1)
        print('Li-O',dist[oxy],min(np.delete(dist,li)))
        assert min(np.delete(dist,li))>1.65
    xyz=mol.GetConformer().GetPositions()
    xyz-=xyz.mean(0)
    _,_,axes=np.linalg.svd(xyz,full_matrices=False)
    if np.linalg.det(axes)<0: axes[2]*=-1
    xyz=xyz@axes.T
    return atoms,xyz,bonds,contacts

def calculate(index,smiles):
    names,xyz,bonds,contacts=geometry(smiles)
    xyz-= (xyz.max(0)+xyz.min(0))/2
    mol=gto.M(atom=list(zip(names,xyz)),basis='sto-3g',charge=int('Li' in names),verbose=0,max_memory=3000)
    print(index,names,mol.nao,flush=True)
    hf=scf.RHF(mol)
    hf.conv_tol=1e-10
    hf.kernel()
    assert hf.converged
    dm=hf.make_rdm1()
    r=mol.intor('int1e_r')
    core=hf.get_hcore()
    def field(matrix):
        hf.get_hcore=lambda *args:core+matrix
        hf.kernel(dm0=dm)
        assert hf.converged
        return hf.make_rdm1()
    response=[]
    for axis in r:
        response.append((field(.001*axis)-field(-.001*axis))*.5)
    response=np.array(response)
    alpha=-np.einsum('xij,yij->xy',response,r)*1000
    print('polarizability',alpha,flush=True)
    assert np.linalg.eigvalsh(alpha).min()>0 and np.abs(alpha-alpha.T).max()<.05
    assert abs(np.einsum('xij,ij->x',response,hf.get_ovlp())).max()<1e-7
    np.savez(out/f'{index}.npz',xyz=xyz,names=names,response=response)
    (out/f'{index}.json').write_text(json.dumps(dict(names=names,xyz=xyz.round(5).tolist(),bonds=bonds,contacts=contacts,alpha=alpha.tolist())))
if __name__=='__main__':
    for i,smiles in enumerate(['','Cn1c(=O)c2c(ncn2C)n(C)c1=O','CN(C)c1ccc(/C=C/c2ccc([N+](=O)[O-])cc2)cc1','O1CCOCCOCCOCC1'],1):
        calculate(i,smiles)
