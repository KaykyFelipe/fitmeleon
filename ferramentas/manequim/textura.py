"""Texturas 4096 a partir dos campos: rótulo, carne (0 tendão, 1 músculo), altura e cor."""
import numpy as np, math, time, ctypes, sys
from scipy.spatial import cKDTree
from scipy.ndimage import distance_transform_edt, gaussian_filter
from PIL import Image
T0=time.time(); say=lambda *a: print(*a,round(time.time()-T0,1),'s',flush=True)
S=int(sys.argv[1]) if len(sys.argv)>1 else 4096
M=np.load('corpo/malha.npz',allow_pickle=True); co=M['co'].astype(np.float32);F=M['F'];uvl=M['uv'];nb=int(M['nbody']);w=M['w'];names=list(M['names']); C=np.load('corpo/campos.npz'); NM=[str(x) for x in C['NM']]; G=C['G'];mir=C['mir'];n=C['n'].astype(np.float32); eyes=M['eyes']
body=(F<nb).all(1); T=np.r_[F[:,[0,1,2]],F[:,[0,2,3]]]; U=np.r_[uvl[:,[0,1,2]],uvl[:,[0,2,3]]].astype(np.float32).copy(); isb=np.r_[body,body]
R=ctypes.CDLL('./corpo/rast.so'); idm=np.full(S*S,-1,np.int32); b1=np.zeros(S*S,np.float32); b2=np.zeros(S*S,np.float32); f=lambda a,t: a.ctypes.data_as(ctypes.POINTER(t))
R.rast(len(T),f(U,ctypes.c_float),S,f(idm,ctypes.c_int),f(b1,ctypes.c_float),f(b2,ctypes.c_float)); px=np.flatnonzero((idm>=0)); px=px[isb[idm[px]]]; t=T[idm[px]]; u,v=b1[px],b2[px]; bc=np.stack([1-u-v,u,v],1).clip(0,1).astype(np.float32); say('textura coberta',len(px)/S/S)
def at(a): a=np.asarray(a,np.float32); return a[t[:,0]]*bc[:,0]+a[t[:,1]]*bc[:,1]+a[t[:,2]]*bc[:,2]
X=np.stack([at(co[:nb,k]) for k in range(3)],1); Nn=np.stack([at(n[:,k]) for k in range(3)],1); sgn=np.where(X[:,0]>=0,1,-1).astype(np.int8)
# qual músculo manda em cada ponto, e quanto falta para a borda
best=np.full(len(px),-1.,np.float32); sec=best.copy(); lab2=np.zeros(len(px),np.uint8); lab=np.zeros(len(px),np.uint8); none=len(NM)-1
nn=np.unique(C['hard']); L_=np.where((co[:nb,0]>=0),1.,0.); 
sb=np.zeros(nb,np.float32)
import scipy.sparse as sp
# cada lado é um músculo próprio: na linha do meio há borda
side=np.load('corpo/lado.npy')
for i in nn:
    for q in(0,1):
        g=G[:,i]*(side if q==0 else 1-side); 
        if g.max()<.02: continue
        a=at(g); up=a>best; s2=(a>sec)&~up; lab2=np.where(up,lab,np.where(s2,i,lab2)).astype(np.uint8); sec=np.where(up,best,np.maximum(sec,a)); best=np.where(up,a,best); lab[up]=i
mar=best-sec; say('regiões')
np.savez('corpo/tex0.npz',px=px,lab=lab,lab2=lab2,mar=mar.astype(np.float32),X=X,Nn=Nn); 
# ruído em tiras: comprido ao longo da fibra, estreito atravessado
rng=np.random.default_rng(7); Q=rng.random((512,512),dtype=np.float32)
def noise(a,b):
    ia,ib=np.floor(a).astype(np.int64),np.floor(b).astype(np.int64); fa,fb=(a-ia).astype(np.float32),(b-ib).astype(np.float32); fa=fa*fa*(3-2*fa);fb=fb*fb*(3-2*fb); g=lambda i,j: Q[i%512,j%512]
    return (g(ia,ib)*(1-fa)+g(ia+1,ib)*fa)*(1-fb)+(g(ia,ib+1)*(1-fa)+g(ia+1,ib+1)*fa)*fb
PHI=np.zeros(len(px),np.float32);PSI=PHI.copy();QUA=PHI.copy();LEN=np.ones(len(px),np.float32)*.1
for i in nn:
    if f'i{i}' not in C.files: continue
    ids=C[f'i{i}']; a=np.zeros(nb,np.float32); b=a.copy(); a[ids]=C[f'p{i}']; b[ids]=C[f's{i}']; qq=np.zeros(nb,np.float32); qq[ids]=C[f'q{i}']; ok=np.zeros(nb,np.float32); ok[ids]=1
    # os dois lados: o direito lê do espelho
    for q in(1,-1):
        k=np.flatnonzero((lab==i)&(sgn==q)); 
        if not len(k): continue
        tt=t[k] if q==1 else mir[t[k]]; bb=bc[k]; o=(ok[tt]*bb).sum(1)+1e-6; PHI[k]=(a[tt]*ok[tt]*bb).sum(1)/o; PSI[k]=(b[tt]*ok[tt]*bb).sum(1)/o; QUA[k]=(qq[tt]*ok[tt]*bb).sum(1)/o; ll=np.zeros(nb,np.float32); ll[ids]=C[f'l{i}']; LEN[k]=(ll[tt]*ok[tt]*bb).sum(1)/o
say('fibras')
fi=lambda lam,asp,s: noise(PSI/lam+s*17.3+lab*3.1,PHI*LEN/(lam*asp)+s*7.7)
f1,f2,f3=fi(.0062,9,1),fi(.0030,14,2),fi(.0015,18,3)
np.savez('corpo/tex1.npz',QUA=QUA,PHI=PHI,PSI=PSI,LEN=LEN,f1=f1,f2=f2,f3=f3); say('fim')
