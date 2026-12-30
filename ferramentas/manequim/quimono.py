"""Quimono de judô: calça, paletó cruzado, abas e faixa. Nasce do próprio corpo em repouso, um pouco maior e sem os músculos, e dobra com os mesmos ossos."""
import bpy,bmesh,math,numpy as np
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
CINTO=.335; PUNHO=.60; BARRA=-.585 # altura da faixa, até onde vai a manga no antebraço e onde acaba a calça
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def pesos(ob):
    W=np.zeros((len(ob.data.vertices),len(ob.vertex_groups)),np.float32)
    for v in ob.data.vertices:
        for g in v.groups: W[v.index,g.group]=g.weight
    return W
def braco(m,co):
    """Quanto do antebraço já passou, do cotovelo (0) ao punho (1); e quem está no braço."""
    u=np.full(len(co),-9.); perto=np.full(len(co),9.)
    for q in 'lr':
        h,e,s=m.head['lowerarm_'+q],m.head['hand_'+q],m.head['upperarm_'+q]; k=(co@(e-h)-h@(e-h))/((e-h)@(e-h)); lado=co[:,0]*h[0]>0; fora=lado&(np.abs(co[:,0])>.24)&(co[:,2]>.25); u=np.where(fora,k,u)
    return u
def coberto(m,co,folga=0.):
    """O que o quimono tapa. `folga` encolhe a conta, para o corpo ainda existir logo depois da beirada."""
    x,y,z=np.abs(co[:,0]),co[:,1],co[:,2]; u=braco(m,co); arm=u>-8
    v=(y<.0)&(x<(z-.45-folga*2)*.24)&(z>.45)&~arm # o decote
    gola=(z>.842-.5*np.maximum(0,x-.085)-folga)&(x<.13)&~arm
    return np.where(arm,u<PUNHO-folga*3,(z<.852-folga)&(z>BARRA+folga)&~v&~gola)
def tecido(m,mats):
    """Paletó e calça: a pele simplificada, alisada e afastada do corpo."""
    ob=m.ob; dg=bpy.context.evaluated_depsgraph_get(); o=bpy.data.objects.new('gi',ob.data.copy()); bpy.context.scene.collection.objects.link(o)
    nb=len(ob.data.vertices)-952; co=np.empty(len(o.data.vertices)*3,np.float32); o.data.vertices.foreach_get('co',co); co=co.reshape(-1,3).astype(float)
    for g in ob.vertex_groups: o.vertex_groups.new(name=g.name) if g.name not in o.vertex_groups else None
    bm=bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table(); fica=coberto(m,co)&(np.arange(len(co))<nb); bmesh.ops.delete(bm,geom=[bm.verts[i] for i in np.where(~fica)[0]],context='VERTS'); bm.to_mesh(o.data); bm.free()
    d=o.modifiers.new('d','DECIMATE'); d.ratio=.10; bpy.context.view_layer.update(); me=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); o.modifiers.remove(d); o.data=me
    bm=bmesh.new(); bm.from_mesh(me); [bm.verts.remove(v) for v in [v for v in bm.verts if not v.link_faces]]
    dentro=lambda:[v for v in bm.verts if not v.is_boundary]
    for _ in range(14): bmesh.ops.smooth_vert(bm,verts=dentro(),factor=.5,use_axis_x=True,use_axis_y=True,use_axis_z=True)
    for v in bm.verts: # barra reta
        if v.is_boundary and v.co.z<-.4: v.co.z=BARRA
    bm.normal_update(); bm.verts.ensure_lookup_table(); p=np.array([v.co for v in bm.verts]); n=np.array([v.normal for v in bm.verts]); u=braco(m,p); arm=u>-8; z=p[:,2]
    f=np.where(arm,.020+.026*ss(-.9,PUNHO,u),np.where(z<.22,.024+.026*ss(.2,-.55,z),.017)) # manga e calça abrem para a ponta
    # pregas largas e rasas: sem elas, o pano parece plástico
    pr=.0075*(np.sin(p[:,2]*46+p[:,0]*23+2*np.sin(p[:,1]*17))+.7*np.sin(p[:,2]*71-p[:,0]*37+p[:,1]*29))*np.where(arm|(z<.15),1.,.55)
    n=n/np.maximum(np.linalg.norm(n,axis=1),1e-9)[:,None]; p=p+n*(f+pr)[:,None]
    for v,c in zip(bm.verts,p): v.co=c
    for _ in range(3): bmesh.ops.smooth_vert(bm,verts=dentro(),factor=.5,use_axis_x=True,use_axis_y=True,use_axis_z=True)
    bm.to_mesh(me); bm.free(); return o
def veste(m,cor,golas,faixa):
    """Monta o quimono no manequim `m` e devolve o objeto. As cores são nomes de materiais prontos."""
    o=tecido(m,None); me=o.data; nome=[g.name for g in o.vertex_groups]; W=pesos(o); co=[list(v.co) for v in me.vertices]; F=[list(p.vertices) for p in me.polygons]; mt=[0]*len(F); W=[*W]
    Wb=pesos(m.ob); cb=np.array([v.co for v in m.ob.data.vertices]); esc=np.arange(0,len(cb)-952,9); kd=KDTree(len(esc)); [kd.insert(cb[i],int(k)) for k,i in enumerate(esc)]; kd.balance()
    perto=lambda c:Wb[esc[kd.find(c)[1]]]
    def raio(bv,z,a,cy=-.03):
        d=V((math.sin(a),-math.cos(a),0)); best=0; c=V((0,cy,z))
        h=bv.ray_cast(c+d*.6,-d); return (c+d*.6-d*h[3]-c).length if h[0] else 0
    def malha(P,fecha,m_,w):
        """Grade de pontos [linha][coluna] vira faces."""
        b=len(co); L,Cn=len(P),len(P[0])
        for i,l in enumerate(P):
            for j,c in enumerate(l): co.append(list(c)); W.append(w(i,j,c))
        for i in range(L-1):
            for j in range(Cn if fecha else Cn-1): k=(j+1)%Cn; F.append([b+i*Cn+j,b+i*Cn+k,b+(i+1)*Cn+k,b+(i+1)*Cn+j]); mt.append(m_)
    bv=BVHTree.FromPolygons([tuple(c) for c in co],F); ix=nome.index
    # abas: do cinto ao meio da coxa, abertas na frente, a esquerda por cima
    zs=[CINTO+.012,.30,.26,.21,.16,.11,.06,.01]; N=49; abas=[]
    for i,z in enumerate(zs):
        l=[]
        for j in range(N):
            a=math.radians(-14+(388)*j/(N-1)); r0=max(raio(bv,z,a+d) for d in(-.12,0,.12)); k=i/(len(zs)-1); r0=max(r0,.0)
            q=min(1,k*2.6); e=1/math.sqrt((math.sin(a)/.268)**2+(math.cos(a)/.185)**2); r=(r0+.006)*(1-q)+max(e,min(r0+.012,e+.03))*q+.012*k*math.sin(a*7)+.012*(j/(N-1))*(.3+.7*k); l.append((r*math.sin(a),-.03-r*math.cos(a),z-.012*k*math.cos(a)))
        abas.append(l)
    def wa(i,j,c):
        k=(.66+.28*max(0,-c[1]-.03)/.16)*(i/(len(zs)-1))**.65; k=min(.94,k); e=float(ss(-.09,.09,c[0])); w=np.zeros(len(nome),np.float32); s=float(1-ss(0,2,i)); w[ix('spine_01')]=s*(1-k); w[ix('pelvis')]=(1-s)*(1-k); w[ix('thigh_l')]=k*e; w[ix('thigh_r')]=k*(1-e); return w
    malha(abas,False,0,wa)
    # a gola assenta no pano e, no decote e no pescoço, na pele
    fb=[tuple(q.vertices) for q in m.ob.data.polygons]; bp=BVHTree.FromPolygons([tuple(c) for c in cb],fb); bg=BVHTree.FromPolygons([tuple(c) for c in co],F)
    # golas: do pescoço ao cinto, cruzando na frente
    def frente(x,z):
        ys=[h[0].y for h in(b.ray_cast(V((x+d,-1,z)),V((0,1,0))) for b in(bp,bg) for d in(-.02,0,.02)) if h[0]]; return min(ys) if ys else -.1
    def volta(a,z):
        c=V((0,-.03,z)); d=V((math.sin(a),math.cos(a),0)); rs=[(h[0]-c).length for h in(b.ray_cast(c+d*.4,-d) for b in(bp,bg)) if h[0]]; r=min(max(rs or [.07])+.012,.125); return c+d*r
    for s,por in((-1,.010),(1,.022)):
        pts=[volta(s*math.radians(a),z) for a,z in((0,.862),(22,.861),(45,.857),(66,.848),(86,.834))]; k=9; x0,z0=abs(pts[-1].x),pts[-1].z; fim=(-s*.055,CINTO-.01)
        for i in range(1,k+1): u=i/k; x=s*x0+(fim[0]-s*x0)*u; z=z0+(fim[1]-z0)*u; pts.append(V((x,frente(x,z)-por,z)))
        for _ in range(2): pts=[pts[0]]+[(pts[i-1]+pts[i]*2+pts[i+1])/4 for i in range(1,len(pts)-1)]+[pts[-1]]
        P=[]
        for i,c in enumerate(pts):
            t=(pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]).normalized(); fo=V((c.x*.9,c.y+.02,0 if c.z<.8 else .06)).normalized() if i<5 else V((c.x*1.2,-1,.1)).normalized(); l=t.cross(fo).normalized(); fo=l.cross(t).normalized(); h=.026; e=.009
            P.append([c+l*h-fo*e,c+l*h+fo*e,c+l*h*.4+fo*e*1.5,c-l*h*.4+fo*e*1.5,c-l*h+fo*e,c-l*h-fo*e])
        malha(P,True,1,lambda i,j,c:perto(c))
    bv=BVHTree.FromPolygons([tuple(c) for c in co],F); n=48; P=[]; R=[raio(bv,CINTO+.004,2*math.pi*j/n) for j in range(n)]; R=[sum(R[(j+d)%n] for d in range(-2,3))/5+.008 for j in range(n)]
    for dz,dr in((-.025,-.014),(-.024,.002),(0,.005),(.024,.002),(.025,-.014)): P.append([((R[j]+dr)*math.sin(2*math.pi*j/n),-.03-(R[j]+dr)*math.cos(2*math.pi*j/n),CINTO+dz) for j in range(n)])
    def wf(i,j,c): w=np.zeros(len(nome),np.float32); w[ix('spine_01')]=.75; w[ix('pelvis')]=.25; return w
    malha(P,True,2,wf); o['no']=[0,-.03-R[0]-.012,CINTO]
    novo=bpy.data.meshes.new('gi'); novo.from_pydata([tuple(map(float,c)) for c in co],[],F); novo.polygons.foreach_set('use_smooth',[True]*len(F)); novo.polygons.foreach_set('material_index',mt); [novo.materials.append(x) for x in(cor,golas,faixa)]; novo.update(); o.data=novo; o.vertex_groups.clear(); W=np.round(np.array(W),2)
    for j,g in enumerate(nome):
        vg=o.vertex_groups.new(name=g); v=W[:,j]
        for x in np.unique(v):
            if x>0: vg.add(np.where(v==x)[0].tolist(),float(x),'REPLACE')
    a=o.modifiers.new('a','ARMATURE'); a.object=m.arm; a.use_deform_preserve_volume=False
    a=o.modifiers.new('v','ARMATURE'); a.object=m.arm; a.use_deform_preserve_volume=True; a.use_multi_modifier=True; a.vertex_group='volume'
    c=o.modifiers.new('c','CORRECTIVE_SMOOTH'); c.iterations=10; c.factor=.5; c.smooth_type='LENGTH_WEIGHTED'
    s=o.modifiers.new('s','SOLIDIFY'); s.thickness=.007; s.offset=-1
    # o corpo por baixo some: a pele nunca fura o pano
    cen=np.array([p.center for p in m.ob.data.polygons]); o['tapa']=1; m.tapa=coberto(m,cen,.022); return o
def tapa(ob,quais,mat):
    """Troca o material do que está debaixo do pano; `quais` vazio devolve a pele."""
    k=ob.data.materials.find(mat.name)
    if k<0: ob.data.materials.append(mat); k=len(ob.data.materials)-1
    i=np.zeros(len(ob.data.polygons),np.int32); ob.data.polygons.foreach_get('material_index',i); i[i==k]=0
    if quais is not None: i[quais]=k
    ob.data.polygons.foreach_set('material_index',i); ob.data.update()
def vazio():
    m=bpy.data.materials.new('vazio'); m.use_nodes=True; N=m.node_tree.nodes; m.node_tree.links.new(N.new('ShaderNodeBsdfTransparent').outputs[0],N['Material Output'].inputs[0]); return m
