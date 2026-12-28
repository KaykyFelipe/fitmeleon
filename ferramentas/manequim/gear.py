"""Aparelhos, em metros. Tudo com formas simples e cantos macios."""
import bpy, math, numpy as np, bmesh
from mathutils import Matrix, Vector
MATS={}
def mats(set_=None):
    if set_ is not None: MATS.clear(); MATS.update(set_)
    return MATS
def P(s,f,u): return Vector((s,-f,u))
class Gear:
    """Objetos criados uma vez e reposicionados a cada quadro."""
    def __init__(self): self.o={}; self.used=set()
    def begin(self): self.used=set()
    def end(self):
        for k,o in self.o.items(): o.hide_render=k not in self.used
    def get(self,key,make):
        self.used.add(key)
        if key not in self.o:
            me=bpy.data.meshes.new(key); bm=bmesh.new(); make(bm); bm.to_mesh(me); bm.free(); me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
            o=bpy.data.objects.new(key,me); bpy.context.scene.collection.objects.link(o); self.o[key]=o
        return self.o[key]
    def _mat(self,o,m):
        if not o.data.materials: o.data.materials.append(MATS[m])
    def viga(self,a,b,l=.05,h=.075,m='aco',ref=None,ponta=True):
        """Tubo retangular de aço, como o das máquinas de academia. `h` é o lado que acompanha a altura (ou a frente, quando está em pé)."""
        a,b=Vector(a),Vector(b); z=(b-a); L=z.length; z=z/max(L,1e-6); r=Vector(ref) if ref else (Vector((0,-1,0)) if abs(z.z)>.72 else Vector((0,0,1))); y=(r-z*r.dot(z)); y=y.normalized() if y.length>1e-4 else Vector((1,0,0)); x=y.cross(z); R=Matrix((x,y,z)).transposed()
        self.box((a+b)/2,(l,h,round(L,4)),R,m,.010)
        if ponta and max(a.z,b.z)<.075 and L>.2: # no chão: ponteiras de borracha
            for p,q in((a,-1),(b,1)): self.box(p+z*q*.006,(l*1.08,h*1.08,.03),R,'rubber',.008)
    def cyl(self,a,b,r,m='metal',r2=None,seg=0,bev=.004):
        if m=='frame' and .0235<=r<=.036 and (Vector(b)-Vector(a)).length>.15: return self.viga(a,b,r*1.75,r*2.35,'frame')
        seg=seg or (72 if r>.07 else 28)
        a,b=Vector(a),Vector(b); L=(b-a).length; k=f'cyl{len(self.used)}_{r:.4f}_{r2}_{m}'
        def mk(bm): 
            bmesh.ops.create_cone(bm,cap_ends=True,segments=seg,radius1=r,radius2=r2 or r,depth=1)
            bmesh.ops.bevel(bm,geom=[e for e in bm.edges if abs(e.verts[0].co.z-e.verts[1].co.z)<1e-6],offset=min(bev,r*.3),segments=2,profile=.5,affect='EDGES') if r>.012 else None
        o=self.get(k,mk); self._mat(o,m)
        o.matrix_world=Matrix.Translation((a+b)/2)@(b-a).to_track_quat('Z','Y').to_matrix().to_4x4()@Matrix.Diagonal((1,1,max(L,1e-4),1)); return o
    def box(self,c,size,rot=None,m='pad',bev=.018):
        k=f'box{len(self.used)}_{tuple(round(x,3) for x in size)}_{m}'
        def mk(bm):
            bmesh.ops.create_cube(bm,size=1); bmesh.ops.scale(bm,vec=size,verts=bm.verts); bmesh.ops.bevel(bm,geom=bm.edges[:],offset=min(bev,min(size)*.45),segments=4,profile=.5,affect='EDGES')
        o=self.get(k,mk); self._mat(o,m); o.matrix_world=Matrix.Translation(Vector(c))@(rot.to_4x4() if rot is not None else Matrix()); return o
    def placa(self,pts,s0,s1,m='aco',d=(0,0),bev=.008):
        """Peça recortada: o contorno em (frente, altura), de um lado `s0` ao outro `s1`. `d` leva a peça pronta para outro lugar."""
        k=f'placa{len(self.used)}_{len(pts)}_{pts[0]}_{s0:.3f}_{m}'
        def mk(bm):
            c=bm.faces.new([bm.verts.new(P(s0,*p)) for p in pts]); r=bmesh.ops.extrude_face_region(bm,geom=[c]); bmesh.ops.translate(bm,vec=(s1-s0,0,0),verts=[v for v in r['geom'] if isinstance(v,bmesh.types.BMVert)])
            bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]); bmesh.ops.bevel(bm,geom=bm.edges[:],offset=bev,segments=3,profile=.5,affect='EDGES')
        novo=k not in self.o; o=self.get(k,mk); self._mat(o,m)
        if novo: # a face grande fica plana de verdade; só a beirada arredonda
            q=o.modifiers.new('n','WEIGHTED_NORMAL'); q.keep_sharp=False; q.weight=100
        o.matrix_world=Matrix.Translation(P(0,*d)); return o
    def ball(self,c,r,m='rubber',scale=(1,1,1),rot=None):
        k=f'ball{len(self.used)}_{r:.4f}_{m}_{scale}'
        o=self.get(k,lambda bm:bmesh.ops.create_uvsphere(bm,u_segments=32,v_segments=18,radius=r)); self._mat(o,m); o.matrix_world=Matrix.Translation(Vector(c))@(rot.to_4x4() if rot is not None else Matrix())@Matrix.Diagonal((*scale,1)); return o
    def tube(self,pts,r,m='metal',closed=False):
        """Tubo por vários pontos; refeito a cada quadro."""
        k=f'tube{len(self.used)}_{r:.4f}_{m}'; self.used.add(k)
        if k not in self.o:
            c=bpy.data.curves.new(k,'CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=4; o=bpy.data.objects.new(k,c); bpy.context.scene.collection.objects.link(o); c.materials.append(MATS[m]); self.o[k]=o
        c=self.o[k].data; c.splines.clear(); s=c.splines.new('NURBS'); s.points.add(len(pts)-1)
        for q,p in zip(s.points,pts): q.co=(*p,1)
        s.order_u=3; s.use_endpoint_u=True; s.use_cyclic_u=closed; s.resolution_u=8; return self.o[k]
    def torno(self,c,axis,perfil,m='rubber',seg=96,raios=0):
        """Peça de torno: perfil em (distância no eixo, raio). `raios` marca reforços na face, como numa anilha."""
        c=Vector(c); a=Vector(axis).normalized(); k=f'torno{len(self.used)}_{m}_{perfil[0]}_{len(perfil)}'
        def mk(bm):
            an=[]
            for x,r in perfil: an.append([bm.verts.new((r*math.cos(2*math.pi*j/seg),r*math.sin(2*math.pi*j/seg),x)) for j in range(seg)])
            for p,q in zip(an,an[1:]):
                for j in range(seg): bm.faces.new((p[j],p[(j+1)%seg],q[(j+1)%seg],q[j]))
            bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:])
        o=self.get(k,mk); self._mat(o,m); o.matrix_world=Matrix.Translation(c)@a.to_track_quat('Z','Y').to_matrix().to_4x4()
        if o.modifiers.get('b') is None: b=o.modifiers.new('b','BEVEL'); b.width=.0022; b.segments=2; b.limit_method='ANGLE'; b.angle_limit=math.radians(28)
        return o
    def anilha(self,c,a,R,L):
        """Anilha de ferro: aba alta, face funda, seis reforços e cubo."""
        c=Vector(c); a=Vector(a).normalized(); f=L*.30
        self.torno(c,a,[(0,R*.10),(0,R*.24),(f*.9,R*.28),(f,R*.34),(f,R*.80),(f*.15,R*.85),(0,R*.975),(L*.12,R),(L*.88,R),(L,R*.975),(L-f*.15,R*.85),(L-f,R*.80),(L-f,R*.34),(L-f*.9,R*.28),(L,R*.24),(L,R*.10)])
        q=a.to_track_quat('Z','Y').to_matrix()
        for k in range(3):
            d=q@Vector((math.cos(math.pi*k/3+.3),math.sin(math.pi*k/3+.3),0)); Z=Matrix((d,a.cross(d),a)).transposed()
            for s in(1,-1): self.box(c+a*L*.5+d*s*R*.55,(R*.56,R*.075,L-f*1.1),Z,'rubber',.003)
        self.cyl(c-a*.001,c+a*(L+.001),R*.13,'metal')
    # ---- peças
    def barbell(self,c,axis=(1,0,0),L=1.95,plate=.19,ez=False):
        c=Vector(c); a=Vector(axis).normalized(); h=L/2
        self.cyl(c-a*h,c+a*h,.0145)
        for s in(1,-1):
            e=c+a*s*(h-.30); self.cyl(e-a*s*.024,e+a*s*.0,.030); self.anilha(e,a*s,plate,.046); self.anilha(e+a*s*.049,a*s,plate*.80,.036); self.cyl(e+a*s*.086,e+a*s*.106,.033,'metal'); self.cyl(e+a*s*.02,e+a*s*.302,.0245)
    def dumbbell(self,c,axis,L=.13,r=.052):
        c=Vector(c); a=Vector(axis).normalized(); self.cyl(c-a*L*.6,c+a*L*.6,.0155)
        for s in(1,-1): self.cyl(c+a*s*L*.5,c+a*s*(L*.5+.045),r,'rubber',seg=8,bev=.01); self.cyl(c+a*s*(L*.5+.045),c+a*s*(L*.5+.075),r*.86,'rubber',seg=8,bev=.01)
    def kettle(self,c,down=(0,0,-1),axis=(1,0,0),r=.085):
        c=Vector(c); d=Vector(down).normalized(); a=Vector(axis).normalized(); b=c+d*(r+.075)
        self.tube([b+a*.055-d*.055,c+a*.072+d*.03,c+a*.055,c,c-a*.055,c-a*.072+d*.03,b-a*.055-d*.055],.0155,'metal'); self.ball(b,r,'rubber',(1,1,.96))
    def bench(self,f,u,L=1.2,angle=0,w=.28,seat=None):
        """Banco com o centro do estofado em (f,u); angle levanta o encosto."""
        R=Matrix.Rotation(math.radians(angle),3,'X'); self.box(P(0,f,u-.04),(w,L,.075),R,'pad',.03)
        d=R@Vector((0,1,0)); a=P(0,f,u-.09)+d*(L*.36); b=P(0,f,u-.09)-d*(L*.36)
        for q in(a,b): self.viga(q,(q.x,q.y,.05),.055,.075); self.viga((-.24,q.y,.035),(.24,q.y,.035),.055,.07,'frame')
        self.viga((a.x,a.y,.10),(b.x,b.y,.10),.05,.06,'frame'); self.viga(a+Vector((0,0,.045)),b+Vector((0,0,.045)),.09,.035,'frame')
        if seat: self.box(P(0,seat[0],seat[1]-.04),(w,seat[2],.075),Matrix.Rotation(math.radians(seat[3] if len(seat)>3 else 0),3,'X'),'pad',.03)
    sobe=0.
    def tower(self,f,s=0,h=2.15,w=.34,lado=False,curso=.26,topo=True):
        """Torre de pesos: duas colunas, guias cromadas, pilha de placas com o pino e a parte de cima, que sobe com o esforço (`sobe`, de 0 a 1).
        `lado` põe as colunas uma atrás da outra, para uma torre vista de frente."""
        e=(lambda x,y,u:P(s+y,f+x,u)) if lado else (lambda x,y,u:P(s+x,f+y,u)); cx=(lambda a,b,c:(b,a,c)) if lado else (lambda a,b,c:(a,b,c))
        for x in(-w/2,w/2): self.box(e(x,0,h/2+.02),cx(.048,.085,h-.02),None,'aco',.010)
        self.box(e(0,0,h),cx(w+.085,.105,.075),None,'aco',.014); self.box(e(0,0,.035),cx(w+.16,.40,.05),None,'frame',.014)
        for x in(-.075,.075): self.cyl(e(x,0,.07),e(x,0,h-.04),.0085,'metal')
        n,alt=14,.040; base=.085; pino=6; d=self.sobe*curso; cima=base+n*(alt+.003)
        for k in range(n):
            u=base+(k+.5)*(alt+.003)+(d if k>=pino else 0); self.box(e(0,0,u),cx(w-.075,.155,alt),None,'rubber',.006)
            for q in(-1,1): self.box(e(0,q*.0785,u),cx(.045,.004,.012),None,'metal',.001)
        self.box(e(0,0,cima+.02+d),cx(w-.09,.13,.034),None,'metal',.008); u=base+(pino+.5)*(alt+.003)+d; self.cyl(e(.0,-.115,u),e(.0,.115,u),.0085,'metal'); [self.ball(e(0,q*.118,u),.017,'pino') for q in(-1,1)]
        self.cable(e(0,0,cima+.03+d),e(0,0,h-.03))
        if topo: # roldanas no alto
            for x in(-.055,.055): c=e(x,0,h+.075); self.pulley(c,(0,1,0) if not lado else (1,0,0),.042)
    def came(self,c,r=.10,x=(1,0,0)):
        """Disco do eixo da máquina, com o cubo de metal."""
        c=Vector(c); a=Vector(x); self.cyl(c-a*.016,c+a*.016,r,'aco',seg=56); self.cyl(c-a*.022,c+a*.022,r*.72,'frame',seg=48); self.cyl(c-a*.034,c+a*.034,r*.24,'metal')
    def rolo(self,s0,s1,f,u,r=.055):
        """Rolo de espuma com as tampas."""
        self.cyl(P(s0,f,u),P(s1,f,u),r,'pad',bev=.02); [self.cyl(P(x,f,u),P(x+d*.012,f,u),r*.62,'metal') for x,d in((s0,-1),(s1,1))]
    def cavalete(self,f,s=.50,u=1.02,volta=-.30):
        """Suportes da barra atrás da cabeça, com gancho."""
        for x in(-s,s):
            self.viga(P(x,f,.03),P(x,f,u+.10),.05,.07); self.viga(P(x,f+volta,.035),P(x,f+.34,.035),.05,.06,'frame'); self.box(P(x,f+.055,u-.035),(.05,.075,.022),None,'metal',.006); self.box(P(x,f+.092,u-.008),(.05,.014,.075),None,'metal',.005)
            for k in range(5): self.cyl(P(x-.028,f,.45+k*.10),P(x+.028,f,.45+k*.10),.010,'rubber')
        self.viga(P(-s,f,.30),P(s,f,.30),.045,.06,'frame')
    def pulley(self,c,axis=(1,0,0),r=.05): c=Vector(c); a=Vector(axis).normalized(); self.cyl(c-a*.014,c+a*.014,r,'metal',bev=.006); self.cyl(c-a*.022,c+a*.022,r*.35,'rubber')
    def cable(self,a,b): self.cyl(a,b,.0052,'wire')
