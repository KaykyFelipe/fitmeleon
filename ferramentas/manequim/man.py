"""Manequim do Fitmeleon: esqueleto, poses, luz e câmera. O corpo vem de malha.py e anatomia.py."""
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

AN=os.path.dirname(os.path.abspath(__file__))+'/corpo/'
GRUPO={'chest':['clavicular pectoralis major','sternocostal pectoralis major'],'shoulders':['clavicular deltoid','acromial deltoid','spinal deltoid'],
 'triceps':['long triceps brachii','lateral triceps brachii','medial triceps brachii'],'biceps':['long biceps brachii','brachialis'],
 'forearms':['brachioradialis','extensor carpi radialis longus','extensor digitorum','extensor carpi ulnaris','extensor pollicis brevis','anconeus','flexor carpi radialis','palmaris longus','ulnar flexor carpi ulnaris','flexor digitorum superficialis','humeral pronator teres'],
 'traps':['descending trapezius','transverse trapezius','ascending trapezius'],'back':['grande dorsal','teres major','teres minor','infraspinatus','rhomboid major'],'lowerBack':['lombar'],
 'abs':['reto do abdômen 1','reto do abdômen 2','reto do abdômen 3','reto do abdômen 4','external oblique'],'glutes':['gluteus maximus','gluteus medius'],
 'quads':['rectus femoris','vastus lateralis','vastus medialis'],'hamstrings':['semitendinosus','semimembranosus','long biceps femoris','short biceps femoris'],
 'adductors':['gracilis','adductor longus','adductor magnus'],'calves':['medial gastrocnemius','lateral gastrocnemius','soleus']}

SOBE=27 # quantos graus a clavícula acompanha o braço que sobe
VOLTA=(.12,.21); LADO=(-.35,.35) # até onde do ombro, em metros, e de que lado dele valem os ossos do deltoide
AXILA=(.3,.9) # em que trecho da mistura a pele da axila passa do tronco para o braço
class Man:
    """Corpo pronto (malha.py e anatomia.py) preso ao esqueleto."""
    def __init__(self):
        M=np.load(AN+'malha.npz',allow_pickle=True); C=np.load(AN+'campos.npz'); nb=int(M['nbody']); B=[str(x) for x in M['bones']]
        self.head=dict(zip(B,M['head'])); self.tail=dict(zip(B,M['tail'])); self.parent={b:(str(p) or None) for b,p in zip(B,M['parent'])}
        # torção: o ombro e o começo do antebraço giram menos que a outra ponta do osso
        w=M['w'].copy(); names=[str(g) for g in M['names']]; rest0=M['co']; ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
        for q in 'lr':
            for osso,novo,(a,b),dist in(('upperarm','ombro',(.10,.85),False),('lowerarm','pulso',(.10,.92),True)):
                o,n=f'{osso}_{q}',f'{novo}_{q}'; h,e=self.head[o],self.tail[o]; h=self.head[o]; e=self.head['lowerarm_'+q] if osso=='upperarm' else self.head['hand_'+q]; s=ss(a,b,((rest0-h)@(e-h))/((e-h)@(e-h))); j=names.index(o); v=w[:,j].copy()
                w[:,j]=v*(1-s if dist else s); w=np.c_[w,v*(s if dist else 1-s)]; names.append(n); B.append(n); self.head[n],self.tail[n]=h,e; self.parent[n]=self.parent[o]
        # axila: o peito e as costas são presos nas costelas. A passagem para o braço é curta, senão o braço que abre arrasta o canto do peito como uma asa
        for q in 'lr':
            h=self.head['upperarm_'+q]; ia=[names.index(f'{b}_{q}') for b in('upperarm','ombro')]; a=w[:,ia].sum(1); f_=[names.index(f'{b}_{q}') for b in('lowerarm','pulso','hand')]
            e=self.head['lowerarm_'+q]-h; e=e/np.linalg.norm(e); c_=np.array([-e[2],0,e[0]])*np.sign(h[0]); c_=c_*np.sign(c_[2]); k=(1-ss(*LADO,((rest0-h)@c_)/np.maximum(np.linalg.norm(rest0-h,axis=1),1e-6)))*(rest0[:,0]*h[0]>0)*(w[:,f_].sum(1)<.01)*(a>0)*(a<1)
            n_=a*(1-k)+k*ss(*AXILA,a); outros=[j for j in range(w.shape[1]) if j not in ia]; w[:,ia]*=(n_/np.maximum(a,1e-9))[:,None]; w[:,outros]*=((1-n_)/np.maximum(1-a,1e-9))[:,None]
        # deltoide: entre o tronco e o braço, três ossos que giram um quarto, metade e três quartos do caminho. Só com as duas
        # pontas, o braço que sobe puxa a carne para dentro da junta e o ombro murcha. Longe da junta a mistura continua direta
        for q in 'lr':
            h=self.head['upperarm_'+q]; ia=[names.index(f'{b}_{q}') for b in('upperarm','ombro')]; a=w[:,ia].sum(1); f_=[names.index(f'{b}_{q}') for b in('lowerarm','pulso','hand')]; k=(1-ss(*VOLTA,np.linalg.norm(rest0-h,axis=1)))*(rest0[:,0]*h[0]>0)*(w[:,f_].sum(1)<.01)*(a>0)
            # só do lado de cima e de fora: a axila, do outro lado, tem de fechar em dobra, e não inchar
            e=self.head['lowerarm_'+q]-h; e=e/np.linalg.norm(e); c_=np.array([-e[2],0,e[0]])*np.sign(h[0]); c_=c_*np.sign(c_[2]); k=k*ss(*LADO,((rest0-h)@c_)/np.maximum(np.linalg.norm(rest0-h,axis=1),1e-6))
            x=np.clip(a,0,1)*4; tri=lambda n:np.clip(1-np.abs(x-n),0,1); outros=[j for j in range(w.shape[1]) if j not in ia]; corpo=np.maximum(w[:,outros].sum(1),1e-9)
            w[:,outros]*=((1-k)+k*tri(0)/corpo*(corpo>1e-6))[:,None]; w[:,ia]*=((1-k)+k*tri(4)/np.maximum(a,1e-9))[:,None]
            for n in(1,2,3): b=f'giro{n}_{q}'; w=np.c_[w,k*tri(n)]; names.append(b); B.append(b); self.head[b],self.tail[b]=self.head['upperarm_'+q],self.tail['upperarm_'+q]; self.parent[b]=self.parent['upperarm_'+q]
        w=np.round(w,2)
        co=M['co'].copy(); co[:nb]+=C['n']*C['rel'][:,None]; self.co=co; self.NM=[str(x) for x in C['NM']]; self.hard=np.r_[C['hard'],np.full(len(co)-nb,len(self.NM)-1)]
        me=bpy.data.meshes.new('corpo'); me.from_pydata(co.tolist(),[],M['F'].tolist()); me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); uv=me.uv_layers.new(name='uv'); uv.data.foreach_set('uv',M['uv'].ravel()); me.update()
        ob=bpy.data.objects.new('corpo',me); bpy.context.scene.collection.objects.link(ob); self.ob=ob
        arm=bpy.data.armatures.new('ossos'); ao=bpy.data.objects.new('ossos',arm); bpy.context.scene.collection.objects.link(ao); self.arm=ao
        bpy.context.view_layer.objects.active=ao; bpy.ops.object.mode_set(mode='EDIT')
        for b in B:
            e=arm.edit_bones.new(b); e.head=self.head[b]; e.tail=self.tail[b]; e.roll=0
        for b in B:
            if self.parent[b]: arm.edit_bones[b].parent=arm.edit_bones[self.parent[b]]
        bpy.ops.object.mode_set(mode='OBJECT')
        for j,g in enumerate(names):
            vg=ob.vertex_groups.new(name=str(g)); v=w[:,j]; ord_=np.argsort(v,kind='stable'); u,st=np.unique(v[ord_],return_index=True)
            for x,q in zip(u,np.split(ord_,st[1:])):
                if x>0: vg.add(q.tolist(),float(x),'REPLACE')
        # tronco e ombros por mistura linear: com volume preservado, o braço para cima incha o peito e as costas em forma de saco.
        # Cotovelo, quadril e joelho preservam volume: na mistura linear eles murcham quando dobram fundo.
        A=np.minimum(1,sum(w[:,names.index(f'{b}_{q}')] for q in 'lr' for b in('upperarm','ombro','giro1','giro2','giro3','lowerarm','pulso','hand') if f'{b}_{q}' in names)); so=np.zeros(len(co))
        for q in 'lr':
            h,e=self.head['upperarm_'+q],self.head['lowerarm_'+q]; lado_=(rest0[:,0]*h[0]>0); so=np.where(lado_,((rest0-h)@(e-h))/((e-h)@(e-h)),so)
        z=rest0[:,2]; vol=A*ss(.25,.62,so)+(1-A)*(1-ss(self.head['spine_01'][2],self.head['spine_03'][2],z)); longe=ss(.95,1.15,so); vol=np.round(np.maximum(vol,longe),2)
        vg=ob.vertex_groups.new(name='volume'); ord_=np.argsort(vol,kind='stable'); u,st=np.unique(vol[ord_],return_index=True)
        [vg.add(q.tolist(),float(x),'REPLACE') for x,q in zip(u,np.split(ord_,st[1:])) if x>0]
        m=ob.modifiers.new('a','ARMATURE'); m.object=ao; m.use_deform_preserve_volume=False
        m=ob.modifiers.new('v','ARMATURE'); m.object=ao; m.use_deform_preserve_volume=True; m.use_multi_modifier=True; m.vertex_group='volume'
        c=ob.modifiers.new('c','CORRECTIVE_SMOOTH'); c.iterations=22; c.factor=.5; c.use_only_smooth=False; c.smooth_type='LENGTH_WEIGHTED'
        self.rest={b.name:b.matrix_local.copy() for b in arm.bones}; self.order=[]
        def walk(b): self.order.append(b.name); [walk(c) for c in b.children]
        [walk(b) for b in arm.bones if not b.parent]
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
        G0=np.array(Matrix.Rotation(math.radians(p.get('hy',0)),3,'Z')@Matrix.Rotation(math.radians(p.get('hr',0)),3,'Y')) # hy gira o quadril (e tudo acima) para a esquerda; hr tomba para o lado esquerdo
        Rp=G0@rx(lean); hip=np.array([p.get('side',0),-p['hip'][0],p['hip'][1]])
        def put(b,Rot,pos): R[b]=Rot; X[b]=pos
        put('Root',np.eye(3),H['Root']); put('pelvis',Rp,hip+Rp@(H['pelvis']-hip0))
        def child(b,Rot): 
            par=self.parent[b]; put(b,Rot,X[par]+R[par]@(H[b]-H[par]))
        # torce: gira o tronco em volta da própria coluna, também deitado; tomba: dobra a coluna para o lado esquerdo. Cada vértebra leva um terço
        def giro(k): return np.array(Matrix.Rotation(math.radians(p.get('tomba',0))*k,3,'Y')@Matrix.Rotation(math.radians(p.get('torce',0))*k,3,'Z'))
        for k,b in enumerate(['spine_01','spine_02','spine_03']): child(b,G0@(yaw@rx(lean+(chest-lean)*(k+1)/3) if k==2 else rx(lean+(chest-lean)*(k+1)/3))@giro((k+1)/3))
        yf=np.array(Matrix.Rotation(math.radians(p.get('face',p.get('twist',0))),3,'Z')); 
        if 'cab' in p: # a cabeça olha para onde se disser, sem depender do tronco: giro no próprio eixo e em volta da vertical
            Rh_=np.array(Matrix.Rotation(math.radians(p.get('face',0)),3,'Z')@Matrix.Rotation(math.radians(look),3,'X')@Matrix.Rotation(math.radians(p['cab']),3,'Z')); Rt=R['spine_03']; mq=Matrix((Rt).tolist()).to_quaternion().slerp(Matrix(Rh_.tolist()).to_quaternion(),.5); child('neck_01',np.array(mq.to_matrix())); child('head',Rh_)
        else: child('neck_01',G0@yf@rx(chest+(look-chest)*.45)@giro(.9)); child('head',G0@yf@rx(look)@giro(.7))
        self.grip={}
        for side,q in((1,'l'),(-1,'r')):
            g=p['hand'] if q=='l' or 'hand2' not in p else p['hand2']
            Rc=R['spine_03']; mids=X['spine_03']+Rc@((H['upperarm_l']+H['upperarm_r'])/2-H['spine_03']); rel=g.get('rel',0)
            loc=(lambda v:Rc@v) if rel else (lambda v:v); W_=lambda v:loc(np.array([v[0]*side,-v[1],v[2]],float))
            u0=H['lowerarm_'+q]-H['upperarm_'+q]; l0=H['hand_'+q]-H['lowerarm_'+q]; Lu,Ll=np.linalg.norm(u0),np.linalg.norm(l0); hinge0=np.cross(u0,l0)
            sh=X['spine_03']+Rc@(H['upperarm_'+q]-H['spine_03'])
            def ombro(alvo_):
                # a clavícula acompanha o braço que sobe
                # e, com a barra rente ao ombro, olha para o cotovelo: a mão, tão perto, trocaria de lado de um quadro para o outro
                v=Rc.T@(W_(g['ua']) if 'ua' in g else alvo_-sh); v=v/np.linalg.norm(v); lift=p.get('shrug',0)+max(0,v[2]+.15)*SOBE; fwd=np.clip(-v[1],-1,1)*g.get('reach',10)
                Rk=Rc@np.array(Matrix.Rotation(math.radians(-lift*side),3,'Y'))@np.array(Matrix.Rotation(math.radians(-fwd*side),3,'Z'))
                child('clavicle_'+q,Rk); return Rk,X['clavicle_'+q]+Rk@(H['upperarm_'+q]-H['clavicle_'+q])
            axis=W_(g.get('axis',(1,0,0))); dr=W_(g['dir']) if 'dir' in g else None; axis/=np.linalg.norm(axis)
            if 'pron' in g: grip,pole=sh+W_(g['ua']),W_(g['ua'])
            elif 'at' in g: grip=(mids+Rc@P(*g['at'],side)) if rel else P(*g['at'],side); pole=W_(g['pole'])
            else: grip,pole,axis=self.braco(g,side,q,W_,sh,ombro,axis,dr,Lu,Ll)
            Rk,S0=ombro(grip)
            # base da mão em repouso: dedos, linha dos nós e palma
            mid=(H['middle_01_'+q]+H['ring_01_'+q])/2-H['hand_'+q]; kn=H['index_01_'+q]-H['pinky_01_'+q]; B0=self.frame(mid,kn); palm0=B0[:,2]*side
            Lm=np.linalg.norm(mid); flip=g.get('flip',1)
            hd=pole*0; wrist=grip.copy()
            fd=grip-S0
            melhor=(9,None)
            for it in range(0 if 'pron' in g else 240):
                passo=.55 if it<30 else .55*(1-(it-30)/215)**2+.01
                d=wrist-S0; D_=np.linalg.norm(d); D_=min(D_,(Lu+Ll)*.997); dn=d/np.linalg.norm(d); a=(D_*D_+Lu*Lu-Ll*Ll)/(2*D_); h=math.sqrt(max(0,Lu*Lu-a*a)); pn=pole-dn*(pole@dn); pn/=np.linalg.norm(pn)+1e-9
                E=S0+dn*a+pn*h; Wr=S0+dn*D_; fa=(Wr-E)/np.linalg.norm(Wr-E)
                # dedos atravessados ao que se segura; g['bend'] dobra o punho
                hn=(fa if dr is None else dr); hn=hn-axis*(hn@axis); hn/=np.linalg.norm(hn)+1e-9
                kn_=axis*flip; pal=np.cross(hn,kn_)*side
                if 'bend' in g: c,s_=math.cos(math.radians(g['bend'])),math.sin(math.radians(g['bend'])); hn,pal=hn*c+pal*s_,pal*c-hn*s_
                alvo=grip-hn*Lm*g.get('deep',.92)-pal*g.get('off',.030); er=float(np.linalg.norm(Wr-alvo))
                if er<melhor[0]: melhor=(er,(E,Wr,fa,hn,kn_,pal,pn,alvo))
                if er<.0005 and it>=30: break
                wrist=wrist*(1-passo)+passo*alvo
            if 'pron' in g: # braço e antebraço por direção; a mão segue o antebraço, com a palma girada `pron` graus (0: polegar para cima com o braço à frente; 90: palma para baixo)
                n1=lambda v:v/np.linalg.norm(v); a=n1(W_(g['ua'])); fa=n1(W_(g['fa'])); E=S0+a*Lu; Wr=E+fa*Ll; hin=n1(np.cross(a,fa+.12*n1(W_(g.get('para',(0,.5,1)))))); Rl=self.frame(fa,hin)@self.frame(l0,hinge0).T
                kn_=n1(Rl@kn); kn_=n1(kn_-fa*(kn_@fa)); kn_=np.array(Matrix.Rotation(math.radians(-g['pron']*side),3,Vector(fa)))@kn_; hn=fa; pal=np.cross(hn,kn_)*side
                c,s_=math.cos(math.radians(g.get('bend',0))),math.sin(math.radians(g.get('bend',0))); hn,pal=hn*c+pal*s_,pal*c-hn*s_; c,s_=math.cos(math.radians(g.get('desv',0))),math.sin(math.radians(g.get('desv',0))); hn,kn_=hn*c+kn_*s_,kn_*c-hn*s_
                pn=-n1(np.cross(hin,a)); axis=kn_; alvo=Wr; grip=Wr+hn*Lm*g.get('deep',.92)+pal*g.get('off',.03); melhor=(0,(E,Wr,fa,hn,kn_,pal,pn,alvo)); wrist=Wr
            er,(E,Wr,fa,hn,kn_,pal,pn,alvo)=melhor; self.dedos=getattr(self,'dedos',{}); self.dedos[q]=hn; self.palma=getattr(self,'palma',{}); self.palma[q]=pal; self.erro=getattr(self,'erro',{}); self.erro[q]=er; self.eixo=getattr(self,'eixo',{}); self.eixo[q]=(axis[0],axis[1],axis[2])
            Bh=self.frame(hn,kn_)
            uu=E-S0; ll=Wr-E; hin=np.cross(uu,ll); 
            if 'pron' in g: hin=np.cross(uu/Lu,ll/Ll+.12*W_(g.get('para',(0,.5,1)))/np.linalg.norm(g.get('para',(0,.5,1))))
            elif np.linalg.norm(hin)<.012*Lu: hin=np.cross(uu,-pn*1.0) if False else np.cross(pn,uu)*-1
            if 'pron' not in g and hin@np.cross(uu,-pn)<0: hin=-hin
            Ru=self.frame(uu,hin)@self.frame(u0,hinge0).T; put('upperarm_'+q,Ru,S0)
            # ombro: só o balanço do braço, com um quarto do giro dele
            v0=Rk@u0; v0=v0/np.linalg.norm(v0); v1=uu/np.linalg.norm(uu); Rs=np.array(Vector(v0).rotation_difference(Vector(v1)).to_matrix())@Rk; a0=Rs@hinge0; a1=Ru@hinge0; a0=a0-v1*(a0@v1); a1=a1-v1*(a1@v1); g_=math.atan2(np.cross(a0,a1)@v1,a0@a1); self.giro=getattr(self,'giro',{}); self.giro[q]=round(math.degrees(g_))
            put('ombro_'+q,np.array(Matrix.Rotation(g_*.25,3,Vector(v1)))@Rs,S0)
            sw=Vector(v0).rotation_difference(Vector(v1))
            for n in(1,2,3): put(f'giro{n}_{q}',np.array((Quaternion(Vector(v1),g_*.25*n/4)@Quaternion().slerp(sw,n/4)).to_matrix())@Rk,S0)
            Rl=self.frame(ll,hin)@self.frame(l0,hinge0).T; Rh=Bh@B0.T; self.pole=getattr(self,'pole',{}); self.pole[q]=pole
            # metade da torção do punho fica no antebraço
            ax=ll/np.linalg.norm(ll); a0=Rl@np.array(kn/np.linalg.norm(kn)); a1=Rh@np.array(kn/np.linalg.norm(kn)); a0=a0-ax*(a0@ax); a1=a1-ax*(a1@ax); tw=math.atan2(np.cross(a0,a1)@ax,a0@a1)
            self.tw=getattr(self,'tw',{}); self.tw[q]=math.degrees(tw)
            R0=Rl; put('pulso_'+q,np.array(Matrix.Rotation(tw*.92,3,Vector(ax)))@R0,E); Rl=np.array(Matrix.Rotation(tw*.10,3,Vector(ax)))@R0
            put('lowerarm_'+q,Rl,E); put('hand_'+q,Rh,E+Rl@l0); self.grip[q]=grip+(Wr-alvo) # se o braço não alcança, o peso vem até a mão
            curl=g.get('curl',(62,74,42)); kax=(B0[:,1])  # dobra em volta da linha dos nós
            for fg in('index','middle','ring','pinky'):
                acc=0
                for k in(1,2,3): acc+=curl[k-1]; child(f'{fg}_0{k}_{q}',Rh@np.array(Matrix.Rotation(math.radians(acc)*side*self.CURL,3,Vector(kax))))
            if 'thumb' in g:
                acc=0
                for k in(1,2,3): acc+=g['thumb'][k-1]; child(f'thumb_0{k}_{q}',Rh@np.array(Matrix.Rotation(math.radians(acc)*side*self.CURL,3,Vector(B0[:,0]*.5+kax*.6))))
            else:
                # o polegar fecha por cima dos dedos: direções em (dedos, lado do indicador, palma)
                r_=g.get('fist',0)
                for k,(dx,dy,dp) in enumerate(self.POLEGAR if not r_ else self.PUNHO,1):
                    v0=T[f'thumb_0{k}_{q}']-H[f'thumb_0{k}_{q}']; v0=v0/np.linalg.norm(v0); v1=B0[:,0]*dx+B0[:,1]*dy+B0[:,2]*side*dp; v1=v1/np.linalg.norm(v1)
                    child(f'thumb_0{k}_{q}',Rh@np.array(Vector(v0).rotation_difference(Vector(v1)).to_matrix()))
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
            put('foot_'+q,Rf,An); child('ball_'+q,np.array(Matrix.Rotation(-math.radians(f.get('toe',0)),3,Vector(np.cross(fdv,updir))))@Rf)
            self.knee=getattr(self,'knee',{}); self.knee[q]=K; self.elbow=getattr(self,'elbow',{}); self.elbow[q]=E; self.sh=getattr(self,'sh',{}); self.sh[q]=S0; self.ank=getattr(self,'ank',{}); self.ank[q]=An
            err=np.linalg.norm(An-ank); err2=np.linalg.norm(Wr-wrist); self.err=getattr(self,'err',{}); self.err[q]=(round(float(err2),3),round(float(err),3))
        if 'roll' in p: # o corpo inteiro tomba para o lado esquerdo em volta de um ponto (s,u): de lado no chão
            a,s0,u0=p['roll']; G=np.array(Matrix.Rotation(math.radians(a),3,'Y')); c=np.array([s0,0.,u0])
            for b in X: X[b]=c+G@(X[b]-c); R[b]=G@R[b]
            for d in(self.grip,self.elbow,self.sh,self.knee,self.ank):
                for q in 'lr': d[q]=c+G@(np.array(d[q],float)-c)
            for q in 'lr': self.eixo[q]=tuple(G@np.array(self.eixo[q],float)); self.pole[q]=G@self.pole[q]
        self.X,self.R=X,R
        pose={}
        for b in self.order:
            M=Matrix.Translation(Vector(X[b]))@Matrix(R[b].tolist()).to_4x4()@Matrix.Translation(-Vector(self.head[b]))@self.rest[b]
            pose[b]=M; par=self.parent[b]; pb=self.arm.pose.bones[b]
            pb.matrix_basis=(self.rest[b].inverted()@self.rest[par]@pose[par].inverted()@M) if par else self.rest[b].inverted()@M
        return self
    def braco(self,g,side,q,W_,sh,ombro,axis,dr,Lu,Ll):
        """A técnica em ângulos. Braço por alt/frt (0 ao lado do corpo, 90 na linha do ombro; frt 0 para o lado, 90 à frente, negativo atrás)
        ou por flx/abd (0 pendurado, 90 à frente, negativo atrás; abd abre para o lado). Antebraço por cot (180 é esticado), dobrando na direção
        `para`, ou por fa, a direção dele. Com ua, a direção do braço é dada direto. Com pend=(s,f), a mão fica nesse lugar e o braço, esticado para baixo, ou para cima com cima=1."""
        H=self.head; S=lambda d:math.sin(math.radians(d)); C=lambda d:math.cos(math.radians(d)); n1=lambda v:v/np.linalg.norm(v)
        mid=(H['middle_01_'+q]+H['ring_01_'+q])/2-H['hand_'+q]; Lm=np.linalg.norm(mid); flip=g.get('flip',1)
        def mao(fa,ax):
            if g.get('neutro'): ax=n1(np.cross(fa,W_((side,0,0))))
            hn=fa if dr is None else dr; hn=n1(hn-ax*(hn@ax)); pal=np.cross(hn,ax*flip)*side
            if 'bend' in g: c,s_=C(g['bend']),S(g['bend']); hn,pal=hn*c+pal*s_,pal*c-hn*s_
            return hn*Lm*g.get('deep',.92)+pal*g.get('off',.030),ax
        if 'pend' in g:
            sg=1 if g.get('cima') else -1; ca=math.radians(g.get('cot',172)); D=math.sqrt(Lu*Lu+Ll*Ll-2*Lu*Ll*math.cos(ca)); grip=sh+np.array([0,0,sg*.64]); fa=np.array([0,-.05,float(sg)]); p_=W_(g.get('pole',(.3,-1,0)))
            for _ in range(40):
                _,S0=ombro(grip); y=(S0[1]-g['pend'][1]) if g.get('sob') else -g['pend'][1]; o,ax=mao(fa,axis); dx,dy=side*g['pend'][0]-o[0]-S0[0],y-o[1]-S0[1]
                Wr=S0+np.array([dx,dy,sg*math.sqrt(max(1e-4,D*D-dx*dx-dy*dy))]); dn=n1(Wr-S0); a=(D*D+Lu*Lu-Ll*Ll)/(2*D); h=math.sqrt(max(0,Lu*Lu-a*a)); fa=n1(Wr-(S0+dn*a+n1(p_-dn*(p_@dn))*h)); grip=Wr+o
            return grip,p_,ax
        if 'ua' in g: a=n1(W_(g['ua']))
        elif 'flx' in g: x,b=g['flx'],g.get('abd',0); a=W_((S(b),C(b)*S(x),-C(b)*C(x)))
        else: a=W_((S(g['alt'])*C(g['frt']),S(g['alt'])*S(g['frt']),-C(g['alt'])))
        grip=sh+a*.6
        for _ in range(12):
            _,S0=ombro(grip); E=S0+a*Lu
            if 'fa' in g: fa=n1(W_(g['fa']))
            else: pa=W_(g['para']); pa=n1(pa-a*(pa@a)); c=math.radians(180-g['cot']); fa=a*math.cos(c)+pa*math.sin(c)
            Wr=E+fa*Ll; o,ax=mao(fa,axis); grip=Wr+o
            if 's' in g: grip[0]=side*g['s']
        dn=n1(Wr-S0); pole=E-S0-dn*((E-S0)@dn); return grip,(pole if np.linalg.norm(pole)>.004 else W_(g.get('para',(0,1,0)))*-1),ax
    CURL=-1
    POLEGAR=((.62,.42,.66),(.70,-.28,.62),(.52,-.80,.22)); PUNHO=((.66,.30,.66),(.72,-.45,.42),(.30,-.93,.05))

class Osso(Man):
    """Só as contas do esqueleto, sem malha: serve para achar uma pose antes de desenhar."""
    def __init__(self):
        M=np.load(AN+'malha.npz',allow_pickle=True); B=[str(x) for x in M['bones']]; self.order=[]
        self.head=dict(zip(B,M['head'])); self.tail=dict(zip(B,M['tail'])); self.parent={b:(str(p) or None) for b,p in zip(B,M['parent'])}
        for q in 'lr':
            for osso,novo in(('upperarm','ombro'),('upperarm','giro1'),('upperarm','giro2'),('upperarm','giro3'),('lowerarm','pulso')): self.parent[f'{novo}_{q}']=self.parent[f'{osso}_{q}']; self.head[f'{novo}_{q}']=self.head[f'{osso}_{q}']
    def cot(self,q='l'):
        a,b=self.elbow[q]-self.sh[q],self.X['hand_'+q]-self.elbow[q]; return 180-math.degrees(math.acos(max(-1,min(1,a@b/np.linalg.norm(a)/np.linalg.norm(b)))))
    def joe(self,q='l'):
        a,b=self.knee[q]-self.X['thigh_'+q],self.ank[q]-self.knee[q]; return 180-math.degrees(math.acos(max(-1,min(1,a@b/np.linalg.norm(a)/np.linalg.norm(b)))))

def scene(res=400,samples=16):
    sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=samples; sc.cycles.use_denoising=True
    try: sc.cycles.denoiser='OPENIMAGEDENOISE'
    except Exception as e: print(e)
    sc.cycles.denoising_quality='BALANCED'; sc.cycles.denoising_prefilter='FAST'; sc.cycles.use_light_tree=False # metade do tempo de cada desenho, sem diferença a olho nu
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
