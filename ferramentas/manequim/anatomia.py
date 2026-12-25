"""Músculos sobre o corpo: regiões do BodyParts3D, volume, sulcos e direção das fibras. Sai textura (4096) e relevo por ponto."""
import numpy as np, math, time
import scipy.sparse as sp, scipy.sparse.linalg as sl
from scipy.spatial import cKDTree
T0=time.time(); say=lambda *a: print(*a,round(time.time()-T0,1),'s',flush=True)
M=np.load('corpo/malha.npz',allow_pickle=True); co=M['co'];F=M['F'];uvl=M['uv'];w=M['w'];names=list(M['names']);nb=int(M['nbody']); B=list(M['bones']); H=dict(zip(B,M['head'])); TT=dict(zip(B,M['tail']))
Fb=F[(F<nb).all(1)]; c=co[:nb]
Tq=np.r_[Fb[:,[0,1,2]],Fb[:,[0,2,3]]]
fn=np.cross(c[Tq[:,1]]-c[Tq[:,0]],c[Tq[:,2]]-c[Tq[:,0]]); n=np.zeros_like(c); [np.add.at(n,Tq[:,k],fn) for k in range(3)]; n/=np.linalg.norm(n,axis=1)[:,None]+1e-12
E=np.unique(np.sort(np.r_[Fb[:,[0,1]],Fb[:,[1,2]],Fb[:,[2,3]],Fb[:,[3,0]]],1),axis=0); A=sp.coo_matrix((np.ones(2*len(E)),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),(nb,nb)).tocsr(); deg=np.array(A.sum(1)).ravel(); S=sp.diags(1/deg)@A
mir=cKDTree(c).query(c*[-1,1,1])[1]; left=c[:,0]>=0
W=lambda *b: sum((w[:nb,names.index(x+'_'+q)] for x in b for q in 'lr' if x+'_'+q in names),np.zeros(nb))
ax=np.abs(c[:,0]); z=c[:,2]; y=c[:,1]
# ---- regiões
L0=np.load('corpo/rotulos.npz'); q=cKDTree(L0['Cs']).query(np.c_[ax,y,z]); out=L0['out'][q[1]]; NM=[str(x) for x in L0['L']]
short=lambda s: s.replace('left ','').replace(' part of','').replace(' head of','').replace(' muscle','')
NM=[short(s) for s in NM]+['reto do abdômen 1','reto do abdômen 2','reto do abdômen 3','reto do abdômen 4','grande dorsal','lombar','serrátil 1','serrátil 2','serrátil 3','serrátil 4','serrátil 5']; I={s:i for i,s in enumerate(NM)}
MERGE={'extensor carpi radialis brevis':'extensor carpi radialis longus','extensor digiti minimi':'extensor digitorum','humeral flexor carpi ulnaris':'ulnar flexor carpi ulnaris','vastus intermedius':'vastus lateralis','fibularis brevis':'fibularis longus','extensor hallucis longus':'extensor digitorum longus','short biceps brachii':'long biceps brachii','pectineus':'adductor longus','abdominal pectoralis major':'sternocostal pectoralis major','iliocostalis lumborum':'lombar','longissimus thoracis':'lombar','abductor pollicis longus':'extensor pollicis brevis','plantaris':'lateral gastrocnemius'}
for a,b in MERGE.items(): out[out==I[a]]=I[b]
for k in('patella','tibia','calcaneal tendon','fibularis tertius','flexor digitorum longus','popliteus','coracobrachialis'): out[out==I[k]]=-1
hand=W('hand')+sum((W(f'{f}_0{k}') for f in('thumb','index','middle','ring','pinky') for k in(1,2,3)),np.zeros(nb)); foot=W('foot','ball'); head=w[:nb,names.index('head')]
out[(hand>.35)|(foot>.55)|(head>.6)]=-1
def cheio(P,poly):
    p=np.array(poly,float)
    for _ in range(3): r=np.roll(p,-1,0); p=np.stack([p*.8+r*.2,p*.2+r*.8],1).reshape(-1,2)
    ins=np.zeros(len(P),bool)
    for (x0,y0),(x1,y1) in zip(p,np.roll(p,-1,0)):
        k=(y0>P[:,1])!=(y1>P[:,1]); ins^=k&(P[:,0]<(x1-x0)*(P[:,1]-y0)/(y1-y0+1e-12)+x0)
    return ins
PF=np.stack([ax,z],1); arm=W('upperarm','lowerarm','hand')
fr=(n[:,1]<.25)&(arm<.3)&(y<0.02); bk=(y>-.02)&(arm<.45)
# reto do abdômen, com as três interseções; os lados seguem a linha semilunar
ra=[(-.02,.585),(.050,.580),(.076,.548),(.077,.50),(.074,.44),(.075,.38),(.070,.31),(.050,.245),(.020,.200),(-.02,.195)]
R=cheio(PF,ra)&fr&~(np.isin(out,[I['sternocostal pectoralis major']])&(z>.528))
cut=lambda x,z0,s: z0+s*x
b1,b2,b3=z>cut(ax,.490,.22),z>cut(ax,.432,.14),z>cut(ax,.374,.04)
for k,m_ in enumerate((b1,b2&~b1,b3&~b2,~b3)): out[R&m_]=I[f'reto do abdômen {k+1}']
# grande dorsal: fica sobre oblíquo, serrátil e lombar; o trapézio passa por cima dele
th=np.degrees(np.arctan2(ax,y+.02)) # 0 nas costas, 180 na frente
gd=[(16,.50),(30,.560),(44,.592),(66,.612),(86,.640),(104,.655),(112,.60),(106,.545),(95,.485),(82,.425),(66,.360),(52,.318),(40,.318),(33,.365),(24,.43)]
R=cheio(np.stack([th,z*200],1),[(a,b*200) for a,b in gd])&(arm<.5)&~np.isin(out,[I[k] for k in('ascending trapezius','transverse trapezius','teres major','infraspinatus','rhomboid major')if k in I])
out[R]=I['grande dorsal']
# serrátil: cinco dedos que saem de baixo do grande dorsal e entram no oblíquo
out[out==I['serratus anterior']]=I['external oblique']
Q=np.stack([th,z*200],1)
for k in range(5):
    z0=.592-.037*k; t0,t1=96-3.*k,143-6.*k; p=[(t0,z0+.030),(t0+12,z0+.032),(t0+26,z0+.012),(t1,z0-.030),(t0+24,z0-.016),(t0+8,z0+.004),(t0,z0+.008)]
    R=cheio(Q,[(a,b*200) for a,b in p])&(arm<.5)&np.isin(out,[I['external oblique'],-1,I['lombar']]); out[R]=I[f'serrátil {k+1}']
# sobra do oblíquo na axila: ali quem aparece é o grande dorsal
out[(out==I['external oblique'])&(z>.560)&(th<128)]=I['grande dorsal']; out[(out==I['external oblique'])&(z>.600)]=-1
# o peito acaba na dobra da axila. A ponta dele, já no braço, fica por baixo do deltoide e do bíceps: com o braço para cima, ela apareceria esticada
pt=np.isin(out,[I['sternocostal pectoralis major'],I['clavicular pectoralis major']])&(W('upperarm')>.58); vz=np.isin(out,[I['clavicular deltoid'],I['long biceps brachii'],I['long triceps brachii']])&(W('upperarm')>.5)
out[pt]=out[vz][cKDTree(np.c_[ax,y,z][vz]).query(np.c_[ax,y,z][pt])[1]]
lo=cheio(PF,[(-.01,.50),(.022,.50),(.044,.44),(.056,.37),(.056,.31),(.036,.262),(-.01,.235)])&bk&~np.isin(out,[I[k] for k in('ascending trapezius','grande dorsal','gluteus maximus')]); out[(out==I['lombar'])]=-1; out[lo]=I['lombar']
say('rótulos')
# buracos estreitos se fecham com o vizinho; o que sobra é osso, tendão e fáscia
none=len(NM); K=none+1; one=sp.csr_matrix((np.ones(nb),(np.arange(nb),np.where(out<0,none,out))),(nb,K)).toarray().astype(np.float32); S32=S.astype(np.float32)
keep=(hand>.35)|(foot>.4)|(head>.6)
for it in range(4):
    g=S32@one; g[:,none]=0; f=(one[:,none]>0)&(g.max(1)>.2)&~keep; one[f]=np.eye(K,dtype=np.float32)[g[f].argmax(1)]
G=one.copy()
for _ in range(16): G=.4*G+.6*(S32@G)   # borda lisa
hard=G.argmax(1); say('bordas')
# ---- volume: cada ventre sobe conforme a distância até a borda
el=np.sqrt(((c[E[:,0]]-c[E[:,1]])**2).sum(1)); dif=hard[E[:,0]]!=hard[E[:,1]]; mid=(np.sign(c[E[:,0],0]+1e-9)!=np.sign(c[E[:,1],0]+1e-9)); bp=(c[E[:,0]]+c[E[:,1]])/2; bn=(n[E[:,0]]+n[E[:,1]])/2
MID=[I['reto do abdômen %d'%k] for k in(1,2,3,4)]+[I['sternocostal pectoralis major'],I['gluteus maximus'],I['lombar'],I['ascending trapezius'],I['transverse trapezius']]
bd=dif|(mid&np.isin(hard[E[:,0]],MID)); tr=cKDTree(np.c_[bp[bd],bn[bd]*.02]); dist=tr.query(np.c_[c,n*.02])[0]; rel=np.zeros(nb); info=[]
SOFT={'descending trapezius':.5,'transverse trapezius':.45,'ascending trapezius':.45,'external oblique':.45,'sternocleidomastoid':.8,'splenius capitis':.3,'lombar':.9,'tensor fasciae latae':.7,'gluteus medius':.6,'reto do abdômen 4':.6,'clavicular pectoralis major':.9}
for i in range(none):
    k=np.flatnonzero(hard==i)
    if len(k)<12: hard[k]=none; continue
    d=dist[k]; m=np.percentile(d,97); a=min(.30*m,.0150)*SOFT.get(NM[i],1); t=np.clip(d/(m*.85),0,1); rel[k]=a*(1-(1-t)**2.2); info.append((NM[i],len(k),round(m*1000),round(a*1000,1)))
for _ in range(3): rel=.5*rel+.5*(S@rel)
print(info); say('volume')
# ---- fibras: φ corre da origem à inserção, ψ é constante em cada fibra
def grads(V,t):
    a,b,d=V[t[:,0]],V[t[:,1]],V[t[:,2]]; N_=np.cross(b-a,d-a); ar=np.linalg.norm(N_,axis=1)+1e-14; u=N_/ar[:,None]; g=np.stack([np.cross(u,d-b),np.cross(u,a-d),np.cross(u,b-a)],1)/ar[:,None,None]; return g,ar/2,u
up,fo=H['upperarm_l'],H['lowerarm_l']; D0=(fo-up); lat=np.array([.62,0,.78])
PT={'pec':up+D0*.22+np.array([.0,-.035,0]),'del':up+D0*.52+np.array([.03,-.005,.03]),'acr':np.array([.165,.03,.775]),'axi':np.array([.215,-.01,.625]),'tro':np.array([.165,.02,.225])}
FAN={'sternocostal pectoralis major':('pec',None),'clavicular pectoralis major':('pec',None),'clavicular deltoid':('del',None),'acromial deltoid':('del',None),'spinal deltoid':('del',None),'ascending trapezius':('acr',None),'transverse trapezius':('acr',None),'grande dorsal':('axi',None),'gluteus medius':('tro',None),'infraspinatus':('acr',None)}
AX={'gluteus maximus':(.80,-.1,-.62),'external oblique':(-.62,-.2,-.70),'lombar':(.0,0,1),**{f'serrátil {k}':(.25,-.85,-.45) for k in range(1,6)},'descending trapezius':(.75,0,-.65)}
phi=np.zeros(nb);psi=np.zeros(nb)
FI={}
from scipy.sparse.csgraph import connected_components
def solve(i,nm,t):
    ids,inv=np.unique(t,return_inverse=True); t=inv.reshape(-1,3); V=c[ids]; nv=len(ids); g,ar,u=grads(V,t); bor=dist[ids]
    if nm in FAN:
        d=np.linalg.norm(V-PT[FAN[nm][0]],axis=1); Bs=d<max(np.percentile(d,4),d.min()+.004); As=(d>np.percentile(d,45))&(bor<.006)&~Bs
        if nm=='sternocostal pectoralis major': As=(V[:,0]<.012)|((bor<.006)&(d>.5*np.percentile(d,97))&(V[:,2]<.60))
    else:
        a=np.array(AX[nm]) if nm in AX else np.linalg.svd(V-V.mean(0),full_matrices=False)[2][0]; a=a/np.linalg.norm(a)
        if nm not in AX and a[2]>0: a=-a
        s=(V-V.mean(0))@a; As=s<=np.percentile(s,6); Bs=(s>=np.percentile(s,94))&~As
    val=np.where(Bs,1.,0.)
    Gx=sp.csr_matrix((np.concatenate([g[:,k,j]for k in range(3)for j in range(3)]),(np.concatenate([np.arange(len(t))+j*len(t) for k in range(3)for j in range(3)]),np.concatenate([t[:,k]for k in range(3)for j in range(3)]))),(3*len(t),nv)); Ma=sp.diags(np.tile(ar,3)); Lp=(Gx.T@Ma@Gx).tocsc()+sp.eye(nv,format='csc')*1e-12
    fx=As|Bs; un=~fx; p=val.copy().astype(float); p[un]=sl.spsolve(Lp[un][:,un],-(Lp[un][:,fx]@val[fx])); gp=(Gx@p).reshape(3,-1).T; mg=np.linalg.norm(gp,axis=1); md=max(np.median(mg),mg.mean()*.4,1.)
    tgt=np.cross(u,gp)
    if nm in FAN: l=np.linalg.norm(tgt,axis=1)[:,None]+1e-9; tgt=tgt/l*np.minimum(l,2.2*md)
    s=sl.spsolve(Lp+sp.eye(nv,format='csc')*1e-9,Gx.T@(Ma@tgt.T.ravel())); return ids,p,s/md,np.full(nv,1/md),np.argsort(np.argsort(p))/(nv-1)
for i in range(none):
    if not (hard==i).any(): continue
    r=(G[:,i]>.04)&(c[:,0]>-.012 if NM[i] in [NM[j] for j in MID] else c[:,0]>0); t=Tq[r[Tq].all(1)]; nm=NM[i]
    if len(t)<10: continue
    ad=sp.coo_matrix((np.ones(3*len(t)),(t.ravel(),np.roll(t,1,1).ravel())),(nb,nb)); nc,cc=connected_components(ad,directed=False); q=cc[t[:,0]]; res=[]
    for k in np.unique(q):
        tk=t[q==k]
        if len(tk)>=30: res.append(solve(i,nm,tk))
    if res: FI[i]=tuple(np.concatenate([x[j] for x in res]) for j in range(5))
say('fibras')
# cabelo e short têm espessura
from pintura import cabelo,short
kh=cabelo(c[:,0],c[:,1],c[:,2])*(head>.5); rel+=kh*(.0015+.0055*np.clip((z-1.0)/.08,0,1)); 
hem=short(c,H,TT); rel+=.0022*np.clip(hem/.004,0,1)*(arm<.3)
np.savez('corpo/campos.npz',G=G,hard=hard,rel=rel,dist=dist,n=n,NM=np.array(NM+['nenhum']),mir=mir,**{f'i{i}':v[0] for i,v in FI.items()},**{f'p{i}':v[1] for i,v in FI.items()},**{f's{i}':v[2] for i,v in FI.items()},**{f'l{i}':v[3] for i,v in FI.items()},**{f'q{i}':v[4] for i,v in FI.items()}); say('fim')
# a que lado cada ponto pertence, com passagem macia na linha do meio
lado=np.where(np.abs(c[:,0])<1e-5,.5,(c[:,0]>0)*1.)
for _ in range(10): lado=.4*lado+.6*(S@lado)
np.save('corpo/lado.npy',lado.astype(np.float32))
