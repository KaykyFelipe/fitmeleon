"""Manequim do Fitmeleon: malha, esqueleto e formas do MakeHuman (CC0), com músculos marcados por nós."""
import bpy, json, math, numpy as np, os
from mathutils import Matrix, Vector, Quaternion
D=os.path.dirname(os.path.abspath(__file__))+'/base/'
MUSCLES=['chest','shoulders','triceps','biceps','forearms','traps','back','lowerBack','abs','glutes','quads','hamstrings','adductors','calves']

def load_obj():
    v=[];groups={};g=None;faces=[]
    for l in open(D+'3dobjs/base.obj'):
        if l.startswith('v '): v.append([float(x) for x in l.split()[1:4]])
        elif l.startswith('g '): g=l.split()[1]; groups.setdefault(g,[])
        elif l.startswith('f '): f=[int(x.split('/')[0])-1 for x in l.split()[1:]]; faces.append((g,f)); groups[g].append(f)
    return np.array(v),groups
def target(v,name,w):
    for l in open(D+'targets/macrodetails/'+name+'.target'):
        if l[0]=='#' or not l.strip(): continue
        a=l.split(); v[int(a[0])]+=np.array([float(x) for x in a[1:4]])*w
def conv(v): return np.stack([v[:,0],-v[:,2],v[:,1]],1)*0.1

def smooth(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)

class Man:
    def __init__(self,muscle=1.0):
        v,groups=load_obj()
        target(v,'caucasian-male-young',1); target(v,'universal-male-young-maxmuscle-averageweight',muscle); 
        target(v,'proportions/male-young-maxmuscle-averageweight-idealproportions',1); target(v,'height/male-young-maxmuscle-averageweight-maxheight',.25)
        co=conv(v); self.all=co
        rig=json.load(open(D+'rigs/rig.game_engine.json')); W=json.load(open(D+'rigs/weights.game_engine.json'))['weights']
        cube={g:sorted({i for f in fs for i in f}) for g,fs in groups.items() if g.startswith('joint-')}
        def pos(p):
            if p['strategy']=='CUBE': return co[cube[p['cube_name']]].mean(0)
            if p['strategy']=='VERTEX': return co[p['vertex_index']]
            return co[p['vertex_indices']].mean(0)
        self.head={b:pos(r['head']) for b,r in rig.items()}; self.tail={b:pos(r['tail']) for b,r in rig.items()}
        self.parent={b:r.get('parent') for b,r in rig.items()}
        keep=groups['body']+groups.get('helper-l-eye',[])+groups.get('helper-r-eye',[])
        ids=sorted({i for f in keep for i in f}); at={i:k for k,i in enumerate(ids)}
        self.ids=np.array(ids); self.co=co[ids]
        eye={i for g in('helper-l-eye','helper-r-eye') for f in groups.get(g,[]) for i in f}
        self.eye=np.array([i in eye for i in ids])
        me=bpy.data.meshes.new('corpo'); me.from_pydata(self.co.tolist(),[],[[at[i] for i in f] for f in keep]); me.update()
        me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
        ob=bpy.data.objects.new('corpo',me); bpy.context.scene.collection.objects.link(ob); self.ob=ob
        # esqueleto
        arm=bpy.data.armatures.new('ossos'); ao=bpy.data.objects.new('ossos',arm); bpy.context.scene.collection.objects.link(ao); self.arm=ao
        bpy.context.view_layer.objects.active=ao; bpy.ops.object.mode_set(mode='EDIT')
        for b,r in rig.items():
            e=arm.edit_bones.new(b); e.head=self.head[b]; e.tail=self.tail[b]; e.roll=0
        for b in rig:
            if self.parent[b]: arm.edit_bones[b].parent=arm.edit_bones[self.parent[b]]
        bpy.ops.object.mode_set(mode='OBJECT')
        self.w={}
        for b,l in W.items():
            if not l: continue
            vg=ob.vertex_groups.new(name=b); a=np.zeros(len(co))
            for i,x in l:
                if i in at: vg.add([at[i]],x,'REPLACE')
                a[i]=x
            self.w[b]=a[ids]
        # os olhos seguem a cabeça
        vg=ob.vertex_groups['head']; vg.add([k for k in range(len(ids)) if self.eye[k]],1.0,'REPLACE')
        # malha mais fina, para o relevo e as bordas
        q=ob.modifiers.new('fino','SUBSURF'); q.levels=1; bpy.context.view_layer.objects.active=ob; bpy.ops.object.modifier_apply(modifier='fino')
        self.co=np.array([v.co[:] for v in me.vertices]); N=len(self.co); names={g.index:g.name for g in ob.vertex_groups}
        self.w={g:np.zeros(N) for g in names.values()}
        for i,v in enumerate(me.vertices):
            for g in v.groups: self.w[names[g.group]][i]=g.weight
        # os olhos são ilhas à parte: ficam só com o peso da cabeça e perto do lugar deles
        ec=np.array([self.all[i] for i in eye]); near=np.zeros(N,bool)
        for sg in(-1,1):
            c=ec[ec[:,0]*sg>0]; m0,m1=c.min(0),c.max(0); ctr=(m0+m1)/2; r=(m1-m0).max()/2; near|=(np.linalg.norm(self.co-ctr,axis=1)<r*1.03)&(self.w['head']>.999)
        self.eye=near
        m=ob.modifiers.new('a','ARMATURE'); m.object=ao; m.use_deform_preserve_volume=True
        c=ob.modifiers.new('c','CORRECTIVE_SMOOTH'); c.iterations=8; c.factor=.5; c.use_only_smooth=False; c.smooth_type='LENGTH_WEIGHTED'
        s=ob.modifiers.new('s','SUBSURF'); s.levels=1; s.render_levels=1
        self.rest={b.name:b.matrix_local.copy() for b in arm.bones}
        self.order=[]
        def walk(b): self.order.append(b.name); [walk(c) for c in b.children]
        [walk(b) for b in arm.bones if not b.parent]
        self.paint()
    # ---- músculos: cada um é um contorno desenhado sobre o corpo, com relevo e borda
    def paint(self):
        me=self.ob.data; co=self.co; n=np.array([v.normal[:] for v in me.vertices]); H=self.head; T=self.tail
        ax=np.abs(co[:,0]); z=co[:,2]; W=lambda b: self.w.get(b+'_l',0)+self.w.get(b+'_r',0)
        def limb(b,r0):
            t=np.zeros(len(co)); ph=np.zeros(len(co)); L=1
            for s,q in((1,'l'),(-1,'r')):
                h,e=H[b+'_'+q],T[b+'_'+q]; d=e-h; L=np.linalg.norm(d); d=d/L; k=co[:,0]*s>=0
                p=co[k]-h; t[k]=(p@d)/L
                f=np.array([0,-1.,0]); f-=d*(f@d); f/=np.linalg.norm(f); o=np.cross(d,f); o=o if o[0]*s>0 else -o
                ph[k]=np.degrees(np.arctan2(p@o,p@f))
            return t,ph,L,r0
        U,F,TH,C=limb('upperarm',.056),limb('lowerarm',.043),limb('thigh',.085),limb('calf',.055)
        armw=W('upperarm')+W('lowerarm')+W('hand'); fingers=W('hand')+sum(self.w[g] for g in self.w if g.split('_')[0] in('thumb','index','middle','ring','pinky'))
        legw=W('thigh')+W('calf')+W('foot')
        front=n[:,1]<.12; behind=n[:,1]>-.12
        isarm=(W('upperarm')+W('lowerarm')>.45)&(fingers<.6); cap=(W('upperarm')+W('clavicle')>.12)
        isleg=(W('thigh')+W('calf')>.45); torso=(armw<.62)&(self.w['head']<.5)
        far=-1.0; best=np.full(len(co),far); G={m:np.full(len(co),far) for m in MUSCLES}
        def chaikin(p,k=2):
            p=np.array(p,float)
            for _ in range(k): q=np.roll(p,-1,0); p=np.stack([p*.8+q*.2,p*.2+q*.8],1).reshape(-1,2)
            return p
        def sdf(P,poly):
            a=poly; b=np.roll(poly,-1,0); d=np.full(len(P),9.); ins=np.zeros(len(P),bool)
            for (x0,y0),(x1,y1) in zip(a,b):
                e=np.array([x1-x0,y1-y0]); v=P-[x0,y0]; t=np.clip((v@e)/(e@e+1e-12),0,1); d=np.minimum(d,np.linalg.norm(v-np.outer(t,e),axis=1))
                c=((y0>P[:,1])!=(y1>P[:,1])); xi=(x1-x0)*(P[:,1]-y0)/(y1-y0+1e-12)+x0; ins^=c&(P[:,0]<xi)
            return np.where(ins,d,-d)
        rel=np.zeros(len(co)); line=np.full(len(co),9.)
        def belly(group,P,poly,where,amp=.006,w=.022,smooth_=2):
            d=sdf(P,chaikin(poly,smooth_)); d=np.where(where,d,far)
            k=np.clip(d/w,0,1); np.maximum(rel,amp*(1-(1-k)**2),out=rel); np.minimum(line,np.abs(np.where(d>far,d,9)),out=line)
            if group: np.maximum(G[group],d,out=G[group])
        def onlimb(L_,group,poly,where,amp=.006,w=.018):
            t,ph,L,r=L_
            for sh in(0,360): 
                P=np.stack([np.radians(ph+sh)*r,t*L],1); belly(group,P,[(math.radians(a)*r,b*L) for a,b in poly],where,amp,w)
        A=isarm|cap
        # ombro, três cabeças
        onlimb(U,'shoulders',[(-28,-.10),(4,-.34),(46,-.34),(62,.05),(74,.44),(50,.36),(8,.18)],A,.006,.02)
        onlimb(U,'shoulders',[(48,-.36),(90,-.42),(132,-.34),(126,.10),(92,.52),(76,.46),(62,.04)],A,.007,.02)
        onlimb(U,'shoulders',[(134,-.34),(176,-.24),(196,-.02),(160,.22),(112,.42),(98,.50),(126,.08)],A,.006,.02)
        # braço
        onlimb(U,'biceps',[(-8,.24),(26,.30),(44,.52),(42,.76),(14,.99),(-24,.95),(-50,.72),(-46,.44)],isarm,.009,.022)
        onlimb(U,'biceps',[(50,.52),(66,.50),(76,.72),(64,.98),(46,.98),(48,.78)],isarm,.004,.012)
        onlimb(U,'triceps',[(88,.54),(112,.36),(150,.28),(168,.36),(170,.62),(140,.80),(100,.82),(82,.70)],isarm,.008,.02)
        onlimb(U,'triceps',[(174,.32),(206,.10),(250,.20),(296,.44),(292,.74),(240,.90),(184,.84),(176,.60)],isarm,.008,.02)
        # antebraço
        onlimb(F,'forearms',[(14,-.20),(48,-.24),(74,-.04),(66,.28),(40,.62),(20,.60),(16,.24)],A,.006,.016)
        onlimb(F,'forearms',[(-96,.04),(-40,.02),(6,.10),(8,.40),(2,.72),(-50,.74),(-92,.48)],isarm,.006,.018)
        onlimb(F,'forearms',[(80,-.02),(124,.0),(160,.10),(158,.44),(118,.72),(66,.70),(76,.30)],isarm,.006,.018)
        onlimb(F,'forearms',[(170,.04),(214,.02),(250,.10),(254,.46),(214,.70),(168,.60)],isarm,.005,.016)
        # coxa
        onlimb(TH,'quads',[(-6,.08),(18,.12),(27,.40),(20,.70),(4,.84),(-12,.72),(-18,.42)],isleg,.009,.03)
        onlimb(TH,'quads',[(28,.13),(58,.12),(94,.30),(98,.62),(72,.88),(36,.90),(24,.74),(32,.42)],isleg,.008,.03)
        onlimb(TH,'quads',[(-20,.46),(-14,.74),(-4,.90),(-30,.98),(-62,.92),(-70,.74),(-46,.52)],isleg,.010,.028)
        onlimb(TH,'adductors',[(-30,.05),(-12,.10),(-22,.34),(-46,.50),(-76,.72),(-98,.66),(-108,.30),(-92,.04)],isleg,.006,.03)
        onlimb(TH,'hamstrings',[(112,.30),(146,.24),(177,.28),(176,.62),(160,.86),(128,1.02),(108,.90),(104,.58)],isleg,.009,.028)
        onlimb(TH,'hamstrings',[(182,.28),(214,.24),(246,.34),(254,.66),(246,.92),(222,1.03),(196,.88),(184,.62)],isleg,.009,.028)
        # perna
        onlimb(C,None,[(4,.10),(34,.10),(52,.34),(40,.66),(16,.80),(8,.50)],isleg,.005,.016)
        onlimb(C,None,[(58,.16),(84,.14),(92,.50),(74,.78),(52,.72),(60,.40)],isleg,.004,.016)
        onlimb(C,'calves',[(106,.08),(140,.02),(176,.08),(177,.38),(160,.52),(124,.50),(102,.32)],isleg,.010,.024)
        onlimb(C,'calves',[(182,.08),(218,.0),(262,.10),(270,.36),(236,.58),(196,.56),(183,.38)],isleg,.011,.024)
        onlimb(C,'calves',[(98,.40),(122,.56),(160,.58),(178,.52),(178,.80),(120,.76)],isleg,.004,.016); onlimb(C,'calves',[(182,.52),(200,.62),(240,.62),(272,.42),(262,.70),(184,.80)],isleg,.004,.016)
        # tronco: frente e costas, em metros
        P=np.stack([ax,z],1); fr=front&torso; bk=behind&torso
        S0=G['shoulders'].copy()
        belly('chest',P,[(.007,.70),(.05,.742),(.12,.752),(.176,.736),(.215,.70),(.205,.65),(.178,.585),(.12,.540),(.05,.532),(.007,.552)],fr&(S0<.0),.013,.05)
        for k,(z1,z0,x1) in enumerate([(.515,.470,.064),(.463,.418,.068),(.411,.366,.068),(.359,.215,.062)]):
            belly('abs',P,[(.006,z1),(x1,z1-.004*k),(x1+.004,(z0+z1)/2),(x1 if k<3 else .02,z0),(.006,z0)] if k<3 else [(.006,z1),(x1,z1-.01),(x1,.30),(.032,.225),(.006,.205)],fr,.008,.018,1)
        belly('abs',P,[(.082,.505),(.118,.492),(.150,.450),(.160,.385),(.165,.325),(.120,.300),(.080,.262),(.080,.36)],fr,.005,.03)
        for k in range(3): x0=.150-.012*k; z0=.565-.040*k; belly(None,P,[(x0-.030,z0-.014),(x0+.006,z0+.010),(x0+.040,z0+.022),(x0+.036,z0+.004),(x0+.004,z0-.012)],fr,.005,.010,1)
        belly('traps',P,[(.0,.90),(.050,.87),(.072,.80),(.125,.775),(.185,.757),(.180,.738),(.110,.715),(.064,.640),(.022,.535),(.0,.505)],bk&(S0<0)|(torso&(z>.752)&(S0<0)&(n[:,2]>.35)&(co[:,1]>H['upperarm_l'][1]-.012)),.007,.03)
        belly('back',P,[(.078,.690),(.125,.722),(.180,.725),(.215,.690),(.205,.632),(.140,.622),(.092,.634)],bk&(S0<0),.007,.025)
        belly('back',P,[(.030,.525),(.070,.620),(.110,.612),(.215,.622),(.215,.560),(.180,.470),(.140,.390),(.090,.335),(.050,.330),(.046,.43)],bk&(S0<0),.010,.045)
        belly('lowerBack',P,[(.005,.500),(.026,.510),(.040,.430),(.042,.330),(.030,.265),(.005,.250)],bk,.008,.02)
        gw=behind&(self.w['pelvis']+W('thigh')>.4)
        belly('glutes',P,[(.004,.262),(.050,.300),(.110,.285),(.165,.235),(.185,.170),(.150,.118),(.080,.098),(.024,.108),(.004,.150)],gw,.012,.05)
        belly('glutes',P,[(.070,.312),(.130,.322),(.178,.285),(.186,.225),(.172,.232),(.118,.292)],gw,.004,.02)
        G['hamstrings']=np.minimum(G['hamstrings'],np.where(G['glutes']>-.5,-G['glutes'],9)-.003)
        G['back']=np.minimum(G['back'],np.where(G['traps']>-.5,-G['traps'],9)); G['lowerBack']=np.minimum(G['lowerBack'],np.where(G['traps']>-.5,-G['traps'],9))
        self.G=G; self.t={'th':TH[0],'ph':TH[1]}
        rel[self.eye]=0; co2=co+n*rel[:,None]; me.vertices.foreach_set('co',co2.ravel()); me.update()
        waist=.300+.012*np.cos(ax*18); hem=np.minimum(waist-z,np.where((W('thigh')>.3)|(z<.2),(.36-TH[0])*TH[2],1)); hem=np.where((armw>.3),-1,hem)
        def attr(k,v): a=me.attributes.get(k) or me.attributes.new(k,'FLOAT','POINT'); a.data.foreach_set('value',v.astype(np.float32))
        for m in MUSCLES: attr(m,np.where(self.eye,-1,G[m]))
        attr('shorts',hem); attr('eye',self.eye.astype(float)); attr('line',line)
        attr('lit',np.full(len(co),-1.)); attr('lit2',np.full(len(co),-1.))
    def light(self,primary,secondary):
        me=self.ob.data
        for k,l in(('lit',primary),('lit2',secondary)):
            v=np.full(len(self.co),-1.)
            for m in l: v=np.maximum(v,self.G[m])
            v[self.eye]=-1; me.attributes[k].data.foreach_set('value',v.astype(np.float32))
        me.update()


    # ---- pose
    def frame(self,a,b):
        """Base ortonormal: primeiro eixo a, segundo perto de b."""
        a=np.array(a,float); a/=np.linalg.norm(a); b=np.array(b,float); b=b-a*(a@b); b/=np.linalg.norm(b)+1e-12
        return np.stack([a,b,np.cross(a,b)],1)
    def solve(self,p):
        """p: hip(f,u) lean chest head hands feet... tudo em metros, F para a frente, U para cima, S para fora."""
        H,T=self.head,self.tail; R={}; X={}
        rx=lambda deg:np.array(Matrix.Rotation(math.radians(deg),3,'X'))   # inclina para a frente (frente é -y)
        P=lambda s,f,u,side:np.array([s*side,-f,u])
        hip0=(H['thigh_l']+H['thigh_r'])/2; lean=p.get('lean',0); chest=p.get('chest',lean); look=p.get('look',chest*.5); 
        yaw=np.array(Matrix.Rotation(math.radians(p.get('twist',0)),3,'Z'))
        Rp=rx(lean); hip=np.array([p.get('side',0),-p['hip'][0],p['hip'][1]])
        def put(b,Rot,pos): R[b]=Rot; X[b]=pos
        put('Root',np.eye(3),H['Root']); put('pelvis',Rp,hip+Rp@(H['pelvis']-hip0))
        def child(b,Rot): 
            par=self.parent[b]; put(b,Rot,X[par]+R[par]@(H[b]-H[par]))
        for k,b in enumerate(['spine_01','spine_02','spine_03']): child(b,yaw@rx(lean+(chest-lean)*(k+1)/3) if k==2 else rx(lean+(chest-lean)*(k+1)/3))
        child('neck_01',yaw@rx(chest+(look-chest)*.45)); child('head',yaw@rx(look))
        self.grip={}
        for side,q in((1,'l'),(-1,'r')):
            g=p['hand'] if q=='l' or 'hand2' not in p else p['hand2']
            Rc=R['spine_03']; mids=X['spine_03']+Rc@((H['upperarm_l']+H['upperarm_r'])/2-H['spine_03']); rel=g.get('rel',0)
            loc=(lambda v:Rc@v) if rel else (lambda v:v)
            grip=(mids+Rc@P(*g['at'],side)) if rel else P(*g['at'],side)
            # clavícula acompanha o braço que sobe
            sh=X['spine_03']+Rc@(H['upperarm_'+q]-H['spine_03']); v=Rc.T@(grip-sh); v=v/np.linalg.norm(v)
            lift=p.get('shrug',0)+max(0,v[2]+.15)*24; fwd=np.clip(-v[1],-1,1)*g.get('reach',10)
            Rk=Rc@np.array(Matrix.Rotation(math.radians(-lift*side),3,'Y'))@np.array(Matrix.Rotation(math.radians(-fwd*side),3,'Z'))
            child('clavicle_'+q,Rk); S0=X['clavicle_'+q]+Rk@(H['upperarm_'+q]-H['clavicle_'+q])
            u0=H['lowerarm_'+q]-H['upperarm_'+q]; l0=H['hand_'+q]-H['lowerarm_'+q]; Lu,Ll=np.linalg.norm(u0),np.linalg.norm(l0); hinge0=np.cross(u0,l0)
            pole=loc(np.array([g['pole'][0]*side,-g['pole'][1],g['pole'][2]],float)); axis=loc(np.array([g['axis'][0]*side,-g['axis'][1],g['axis'][2]],float)); dr=loc(np.array([g['dir'][0]*side,-g['dir'][1],g['dir'][2]],float)) if 'dir' in g else None; axis/=np.linalg.norm(axis)
            # base da mão em repouso: dedos, linha dos nós e palma
            mid=(H['middle_01_'+q]+H['ring_01_'+q])/2-H['hand_'+q]; kn=H['index_01_'+q]-H['pinky_01_'+q]; B0=self.frame(mid,kn); palm0=B0[:,2]*side
            Lm=np.linalg.norm(mid); flip=g.get('flip',1)
            hd=pole*0; wrist=grip.copy()
            fd=grip-S0
            for it in range(30):
                d=wrist-S0; D_=np.linalg.norm(d); D_=min(D_,(Lu+Ll)*.997); dn=d/np.linalg.norm(d); a=(D_*D_+Lu*Lu-Ll*Ll)/(2*D_); h=math.sqrt(max(0,Lu*Lu-a*a)); pn=pole-dn*(pole@dn); pn/=np.linalg.norm(pn)+1e-9
                E=S0+dn*a+pn*h; Wr=S0+dn*D_; fa=(Wr-E)/np.linalg.norm(Wr-E)
                # dedos atravessados ao que se segura; g['bend'] dobra o punho
                hn=(fa if dr is None else dr); hn=hn-axis*(hn@axis); hn/=np.linalg.norm(hn)+1e-9
                kn_=axis*flip; pal=np.cross(hn,kn_)*side
                if 'bend' in g: c,s_=math.cos(math.radians(g['bend'])),math.sin(math.radians(g['bend'])); hn,pal=hn*c+pal*s_,pal*c-hn*s_
                wrist=wrist*.45+.55*(grip-hn*Lm*g.get('deep',.92)-pal*g.get('off',.030))
            Bh=self.frame(hn,kn_)
            uu=E-S0; ll=Wr-E; hin=np.cross(uu,ll); 
            if np.linalg.norm(hin)<.012*Lu: hin=np.cross(uu,-pn*1.0) if False else np.cross(pn,uu)*-1
            if hin@np.cross(uu,-pn)<0: hin=-hin
            Ru=self.frame(uu,hin)@self.frame(u0,hinge0).T; put('upperarm_'+q,Ru,S0)
            Rl=self.frame(ll,hin)@self.frame(l0,hinge0).T; Rh=Bh@B0.T
            # metade da torção do punho fica no antebraço
            ax=ll/np.linalg.norm(ll); a0=Rl@np.array(kn/np.linalg.norm(kn)); a1=Rh@np.array(kn/np.linalg.norm(kn)); a0=a0-ax*(a0@ax); a1=a1-ax*(a1@ax); tw=math.atan2(np.cross(a0,a1)@ax,a0@a1)
            self.tw=getattr(self,'tw',{}); self.tw[q]=math.degrees(tw)
            Rl=np.array(Matrix.Rotation(tw*.6,3,Vector(ax)))@Rl
            put('lowerarm_'+q,Rl,E); put('hand_'+q,Rh,E+Rl@l0); self.grip[q]=grip
            curl=g.get('curl',(62,74,42)); kax=(B0[:,1])  # dobra em volta da linha dos nós
            for fg in('index','middle','ring','pinky'):
                acc=0
                for k in(1,2,3): acc+=curl[k-1]; child(f'{fg}_0{k}_{q}',Rh@np.array(Matrix.Rotation(math.radians(acc)*side*self.CURL,3,Vector(kax))))
            th=g.get('thumb',(18,28,30)); acc=0
            for k in(1,2,3): acc+=th[k-1]; child(f'thumb_0{k}_{q}',Rh@np.array(Matrix.Rotation(math.radians(acc)*side*self.CURL,3,Vector(B0[:,0]*.5+kax*.6))))
            # perna
            f=p['foot'] if q=='l' or 'foot2' not in p else p['foot2']; J=X['pelvis']+Rp@(H['thigh_'+q]-H['pelvis'])
            ank=P(*f['at'],side); t0=H['calf_'+q]-H['thigh_'+q]; c0=H['foot_'+q]-H['calf_'+q]; Lt,Lc=np.linalg.norm(t0),np.linalg.norm(c0)
            out=f.get('out',12); kp=f.get('pole',(math.sin(math.radians(out+4)),math.cos(math.radians(out+4)),.0)); kp=np.array([kp[0]*side,-kp[1],kp[2]],float)
            d=ank-J; D_=min(np.linalg.norm(d),(Lt+Lc)*.9985); dn=d/np.linalg.norm(d); a=(D_*D_+Lt*Lt-Lc*Lc)/(2*D_); h=math.sqrt(max(0,Lt*Lt-a*a)); pn=kp-dn*(kp@dn); pn/=np.linalg.norm(pn)+1e-9
            K=J+dn*a+pn*h; An=J+dn*D_; hin=np.cross(pn,dn); lat=np.array([1.,0,0]); lat=lat if hin@lat>0 or True else -lat
            put('thigh_'+q,self.frame(K-J,hin)@self.frame(t0,np.cross(np.array([0,-1.,0]),t0)).T,J); put('calf_'+q,self.frame(An-K,hin)@self.frame(c0,np.cross(np.array([0,-1.,0]),c0)).T,K)
            o=math.radians(out); pi=math.radians(f.get('pitch',0)); fdv=np.array([math.sin(o)*side*math.cos(pi),-math.cos(o)*math.cos(pi),-math.sin(pi)]); updir=np.array(f['up']) if 'up' in f else np.array([0,0,1.])
            if 'free' in f:
                sd=(K-An)/np.linalg.norm(K-An); fr=np.cross(sd,hin/np.linalg.norm(hin)); fr=fr if fr@pn>0 else -fr; a_=math.radians(f['free']); fdv=fr*math.cos(a_)-sd*math.sin(a_); updir=sd*math.cos(a_)+fr*math.sin(a_)
            f0=np.array([math.sin(math.radians(6))*side,-math.cos(math.radians(6)),0]); 
            Rf=self.frame(fdv,updir)@self.frame(f0,[0,0,1]).T
            put('foot_'+q,Rf,An); child('ball_'+q,np.array(Matrix.Rotation(math.radians(f.get('toe',0)),3,Vector(np.cross(fdv,updir))))@Rf)
            self.knee=getattr(self,'knee',{}); self.knee[q]=K; self.elbow=getattr(self,'elbow',{}); self.elbow[q]=E; self.sh=getattr(self,'sh',{}); self.sh[q]=S0; self.ank=getattr(self,'ank',{}); self.ank[q]=An
            err=np.linalg.norm(An-ank); err2=np.linalg.norm(Wr-wrist); self.err=getattr(self,'err',{}); self.err[q]=(round(float(err2),3),round(float(err),3))
        self.X,self.R=X,R
        pose={}
        for b in self.order:
            M=Matrix.Translation(Vector(X[b]))@Matrix(R[b].tolist()).to_4x4()@Matrix.Translation(-Vector(self.head[b]))@self.rest[b]
            pose[b]=M; par=self.parent[b]; pb=self.arm.pose.bones[b]
            pb.matrix_basis=(self.rest[b].inverted()@self.rest[par]@pose[par].inverted()@M) if par else self.rest[b].inverted()@M
        return self
    CURL=-1

def scene(res=400,samples=16):
    sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=samples; sc.cycles.use_denoising=True
    try: sc.cycles.denoiser='OPENIMAGEDENOISE'
    except Exception as e: print(e)
    sc.cycles.max_bounces=3
    sc.render.use_persistent_data=True; sc.render.film_transparent=True; sc.render.resolution_x=sc.render.resolution_y=res; sc.render.resolution_percentage=100
    sc.view_settings.view_transform='Standard'; sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA'
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.85,.9,1,1); w.node_tree.nodes['Background'].inputs[1].default_value=.55
    return sc
def light(name,loc,energy,size,color=(1,1,1),aim=(0,0,1)):
    l=bpy.data.lights.new(name,'AREA'); l.energy=energy; l.size=size; l.color=color; o=bpy.data.objects.new(name,l); bpy.context.scene.collection.objects.link(o)
    o.location=loc; o.rotation_euler=(Vector(aim)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
def camera(loc,aim,ortho=None,lens=85):
    c=bpy.data.cameras.new('cam'); o=bpy.data.objects.new('cam',c); bpy.context.scene.collection.objects.link(o); o.location=loc
    o.rotation_euler=(Vector(aim)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); c.lens=lens
    if ortho: c.type='ORTHO'; c.ortho_scale=ortho
    bpy.context.scene.camera=o; return o
def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)
