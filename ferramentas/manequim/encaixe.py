"""Anatomia de verdade no nosso corpo. O corpo do MakeHuman, em repouso, é dobrado até a pose do corpo do BodyParts3D
e acomodado pele com pele. Depois, cada ponto dele descobre que músculo está logo abaixo. Sai corpo/rotulos.npz.
BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International."""
from man import *
import malha, time, scipy.sparse as sp
from scipy.spatial import cKDTree
from mathutils.bvhtree import BVHTree
def fr(a,b):
    a=np.array(a,float); a/=np.linalg.norm(a); b=np.array(b,float); b=b-a*(a@b); b/=np.linalg.norm(b)+1e-12; return np.stack([a,b,np.cross(a,b)],1)
BP='base/bodyparts3d/'; P={}
for t in('isa_element_parts.txt','partof_element_parts.txt'):
    for l in open(BP+t).read().split('\n')[1:]:
        a=l.split('\t')
        if len(a)==3: P.setdefault(a[1],set()).add(a[2])
def load(name):
    V=[];F=[];n=0
    for e in sorted(P[name]):
        f=f'{BP}isa_BP3D_4.0_obj_99/{e}.obj'
        if not os.path.exists(f): print('sem',name,e); continue
        v=[];fa=[]
        for l in open(f):
            if l[:2]=='v ': v.append([float(x) for x in l.split()[1:4]])
            elif l[:2]=='f ': q=[int(x.split('/')[0])-1 for x in l.split()[1:]]; fa+= [[q[0],q[i],q[i+1]] for i in range(1,len(q)-1)]
        V.append(np.array(v)); F.append(np.array(fa)+n); n+=len(v)
    return np.concatenate(V)/1000,np.concatenate(F)
# ---- encaixe
m=malha.build(1); N=len(m['co']); H=dict(zip(m['bones'],m['head']))
co=m['co'].copy(); F=m['F']; olho=np.arange(N)>=m['nbody']
E=np.unique(np.sort(np.r_[F[:,[0,1]],F[:,[1,2]],F[:,[2,3]],F[:,[3,0]]],1),axis=0); A=sp.coo_matrix((np.ones(len(E)*2),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),(N,N)).tocsr(); deg=np.array(A.sum(1)).ravel(); S=sp.diags(1/deg)@A
def normals(c):
    a,b,d,e=(c[F[:,k]] for k in range(4)); fn=np.cross(d-a,e-b); n=np.zeros_like(c)
    for k in range(4): np.add.at(n,F[:,k],fn)
    return n/(np.linalg.norm(n,axis=1)[:,None]+1e-12)
def cl(n): return load(n)[0]
hu,ra,ul,fe,ti=(cl('left '+x) for x in('humerus','radius','ulna','femur','tibia'))
top=hu[hu[:,2]>hu[:,2].max()-.045]; sh=np.array([top[:,0].mean(),top[:,1].mean(),hu[:,2].max()-.024])
lo=hu[hu[:,2]<hu[:,2].min()+.02]; el=lo.mean(0); i,j=lo[:,0].argmin(),lo[:,0].argmax(); el_ax=lo[j]-lo[i]
rb=ra[ra[:,2]<ra[:,2].min()+.012].mean(0); ub=ul[ul[:,2]<ul[:,2].min()+.02].mean(0); wr=(rb+ub)/2; wr_ax=rb-ub
ft=fe[(fe[:,2]>fe[:,2].max()-.045)&(fe[:,0]<fe[:,0].min()+.09)]; hip=ft[ft[:,0]<np.percentile(ft[:,0],60)].mean(0)
kn=(fe[fe[:,2]<fe[:,2].min()+.02].mean(0)+ti[ti[:,2]>ti[:,2].max()-.01].mean(0))/2; an=ti[ti[:,2]<ti[:,2].min()+.012].mean(0)
hand=cl('left hand'); foot=cl('left foot')
print('ombro',sh.round(3),'cotovelo',el.round(3),el_ax.round(3),'punho',wr.round(3),wr_ax.round(3),'quadril',hip.round(3),'joelho',kn.round(3),'tornozelo',an.round(3))
left=co[:,0]>=-.02
def limb(h,t,ax,h2,t2,ax2,axe=None,ax2e=None,r=.85):
    """Segmento h→t vira h2→t2; ax é o eixo da dobra dos dois lados."""
    d=t-h;L=np.linalg.norm(d); d2=t2-h2; L2=np.linalg.norm(d2); p=co-h; s=(p@d)/L/L
    B0=fr(d,ax);B1=fr(d2,ax2); loc=p@B0
    if axe is not None:
        # torção ao longo do antebraço
        def ang(B,a): q=a@B; return math.atan2(q[2],q[1])
        w=ang(B1,ax2e)-ang(B0,axe); w=(w+math.pi)%(2*math.pi)-math.pi; print('torção',math.degrees(w)); a=w*np.clip(s,0,1); c,q=np.cos(a),np.sin(a); loc=np.stack([loc[:,0],loc[:,1]*c-loc[:,2]*q,loc[:,1]*q+loc[:,2]*c],1)
    loc=loc*np.array([L2/L,r,r]); return h2+loc@B1.T
u0=H['lowerarm_l']-H['upperarm_l']; l0=H['hand_l']-H['lowerarm_l']; hinge=np.cross(u0,l0); hinge/=np.linalg.norm(hinge); knu=H['index_01_l']-H['pinky_01_l']
# hinge aponta para dentro ou para fora? o do BodyParts3D vai de dentro para fora
hinge=hinge if hinge[0]>0 else -hinge; print('dobra mh',hinge.round(2),'nós',knu.round(3))
Tu=limb(H['upperarm_l'],H['lowerarm_l'],hinge,sh,el,el_ax,r=.78); Tl=limb(H['lowerarm_l'],H['hand_l'],hinge,el,wr,el_ax,knu,wr_ax,r=.85)
hc=hand.mean(0); Th=limb(H['hand_l'],H['middle_01_l'],knu,wr,wr+(hc-wr)/np.linalg.norm(hc-wr)*.09,wr_ax,r=.9)
xa=np.array([1.,0,0]); Tt=limb(H['thigh_l'],H['calf_l'],xa,hip,kn,xa,r=.85); Tc=limb(H['calf_l'],H['foot_l'],xa,kn,an,xa,r=.85)
Tf=an+(co-H['foot_l'])*.85
zk=np.array([[.10,.68],[.241,hip[2]],[.535,1.115],[.739,sh[2]],[.849,1.40],[.953,1.47],[1.109,1.64]]); zz=np.interp(co[:,2],zk[:,0],zk[:,1]); zz=np.where(co[:,2]<.1,.68+(co[:,2]-.1),zz)
yo=np.interp(co[:,2],[.241,.535,.739,.95],[hip[1]-.004,-.085,sh[1]+.0,-.085]); To=np.stack([co[:,0]*np.interp(co[:,2],[.24,.74,.86],[hip[0]/.118,sh[0]/.222,.95]),co[:,1]*.85+yo,zz],1)
PW=dict(zip(m['names'],m['w'].T.astype(float))); W=lambda *b: sum(PW.get(x+'_l',np.zeros(N)) for x in b); fing=sum(PW[g] for g in PW if g.endswith('_l') and g.split('_')[0] in('thumb','index','middle','ring','pinky'))
wu,wl,wh,wt,wc,wf=W('upperarm'),W('lowerarm'),W('hand')+fing,W('thigh'),W('calf'),W('foot','ball'); wo=1-(wu+wl+wh+wt+wc+wf)
X=sum(w[:,None]*T for w,T in((wu,Tu),(wl,Tl),(wh,Th),(wt,Tt),(wc,Tc),(wf,Tf),(wo,To)))
# pele do BodyParts3D, só a de fora
sv,sf=load('skin'); fn=np.cross(sv[sf[:,1]]-sv[sf[:,0]],sv[sf[:,2]]-sv[sf[:,0]]); sn=np.zeros_like(sv)
for k in range(3): np.add.at(sn,sf[:,k],fn)
sn/=np.linalg.norm(sn,axis=1)[:,None]+1e-12
bv=BVHTree.FromPolygons(sv.tolist(),sf.tolist()); out=np.array([bv.ray_cast(Vector(p+n*.0015),Vector(n),.02)[0] is None for p,n in zip(sv,sn)])&(sv[:,0]>-.03)
print('pele de fora',out.sum(),len(sv)); sp_,sn_=sv[out],sn[out]
# regiões: cada parte só encosta na parte igual
def seg(p,a,b): d=b-a; t=np.clip((p-a)@d/(d@d),0,1); return np.linalg.norm(p-a-t[:,None]*d,axis=1)
D_=np.stack([seg(sp_,sh,el)/.045,seg(sp_,el,wr)/.035,seg(sp_,wr,hc)/.05,np.minimum(seg(sp_,hip+[0.01,0,-.05],kn),seg(sp_,kn,an))/.07,seg(sp_,np.array([0.05,-.09,.80]),np.array([.09,-.09,1.29]))/.10,seg(sp_,np.array([0,-.09,1.35]),np.array([0,-.09,1.6]))/.07],1); rs=D_.argmin(1); rs[(rs==3)&(sp_[:,2]<-.0)]=6
rm=np.argmax(np.stack([wu,wl,wh,wt+wc,wo*(co[:,2]<.86),wo*(co[:,2]>=.86),wf],1),1)
ok={0:(0,1,4),1:(1,0,2),2:(2,),3:(3,4,6),4:(4,0,3,5),5:(5,4),6:(6,3)}
trees={r:(np.flatnonzero(np.isin(rs,ok[r])),) for r in ok}; trees={r:(i[0],cKDTree(np.c_[sp_[i[0]],sn_[i[0]]*.03])) for r,i in trees.items()}
use=left&(rm!=2)&(rm!=6)&~olho; t0=time.time()
for it in range(40):
    n=normals(X); D=np.zeros((N,3)); w=np.zeros(N)
    for r,(ids,tr) in trees.items():
        k=np.flatnonzero(use&(rm==r)); 
        if not len(k): continue
        d,i=tr.query(np.c_[X[k],n[k]*.03]); q=ids[i]; v=sp_[q]-X[k]; good=(np.einsum('ij,ij->i',sn_[q],n[k])>.5)&(np.linalg.norm(v,axis=1)<.05); v=np.einsum('ij,ij->i',v,sn_[q])[:,None]*sn_[q]*.8+v*.2; D[k]=v; w[k]=good
    # espalha o deslocamento pela malha: bem liso no começo, mais solto no fim
    its=int(np.interp(it,[0,40],[160,14])); a=D*w[:,None]; b=w+1e-4
    for _ in range(its): a=.5*a+.5*(S@a); b=.5*b+.5*(S@b)
    X=X+.7*a/b[:,None]
    if it%10==9: print(it,'erro médio mm',round(1000*np.linalg.norm(D[w>0],axis=1).mean(),2),'casados',int(w.sum()),'/',use.sum(),round(time.time()-t0))
# ---- rótulos
def fine(c):
    me=bpy.data.meshes.new('x'); me.from_pydata(c.tolist(),[],F.tolist()); o=bpy.data.objects.new('x',me); bpy.context.scene.collection.objects.link(o); s=o.modifiers.new('s','SUBSURF'); s.levels=1; s.subdivision_type='CATMULL_CLARK'
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()); q=e.to_mesh(); v=np.empty(len(q.vertices)*3); q.vertices.foreach_get('co',v); n=np.empty(len(q.vertices)*3); q.vertices.foreach_get('normal',n); f=np.array([p.vertices[:] for p in q.polygons]) if c is X else None; e.to_mesh_clear(); bpy.data.objects.remove(o); return v.reshape(-1,3),n.reshape(-1,3),f
clear(); Xs,Xn,Fs=fine(X); Cs,Cn,_=fine(co)
L=[l.strip() for l in '''clavicular part of left pectoralis major
sternocostal part of left pectoralis major
abdominal part of left pectoralis major
left external oblique
left serratus anterior
descending part of left trapezius
transverse part of left trapezius
ascending part of left trapezius
clavicular part of left deltoid
acromial part of left deltoid
spinal part of left deltoid
left teres major
left teres minor
left infraspinatus muscle
left rhomboid major
left sternocleidomastoid
left splenius capitis
left iliocostalis lumborum
left longissimus thoracis
long head of left biceps brachii
short head of left biceps brachii
left brachialis
left coracobrachialis
long head of left triceps brachii
lateral head of left triceps brachii
medial head of left triceps brachii
left brachioradialis
left extensor carpi radialis longus
left extensor carpi radialis brevis
left extensor digitorum
left extensor digiti minimi
left extensor carpi ulnaris
left extensor pollicis brevis
left abductor pollicis longus
left anconeus
left flexor carpi radialis
left palmaris longus
humeral head of left flexor carpi ulnaris
ulnar head of left flexor carpi ulnaris
left flexor digitorum superficialis
humeral head of left pronator teres
left rectus femoris
left vastus lateralis
left vastus medialis
left vastus intermedius
left sartorius
left tensor fasciae latae
left popliteus
left gracilis
left adductor longus
left adductor magnus
left pectineus
left gluteus maximus
left gluteus medius
left semitendinosus
left semimembranosus
long head of left biceps femoris
short head of left biceps femoris
medial head of left gastrocnemius
lateral head of left gastrocnemius
left soleus
left tibialis anterior
left extensor digitorum longus
left extensor hallucis longus
left fibularis longus
left fibularis brevis
left fibularis tertius
left flexor digitorum longus
left calcaneal tendon
left patella
left tibia
left plantaris'''.split('\n')]
V=[];Q=[];lab=[];n=0
for i,name in enumerate(L):
    q=name if name in P else None
    if q is None: print('nao tem',name); continue
    v,f=load(q); V.append(v);Q.append(f+n);lab.append(np.full(len(f),i));n+=len(v)
V=np.concatenate(V);Q=np.concatenate(Q);lab=np.concatenate(lab); bv=BVHTree.FromPolygons(V.tolist(),Q.tolist())
left=Cs[:,0]>-.004; out=np.full(len(Xs),-1); dep=np.zeros(len(Xs))
for k in np.flatnonzero(left):
    p=Vector(Xs[k]+Xn[k]*.004); h=bv.ray_cast(p,Vector(-Xn[k]),.05)
    if h[0] is not None: out[k]=lab[h[2]]; dep[k]=h[3]
print('com rótulo',(out>=0).sum(),'/',left.sum()); np.savez('corpo/rotulos.npz',Cs=Cs,out=out,L=np.array(L))
