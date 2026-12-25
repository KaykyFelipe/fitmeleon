"""Pinta: junta sulco, fibra, tendão, pele, rosto, cabelo e olho. Sai corpo/pele.npz."""
import numpy as np, sys, time
from scipy.ndimage import distance_transform_edt
from scipy.spatial import cKDTree
S=int(sys.argv[1]) if len(sys.argv)>1 else 4096
A=np.load('corpo/tex0.npz');B=np.load('corpo/tex1.npz');NM=[str(x) for x in np.load('corpo/campos.npz')['NM']]; px,lab,mar,X,Nn=(A[k] for k in('px','lab','mar','X','Nn')); PHI,LEN,f1,f2,f3=(B[k] for k in('PHI','LEN','f1','f2','f3')); none=len(NM)-1
ss=lambda a,b,x: (lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
x,y,z=X[:,0],X[:,1],X[:,2]; ax=np.abs(x)
# tendão nas pontas, com a fibra entrando nele em dentes
# (começo, fim) da parte de carne, em fração do comprimento
CARNE={'reto do abdômen 1':(0,0),'external oblique':(.02,.12),'sternocostal pectoralis major':(-.05,.05),'clavicular pectoralis major':(.03,.05),'rectus femoris':(.10,.17),'long biceps brachii':(.05,.14),'medial gastrocnemius':(.03,.10),'lateral gastrocnemius':(.03,.10),'tibialis anterior':(.03,.42),'extensor digitorum longus':(.05,.45),'fibularis longus':(.04,.38),'soleus':(.05,.25),'long triceps brachii':(.04,.22),'lateral triceps brachii':(.04,.16),'medial triceps brachii':(.05,.16),'brachioradialis':(.04,.34),'extensor carpi radialis longus':(.04,.42),'extensor digitorum':(.05,.36),'extensor carpi ulnaris':(.05,.30),'flexor carpi radialis':(.05,.42),'palmaris longus':(.05,.45),'ulnar flexor carpi ulnaris':(.05,.28),'flexor digitorum superficialis':(.05,.35),'long biceps femoris':(.05,.12),'semitendinosus':(.05,.24),'semimembranosus':(.05,.12),'vastus lateralis':(.05,.08),'vastus medialis':(.04,.08),'gluteus maximus':(.05,.06),'grande dorsal':(.14,.02),'lombar':(.05,.05),'ascending trapezius':(-.05,.10),'transverse trapezius':(-.05,-.05),'descending trapezius':(-.05,.02),'sternocleidomastoid':(.04,.06)}
c0=np.full(none+1,.04);c1=np.full(none+1,.06)
for k,v in CARNE.items(): c0[NM.index(k)],c1[NM.index(k)]=v
c0[none]=9; a0,a1=c0[lab],c1[lab]; ph=B['QUA']+(f1-.5)*.07+(f2-.5)*.06
flat=(a0==0)&(a1==0); carne=np.where(flat,1,ss(a0-.03,a0+.05,ph)*(1-ss(1-a1-.05,1-a1+.05,ph))); carne[lab==none]=0
RA=np.isin(lab,[i for i,s in enumerate(NM) if s.startswith('reto do')]); carne[RA]=1
FAM={'trap':('descending trapezius','transverse trapezius','ascending trapezius'),'peito':('clavicular pectoralis major','sternocostal pectoralis major'),'ombro':('clavicular deltoid','acromial deltoid','spinal deltoid'),'gl':('gluteus maximus','gluteus medius')}
FO={'trap':.0,'peito':.75,'ombro':.8,'gl':.8}; fam=np.zeros(none+1,int); fo=np.ones(9)
for j,(k,v) in enumerate(FAM.items(),1):
    for m_ in v: fam[NM.index(m_)]=j
    fo[j]=FO[k]
lab2=A['lab2']; same=(fam[lab]==fam[lab2])&(fam[lab]>0)&(lab!=lab2); peso=np.where(same,fo[fam[lab]],1.); peso[(lab==none)&(lab2==none)]=0
gro=np.exp(-(mar/.085)**2)*peso; wide=np.exp(-mar/.30)*peso
isn=lab==none; gro=np.where(isn,gro*.55,gro); wide=np.where(isn,wide*.5,wide)
fib=np.clip(.50*f1+.33*f2+.17*f3,0,1); lines=ss(.50,.78,f1)*.6+ss(.52,.8,f2)*.5
mus=.60-.42*lines*(.60+.40*wide)-.06*(fib-.5); ten=.84-.13*ss(.5,.8,f2)
cor=np.where(isn,.62,mus*carne+ten*(1-carne)); alt=np.where(isn,0,(f1*.55+f2*.35)*.0011*(.4+.6*carne)); alt=alt-gro*.0022
cor=cor*(1-.90*gro)*(1-.62*wide**1.3)
import pintura; nu=cor.copy(); cor,alt,pano=pintura.pinta(X,Nn,cor,alt,wide)
def tex(v,fill):
    im=np.full(S*S,np.nan,np.float32); im[px]=v; im=im.reshape(S,S); bad=np.isnan(im); d,(iy,ix)=distance_transform_edt(bad[::1],return_indices=True); q=im[iy,ix]; q[d>12]=fill; return q[::-1]
C_=tex(cor,.5)
pano_t=tex(pano,0)
# olhos no canto livre: esclera, íris e pupila
yy,xx=np.mgrid[0:S,0:S]; u=(xx+.5)/S; v=1-(yy+.5)/S
for s in(1,-1):
    r=np.hypot(u-.86-.06*s,v-.94); k=r<.0575; ang=np.arctan2(v-.94,u-.86-.06*s)
    e=.80-.35*ss(.03,.055,r); ir=.30+.10*np.sin(ang*23)*np.sin(ang*11); ir=np.where(r>.0150,.10,ir); e=np.where(r<.0172,ir,e); e=np.where(r<.0072,.012,e); C_[k]=e[k]
C_=np.clip(C_,0,1)
NU=tex(nu,.5); NU[pano_t<.5]=C_[pano_t<.5]
def viz(v): im=np.zeros(S*S,np.uint8); im[px]=v; im=im.reshape(S,S); m=np.zeros(S*S,bool); m[px]=1; d,(iy,ix)=distance_transform_edt(~m.reshape(S,S),return_indices=True); return im[iy,ix][::-1]
np.savez('corpo/pele.npz',cor=C_.astype(np.float32),nu=NU.astype(np.float32),alt=tex(alt,0).astype(np.float32),lab=viz(lab),pano=np.clip(tex(pano,0),0,1).astype(np.float32),carne=tex(carne,0).astype(np.float32))
