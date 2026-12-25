"""Corpo em repouso: malha, esqueleto, pesos e textura do MakeHuman (CC0), com olhos novos. Guarda em corpo/malha.npz."""
from man import *
def build(nivel=2):
    clear(); v,groups=load_obj()
    target(v,'caucasian-male-young',1); target(v,'universal-male-young-maxmuscle-averageweight',1)
    target(v,'proportions/male-young-maxmuscle-averageweight-idealproportions',1); target(v,'height/male-young-maxmuscle-averageweight-maxheight',.25)
    co=conv(v); rig=json.load(open(D+'rigs/rig.game_engine.json')); W=json.load(open(D+'rigs/weights.game_engine.json'))['weights']
    cube={g:sorted({i for f in fs for i in f}) for g,fs in groups.items() if g.startswith('joint-')}
    def pos(p):
        if p['strategy']=='CUBE': return co[cube[p['cube_name']]].mean(0)
        if p['strategy']=='VERTEX': return co[p['vertex_index']]
        return co[p['vertex_indices']].mean(0)
    head={b:pos(r['head']) for b,r in rig.items()}; tail={b:pos(r['tail']) for b,r in rig.items()}; parent={b:r.get('parent') for b,r in rig.items()}
    vt=[];F=[];U=[];g=None
    for l in open(D+'3dobjs/base.obj'):
        if l.startswith('vt '): vt.append([float(x) for x in l.split()[1:3]])
        elif l.startswith('g '): g=l.split()[1]
        elif l.startswith('f ') and g=='body': q=[[int(y)-1 for y in x.split('/')[:2]] for x in l.split()[1:]]; F.append([a for a,b in q]); U+= [b for a,b in q]
    vt=np.array(vt); ids=sorted({i for f in F for i in f}); at={i:k for k,i in enumerate(ids)}
    me=bpy.data.meshes.new('c'); me.from_pydata(co[ids].tolist(),[],[[at[i] for i in f] for f in F]); uv=me.uv_layers.new(name='uv'); uv.data.foreach_set('uv',vt[U].astype(np.float32).ravel())
    o=bpy.data.objects.new('c',me); bpy.context.scene.collection.objects.link(o)
    names=[b for b in W if W[b]]
    for b in names:
        vg=o.vertex_groups.new(name=b)
        for i,x in W[b]:
            if i in at: vg.add([at[i]],x,'REPLACE')
    q=o.modifiers.new('s','SUBSURF'); q.levels=nivel; bpy.context.view_layer.objects.active=o; bpy.ops.object.modifier_apply(modifier='s'); me=o.data
    N=len(me.vertices); C=np.empty(N*3); me.vertices.foreach_get('co',C); C=C.reshape(-1,3); w=np.zeros((N,len(names)),np.float32)
    for i,x in enumerate(me.vertices):
        for g in x.groups: w[i,g.group]=g.weight
    w/=w.sum(1)[:,None]; Fq=np.array([p.vertices[:] for p in me.polygons]); uvl=np.empty(len(me.loops)*2,np.float32); me.uv_layers[0].data.foreach_get('uv',uvl); uvl=uvl.reshape(-1,4,2)
    # olhos: duas esferas no lugar das do MakeHuman; a íris é pintada num canto livre da textura
    eyes=[]
    for s,g in((1,'helper-l-eye'),(-1,'helper-r-eye')):
        e=co[sorted({i for f in groups[g] for i in f})]; lo,hi=e.min(0),e.max(0); c=(lo+hi)/2; r=(hi-lo).max()/2; eyes.append((c,r))
        n0,nr,ns=len(C),16,28; th=np.linspace(0,math.pi,nr+1); ph=np.linspace(0,2*math.pi,ns,endpoint=False); T_,P_=np.meshgrid(th,ph,indexing='ij'); d=np.stack([np.sin(T_)*np.cos(P_),-np.cos(T_),np.sin(T_)*np.sin(P_)],-1)
        V=(c+d*r).reshape(-1,3); X=np.array([[i*ns+j,i*ns+(j+1)%ns,(i+1)*ns+(j+1)%ns,(i+1)*ns+j] for i in range(nr) for j in range(ns)])
        rad=(T_/math.pi*.055); uu=np.stack([.86+.06*s+rad*np.cos(P_),.94+rad*np.sin(P_)],-1).reshape(-1,2); C=np.r_[C,V]; Fq=np.r_[Fq,X[:, [0,3,2,1]]+n0]; uvl=np.r_[uvl,uu[X[:,[0,3,2,1]]]]
        k=np.zeros((len(V),len(names)),np.float32); k[:,names.index('head')]=1; w=np.r_[w,k]
    B=list(rig); return dict(co=C,F=Fq,uv=uvl.astype(np.float32),w=w,names=names,nbody=N,bones=B,head=np.array([head[b] for b in B]),tail=np.array([tail[b] for b in B]),parent=[parent[b] or '' for b in B],eyes=np.array([[*c,r] for c,r in eyes]))
if __name__=='__main__': os.makedirs(AN,exist_ok=True); np.savez(AN+'malha.npz',**build())
