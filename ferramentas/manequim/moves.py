"""Os exercícios: pose em função de t (0 a 1), aparelho e câmera. Medidas em metros; s para fora, f para a frente, u para cima.

A técnica é escrita em ângulos, como em uma aula: `sag`, `lado` e `arco` movem o braço por ângulo (halter, polia, elástico e máquina de abrir);
barra e cabo, que andam em linha reta, vão de um ponto a outro, e `fixa` acha esses pontos a partir dos ângulos."""
import math
from mathutils import Matrix, Vector
from gear import P
from man import Osso
F=.08; HIP=1.0615; SH=1.55; ARM=.65; OS=Osso()
S=lambda d:math.sin(math.radians(d)); C=lambda d:math.cos(math.radians(d))
def mix(a,b,t):
    if isinstance(a,dict):
        z=lambda d,k:0 if k in('pitch','toe') and 'at' in d and 'free' not in d else None # pé sem inclinação escrita está plano no chão
        a,b=[{**{k:z(d,k) for k in {**a,**b} if k not in d and z(d,k) is not None},**d} for d in(a,b)]
        return {k:mix(a[k],b[k],t) if (k in a and k in b) else a.get(k,b.get(k)) for k in {**a,**b}}
    if isinstance(a,tuple): return tuple(mix(x,y,t) for x,y in zip(a,b))
    return a+(b-a)*t
def ab(a,b): return lambda t:mix(a,dict(a,**b),t)
def curva(x,k):
    """Passa por todos os pontos (t, valor), lisa e sem ultrapassar nenhum."""
    if x<=k[0][0]: return k[0][1]
    if x>=k[-1][0]: return k[-1][1]
    n=len(k); h=[k[i+1][0]-k[i][0] for i in range(n-1)]; d=[(k[i+1][1]-k[i][1])/h[i] for i in range(n-1)]; m=[d[0]]+[0 if d[i-1]*d[i]<=0 else 2*d[i-1]*d[i]/(d[i-1]+d[i]) for i in range(1,n-1)]+[d[-1]]
    i=max(j for j in range(n-1) if k[j][0]<=x); u=(x-k[i][0])/h[i]
    return k[i][1]*(2*u**3-3*u*u+1)+h[i]*m[i]*(u**3-2*u*u+u)+k[i+1][1]*(3*u*u-2*u**3)+h[i]*m[i+1]*(u**3-u*u)
def keys(*k):
    """Várias poses em sequência, sem parar em cada uma."""
    T=[a for a,_ in k]
    def junta(v,t):
        if any(isinstance(x,dict) and 'at' in x for x in v): # pé sem inclinação escrita está plano no chão, também aqui
            tem=[k for k in('pitch','toe') if any(x and k in x for x in v)]; v=[x and ({**{k:0 for k in tem},**x} if 'free' not in x else x) for x in v]
        cheio=[x for x in v if x is not None]
        if not isinstance(cheio[0],(dict,tuple)) : return curva(t,[(a,x) for a,x in zip(T,v) if x is not None])
        # quem falta em uma pose repete a mais próxima
        w=[x if x is not None else v[min((abs(i-j),j) for j in range(len(v)) if v[j] is not None)[1]] for i,x in enumerate(v)]
        if isinstance(w[0],dict): return {c:junta([x.get(c) for x in w],t) for c in {c:0 for x in w for c in x}}
        return tuple(junta([x[i] for x in w],t) for i in range(len(w[0])))
    return lambda t:junta([p for _,p in k],t)
def fixa(p):
    """Acha onde a mão fica nesta pose e a prende ali."""
    OS.solve(p); r=dict(p)
    for k,q,x in(('hand','l',1),('hand2','r',-1)):
        g=p.get(k)
        if g and ('at' not in g or g.get('rel')):
            v=lambda w:(float(w[0])*x,-float(w[1]),float(w[2])); g=dict(g)
            if g.get('rel') and 'dir' in g: g['dir']=v(OS.R['spine_03']@[g['dir'][0]*x,-g['dir'][1],g['dir'][2]])
            if 'at' in g: OS.pole[q]=OS.R['spine_03']@[g['pole'][0]*x,-g['pole'][1],g['pole'][2]]
            r[k]=dict({a:b for a,b in g.items() if a in('flip','bend','curl','thumb','off','deep','reach','dir','fist')},at=v(OS.grip[q]),pole=v(OS.pole[q]),axis=v(OS.eixo[q]))
    return r
def acha(f,alvo,lo,hi,med=lambda:OS.cot()):
    """O x em que a medida de f(x) chega ao alvo; a medida cresce de lo para hi."""
    for _ in range(26):
        x=(lo+hi)/2; OS.solve(f(x))
        if med()<alvo: lo=x
        else: hi=x
    return x
def sag(flx,cot,abd=4,para=None,axis=(1,0,0),flip=-1,**k):
    """Braço para a frente e para trás: flx 0 pendurado, 90 à frente, 180 acima. O antebraço dobra para a frente ou, com `para`, para onde se disser."""
    return dict(flx=flx,abd=abd,cot=cot,para=para or (0,C(flx),S(flx)),axis=axis,flip=flip,**k)
def lado(alt,frt,cot,para=(0,1,0),axis=(0,1,0),flip=1,**k): return dict(alt=alt,frt=frt,cot=cot,para=para,axis=axis,flip=flip,**k)
def arco(alt,frt,cot,axis=(0,0,1),flip=1,**k):
    """Abraço: o braço anda na horizontal e o cotovelo fica com a mesma dobra."""
    return dict(alt=alt,frt=frt,cot=cot,para=(-S(frt),C(frt),0),axis=axis,flip=flip,rel=1,**k)
def pend(s,f,cot=171,axis=(1,0,0),flip=-1,pole=(.35,-1,0),**k): return dict(pend=(s,f),cot=cot,axis=axis,flip=flip,pole=pole,**k)
def cima(s,f,cot=169,pole=(.45,.2,-1),axis=(1,0,0),flip=-1,**k): return dict(pend=(s,f),cima=1,cot=cot,axis=axis,flip=flip,pole=pole,**k)
FOOT=dict(at=(.13,0,F),out=14); STAND=dict(hip=(0,HIP),lean=0,chest=0,look=0,foot=FOOT)
def bar(s,f,u,pole,flip=-1,**k): return dict(at=(s,f,u),axis=(1,0,0),pole=pole,flip=flip,**k)
def neu(s,f,u,pole,ax=(0,1,0),**k): return dict(at=(s,f,u),axis=ax,pole=pole,flip=1,**k)
def up(s,f,u,pole,**k): return dict(at=(s,f,u),axis=(0,0,1),pole=pole,flip=1,**k)
def rel(s,f,u,pole,axis=(1,0,0),flip=-1,**k): return dict(at=(s,f,u),axis=axis,pole=pole,flip=flip,rel=1,**k)
def hang(s=.33,f=.02,u=SH-ARM): return neu(s,f,u,(.3,-1,0))
OPEN=(12,14,10); FLAT=(4,4,4)
WAIST=dict(at=(.205,.07,1.10),axis=(0,1,.2),pole=(1,-.5,0),flip=1,dir=(-.6,.1,-.6),curl=OPEN,thumb=(0,0,0),off=.03)
M={}
def vivo(f,**d):
    """O corpo inteiro acompanha: em volta do movimento principal, tronco, escápula, cabeça, quadril e punho andam um pouco.
    Cada um recebe valores do começo ao fim (dois, três ou mais), somados à pose, em graus (hf e hu, o quadril, em metros)."""
    c={k:(lambda t,v=[(i/(len(v)-1),x) for i,x in enumerate(v)]:curva(t,v)) for k,v in d.items()}
    def r(t):
        p=dict(f(t)); g={k:v(t) for k,v in c.items()}; le=p.get('lean',0); ch=p.get('chest',le); lo=p.get('look',ch*.5)
        p.update(lean=le+g.get('lean',0),chest=ch+g.get('chest',g.get('lean',0)),look=lo+g.get('look',0),hip=(p['hip'][0]+g.get('hf',0),p['hip'][1]+g.get('hu',0)))
        for k in('shrug','twist'):
            if k in g: p[k]=p.get(k,0)+g[k]
        if 'twist' in g: p.setdefault('face',0)
        for h in('hand','hand2'):
            if h in p: p[h]=dict(p[h],**{k:p[h].get(k,z)+g[k] for k,z in(('bend',0),('reach',10)) if k in g})
        return p
    return r
def preso(a,b,**d):
    """Para puxar e remar: a mão anda em linha reta entre os dois pontos onde ela fica com o corpo já solto no começo e já firme no fim.
    Assim o braço começa esticado de verdade, com a escápula cedendo ao peso."""
    b=dict(a,**b); A,B=(fixa(vivo(lambda t,p=p:p,**d)(x))['hand'] for p,x in((a,0),(b,1)))
    return vivo(lambda t:dict(mix({k:v for k,v in a.items() if k!='hand'},{k:v for k,v in b.items() if k!='hand'},t),hand=mix(A,B,t)),**{k:v for k,v in d.items() if k not in('bend','reach')})
def liso(f,w=.8,N=120):
    """O mesmo caminho em velocidade mais igual: onde o corpo anda muito em pouco tempo entram mais quadros, e nada salta de um para o outro."""
    c=[]
    def r(t):
        if not c:
            V=[]; a=None
            for i in range(N+1):
                OS.solve(f(i/N)); b=[tuple(map(float,v)) for q in 'lr' for v in (OS.elbow[q],OS.X['hand_'+q],OS.knee[q],OS.ank[q])]+[tuple(map(float,OS.X['spine_03']))]
                if a: V.append(max(math.dist(x,y) for x,y in zip(a,b)))
                a=b
            V=[sum(V[max(0,i-3):i+4])/len(V[max(0,i-3):i+4]) for i in range(N)]; m=sum(V)/N; d=0; c.append(0)
            for v in V: d+=w*v/m+1-w; c.append(d)
        x=t*c[-1]; i=next((i for i in range(N) if c[i+1]>=x),N-1); return f(min(1,(i+(x-c[i])/(c[i+1]-c[i]))/N))
    return r
def ex(name,pose,gear=None,az=35,el=8,**k): M[name]=dict(pose=pose,gear=gear or (lambda g,m,t:None),az=az,el=el,**k)
# ---- aparelhos por exercício
def BB(**k): return lambda g,m,t:g.barbell(P(0,*m.gripfu),**k)
def BACKBAR(g,m,t): g.barbell(P(0,*m.barpos))
def DB(axis=(1,0,0)): return lambda g,m,t:[g.dumbbell(m.grip[q],((axis[0]*(1 if q=='l' else -1),-axis[1],axis[2]))) for q in 'lr']
def DBE(g,m,t): [g.dumbbell(m.grip[q],m.eixo[q]) for q in 'lr'] # o halter gira com o antebraço
def KB(g,m,t): [g.kettle(m.grip[q],axis=(0,1,0)) for q in 'lr']
def KB1(g,m,t): g.kettle((m.grip['l']+m.grip['r'])/2)
def both(*f): return lambda g,m,t:[x(g,m,t) for x in f]
def FLATB(g,m,t): g.bench(-.12,.46,L=1.25)
def BACKREST(hip,lean,L=.80,seat=True,legs=True):
    def f(g,m,t):
        a=(S(lean),C(lean)); n=(C(lean),-S(lean)); c=(hip[0]+a[0]*.36-n[0]*.155,hip[1]+a[1]*.36-n[1]*.155)
        g.box(P(0,*c),(.30,.075,L),Matrix.Rotation(math.radians(lean),3,'X'),'pad',.03)
        if seat: g.box(P(0,hip[0]+.10,hip[1]-.135),(.32,.40,.075),None,'pad',.03)
        if legs:
            f0,f1=hip[0]-.44,hip[0]+.12; g.viga(P(0,f1-.02,hip[1]-.175),P(0,f1-.02,.06),.06,.085); g.viga(P(-.26,f1,.035),P(.26,f1,.035),.055,.07,'frame'); g.viga(P(-.26,f0,.035),P(.26,f0,.035),.055,.07,'frame'); g.viga(P(0,f0,.045),P(0,f1,.045),.06,.07,'frame')
            b=(c[0]-n[0]*.065,c[1]-n[1]*.065); g.viga(P(0,b[0]+a[0]*L*.40,b[1]+a[1]*L*.40),P(0,b[0]-a[0]*L*.42,b[1]-a[1]*L*.42),.07,.05); g.viga(P(0,b[0]-n[0]*.02,b[1]-n[1]*.02),P(0,f0,.07),.05,.07); g.viga(P(0,b[0]-a[0]*L*.40,b[1]-a[1]*L*.40),P(0,f1-.02,hip[1]-.20),.05,.06,'frame')
    return f
def RAILS(f,h=2.05,s=.68):
    def r(g,m,t):
        for x in(-s,s):
            g.viga(P(x*1.0,f-.13,.05),P(x,f-.13,h),.06,.09); g.cyl(P(x,f,.07),P(x,f,h-.02),.0165,'metal'); [g.viga(P(x,f-.13,u),P(x,f+.03,u),.05,.05,'frame') for u in(.08,h-.03)]; g.viga(P(x,f-.52,.035),P(x,f+.52,.035),.06,.07,'frame'); g.viga(P(x,f-.50,.06),P(x,f-.13,.62),.045,.06,'frame')
            for k in range(int((h-.55)/.14)): g.cyl(P(x*1.0-.034,f-.10,.42+k*.14),P(x+.034,f-.10,.42+k*.14),.011,'rubber')
        g.viga(P(-s,f-.13,h),P(s,f-.13,h),.06,.08); g.viga(P(-s,f-.50,.05),P(s,f-.50,.05),.05,.06,'frame')
    return r
def SMITH(f,back=False,h=2.05):
    def r(g,m,t):
        u=(m.barpos if back else m.gripfu)[1]; RAILS(f,h)(g,m,t); g.cyl(P(-1.02,f,u),P(1.02,f,u),.0145)
        for x in(-1,1): g.cyl(P(x*.68,f,u-.075),P(x*.68,f,u+.075),.034,'aco'); g.cyl(P(x*.60,f,u),P(x*.75,f,u),.026,'metal'); g.tube([P(x*.615,f,u),P(x*.615,f-.05,u+.02),P(x*.615,f-.085,u-.02)],.008,'metal'); g.cyl(P(x*.77,f,u),P(x*.80,f,u),.036,'metal'); g.anilha(P(x*.81,f,u),(x,0,0),.19,.046); g.anilha(P(x*.86,f,u),(x,0,0),.15,.036)
    return r
def CABLE(tf,pu,att='bar',arm=.0,w=.22,h=2.1,s=0):
    """Torre em tf; a polia sai na altura pu, `arm` na direção da pessoa; att é o que se segura."""
    def r(g,m,t):
        l,q=Vector(m.grip['l']),Vector(m.grip['r']); c=(l+q)/2; g.tower(tf,s,h); pf=tf+arm; pp=P(s,pf,pu); g.pulley(pp)
        if abs(arm)>.12: g.cyl(P(s,tf,pu+.07 if pu>1.6 else pu),P(s,pf,pu+.07 if pu>1.6 else pu),.024,'frame')
        else: g.box(P(s,tf,pu),(.44,.12,.13),None,'frame',.015); g.box(P(s,tf-(.05 if tf>0 else -.05),pu),(.10,.06,.09),None,'aco',.01)
        d=(pp-c).normalized()
        if att=='bar': k=c+d*.05; g.cyl(P(-w,-c.y,c.z),P(w,-c.y,c.z),.0155); g.cyl(c,k,.012); g.cable(k,pp)
        elif att=='rope':
            k=c+d*.17; g.ball(k,.022,'metal'); g.cable(k,pp)
            for x in(l,q): e=(x-k).normalized(); g.tube([k,k+(x-k)*.5,x,x+e*.07],.0135,'band'); g.ball(x+e*.08,.021,'rubber')
        elif att=='v': k=c+d*.16; g.tube([l,k,q],.012); [g.cyl(x-Vector((0,.05,0)) if False else x+Vector((0,0,.055)),x-Vector((0,0,.055)),.0155) for x in(l,q)]; g.cable(k,pp)
    return r
def BAND(anchor):
    def r(g,m,t):
        for x,q in((1,'l'),(-1,'r')): a=P(anchor[0]*x,anchor[1],anchor[2]); h=Vector(m.grip[q]); g.cyl(h,a,.0085,'band')
        if anchor[0]>0: g.cyl(P(-anchor[0],anchor[1],anchor[2]),P(anchor[0],anchor[1],anchor[2]),.0085,'band')
    return r
def STACK(f,s=0,h=1.75): return lambda g,m,t:g.tower(f,s,h)
def HANDLES(axis=(1,0,0),L=.075): return lambda g,m,t:[g.cyl(Vector(m.grip[q])-Vector((axis[0],-axis[1],axis[2]))*L,Vector(m.grip[q])+Vector((axis[0],-axis[1],axis[2]))*L,.018,'rubber') for q in 'lr']
def LEVERS(piv,mid=None,out=.0,tf=None):
    """Braço da máquina, do eixo até cada mão."""
    def r(g,m,t):
        for x,q in((1,'l'),(-1,'r')):
            h=Vector(m.grip[q]); p=P(piv[0]*x,piv[1],piv[2]); e=h+Vector((out*x,0,0)); g.cyl(h,e,.017,'frame') if out else None; k=P(mid[0]*x,mid[1],mid[2]) if mid else None
            g.tube([p,k,e] if k else [p,p.lerp(e,.5),e],.022,'frame'); g.ball(p,.04,'frame')
        if tf is not None: g.cyl(P(-piv[0],piv[1],piv[2]),P(piv[0],piv[1],piv[2]),.026,'frame'); g.cyl(P(0,piv[1],piv[2]),P(0,tf,piv[2]),.028,'frame')
    return r
def BAR(u,s=.75,f=0,posts=True):
    def r(g,m,t):
        g.cyl(P(-s,f,u),P(s,f,u),.017)
        if posts:
            for x in(-s,s): g.cyl(P(x,f,.03),P(x,f,u),.026,'frame'); g.box(P(x,f,.03),(.08,.5,.05),None,'frame',.012)
    return r
# ---- deitado no banco. Escápulas para trás e para baixo (reach negativo): o ombro não vai para a frente
LIE=dict(hip=(.12,.555),lean=-90,chest=-84,look=-86,foot=dict(at=(.30,.44,F),out=20)); PO=(.45,.2,-1); RT=dict(reach=-12)
deitado=lambda f,**k:vivo(f,**{**dict(chest=(-3,-1,1),look=(2,0,-1)),**k})
def pr(base,s0,s1,f0,u0,f1,**k): return deitado(ab(dict(base,hand=bar(s0,f0,u0,PO,bend=10,**RT)),dict(hand=fixa(dict(base,hand=cima(s1,f1,bend=4,reach=-1)))['hand'])))
def prh(base,a0,a1,w0,w1): return deitado(ab(dict(base,hand=dict(alt=a0[0],frt=a0[1],fa=w0,axis=(1,0,0),flip=-1,rel=1,**RT)),dict(hand=dict(alt=a1[0],frt=a1[1],fa=w1,axis=(1,0,0),flip=-1,rel=1,reach=-1))),bend=(9,4,-3))
RACK=lambda g,m,t:g.cavalete(-.70)
ex('supino-reto',pr(LIE,.40,.40,-.275,.79,-.355),both(FLATB,RACK,BB()),48,16)
ex('supino-com-halteres',prh(LIE,(60,-30),(92,80),(0,1,.02),(-.10,1,.04)),both(FLATB,DB()),48,16)
ex('supino-reto-no-smith',pr(LIE,.40,.40,-.30,.79,-.30),both(FLATB,SMITH(-.30,h=1.44)),42,14)
INC=dict(hip=(.12,.575),lean=-52,chest=-48,look=-44,foot=dict(at=(.26,.56,F),out=18))
inc=lambda f0,f1:pr(INC,.40,.40,f0,1.045,f1)
IB=BACKREST((.12,.575),-52,.86)
ex('supino-inclinado',inc(-.095,-.205),both(IB,lambda g,m,t:g.cavalete(-.62,.50,1.32),BB()),42,10); ex('supino-inclinado-com-halteres',prh(INC,(58,-28),(128,82),(0,S(48),C(48)),(-.10,S(48),C(48))),both(IB,DB()),42,10); ex('supino-inclinado-no-smith',inc(-.12,-.12),both(IB,SMITH(-.12,h=1.80)),38,10)
SEAT=dict(hip=(0,.60),lean=-8,chest=-8,look=-4,foot=dict(at=(.18,.46,F),out=14)); SB=BACKREST((0,.60),-8,.80)
ex('supino-na-maquina',ab(fixa(dict(SEAT,hand=dict(alt=66,frt=-22,fa=(-.10,1,-.10),axis=(1,0,0),flip=-1,rel=1,**RT))),dict(hand=fixa(dict(SEAT,hand=dict(alt=79,frt=80,cot=166,para=(-1,0,.2),axis=(1,0,0),flip=-1,rel=1,**RT)))['hand'])),both(SB,STACK(-.62),LEVERS((.48,-.30,1.62),(.50,.12,1.30),.12,-.62)),62,8)
ABRE=dict(reach=(-3,3,15),bend=(12,5,-4),chest=(-3,0,2)) # abre alongando o peito; fecha com a escápula solta
fly=vivo(lambda t:dict(LIE,hand=arco(84,-10+94*t,curva(t,[(0,144),(.5,150),(1,158)]),**RT)),**ABRE)
ex('crucifixo',fly,both(FLATB,DB((0,1,0))),30,18)
def deck(t): return dict(SEAT,hand=arco(86,-8+92*t,curva(t,[(0,146),(.5,150),(1,156)]),**RT))
def deckg(g,m,t):
    SB(g,m,t); STACK(-.62,0,1.85)(g,m,t); g.cyl(P(0,-.62,1.85),P(0,-.06,1.85),.03,'frame'); g.cyl(P(-.25,-.06,1.85),P(.25,-.06,1.85),.03,'frame')
    for x,q in((1,'l'),(-1,'r')): h=Vector(m.grip[q]); g.tube([P(.24*x,-.06,1.85),Vector((h.x+.05*x,h.y,1.80)),h+Vector((.02*x,0,.35)),h+Vector((0,0,.09))],.02,'frame'); g.cyl(h-Vector((0,0,.09)),h+Vector((0,0,.09)),.019,'rubber')
ex('crucifixo-na-maquina',vivo(deck,look=(2,0),**ABRE),deckg,30,8)
def rdeck(t): return dict(hip=(-.08,.60),lean=6,chest=6,look=0,foot=dict(at=(.20,.22,F),out=16),hand=arco(88,86-90*t,156))
def rdeckg(g,m,t):
    g.box(P(0,.17,.96),(.28,.075,.50),None,'pad',.03); g.box(P(0,-.06,.465),(.32,.40,.075),None,'pad',.03); g.cyl(P(0,-.06,.03),P(0,-.06,.43),.03,'frame'); g.cyl(P(0,.62,.8),P(0,.20,.9),.026,'frame'); STACK(.62,0,1.85)(g,m,t); g.cyl(P(0,.62,1.85),P(0,.02,1.85),.03,'frame'); g.cyl(P(-.25,.02,1.85),P(.25,.02,1.85),.03,'frame')
    for x,q in((1,'l'),(-1,'r')): h=Vector(m.grip[q]); g.tube([P(.24*x,.02,1.85),Vector((h.x+.05*x,h.y,1.80)),h+Vector((.02*x,0,.35)),h+Vector((0,0,.09))],.02,'frame'); g.cyl(h-Vector((0,0,.09)),h+Vector((0,0,.09)),.019,'rubber')
ex('crucifixo-invertido',vivo(rdeck,reach=(10,-4,-22),chest=(4,0,-4),look=(4,-2),bend=(-6,6)),rdeckg,150,10)
PISA=((-20,.086),(-10,.082),(0,.079),(10,.102),(20,.123),(30,.141),(40,.155),(50,.165),(60,.170),(68,.171),(75,.168),(85,.161))
def pisa(p):
    """Altura do tornozelo com o calcanhar levantado p graus e os dedos deitados no chão (toe=-p)."""
    (a,x),(b,y)=next((k,l) for k,l in zip(PISA,PISA[1:]) if p<=l[0] or l[0]==85); return x+(y-x)*(p-a)/(b-a)
XO=dict(hip=(-.04,1.03),lean=14,chest=17,look=6,foot=dict(at=(.12,.22,F),out=10),foot2=dict(at=(.12,-.26,F+.03),out=12,pitch=14,toe=-14))
def xog(g,m,t):
    g.viga(P(-1.27,-.06,2.24),P(1.27,-.06,2.24),.06,.09)
    for x,q in((1,'l'),(-1,'r')):
        g.tower(-.06,1.27*x,2.18,.30,True,topo=False); h=Vector(m.grip[q]); p=P(1.10*x,-.05,2.02); g.box(P(1.225*x,-.06,2.02),(.07,.40,.15),None,'frame',.012); g.box(P(1.15*x,-.05,2.02),(.10,.05,.07),None,'aco',.01); g.pulley(p,(0,1,0))
        d=(p-h).normalized(); g.cable(h+d*.11,p); a=Vector((0,-.8,.55)).normalized(); g.cyl(h-a*.055,h+a*.055,.0165,'rubber'); g.tube([h-a*.055,h+d*.11,h+a*.055],.006,'wire')
# o braço começa alinhado ao cabo, na linha do ombro e só um pouco atrás do tronco; o cotovelo não muda e as mãos se encontram na frente da barriga
ex('crossover',vivo(lambda t:dict(XO,hand=arco(104-56*t,-9+96*t,curva(t,[(0,146),(.5,150),(1,157)]),axis=(0,.75,.65-.1*t))),lean=(-2,0,2),chest=(-6,-1,5),look=(-2,4),reach=(-20,-4,8),shrug=(2,-3),hf=(-.01,.012)),xog,22,6)
PLANK=lambda su,**k:(lambda an:dict(hip=(-.92+.985*C(an),.171+.985*S(an)),lean=90-an,chest=90-an,look=58,foot=dict(at=(.09,-.92,.171),pitch=68,out=2,toe=-68,pole=(0,.2,-1)),**k))(math.degrees(math.asin((su-.171)/1.485)))
FL=lambda s,f:dict(at=(s,f,.0),axis=(1,0,0),pole=(.6,-1,.05),flip=-1,dir=(0,1,0),curl=FLAT,thumb=(-10,0,0),off=.036); FLX=lambda su:PLANK(su,hand=FL(.36,.37)); SU=acha(FLX,168,.45,.72)
ex('flexao',vivo(lambda t:FLX(.275+(SU-.275)*t),chest=(-3,0,3),look=(-6,2),reach=(-22,-6,8)),None,52,14)
# ---- ombros
# a barra que sobe por dentro do braço: cada ponto diz para onde vão braço, antebraço e mão. Guiar só a mão faz o cotovelo saltar quando ela passa rente ao ombro
def via(ua,fa,dir,reach=10,off=.03): return lambda s:dict(ua=ua,fa=fa,dir=dir,s=s,axis=(1,0,0),flip=-1,reach=reach,off=off)
ALTA=via((1,-.12,.05),(-.72,.35,-.60),(0,.5,-.85)) # puxada alta, cotovelo para fora
VOLTA_=via((.93,-.05,-.38),(-.88,.30,.36),(0,.55,.83)) # o cotovelo cai por fora
BAIXO=via((.62,.22,-.76),(-.52,.22,.82),(0,.1,1)) # passa por baixo da barra
CHEGA=via((.34,.72,-.62),(-.04,-.62,.76),(0,-.35,.94),reach=28,off=.015) # e vem para a frente, com a barra perto do pescoço
QUEIXO=via((.36,.80,-.48),(-.02,-.30,.95),(0,-.15,1),reach=22,off=.02)
def OMBRO(p,s): return dict(p,hand=via((.16,.92,-.34),(.10,-.90,.42),(0,-.75,.66),reach=34,off=.0)(s)) # barra no ombro, cotovelo à frente, escápula aberta
SAI=via((.55,.62,-.55),(-.25,-.05,.97),(0,-.2,1)) # sai rente ao rosto
TESTA=via((.62,.45,.35),(-.30,-.10,.95),(0,-.25,1))
def solto(p,s,dir=None,**k):
    """A mesma pose, com o braço dito por direções."""
    OS.solve(p); v=lambda w:(float(w[0]),-float(w[1]),float(w[2])); E=OS.elbow['l']; fa=v((lambda w:w/((w@w)**.5))(OS.X['hand_l']-E)); return dict(p,hand=via(v((E-OS.sh['l'])/.293),fa,dir or (0,fa[1],fa[2]),**k)(s))
OH=dict(lean=0,chest=0,look=0)
# a barra parte de perto do queixo, com o cotovelo embaixo dela e um pouco à frente, contorna o rosto e termina em cima da cabeça
DEV=keys((0,dict(STAND,lean=-3,chest=-7,look=-8,shrug=-2,hand=via((.24,.40,-.89),(-.40,.18,.90),(0,-.05,1),reach=12,off=.02)(.31))),(.42,dict(STAND,lean=-3,chest=-9,look=-9,shrug=-1,hand=via((.74,.50,-.45),(-.40,.12,.91),(0,0,1))(.32))),(.72,dict(STAND,lean=-1,chest=-5,look=-3,shrug=2,hand=via((.80,.42,.42),(-.32,-.06,.95),(0,-.1,1))(.32))),(1,solto(dict(STAND,**{**OH,'hand':cima(.32,.035)}),.32)))
ex('desenvolvimento',liso(DEV,.75),BB(),28,6)
ex('desenvolvimento-com-halteres',vivo(ab(dict(STAND,hand=dict(alt=62,frt=22,fa=(.04,0,1),axis=(1,0,0),flip=-1)),dict(hand=dict(alt=166,frt=5,fa=(-.16,0,1),axis=(1,0,0),flip=-1))),lean=(-1,-2,0),chest=(-4,-6,-1),look=(-2,-4,2),hf=(.004,.012,0),shrug=(-2,0,7),bend=(6,-2),hu=(-.005,-.004,-.003)),DB(),25,6)
ex('desenvolvimento-na-maquina',vivo(ab(dict(SEAT,hand=dict(alt=60,frt=14,fa=(.02,0,1),axis=(1,0,0),flip=-1)),dict(hand=dict(alt=163,frt=20,fa=(-.10,0,1),axis=(1,0,0),flip=-1))),chest=(-3,-4,0),look=(-2,2),shrug=(-2,0,6)),both(SB,STACK(-.62),LEVERS((.52,-.52,1.35),None,.10,-.62)),32,8)
UP=dict(hip=(0,.60),lean=-6,chest=-6,look=-2,foot=dict(at=(.24,.46,F),out=18))
ex('desenvolvimento-no-smith',vivo(ab(dict(UP,hand=bar(.39,.125,1.262,(1.1,1,-1))),dict(hand=fixa(dict(UP,hand=cima(.39,.125)))['hand'])),chest=(-3,-5,0),look=(-3,-6,2),shrug=(-2,0,6)),both(BACKREST((0,.60),-6,.80),SMITH(.125,h=1.98)),32,8)
# o braço sobe um pouco à frente do corpo, na linha da escápula, até a altura do ombro
lat=lambda t,frt=None:lado(5+84*t,curva(t,[(0,6),(.5,12),(1,17)]) if frt is None else frt,curva(t,[(0,168),(.5,161),(1,155)]),rel=1)
LEVA=dict(lean=(2,0,-1),chest=(3,0,-3),look=(3,0,-1),shrug=(-3,-1,6),bend=(8,0,-10),hf=(-.004,.006),hu=(-.005,-.004,-.003)) # o ombro puxa e a mão vem atrás
ex('elevacao-lateral',vivo(lambda t:dict(STAND,lean=3,chest=3,hand=lat(t)),**LEVA),DB((0,1,0)),18,6)
def latc(g,m,t):
    h=Vector(m.grip['l']); g.tower(.26,-.78,1.95); p=P(-.60,.26,.16); g.pulley(p,(0,1,0)); g.box(P(-.70,.26,.16),(.16,.08,.10),None,'frame',.012); d=(p-h).normalized(); g.cyl(h-Vector((0,.055,0)),h+Vector((0,.055,0)),.0165,'rubber'); g.tube([h-Vector((0,.055,0)),h+d*.10,h+Vector((0,.055,0))],.006,'wire'); g.cable(h+d*.10,p)
ex('elevacao-lateral-na-polia',vivo(lambda t:dict(STAND,hand=dict(lat(t,14+106*(1-t)**4),alt=14+75*t),hand2=WAIST),**{**LEVA,'shrug':(-2,3),'bend':(4,-6)}),latc,18,6)
ex('elevacao-lateral-com-elastico',vivo(lambda t:dict(STAND,hand=lat(t)),**LEVA),BAND((.13,.03,.03)),18,6)
FRENTE=dict(lean=(2,0,-3),chest=(3,0,-6),look=(4,0,-1),shrug=(-3,0,5),hf=(-.008,.002,.016),hu=(-.005,-.004,-.003))
fr=lambda t,a0=12,**k:sag(a0+(90-a0)*t,curva(t,[(0,168),(.5,163),(1,160)]),2,para=(-.6,C(a0+(89-a0)*t),S(a0+(89-a0)*t)),**k)
ex('elevacao-frontal',vivo(lambda t:dict(STAND,hand=fr(t)),bend=(-10,0,8),**FRENTE),DB(),48,6)
ex('elevacao-frontal-na-polia',vivo(lambda t:dict(STAND,foot=dict(at=(.22,0,F),out=16),hand=dict(fr(t,17),cot=156,s=.13)),**{**FRENTE,'hu':(-.012,-.010,-.008)}),CABLE(-.72,.16,'bar',.12,.16,1.9),50,6)
ex('face-pull',preso(dict(STAND,lean=-5,chest=-5,look=-2,hand=dict(alt=100,frt=101,cot=168,para=(0,.62,.78),axis=(0,-.1,1),flip=1)),dict(STAND,lean=-5,chest=-5,look=-2,hand=dict(alt=93,frt=-8,cot=64,para=(0,.86,.51),axis=(0,-.51,.86),flip=1)),lean=(2,0,-2),chest=(5,0,-6),look=(4,-3),reach=(10,-6,-24),hu=(-.005,-.004,-.003)),CABLE(1.12,1.78,'rope',-.10),140,8)
ex('remada-alta',preso(dict(STAND,hand=pend(.27,.185,pole=(1,-.2,0))),dict(hand=bar(.27,.19,1.265,(1,.12,.35))),lean=(2,0,-2),chest=(3,0,-4),look=(5,0),shrug=(-4,0,9),hf=(-.006,.010),bend=(0,-10),hu=(-.005,-.004,-.003)),BB(L=1.4,plate=.12),25,6)
shr=lambda h:vivo(lambda t:dict(STAND,shrug=-5+31*t,hand=h),chest=(3,0,-3),look=(5,-3),hu=(-.006,-.003),reach=(4,-12))
ex('encolhimento',shr(sag(1,172,7,neutro=1,flip=1)),DB((0,1,0)),148,8); ex('encolhimento-com-barra',shr(pend(.29,.185)),BB(),152,10)
# ---- costas
PDN=dict(hip=(0,.60),lean=-3,chest=-4,look=-12,foot=dict(at=(.17,.28,F),out=12))
def pdg(g,m,t):
    f,u=m.gripfu; g.box(P(0,-.02,.465),(.34,.36,.08)); g.cyl(P(0,-.02,.03),P(0,-.02,.42),.03,'frame'); g.cyl(P(-.20,.26,.77),P(.20,.26,.77),.055,'pad',bev=.02); g.cyl(P(0,.26,.77),P(0,.62,.62),.02,'frame'); g.cyl(P(0,-.02,.06),P(0,.62,.06),.026,'frame')
    g.tower(.66,h=2.28); g.cyl(P(0,.66,2.27),P(0,.13,2.27),.028,'frame'); g.pulley(P(0,.13,2.20)); g.cable(P(0,.13,2.17),P(0,f,u+.06)); g.tube([P(-.60,f-.02,u-.11),P(-.47,f,u),P(-.2,f,u+.005),P(.2,f,u+.005),P(.47,f,u),P(.60,f-.02,u-.11)],.0155); g.cyl(P(0,f,u),P(0,f,u+.07),.012)
ex('puxada-na-frente',preso(dict(PDN,hand=cima(.42,.13,pole=(.6,.1,-1))),dict(lean=-14,chest=-20,hand=bar(.42,.115,1.13,(.35,-.3,-1))),lean=(2,0,-1),chest=(4,-2,-3),look=(-8,-4,4),shrug=(9,1,-6),reach=(0,-14)),pdg,142,10)
ex('pulldown-com-braco-reto',vivo(lambda t:(lambda a:dict(hip=(-.12,1.04),lean=22,chest=24,look=8,foot=FOOT,hand=sag(a,curva(t,[(0,168),(.5,160),(1,166)]),2,para=(-.5,C(a),S(a)),s=.22)))(126-128*t),lean=(5,0,-8),chest=(10,0,-12),look=(-4,2,-2),shrug=(9,0,-6),hf=(-.02,0,.014),bend=(-6,6)),CABLE(.98,1.95,'bar',-.10,.30),128,8)
def pull(f): return f
HGG=dict(hip=(0,1.21),lean=0,chest=0,look=-8,foot=dict(at=(.06,-.20,.33),free=40,out=2),hand=bar(.37,0,2.36,(1,.15,-.6))); HU=acha(lambda x:dict(HGG,hip=(0,1.40-x)),171,.0,.40); HG=dict(HGG,hip=(0,1.40-HU),foot=dict(HGG['foot'],at=(.06,-.20,.25)))
ex('barra-fixa',vivo(ab(HG,dict(hip=(-.08,1.70),lean=-8,chest=-16,look=-16,foot=dict(at=(.06,-.34,.84),free=40,out=2),hand=bar(.37,0,2.36,(.5,-.1,-1)))),chest=(2,0,-3),look=(4,-4),reach=(0,-14)),BAR(2.36,.70),150,4)
BENT=dict(hip=(-.28,.96),lean=62,chest=58,look=34,foot=dict(at=(.15,-.02,F),out=10))
ex('remada-curvada',preso(dict(BENT,hand=pend(.34,.19)),dict(hand=bar(.34,.075,.90,(.8,-1,.5))),lean=(2,0,-3),look=(-4,5),bend=(0,8),chest=(6,0,-6),reach=(16,-2,-24),shrug=(3,-4)),BB(plate=.17),128,12)
KBR=dict(BENT,foot=dict(at=(.11,-.02,F),out=6))
ex('remada-com-kettlebell',preso(dict(KBR,hand=pend(.31,.22,axis=(0,1,0),flip=1)),dict(KBR,hand=dict(flx=-84,abd=24,fa=(0,.18,-1),neutro=1,flip=1)),lean=(2,0,-3),look=(-4,5),chest=(6,0,-6),reach=(16,-2,-24),shrug=(3,-4)),KB,128,12)
UNI=dict(hip=(-.20,.97),lean=70,chest=68,look=44,foot=dict(at=(.17,-.10,F),out=8),foot2=dict(at=(.17,-.74,.60),free=70,pole=(0,.6,-1)),hand2=dict(at=(.18,.36,.52),axis=(1,0,0),pole=(.4,-1,0),flip=-1,dir=(0,1,0),curl=FLAT,thumb=(-10,0,0),off=.036))
def unig(g,m,t): g.box(P(-.17,-.16,.475),(.28,1.30,.085),None,'pad',.03); [(g.cyl(P(-.17,f,.44),P(-.17,f,.03),.026,'frame'),g.cyl(P(-.37,f,.03),P(.03,f,.03),.024,'frame')) for f in(-.65,.33)]; g.dumbbell(m.grip['l'],(0,1,0))
GU=(4,0,-6) # o tronco cede com o peso e gira um pouco no fim da puxada
ex('remada-unilateral',preso(dict(UNI,hand=sag(-4,171,7,neutro=1,flip=1)),dict(UNI,hand=dict(flx=-90,abd=14,fa=(0,.12,-1),neutro=1,flip=1)),chest=(3,-3),look=(-3,3),reach=(16,-20),twist=GU),unig,60,12)
ROW=dict(hip=(0,.60),lean=2,chest=2,look=0,foot=dict(at=(.17,.44,F),out=12))
def mrow(g,m,t): g.box(P(0,.21,.98),(.26,.075,.42),None,'pad',.03); g.box(P(0,0,.465),(.32,.40,.075),None,'pad',.03); g.cyl(P(0,0,.03),P(0,0,.43),.03,'frame'); g.cyl(P(0,.95,.70),P(0,.25,.92),.026,'frame'); g.cyl(P(0,0,.06),P(0,.95,.06),.026,'frame'); STACK(.98)(g,m,t)
ex('remada-na-maquina',preso(dict(ROW,hand=sag(77,170,2,axis=(0,.1,1),flip=1)),dict(ROW,hand=dict(flx=-22,abd=20,fa=(-.12,1,.10),axis=(0,-.1,1),flip=1)),lean=(1,-1),look=(3,-2),chest=(6,0,-6),reach=(16,-2,-24),shrug=(3,-4)),both(mrow,LEVERS((.38,.80,1.60),(.40,.66,1.28),.04,.98),HANDLES((0,0,1))),142,12)
CB=dict(hip=(0,.47),look=-2,foot=dict(at=(.14,.945,.42),pitch=-62,out=6,pole=(.15,.2,1)))
def crow(g,m,t): g.box(P(0,-.08,.335),(.36,.80,.08),None,'pad',.03); [g.cyl(P(0,f,.03),P(0,f,.30),.028,'frame') for f in(-.35,.25)]; g.cyl(P(0,-.35,.04),P(0,1.45,.04),.026,'frame'); [g.box(P(s,1.085,.42),(.13,.03,.30),Matrix.Rotation(math.radians(-24),3,'X'),'rubber',.01) for s in(-.15,.15)]
ex('remada-baixa',preso(dict(CB,lean=14,chest=16,hand=sag(81,170,0,s=.055,axis=(0,.1,1),flip=1)),dict(CB,lean=-6,chest=-8,hand=dict(flx=-24,abd=10,fa=(-.62,.78,.06),s=.055,axis=(0,-.06,1),flip=1)),lean=(2,0,0),look=(5,-2),chest=(6,0,-6),reach=(16,-2,-24),shrug=(3,-4)),both(crow,CABLE(1.50,.80,'v',-.10,h=1.75)),128,12)
BR=dict(hip=(0,.11),look=0,foot=dict(at=(.12,.965,.10),pitch=-78,out=6,pole=(.1,.1,1)))
ex('remada-com-elastico',preso(dict(BR,lean=9,chest=11,hand=sag(74,170,0,s=.15,axis=(0,.1,1),flip=1)),dict(BR,lean=-4,chest=-6,hand=dict(flx=-24,abd=14,fa=(-.22,1,.05),axis=(0,0,1),flip=1)),lean=(2,0,0),look=(5,-2),chest=(6,0,-6),reach=(16,-2,-24),shrug=(3,-4)),BAND((.10,1.035,.12)),128,14)
# ---- braços
def cu(t,s=None,flip=1,c1=58,**k): return dict(sag(-4+15*t**1.7,171+(c1-171)*t,5,para=(0,1,0),flip=flip,**k),**({'s':s} if s else {}))
def sup(t):
    """Rosca com giro: a palma começa virada para o corpo e termina para cima."""
    h=cu(t); b=h['flx']+180-h['cot']; g=90*min(1,t/.6); return dict(h,abd=9,axis=(S(g),C(g)*C(b),C(g)*S(b)))
CST=dict(STAND,lean=-1,chest=-2)
ROSCA=dict(lean=(2,0,-2),chest=(3,0,-5),look=(6,1,-1),hf=(-.006,.004,.014),shrug=(-3,0,4),hu=(-.005,-.004,-.003)) # o tronco faz contrapeso e o cotovelo só avança no fim
ex('rosca-direta',vivo(lambda t:dict(CST,hand=cu(t,.255)),bend=(-14,-2,12),**ROSCA),BB(L=1.4,plate=.12),34,6)
# um braço de cada vez: sobe o esquerdo, desce, sobe o direito
ex('rosca-alternada',vivo(lambda t:dict(CST,hand=sup(max(0,1-2*t)),hand2=sup(max(0,2*t-1))),lean=(-2,1,-2),chest=(-3,2,-3),look=(-1,4,-1),hf=(.010,-.004,.010),twist=(3,0,-3),hu=(-.005,-.004,-.003)),DBE,30,6)
ex('rosca-na-polia',vivo(lambda t:dict(CST,hand=cu(t,.21)),bend=(-14,-2,12),**ROSCA),CABLE(.95,.16,'bar',-.10,.30,1.9),58,8)
ex('rosca-com-elastico',vivo(lambda t:dict(CST,hand=cu(t)),bend=(-14,-2,12),**ROSCA),BAND((.13,.03,.03)),34,6)
ex('rosca-martelo',vivo(lambda t:dict(CST,hand=cu(t,neutro=1)),**ROSCA),DBE,34,6)
ex('rosca-martelo-na-polia',vivo(lambda t:dict(CST,hand=cu(t,.10,neutro=1,c1=60)),**ROSCA),CABLE(.95,.16,'rope',-.10,h=1.9),58,8)
ex('rosca-inversa',vivo(lambda t:dict(CST,hand=cu(t,.255,-1,60)),bend=(-8,0,6),**ROSCA),BB(L=1.4,plate=.12),34,6); ex('rosca-inversa-na-polia',vivo(lambda t:dict(CST,hand=cu(t,.21,-1,60)),bend=(-8,0,6),**ROSCA),CABLE(.95,.16,'bar',-.10,.30,1.9),58,8)
PRE=dict(hip=(-.08,.66),lean=14,chest=16,look=16,foot=dict(at=(.24,.24,F),out=18))
SCOTT=lambda f:vivo(f,lean=(1,0,-1),chest=(3,0,-3),look=(6,0,-1),shrug=(-3,0,4),bend=(-14,0,12))
def sc(t): return sag(48,168-84*t,0,flip=1,s=.20) # braço inteiro apoiado na almofada
def scg(g,m,t): g.box(P(0,.322,.803),(.52,.075,.46),Matrix.Rotation(math.radians(-42),3,'X'),'pad',.03); g.box(P(0,-.10,.525),(.34,.34,.08),None,'pad',.03); g.cyl(P(0,-.10,.03),P(0,-.10,.49),.03,'frame'); g.cyl(P(0,.30,.03),P(0,.30,.72),.03,'frame'); g.cyl(P(0,-.10,.05),P(0,.42,.05),.026,'frame'); g.cyl(P(-.15,.36,.03),P(.15,.36,.03),.026,'frame')
ex('rosca-scott',SCOTT(lambda t:dict(PRE,hand=sc(t))),both(scg,BB(L=1.2,plate=.11)),72,10); ex('rosca-scott-com-halter',SCOTT(lambda t:dict(PRE,hand=sc(t))),both(scg,DB()),72,10)
def scm(g,m,t):
    for x,q in((1,'l'),(-1,'r')): h=Vector(m.grip[q]); g.tube([P(.32*x,.295,.937),P(.32*x,.295,.937).lerp(Vector((.32*x,h.y,h.z)),.6),Vector((.32*x,h.y,h.z)),h],.019,'frame'); g.ball(P(.32*x,.295,.937),.045,'frame')
    g.cyl(m.grip['l'],m.grip['r'],.018,'rubber')
ex('rosca-scott-na-maquina',SCOTT(lambda t:dict(PRE,hand=sc(t))),both(scg,scm,STACK(-.50,0,1.6),lambda g,m,t:g.box(P(0,-.12,.035),(.07,.74,.05),None,'frame',.012)),72,10)
PSH=dict(hip=(-.07,1.055),lean=11,chest=12,look=8,foot=FOOT)
EMPURRA=dict(lean=(-2,0,2),chest=(-4,0,5),look=(-3,0,5),shrug=(6,0,-4),hf=(.010,-.008),hu=(-.005,-.004,-.003))
def pd(t,**k): return sag(curva(t,[(0,17),(.5,10),(1,3)]),66+106*t,4,para=(0,1,0),**k)
ex('triceps-na-polia',vivo(lambda t:dict(PSH,hand=pd(t,s=.17)),bend=(-12,0,10),**EMPURRA),CABLE(.68,1.98,'bar',-.16,.26),118,8)
def bndt(g,m,t): BAR(2.12,.45,.42)(g,m,t); [g.cyl(m.grip[q],P(.06*x,.42,2.12),.0085,'band') for x,q in((1,'l'),(-1,'r'))]
ex('triceps-com-elastico',vivo(lambda t:dict(PSH,hand=pd(t,s=.20,neutro=1,flip=1)),**EMPURRA),bndt,118,8)
KBK=dict(hip=(-.32,.98),lean=72,chest=70,look=44,foot=dict(at=(.11,-.04,F),out=8))
def kk(t): return sag(curva(t,[(0,8),(.5,1),(1,-5)]),76+97*t,11,para=(0,1,0),neutro=1,flip=1,rel=1)
ex('triceps-coice',vivo(lambda t:dict(KBK,hand=kk(t)),chest=(3,0,-3),look=(-4,4),reach=(6,-12)),DBE,100,10)
def sk(t,**k): return sag(curva(t,[(0,198),(.45,191),(1,182)]),curva(t,[(0,52),(.5,112),(1,170)]),0,para=(0,-1,0),**k) # o braço cede para trás quando o peso desce, para alongar, e volta quase à vertical
ex('triceps-testa',vivo(lambda t:dict(LIE,hand=sk(t,s=.18)),chest=(-3,0,1),reach=(0,-14)),both(FLATB,BB(L=1.2,plate=.11)),62,16)
ex('triceps-testa-com-halteres',vivo(lambda t:dict(LIE,hand=sk(t,neutro=1,flip=1)),chest=(-3,0,1),reach=(0,-14)),both(FLATB,DBE),62,16)
ex('triceps-testa-na-polia',vivo(lambda t:dict(LIE,hand=sk(t,s=.18)),chest=(-3,0,1),reach=(0,-14)),both(FLATB,CABLE(-1.50,.40,'bar',.12,.24,1.6)),62,16)
# acima da cabeça: o braço fica junto da orelha e recua um pouco no fundo, para alongar; o antebraço desce até quase encostar no bíceps
def ov(t,s=.055,fundo=42,**k): return sag(curva(t,[(0,187),(.35,183),(1,175)]),curva(t,[(0,fundo),(.5,fundo+58),(1,169)]),2,para=(0,-1,0),s=s,**k)
def ovd(g,m,t):
    """O disco de cima apoiado nas palmas e o resto do halter pendurado, sempre na vertical."""
    c=(Vector(m.grip['l'])+Vector(m.grip['r']))/2; g.dumbbell(c+Vector((0,0,-.082)),(0,0,1),L=.16,r=.064)
OVS=lambda f:vivo(f,lean=(3,1,0),chest=(-9,-5,-1),look=(12,7,2),hf=(.012,.006,0),hu=(-.006,-.004,-.003),shrug=(0,2,7))
OVP=dict(STAND)
ex('triceps-frances',OVS(lambda t:dict(OVP,hand=ov(t,axis=(-.95,.3,0),flip=1,dir=(-.3,-.95,0),curl=(18,22,18),thumb=(0,0,0),off=.0))),ovd,64,6)
ex('triceps-frances-com-barra',OVS(lambda t:dict(OVP,hand=ov(t,.14,48))),BB(L=1.2,plate=.11),64,6)
ex('triceps-frances-na-polia',OVS(lambda t:dict(OVP,hand=ov(t,.09,46,neutro=1,flip=1))),CABLE(-.85,.16,'rope',.12,h=1.9),64,6)
DIP=lambda su,le:dict(hip=(-.5*S(le)-.02,su-.5*C(le)),lean=le,chest=le,look=le*.4,foot=dict(at=(.08,-.42,su-.5*C(le)-.72),free=45,out=2),hand=neu(.30,.02,1.20,(.35,-1,.15)))
def dipg(g,m,t):
    for x in(-.30,.30): g.cyl(P(x,-.40,1.20),P(x,.50,1.20),.0195,'metal'); g.cyl(P(x,-.40,1.20),P(x,-.27,1.20),.024,'rubber'); g.viga(P(x,.52,.05),P(x,.52,1.62),.055,.08); g.viga(P(x,.05,1.165),P(x,.50,.80),.04,.055,'frame'); g.viga(P(x,-.55,.035),P(x,.80,.035),.055,.07,'frame')
    [g.viga(P(-.30,.52,u),P(.30,.52,u),.05,.07,'frame') for u in(.30,1.60)]; g.viga(P(-.30,.76,.035),P(.30,.76,.035),.055,.07,'frame'); g.viga(P(-.30,-.52,.035),P(.30,-.52,.035),.055,.07,'frame')
DA=acha(lambda x:DIP(x,8),171,1.5,1.95); DB_=acha(lambda x:DIP(x,26),86,1.4,1.8) # desce até o cotovelo fazer 90°
ex('mergulho',vivo(lambda t:mix(DIP(DB_,26),DIP(DA,8),t),chest=(3,0,-3),look=(-8,-2,4),shrug=(9,0,-6),reach=(-8,-14)),dipg,140,8)
# ---- pernas
SF=dict(at=(.20,0,F),out=20,pole=(.24,1,0)); BK=rel(.39,-.092,.049,(.15,-.05,-1),bend=10)
def nuca(): b=OS.X['spine_03']+OS.R['spine_03']@(OS.head['neck_01']-OS.head['spine_03'])+OS.R['spine_03']@[0,.085,-.06]; return -float(b[1])
AGACHA=dict(hf=(0,-.034,0),lean=(0,4,0),chest=(0,5,-1),look=(0,-3,2))
def prumo(a,b,onde,livre='lean',f0=0):
    """Do alto ao fundo com a barra das costas sempre na mesma linha, em cima do meio do pé: o tronco (ou o quadril) se acerta para isso."""
    v=[]
    for i in range(5):
        t=i/4; p=mix(a,b,t); p['hip']=(p['hip'][0]+f0*4*t*(1-t),p['hip'][1]); d=p['chest']-p['lean']
        q=(lambda x:dict(p,lean=x,chest=x+d)) if livre=='lean' else (lambda x:dict(p,hip=(x,p['hip'][1])))
        v.append((t,acha(q,mix(*onde,t),*((0,62) if livre=='lean' else (-.5,.3)),med=nuca)))
    def f(t): p=mix(a,b,t); p['hip']=(p['hip'][0]+f0*4*t*(1-t),p['hip'][1]); x=curva(t,v); return dict(p,lean=x,chest=x+p['chest']-p['lean']) if livre=='lean' else dict(p,hip=(x,p['hip'][1]))
    return f
sob=lambda s,f=0,**k:pend(s,f,sob=1,axis=(0,1,0),flip=1,**k) # peso pendurado ao lado do corpo, com o braço esticado
SQ=dict(hip=(.02,1.058),lean=5,chest=5,look=0,foot=SF); DN=dict(hip=(-.26,.55),lean=42,chest=36,look=8)
ex('agachamento-livre',prumo(dict(SQ,hand=BK),dict(SQ,hand=BK,**DN),(.012,.045),f0=-.034),BACKBAR,42,8,down=1)
ex('agachamento-com-halteres',vivo(ab(dict(SQ,lean=2,chest=2,hand=sob(.30)),dict(hip=(-.25,.55),lean=36,chest=29,look=6,hand=sob(.37))),**AGACHA),DB((0,1,0)),42,8)
SMQ=dict(hip=(-.05,1.04),lean=3,chest=3,look=0,foot=dict(at=(.20,.16,F),out=20,pole=(.24,1,0)),hand=BK)
ex('agachamento-no-smith',prumo(SMQ,dict(SMQ,hip=(-.2,.55),lean=22,chest=18,look=6),(-.10,-.10),'hip'),SMITH(-.10,True),42,8)
gob=lambda **k:rel(.05,.25,-.10,(.5,.1,-1),axis=(0,0,1),flip=1,**k)
def gobd(g,m,t): c=(Vector(m.grip['l'])+Vector(m.grip['r']))/2; g.dumbbell(c+Vector((0,0,-.02)),(0,0,1),L=.17)
def gobk(g,m,t): c=(Vector(m.grip['l'])+Vector(m.grip['r']))/2; g.kettle(c+Vector((0,0,.06)),down=(0,0,-1))
GD=dict(hip=(-.23,.53),lean=26,chest=18,look=4)
ex('agachamento-goblet',vivo(ab(dict(SQ,lean=2,chest=2,hand=gob()),GD),**AGACHA),gobk,38,8); ex('agachamento-goblet-com-halter',vivo(ab(dict(SQ,lean=2,chest=2,hand=gob()),GD),**AGACHA),gobd,38,8)
BUL=dict(hip=(0,1.01),lean=6,chest=6,look=2,foot=dict(at=(.11,.26,F),out=8),foot2=dict(at=(.11,-.72,.565),pitch=172,toe=0,out=0,up=(0,0,-1),pole=(0,.3,-1)))
def bulg(g,m,t): g.box(P(0,-.80,.43),(.95,.30,.08),None,'pad',.03); [(g.viga(P(x,-.80,.39),P(x,-.80,.05),.055,.075),g.viga(P(x,-1.02,.035),P(x,-.58,.035),.055,.07,'frame')) for x in(-.35,.35)]; g.viga(P(-.35,-.80,.12),P(.35,-.80,.12),.05,.06,'frame')
ex('agachamento-bulgaro',vivo(ab(dict(BUL,hand=sob(.31)),dict(hip=(-.09,.62),lean=18,chest=15)),lean=(0,3,0),chest=(-1,3,1),look=(0,4,-1),hf=(0,-.012,0)),both(bulg,DB((0,1,0))),58,8)
ex('agachamento-bulgaro-com-barra',vivo(ab(dict(BUL,hand=BK),dict(hip=(-.09,.62),lean=18,chest=15)),lean=(0,3,0),chest=(-1,3,1),look=(0,4,-1),hf=(0,-.012,0)),both(bulg,BACKBAR),58,8)
LUN=dict(hip=(0,.985),lean=2,chest=2,look=0,foot=dict(at=(.11,.40,F),out=6),foot2=dict(at=(.11,-.52,.166),pitch=52,toe=-52,out=4)); LD=dict(hip=(-.02,.60),lean=5,chest=4,foot2=dict(at=(.11,-.56,.171),pitch=70,toe=-70,out=4,pole=(0,.7,-1)))
LUN['foot2']['pole']=(0,1,-.2)
ex('afundo-com-halteres',vivo(ab(dict(LUN,hand=sob(.31)),LD),lean=(0,3,0),chest=(-1,3,1),look=(0,4,-1),hf=(0,-.012,0)),DB((0,1,0)),58,8); ex('afundo-com-barra',vivo(ab(dict(LUN,hand=BK),LD),lean=(0,3,0),chest=(-1,3,1),look=(0,4,-1),hf=(0,-.012,0)),BACKBAR,58,8)
ex('afundo',ab(dict(LUN,hand=dict(WAIST,at=(.205,.07,1.03))),dict(LD,hand=dict(WAIST,at=(.205,.07,.65)))),None,58,8)
hk=(-S(35),C(35))
def hack(t): b=(.40+.96*hk[0],.24+.96*hk[1]); d=.44*t; h=(b[0]-hk[0]*d,b[1]-hk[1]*d); return dict(hip=h,lean=-35,chest=-35,look=-22,foot=dict(at=(.17,.40,.24),pitch=-22,out=14,up=(0,S(22),C(22))),hand=rel(.33,.21,.10,(.5,.3,-1),axis=(.2,1,.2),flip=1))
def hackg(g,m,t):
    h=M['hack']['pose'](t)['hip']; n=(C(-35),-S(-35)); c=(h[0]+hk[0]*.28-n[0]*.165,h[1]+hk[1]*.28-n[1]*.165); R=Matrix.Rotation(math.radians(-35),3,'X'); g.box(P(0,*c),(.36,.08,.92),R,'pad',.03)
    for x in(-1,1): g.cyl(P(x*.27,.28-n[0]*.30+0,.10),P(x*.27,.28+hk[0]*1.95-n[0]*.30,.10+hk[1]*1.95),.024,'metal'); sp=(h[0]+hk[0]*.57,h[1]+hk[1]*.57); g.box(P(x*.17,sp[0]+n[0]*.0,sp[1]+.02),(.11,.20,.07),R,'pad',.025); [g.anilha(P(x*a_,h[0]+hk[0]*.3-n[0]*.22,h[1]+hk[1]*.3-n[1]*.22),(x,0,0),.17,.046) for a_ in(.32,.37,.42)]
    HANDLES((.2,1,.2),.06)(g,m,t); [g.tube([Vector(m.grip[q]),Vector(m.grip[q])+Vector((x*.03,.16,-.02)),P(x*.27,h[0]+hk[0]*.55-n[0]*.22,h[1]+hk[1]*.55-n[1]*.22)],.016,'frame') for x,q in((1,'l'),(-1,'r'))]
    g.box(P(0,.46,.136),(.66,.42,.035),Matrix.Rotation(math.radians(22),3,'X'),'aco',.01); [g.cyl(P(-.27,.34+k*.075,.123+k*.030),P(.27,.34+k*.075,.123+k*.030),.006,'rubber') for k in range(4)]; g.cyl(P(0,.62,.22),P(0,.75,.03),.026,'frame')
    tp=(.28+hk[0]*1.93-n[0]*.30,.10+hk[1]*1.93-n[1]*0)
    for x in(-1,1): g.viga(P(x*.27,.78,.04),P(x*.27,tp[0]-.10,.04),.06,.075,'frame'); g.viga(P(x*.27,tp[0]+.02,tp[1]-.02),P(x*.27,tp[0]-.02,.05),.06,.08); g.viga(P(x*.27,-.45,.06),P(x*.27,-.62,.92),.045,.06,'frame')
    [g.viga(P(-.27,f_,u_),P(.27,f_,u_),.05,.07,m_) for f_,u_,m_ in((tp[0],tp[1],'aco'),(tp[0]-.02,.05,'frame'),(.74,.05,'frame'),(tp[0],.75,'frame'))]
ex('hack',vivo(hack,look=(0,6,2),chest=(0,1)),hackg,48,8)
def legp(t): d=.970-.41*t; h=(-.10,.40); return dict(hip=h,lean=-52,chest=-50,look=-30,foot=dict(at=(.19,h[0]+.02+d*C(47),h[1]+d*S(47)),pitch=-137,out=10,up=(0,S(45),-C(45)),pole=(.35,-.7,.7)),hand=dict(at=(.33,.02,.33),axis=(0,1,0),pole=(1,-1,.2),flip=1))
def legpg(g,m,t):
    BACKREST((-.10,.40),-52,.88,False,False)(g,m,t); g.box(P(0,.05,.25),(.36,.36,.08),Matrix.Rotation(math.radians(14),3,'X'),'pad',.03); a=(m.ank['l']+m.ank['r'])/2; f,u=-a[1],a[2]; R=Matrix.Rotation(math.radians(-45),3,'X'); n=(C(45),S(45)); c=(f+n[0]*.10-.06,u+n[1]*.10+.06); g.box(P(0,*c),(.66,.040,.52),R,'aco',.01); [g.box(P(0,c[0]-n[0]*.021+C(45)*k*.09,c[1]-n[1]*.021-S(45)*k*.09),(.56,.010,.012),R,'rubber',.003) for k in(-2,-1,0,1,2)]; g.viga(P(-.40,c[0]+.05,c[1]+.05),P(.40,c[0]+.05,c[1]+.05),.06,.07)
    for x in(-1,1):
        g.cyl(P(x*.40,.0,.12),P(x*.40,1.25,1.37),.026,'metal'); g.viga(P(x*.40,1.25,1.40),P(x*.40,1.25,.05),.06,.085); g.cyl(P(x*.34,c[0]+.09,c[1]+.09),P(x*.62,c[0]+.09,c[1]+.09),.02); [g.anilha(P(x*a_,c[0]+.09,c[1]+.09),(x,0,0),.19,.044) for a_ in(.45,.50)]; g.cyl(P(x*.33,-.02,.33),P(x*.33,.08,.33),.018,'rubber'); g.viga(P(x*.40,-.50,.04),P(x*.40,1.30,.04),.06,.075,'frame'); g.viga(P(x*.40,.0,.12),P(x*.40,-.12,.05),.05,.06,'frame')
    g.cyl(P(-.40,-.45,.05),P(.40,-.45,.05),.026,'frame'); g.cyl(P(-.40,1.25,1.37),P(.40,1.25,1.37),.026,'frame'); g.viga(P(0,-.46,.06),P(0,-.53,.62),.06,.08); g.viga(P(0,-.46,.12),P(0,.05,.20),.05,.06,'frame'); g.viga(P(-.40,.40,.05),P(.40,.40,.05),.05,.06,'frame')
ex('leg-press',vivo(legp,look=(-2,4,8),chest=(0,2)),legpg,103,10)
EX=dict(hip=(0,.66),lean=-12,chest=-12,look=-4,hand=dict(at=(.27,.02,.56),axis=(0,1,0),pole=(.6,-1,.1),flip=1)); KN=(.489,.665)
def exl(t,ext=True): a=(6+80*t) if ext else (86-84*t); return dict(EX,foot=dict(at=(.13,KN[0]+.495*S(a),KN[1]-.495*C(a)),free=16-20*(t if ext else 1-t),out=4,pole=(.02,.5,1)))
def exg(ext):
    def r(g,m,t):
        BACKREST((0,.66),-12,.78,False,False)(g,m,t); g.box(P(0,.16,.525),(.44,.56,.095),None,'pad',.035); a=m.ank['l']; f,u=-a[1],a[2]; d=(f-KN[0],u-KN[1]); L=math.hypot(*d); d=(d[0]/L,d[1]/L); n=(-d[1],d[0]) if ext else (d[1],-d[0]); c=(KN[0]+d[0]*(L-.06)+n[0]*.095,KN[1]+d[1]*(L-.06)+n[1]*.095); X=.335
        for x in(-1,1): g.viga(P(x*.23,-.74,.035),P(x*.23,.42,.035),.055,.07,'frame'); g.viga(P(x*.20,-.10,.455),P(x*.20,.42,.455),.045,.06)
        g.viga(P(-.23,.40,.035),P(.23,.40,.035),.055,.07,'frame'); g.viga(P(-.23,-.20,.035),P(.23,-.20,.035),.055,.07,'frame'); g.viga(P(0,.10,.45),P(0,.10,.06),.07,.12); g.viga(P(-.20,.10,.455),P(.20,.10,.455),.05,.06); g.viga(P(0,-.20,.455),P(0,-.20,.05),.055,.08)
        g.viga(P(0,-.13,.44),P(0,-.30,1.20),.06,.05); [g.box(P(x*.27,-.02,.56),(.022,.16,.03),None,'frame',.008) for x in(-1,1)]; [g.cyl(P(x*.27,-.07,.575),P(x*.27,.10,.575),.019,'rubber') for x in(-1,1)]; [g.tube([P(x*.20,.12,.455),P(x*.27,.12,.47),P(x*.27,.11,.575)],.014,'frame') for x in(-1,1)]
        # eixo no joelho: o disco gira com o braço, e o cabo desce dele até a torre
        g.viga(P(X-.05,.10,.455),P(X-.05,KN[0]+.02,KN[1]-.04),.045,.07); g.viga(P(.20,.10,.455),P(X-.05,.10,.455),.05,.06); g.came(P(X,*KN),.115); e=(KN[0]+d[0]*(L-.02),KN[1]+d[1]*(L-.02)); g.viga(P(X+.045,*KN),P(X+.045,KN[0]+d[0]*(L-.12),KN[1]+d[1]*(L-.12)),.035,.058); q=(KN[0]+d[0]*(L-.20),KN[1]+d[1]*(L-.20)); g.viga(P(X+.045,*q),P(X+.045,*c),.024,.040,'metal'); g.cyl(P(X+.02,*q),P(X+.085,*q),.012,'pino')
        [g.cyl(P(X+.015,KN[0]+S(k)*.085,KN[1]+C(k)*.085),P(X+.026,KN[0]+S(k)*.085,KN[1]+C(k)*.085),.008,'metal') for k in range(-60,75,30)]; g.cyl(P(.22,*c),P(X+.06,*c),.016,'metal'); g.rolo(-.23,.23,*c,.056)
        g.cable(P(X,KN[0]-.02,KN[1]-.112),P(X,.30,.13)); g.pulley(P(X,.28,.12),(1,0,0),.045); g.cable(P(X,.28,.077),P(X,-.76,.10)); g.viga(P(.23,.28,.05),P(X-.02,.28,.10),.04,.05,'frame')
        if not ext: g.rolo(-.22,.22,.36,.790,.05); g.viga(P(X-.05,.36,.80),P(X-.05,.30,.47),.035,.05); g.cyl(P(X-.05,.36,.79),P(.22,.36,.79),.016,'metal')
        g.tower(-.80,.10,1.52,.36); g.viga(P(.10,-.80,1.05),P(0,-.29,1.05),.05,.06,'frame')
    return r
ex('cadeira-extensora',vivo(lambda t:exl(t),lean=(1,-1),chest=(4,-2),look=(8,-3),shrug=(-2,3)),exg(True),50,8); ex('cadeira-flexora',vivo(lambda t:exl(t,False),lean=(-1,1),chest=(-1,3),look=(-2,6),shrug=(-2,3)),exg(False),62,2)
def lyc(t): a=2+104*t; k=(-.515,.60); return dict(hip=(-.03,.625),lean=88,chest=84,look=60,hand=dict(at=(.20,.66,.42),axis=(0,0,1),pole=(1,.2,-.6),flip=1),foot=dict(at=(.12,k[0]-.495*C(a),k[1]+.495*S(a)),free=18-22*t,out=2,pole=(0,.25,-1)))
def lycg(g,m,t):
    g.box(P(0,.30,.455),(.42,.92,.095),None,'pad',.035); g.box(P(0,-.32,.470),(.42,.42,.095),Matrix.Rotation(math.radians(4),3,'X'),'pad',.035); k=(-.515,.60); a=m.ank['l']; f,u=-a[1],a[2]; d=(f-k[0],u-k[1]); L=math.hypot(*d); d=(d[0]/L,d[1]/L); n=(d[1],-d[0]); c=(k[0]+d[0]*(L-.05)+n[0]*.09,k[1]+d[1]*(L-.05)+n[1]*.09); X=.325
    for x in(-1,1): g.viga(P(x*.16,-.48,.385),P(x*.16,.70,.385),.045,.06); g.viga(P(x*.24,-.55,.035),P(x*.24,1.10,.035),.055,.07,'frame')
    for f_ in(-.36,.52): g.viga(P(0,f_,.39),P(0,f_,.06),.07,.11); g.viga(P(-.24,f_,.035),P(.24,f_,.035),.055,.07,'frame'); g.viga(P(-.16,f_,.385),P(.16,f_,.385),.05,.05)
    g.viga(P(.16,-.40,.385),P(X-.05,-.40,.385),.05,.06); g.viga(P(X-.05,-.38,.385),P(X-.05,k[0]-.01,k[1]-.03),.045,.07); g.came(P(X,*k),.115); q=(k[0]+d[0]*(L-.19),k[1]+d[1]*(L-.19)); g.viga(P(X+.045,*k),P(X+.045,k[0]+d[0]*(L-.11),k[1]+d[1]*(L-.11)),.035,.058); g.viga(P(X+.045,*q),P(X+.045,*c),.024,.040,'metal'); g.cyl(P(X+.02,*q),P(X+.085,*q),.012,'pino'); g.cyl(P(.20,*c),P(X+.06,*c),.016,'metal'); g.rolo(-.21,.21,*c,.055)
    g.cable(P(X,k[0]+.02,k[1]-.112),P(X,-.30,.13)); g.pulley(P(X,-.28,.12),(1,0,0),.045); g.cable(P(X,-.28,.077),P(X,1.14,.10)); g.viga(P(.24,-.28,.05),P(X-.02,-.28,.10),.04,.05,'frame'); g.tower(1.22,.10,1.40,.36)
    HANDLES((0,0,1),.06)(g,m,t); [g.tube([P(x*.16,.60,.385),P(x*.20,.66,.36),P(x*.20,.66,.40)],.014,'frame') for x in(-1,1)]
ex('mesa-flexora',vivo(lyc,chest=(0,-3),look=(6,-6)),lycg,118,14)
CHAO=.205 # a barra parada no chão, na altura do raio da anilha
def pega(p,u=CHAO,lo=.40,hi=.95):
    """Desce o quadril até a mão, com o braço esticado, chegar na altura u."""
    x=acha(lambda x:dict(p,hip=(p['hip'][0],x)),u,lo,hi,med=lambda:float(OS.grip['l'][2])); return dict(p,hip=(p['hip'][0],x))
DF=dict(at=(.13,-.02,F),out=10); DL=dict(hip=(-.335,.6),lean=61,chest=56,look=24,foot=DF); DM=dict(hip=(-.285,.92),lean=55,chest=50,look=26,foot=DF); DU=dict(hip=(0,HIP),lean=-1,chest=-4,look=0,foot=DF)
# primeiro as pernas empurram o chão com as costas no mesmo ângulo; passando do joelho, o quadril vai para a frente
def terra(peg,u=CHAO): return keys((0,pega(dict(DL,hand=peg(.085)),u)),(.45,dict(DM,hand=peg(.13))),(1,dict(DU,hand=peg(.185))))
ex('levantamento-terra',terra(lambda f:pend(.285,f,pole=(.3,-1,0))),BB(),125,10)
ex('levantamento-terra-com-halteres',terra(lambda f:pend(.29,f-.03,axis=(.25,1,0),flip=1,pole=(.3,-1,0)),.27),DB((0,1,0)),125,10)
HN=dict(hip=(-.25,1.005),lean=74,chest=70,look=46)
hinge=lambda peg,f0,f1:vivo(ab(dict(STAND,hand=peg(f0)),dict(HN,hand=peg(f1))),hf=(0,-.022,0),hu=(-.004,.0,.0),chest=(-3,-2,2),look=(0,4,0),shrug=(-3,-5)) # quadril para trás, joelho quase parado, peso rente à perna
ex('stiff',hinge(lambda f:pend(.285,f),.185,.135),BB(),122,10)
ex('stiff-com-halteres',hinge(lambda f:pend(.21,f),.225,.17),DB(),122,10)
ex('stiff-com-kettlebell',hinge(lambda f:pend(.045,f,166),.225,.19),KB1,122,10)
XC=dict(at=(-.13,.155,-.13),axis=(.3,0,1),pole=(1,.35,-1),flip=1,rel=1,dir=(-1,.1,.3),curl=OPEN,thumb=(0,0,0),off=.02)
def bex(t): h=(.06,1.0); return dict(hip=h,lean=126-80*t,chest=134-90*t,look=120-88*t,foot=dict(at=(.10,h[0]-.98*S(44),h[1]-.98*C(44)),free=0,out=4,pole=(0,1,-1)),hand=XC,hand2=dict(XC,at=(-.13,.185,-.09)))
def bexg(g,m,t): R=Matrix.Rotation(math.radians(45),3,'X'); [g.box(P(x*.12,.07,.80),(.19,.09,.24),R,'pad',.03) for x in(-1,1)]; g.cyl(P(0,.12,.74),P(0,.16,.03),.03,'frame'); g.cyl(P(0,.16,.05),P(0,-.85,.05),.028,'frame'); a=m.ank['l']; f,u=-a[1],a[2]; [g.cyl(P(-.24,f+x[0],u+x[1]),P(.24,f+x[0],u+x[1]),.045,'pad',bev=.02) for x in((-.07,.13),)]; g.cyl(P(0,f-.07,u+.13),P(0,-.80,.05),.024,'frame'); g.box(P(0,f+.10,u-.10),(.46,.24,.03),Matrix.Rotation(math.radians(45),3,'X'),'frame',.01); g.cyl(P(0,f+.1,u-.1),P(0,-.45,.05),.024,'frame'); g.cyl(P(-.26,.16,.03),P(.26,.16,.03),.026,'frame'); g.cyl(P(-.26,-.85,.03),P(.26,-.85,.03),.026,'frame')
ex('extensao-lombar',bex,bexg,128,14)
def hip(t):
    # as escápulas ficam apoiadas no banco e o corpo gira em volta delas
    a=-56-43*t; d=(-S(a),-C(a)); s=(-.43-.13*d[0]-.112*d[1],.445-.099*t-.13*d[1]+.112*d[0]); h=(s[0]+.5*d[0],s[1]+.5*d[1]); return dict(hip=h,lean=a,chest=mix(-62,-84,t),look=mix(-32,-46,t),foot=dict(at=(.17,.45,F),out=12),hand=bar(.34,h[0]+.02,h[1]+.145,(1,-1,.3)))
def hipb(g,m,t): g.box(P(0,-.50,.375),(.95,.30,.085),None,'pad',.03); [(g.cyl(P(x,-.50,.34),P(x,-.50,.03),.026,'frame'),g.cyl(P(x,-.70,.03),P(x,-.30,.03),.024,'frame')) for x in(-.35,.35)]
ex('elevacao-pelvica',vivo(hip,look=(4,0,-2)),both(hipb,lambda g,m,t:(g.barbell(P(0,*m.gripfu)),g.cyl(P(-.17,*m.gripfu),P(.17,*m.gripfu),.045,'pad',bev=.015))),106,4)
def hipm(g,m,t):
    hipb(g,m,t); f,u=m.gripfu; g.cyl(P(-.24,f,u),P(.24,f,u),.055,'pad',bev=.02); g.cyl(P(-.44,f,u),P(.44,f,u),.016)
    for x in(-1,1): g.tube([P(x*.44,-.85,.32),P(x*.44,(f-.85)/2,(u+.32)/2+.04),P(x*.44,f,u)],.024,'frame'); g.ball(P(x*.44,-.85,.32),.045,'frame'); g.cyl(P(x*.44,-.85,.32),P(x*.44,-.85,.03),.028,'frame'); [g.anilha(P(x*a_,f-.10,u-.01),(x,0,0),.17,.046) for a_ in(.53,.58)]
    g.viga(P(-.50,-.85,.045),P(.50,-.85,.045),.055,.07,'frame'); [g.viga(P(x*.44,-.85,.045),P(x*.44,.70,.045),.055,.07,'frame') for x in(-1,1)]; g.box(P(0,.50,.016),(.86,.42,.03),None,'aco',.01); g.tube([P(-.24,f-.02,u+.05),P(0,f-.02,u+.075),P(.24,f-.02,u+.05)],.012,'rubber')
ex('elevacao-pelvica-na-maquina',vivo(hip,look=(4,0,-2)),hipm,58,8)
def abd(t): a=6+36*t; k=.118+.489*S(a); f=.489*C(a); return dict(EX,hip=(0,.60),hand=dict(EX['hand'],at=(.27,-.10,.50)),foot=dict(at=(k,f+.10,.16),out=a*.55,pitch=-4,pole=(S(a)*1.0,C(a),.9)))
def abdg(inn):
    def r(g,m,t):
        SB(g,m,t); 
        for x,q in((1,'l'),(-1,'r')):
            k=Vector(m.knee[q]); o=Vector((x*(.085 if not inn else -.085),.07,0)); c=k+o; g.box(c,(.05,.20,.15),None,'pad',.022); p0=P(x*.12,.06,.40); g.came(p0,.07,(0,0,1)); p1=Vector((c.x+x*(.05 if not inn else -.05),c.y,.40)); g.viga(p0,p1,.045,.06); g.viga(p1,Vector((p1.x,p1.y,c.z+.03)),.035,.05); g.viga(p1,Vector((p1.x,p1.y-.02,c.z)),.03,.04,'metal') if False else None
            pe=P(x*abs(m.ank[q][0]),-m.ank[q][1]+.05,.055); g.box(pe,(.13,.28,.03),None,'aco',.01); g.viga(Vector((p1.x,p1.y,.39)),Vector((pe.x,pe.y+.10,.07)),.03,.045,'frame')
        STACK(-.62)(g,m,t); [(g.cyl(P(x*.27,-.16,.50),P(x*.27,-.04,.50),.019,'rubber'),g.tube([P(x*.12,-.02,.42),P(x*.27,-.02,.42),P(x*.27,-.04,.50)],.013,'frame')) for x in(-1,1)]
    return r
ex('cadeira-abdutora',vivo(lambda t:abd(t),chest=(2,-2),look=(6,-2),shrug=(-2,2)),abdg(False),62,15); ex('cadeira-adutora',vivo(lambda t:abd(1-t),chest=(-2,3),look=(-2,6),shrug=(-2,2)),abdg(True),22,14)
def calf(t,lean=0,u0=.1175,**k):
    p=-14+54*t; b=(.10,u0); an=(b[0]-.145*C(p),u0+(pisa(p) if p>0 else .079+.150*S(p))); return dict(hip=(an[0]*.5,an[1]+.981),lean=lean,chest=lean,look=0,foot=dict(at=(.12,*an),pitch=p,toe=-max(0,p),out=6),**k)
STEP=lambda g,m,t:g.box(P(0,.16,.06),(.62,.26,.115),None,'frame',.015)
def calfm(g,m,t):
    STEP(g,m,t); STACK(.72,0,1.95)(g,m,t); s=m.sh['l']; u=s[2]+.075
    for x in(-1,1): g.box(P(x*.17,-s[1]+.02,u),(.12,.26,.07),None,'pad',.028); g.tube([P(x*.17,-s[1]+.12,u),P(x*.17,.40,u+.02),P(x*.13,.70,1.45)],.022,'frame')
    g.cyl(m.grip['l'],m.grip['r'],.018,'rubber')
ex('panturrilha-em-pe',vivo(lambda t:calf(t,hand=dict(at=(.17,.36,1.60+.10*t),axis=(0,0,1),pole=(.7,.0,-1),flip=1)),chest=(2,-2),look=(5,-4)),lambda g,m,t:(STEP(g,m,t),STACK(.72,0,1.95)(g,m,t),[(g.box(P(x*.17,-m.sh['l'][1]+.02,m.sh['l'][2]+.085),(.12,.26,.07),None,'pad',.028),g.tube([P(x*.17,-m.sh['l'][1]+.12,m.sh['l'][2]+.085),P(x*.17,.42,m.sh['l'][2]+.09),P(x*.13,.70,1.50)],.022,'frame'),g.cyl(Vector(m.grip['l' if x>0 else 'r'])-Vector((0,0,.07)),Vector(m.grip['l' if x>0 else 'r'])+Vector((0,0,.09)),.018,'rubber')) for x in(-1,1)]),142,8)
ex('panturrilha-em-pe-com-halteres',vivo(lambda t:calf(t,hand=sob(.31)),chest=(2,-2),look=(5,-4),shrug=(-3,2)),both(STEP,DB((0,1,0))),142,8)
ex('panturrilha-em-pe-no-smith',vivo(lambda t:calf(t,3,hand=BK),look=(5,-4)),both(STEP,SMITH(-.10,True,2.36)),142,6,claro=1)
def scalf(t): p=-14+48*t; b=(.55,.14); an=(b[0]-.145*C(p),b[1]+(pisa(p) if p>0 else .079+.150*S(p))); return dict(hip=(0,.60),lean=2,chest=2,look=6,foot=dict(at=(.12,*an),pitch=p,toe=-max(0,p),out=4),hand=dict(at=(.12,.40,an[1]+.63),axis=(1,0,0),pole=(1,-1,.0),flip=-1))
def scalfg(g,m,t):
    g.box(P(0,0,.465),(.34,.36,.08),None,'pad',.03); g.cyl(P(0,0,.03),P(0,0,.43),.03,'frame'); g.cyl(P(0,0,.05),P(0,.95,.05),.028,'frame'); g.box(P(0,.60,.09),(.52,.18,.10),None,'frame',.015); k=(m.knee['l']+m.knee['r'])/2; f,u=-k[1]-.09,k[2]+.105; g.cyl(P(-.24,f,u),P(.24,f,u),.05,'pad',bev=.02); h=m.gripfu; g.cyl(P(-.20,*h),P(.20,*h),.016); g.cyl(P(0,f,u),P(0,*h),.02,'frame'); g.tube([P(0,.95,.50),P(0,.72,.60),P(0,f,u)],.024,'frame'); g.cyl(P(0,.95,.05),P(0,.95,.50),.028,'frame'); g.cyl(P(-.30,.80,.62),P(.30,.80,.62),.016); [g.anilha(P(x*.17,.80,.62),(x,0,0),.15,.05) for x in(-1,1)]; g.cyl(P(-.26,.95,.03),P(.26,.95,.03),.026,'frame')
ex('panturrilha-sentada',vivo(scalf,lean=(1,-1),chest=(4,-2),look=(6,-3)),scalfg,118,8)
# ---- abdômen
EAR=dict(at=(.115,.02,.20),axis=(.2,-.3,1),pole=(1,.25,.35),flip=1,rel=1,dir=(-.6,-.3,.5),curl=(22,28,18),thumb=(0,0,0),off=.015)
CR=dict(hip=(0,.115),lean=-90,chest=-86,look=-74,foot=dict(at=(.13,.52,F),out=8,pole=(.06,.1,1)),hand=EAR)
ex('abdominal',keys((0,CR),(.45,dict(CR,lean=-89,chest=-66,look=-44)),(1,dict(CR,lean=-82,chest=-42,look=-22))),None,62,26); ex('sit-up',keys((0,CR),(.3,dict(CR,lean=-86,chest=-58,look=-36)),(.65,dict(CR,lean=-52,chest=-16,look=2)),(1,dict(CR,lean=-12,chest=14,look=22))),None,62,26)
KNE=dict(hip=(-.06,.55),foot=dict(at=(.12,-.52,.085),free=85,out=2,pole=(0,.7,-1)))
CH=dict(at=(.095,.15,.20),axis=(0,.2,1),pole=(.6,.6,-1),flip=1,rel=1)
def ccg(g,m,t): CABLE(.88,1.95,'rope',-.30)(g,m,t)
ex('abdominal-na-polia',keys((0,dict(KNE,hip=(-.09,.55),lean=6,chest=6,look=8,hand=CH)),(.5,dict(KNE,hip=(-.09,.55),lean=14,chest=46,look=62,hand=CH)),(1,dict(KNE,hip=(-.06,.55),lean=29,chest=82,look=98,hand=CH))),ccg,68,10)
def sobe(t):
    """As pernas sobem em arco, quase esticadas, até passar da linha do quadril."""
    a=-3+99*t; h=(.03*t,HG['hip'][1]+.004*t); return dict(HG,hip=h,lean=-12*t,chest=-5*t,foot=dict(at=(.07,h[0]+.968*S(a),h[1]-.968*C(a)),free=35,out=2,pole=(0,C(a),S(a))))
def ergue(f,d=.14):
    """O mesmo movimento, d metros mais alto."""
    z=lambda x:x if 'at' not in x or 'rel' in x else dict(x,at=(x['at'][0],x['at'][1],x['at'][2]+d))
    return lambda t:(lambda p:dict(p,hip=(p['hip'][0],p['hip'][1]+d),**{k:z(p[k]) for k in('foot','foot2','hand','hand2') if k in p}))(f(t))
ex('elevacao-de-pernas',ergue(vivo(sobe,chest=(-2,0,6),look=(-2,8),shrug=(4,-2))),BAR(2.50,.62),58,4)
ex('prancha',vivo(lambda t:dict(PLANK(.402+.010*t),hand=sag(0,90-1.5*t,2,para=(-.1,1,0),axis=(0,0,1),flip=1)),chest=(-1,2),look=(0,4),reach=(4,12)),None,58,14)
# ---- funcionais
SQA=dict(SQ,lean=2,chest=2)
SOLTA=dict(curl=OPEN,thumb=(0,0,0))
ex('agachamento',vivo(ab(dict(SQA,hand=sag(4,164,7,neutro=1,flip=1,**SOLTA)),dict(DN,hip=(-.29,.55),lean=38,chest=30,hand=sag(84,166,0,neutro=1,flip=1,**SOLTA))),**AGACHA),None,42,8)
JUP=dict(hip=(0,1.312),lean=0,chest=-3,look=-4,foot=dict(at=(.13,-.03,.33),pitch=52,out=8,toe=-6,pole=(.24,1,0)),hand=sag(-20,166,12,neutro=1,flip=1,**SOLTA))
JDN=dict(hip=(-.27,.60),lean=42,chest=34,look=8,foot=dict(at=(.17,0,F),pitch=0,out=16,toe=0,pole=(.24,1,0)),hand=sag(38,62,8,para=(-.55,.2,1),neutro=1,flip=1,**SOLTA))
JEX=dict(hip=(.01,1.085),lean=4,chest=0,look=0,foot=dict(at=(.15,-.02,.148),pitch=34,out=12,toe=-34,pole=(.24,1,0)),hand=sag(-6,150,11,neutro=1,flip=1,**SOLTA))
ex('agachamento-com-salto',keys((0,JDN),(.3,dict(JDN,hip=(-.17,.80),lean=30,chest=24,look=4,hand=sag(20,100,9,neutro=1,flip=1,**SOLTA))),(.62,JEX),(1,JUP)),None,42,8)
FK=lambda t:0
PX=dict(dir=(0,0,-1)); VR=dict(dir=(0,1,0)); AP=dict(dir=(0,-.5,.87)); AL=dict(dir=(0,-.25,1))
apoio=lambda p,s=.30:fixa(dict(p,hand=rel(s,.10,.02,(.25,1,-.35),**AP))) # barra nos ombros, cotovelo alto
FS=dict(hip=(-.25,.55),lean=26,chest=16,look=2,foot=SF); EMP=dict(hip=(.01,1.058),lean=0,chest=-3,look=0,foot=SF); 
ex('thruster',liso(keys((0,OMBRO(dict(FS),.30)),(.25,OMBRO(dict(mix(FS,EMP,.5)),.30)),(.46,OMBRO(dict(EMP),.30)),(.54,dict(EMP,chest=-4,look=-3,hand=QUEIXO(.30))),(.64,dict(EMP,chest=-5,look=-4,hand=SAI(.31))),(.80,dict(EMP,chest=-4,look=-3,hand=TESTA(.32))),(1,solto(dict(EMP,chest=0,hand=cima(.33,.035)),.33,(0,-.25,1))))),BB(),32,6)
BL=lambda f,u,s=.13:dict(at=(s,f,u),axis=(0,.3,1),pole=(.8,.1,-1),flip=1,curl=(26,28,20),thumb=(0,0,0),off=.0)
WB=dict(FS,look=0,hand=BL(.26,.93)); WS=dict(EMP,look=-12,hand=BL(.27,1.45)); WU=dict(hip=(0,1.10),lean=0,chest=-4,look=-26,foot=dict(SF,at=(.20,0,pisa(28)),pitch=28,toe=-28),hand=BL(.19,2.21))
ex('wall-ball',keys((0,WB),(.55,WS),(1,WU)),lambda g,m,t:g.ball((Vector(m.grip['l'])+Vector(m.grip['r']))/2+Vector((0,-.03,.02)),.135,'rubber'),38,6)
ex('kettlebell-swing',keys((0,dict(hip=(-.30,.95),lean=62,chest=58,look=34,foot=dict(at=(.22,0,F),out=16),hand=sag(-44,150,0,s=.035))),(.5,dict(hip=(-.07,1.035),lean=16,chest=14,look=8,foot=dict(at=(.22,0,F),out=16),hand=sag(34,148,0,s=.035))),(1,dict(hip=(.02,1.052),lean=-3,chest=-5,look=0,foot=dict(at=(.22,0,F),out=16),hand=sag(84,148,0,s=.035)))),lambda g,m,t:g.kettle((Vector(m.grip['l'])+Vector(m.grip['r']))/2,down=tuple((Vector(m.grip['l'])+Vector(m.grip['r'])-Vector(m.sh['l'])-Vector(m.sh['r'])).normalized())),70,8)
BX=lambda f,u,p=0:dict(at=(.14,f,u),pitch=p,out=8,toe=0)
ARMS=lambda flx,cot,abd=12:sag(flx,cot,abd,neutro=1,flip=1,**SOLTA)
ex('box-jump',keys((0,dict(hip=(-.56,.68),lean=46,chest=38,look=6,foot=BX(-.28,F),hand=ARMS(-80,158))),(.27,dict(hip=(-.27,1.035),lean=20,chest=13,look=0,foot=dict(at=(.14,-.31,.17),pitch=38,out=8,toe=-38),hand=ARMS(12,158))),(.6,dict(hip=(-.02,1.34),lean=20,chest=14,look=6,foot=BX(.16,.66,18),hand=ARMS(74,112))),(1,dict(hip=(.29,1.06),lean=38,chest=30,look=4,foot=BX(.56,.58),hand=ARMS(58,104)))),lambda g,m,t:(g.box(P(0,.62,.25),(.62,.62,.50),None,'pad',.012),),62,8)
def corda_(g,m,a):
    """Corda de pular: em 90 graus está no alto, em 180 na frente do corpo e em 270 debaixo dos pés."""
    l,q=Vector(m.grip['l']),Vector(m.grip['r']); c=(l+q)/2; pts=[l]
    for k in range(1,12):
        x=math.cos(math.pi*k/12); r=.98*math.sin(math.pi*k/12)**.6; pts.append(Vector((x*.52,c.y+r*C(a),c.z+.02+r*S(a)*(1.0 if S(a)<0 else 1.12))))
    pts.append(q); g.tube(pts,.007,'band'); [g.cyl(Vector(m.grip[k])+Vector((0,.07,0)),Vector(m.grip[k])-Vector((0,.07,0)),.014,'rubber') for k in 'lr']
rope=lambda g,m,t:corda_(g,m,720*t+90) # passa duas vezes debaixo dos pés em cada pulo
ex('double-under',lambda t:(lambda h:dict(hip=(0,1.045+h),lean=3,chest=3,look=0,foot=dict(at=(.07,-.01,.150+h),pitch=36,out=6,toe=-36*(1-h/.22)),hand=sag(-2,108,10,para=(.38,1,0),axis=(0,1,0),flip=1)))(.22*S(180*t)),rope,30,6)
TT_=[(i/4,acha(lambda x:dict(HG,hip=(.20*i/4,1.45-x),lean=-45*i/4,chest=-40*i/4),168,-.25,.45)) for i in range(5)]
def ttb(t):
    """O tronco vai para trás, com o braço esticado, e as pernas sobem em arco até o pé tocar a barra."""
    a=-4+194*t; h=(.20*t,1.45-curva(t,TT_)); r=.968-.022*t
    return dict(HG,hip=h,lean=-45*t,chest=-40*t,look=-8-14*t,foot=dict(at=(.07,h[0]+r*S(a),h[1]-r*C(a)),free=40-20*t,out=2,pole=(0,C(a),S(a))))
ex('toes-to-bar',ergue(ttb),BAR(2.50,.80),48,4)
MF=dict(at=(.06,-.06,1.48),free=40,out=2); MT=lambda x:dict(hip=(-.05,x),lean=8,chest=7,look=4,foot=dict(MF,at=(.06,-.12,x-.96)),hand=bar(.33,0,2.36,(.5,-1,.1))); MU=MT(acha(MT,170,2.1,2.7))
ex('muscle-up',liso(keys((0,HG),(.42,dict(hip=(-.14,1.76),lean=-4,chest=-10,look=-6,foot=dict(at=(.06,.02,.86),free=40,out=2),hand=bar(.35,0,2.36,(.6,-.5,-1)))),(.64,dict(hip=(-.20,2.02),lean=24,chest=22,look=6,foot=dict(at=(.06,.06,1.10),free=40,out=2),hand=bar(.34,0,2.36,(.6,-1,.35)))),(1,MU))),BAR(2.36,.70),35,4)
HS=lambda su:dict(hip=(0,su+.5),lean=180,chest=180,look=196,foot=dict(at=(.07,.02,su+.5+.975),free=55,out=2,pole=(0,-1,.0)),hand=dict(at=(.31,-.08,.0),axis=(1,0,0),pole=(.6,.9,.2),flip=1,dir=(0,-1,0),curl=FLAT,thumb=(-10,0,0),off=.036)); HT=acha(HS,169,.45,.80)
ex('handstand-push-up',lambda t:mix(HS(.385),HS(HT),t),None,150,4)
PE_=dict(at=(.15,-.02,F),out=16,pitch=0,toe=0,pole=(.24,1,0)); AG=dict(at=(.22,0,F),out=20,pitch=0,toe=0,pole=(.24,1,0)); FLR=dict(hip=(-.33,.6),lean=55,chest=49,look=18,foot=PE_)
EXTN=dict(hip=(.03,1.10),lean=-6,chest=-9,look=-2,foot=dict(at=(.15,-.03,.147),out=12,pitch=34,toe=-34,pole=(.24,1,0)))
LG=lambda s,f,**k:pend(s,f,pole=(1,-.7,.1),**k); estica=lambda s:solto(dict(EXTN,hand=LG(s,.17)),s)
def puxa(s,tc,depois,f2=0):
    """Do chão à ponta do pé com o braço esticado e a barra rente à perna; só então o corpo entra debaixo dela."""
    F2=lambda p:dict(p,foot2=dict(p['foot'])) if f2 else p
    a=keys((0,F2(pega(dict(FLR,hand=LG(s,.085))))),(.5,F2(dict(DM,hip=(-.27,.90),lean=50,chest=45,foot=PE_,hand=LG(s,.125)))),(1,F2(dict(EXTN,hand=LG(s,.17))))); b=keys((0,F2(estica(s))),*[((t-tc)/(1-tc),p) for t,p in depois])
    return lambda t:a(t/tc) if t<=tc else b((t-tc)/(1-tc))
ex('snatch',liso(puxa(.50,.42,[(.58,dict(hip=(-.05,1.0),lean=6,chest=3,look=0,foot=dict(AG,at=(.18,-.01,F+.02)),hand=via((1,-.10,-.10),(.02,.45,-.9),(0,.5,-.85))(.50))),(.70,dict(hip=(-.12,.86),lean=13,chest=9,look=1,foot=AG,hand=via((1,.02,-.12),(.05,.75,.62),(0,.5,.85))(.50))),(.83,dict(hip=(-.19,.68),lean=24,chest=16,look=4,foot=AG,hand=via((.95,.10,.32),(-.05,.05,1),(0,-.1,1))(.50))),(1,solto(dict(hip=(-.25,.53),lean=33,chest=22,look=6,foot=AG,hand=cima(.50,.05,pole=(.8,.2,-.6))),.50))])),BB(),34,6)
CLN=dict(hip=(-.25,.57),lean=26,chest=16,look=2,foot=AG)
ex('clean',liso(puxa(.30,.40,[(.56,dict(hip=(-.05,1.0),lean=6,chest=2,look=0,foot=dict(AG,at=(.18,-.01,F+.02)),hand=ALTA(.30))),(.69,dict(hip=(-.11,.88),lean=12,chest=6,look=0,foot=AG,hand=VOLTA_(.30))),(.80,dict(hip=(-.17,.74),lean=18,chest=10,look=0,foot=AG,hand=BAIXO(.30))),(.86,dict(hip=(-.21,.67),lean=22,chest=13,look=0,foot=AG,hand=CHEGA(.30))),(.93,OMBRO(dict(hip=(-.23,.62),lean=24,chest=14,look=1,foot=AG),.30)),(1,OMBRO(dict(CLN),.30))])),BB(),34,6)
JR=dict(hip=(.0,1.044),lean=0,chest=-3,look=0,foot=dict(PE_),foot2=dict(PE_))
ex('clean-and-jerk',liso(puxa(.31,.25,[(.35,dict(JR,hip=(-.03,1.03),lean=4,chest=1,hand=ALTA(.31))),(.42,dict(JR,hip=(-.05,.99),lean=5,chest=1,hand=VOLTA_(.31))),(.48,dict(JR,hip=(-.05,.985),lean=5,chest=0,hand=BAIXO(.31))),(.52,dict(JR,hip=(-.02,1.02),lean=2,chest=-2,hand=CHEGA(.31))),(.57,OMBRO(dict(JR),.31)),(.66,OMBRO(dict(JR,hip=(-.02,.985),lean=1,chest=-2),.31)),(.71,dict(JR,hip=(-.01,1.03),chest=-4,look=-3,hand=QUEIXO(.31))),
 (.76,dict(JR,hip=(0,1.045),chest=-5,look=-4,foot=dict(PE_,at=(.13,.10,F)),foot2=dict(PE_,at=(.14,-.14,.119),pitch=18,toe=-18),hand=SAI(.32))),(.86,dict(JR,hip=(0,.98),chest=-4,look=-3,foot=dict(PE_,at=(.12,.24,F)),foot2=dict(PE_,at=(.13,-.34,.144),pitch=32,toe=-32),hand=TESTA(.32))),
 (1,solto(dict(hip=(0,.90),lean=0,chest=0,look=0,foot=dict(at=(.12,.36,F),out=8,pitch=0,toe=0,pole=(.1,1,0)),foot2=dict(at=(.12,-.50,.162),out=6,pitch=46,toe=-46,pole=(.1,1,0)),hand=cima(.33,.035)),.33,(0,-.25,1)))],1)),BB(),34,6)
M['deadlift']=dict(M['levantamento-terra']); 
def clm(t):
    p=PLANK(.62,hand=FL(.23,.50)); a=dict(p['foot']); b=dict(at=(.10,.02,.170),pitch=58,out=2,toe=-58,pole=(0,.5,-1)); p['hip']=(p['hip'][0],p['hip'][1]+.05); v=math.sin(math.pi*t); p['hip']=(p['hip'][0],p['hip'][1]+.02*v); f1,f2=mix(a,b,t),mix(b,a,t) # na troca, os dois pés saem do chão
    for f in(f1,f2): f['at']=(f['at'][0],f['at'][1],f['at'][2]+.10*v)
    return dict(p,lean=p['lean']+6+7*v,foot=f1,foot2=f2)
ex('mountain-climber',clm,None,56,14)
JK=lambda s,f,u,p:dict(at=(s,f,u),axis=(0,1,0),pole=p,flip=1,curl=OPEN,thumb=(0,0,0))
def jack(t):
    h=.12*S(180*t); a=.095+.33*t; return dict(hip=(0,pisa(16)+math.sqrt(.980**2-(a-.118)**2)+h),lean=0,chest=0,look=0,foot=dict(at=(a,0,pisa(16)+h),pitch=16,toe=-16,out=10+10*t),hand=lado(8+168*t,6,166-12*t,para=(-t,1-t,0),neutro=0,**SOLTA))
ex('polichinelo',jack,None,12,4)
def ciclo(x,k):
    """Curva fechada que passa pelos pontos (fração do ciclo, valor), lisa nas emendas."""
    x%=1; n=len(k); i=max(j for j in range(-1,n) if (k[j][0]-(1 if j<0 else 0))<=x); P_=lambda j:(k[j%n][0]+(j//n),k[j%n][1])
    (x0,y0),(x1,y1),(x2,y2),(x3,y3)=(P_(i+d) for d in(-1,0,1,2)); m1,m2=(y2-y0)/(x2-x0),(y3-y1)/(x3-x1); h=x2-x1; u=(x-x1)/h
    return y1*(2*u**3-3*u*u+1)+h*m1*(u**3-2*u*u+u)+y2*(3*u*u-2*u**3)+h*m2*(u**3-u*u)
# corrida: ângulo da coxa, dobra do joelho e ponta do pé ao longo de uma passada; 0 é o pé tocando o chão
COXA=[(0,31),(.10,20),(.20,2),(.30,-17),(.38,-24),(.48,-12),(.60,20),(.72,46),(.80,52),(.90,43)]
PISO=[(0,-9),(.06,-1),(.12,0),(.20,6),(.28,30),(.36,58)] # inclinação do pé no chão
QUADRIL=[(0,.996),(.24,.976),(.40,.984),(.56,1.003),(.72,1.020),(.86,1.030)]
def apoio(x):
    """Joelho e ponta do pé para pisar no chão no ponto x da passada."""
    p=ciclo(x,PISO+[(.70,0)]) if x>0 else -9; th=ciclo(x,COXA); g=-math.degrees(math.acos(min(1,(ciclo(2*x,QUADRIL)-pisa(p)-.489*C(th))/.497))); return th-g,p+g
JOELHO=[(x,apoio(x)[0]) for x in(0,.06,.12,.20,.28,.36)]+[(.46,52),(.58,98),(.66,106),(.76,84),(.88,40),(.95,22)]
PE=[(x,apoio(x)[1]) for x in(0,.06,.12,.20,.28,.36)]+[(.42,30),(.52,18),(.70,4),(.88,-4)]
def run(t):
    LT,LC,LU,LL=.489,.497,.292,.286; u0=ciclo(2*t,QUADRIL)
    def perna(x):
        x%=1; th,k=ciclo(x,COXA),ciclo(x,JOELHO); g=th-k; p=-g+ciclo(x,PE); f=LT*S(th)+LC*S(g); return dict(at=(.095-.02*max(0,S(th)),f,u0-LT*C(th)-LC*C(g)),pitch=p,out=4,toe=-max(0,p)*min(1,max(0,(.44-x)/.08)),pole=(.04,1,.25),up=(0,S(g),C(g)))
    def braco(x):
        c=C(360*(x-.80)); al=-10+44*c; be=96+13*c; ff=al+be; s=.235+.03*(1-c)/2-.115*(1+c)/2; r=LL+.085
        return dict(at=(s,LU*S(al)+r*S(ff),-LU*C(al)-r*C(ff)),axis=(.12,C(ff),S(ff)),pole=(.55,-1,-.35),flip=1,rel=1,curl=(66,84,48),fist=1)
    return dict(hip=(0,u0),lean=7,chest=9,look=1,twist=-9*C(360*(t-.80)),face=0,foot=perna(t+.5),foot2=perna(t),hand=braco(t),hand2=braco(t+.5))
ex('corrida',run,None,64,5)
ERG=dict(look=2,foot=dict(at=(.12,.74,.32),pitch=-48,out=4,up=(0,S(48),C(48)),pole=(.15,.2,1)))
def ergg(g,m,t): h=M['remo']['pose'](t)['hip']; g.cyl(P(0,-.75,.20),P(0,1.40,.28),.03,'metal'); g.box(P(0,h[0],h[1]-.125),(.30,.26,.06),None,'pad',.025); g.cyl(P(-.05,1.42,.42),P(.05,1.42,.42),.24,'rubber',bev=.02); g.cyl(P(-.055,1.42,.42),P(.055,1.42,.42),.15,'frame',bev=.01); [g.box(P(x*.13,.84,.30),(.12,.03,.28),Matrix.Rotation(math.radians(-42),3,'X'),'rubber',.01) for x in(-1,1)]; f,u=m.gripfu; g.cyl(P(-.24,f,u),P(.24,f,u),.016); g.cable(P(0,f,u),P(0,1.34,.62)); g.cyl(P(-.25,-.72,.03),P(.25,-.72,.03),.026,'frame'); g.cyl(P(0,-.72,.03),P(0,-.72,.20),.026,'frame'); g.cyl(P(-.25,1.42,.05),P(.25,1.42,.05),.026,'frame'); g.cyl(P(0,1.42,.05),P(0,1.42,.20),.026,'frame')
RM=lambda hf,le,**h:fixa(dict(ERG,hip=(hf,.40),lean=le,chest=le,**h))
ex('remo',liso(keys((0,RM(.16,28,hand=sag(80,170,2,s=.20))),(.48,RM(-.15,20,hand=sag(74,170,2,s=.20))),(.68,RM(-.235,2,hand=sag(66,166,2,s=.20))),(1,dict(ERG,hip=(-.235,.40),lean=-20,chest=-18,hand=bar(.20,-.17,.72,(.5,-1,-.1)))))),ergg,58,10)
CF=dict(at=(.07,.23,.52),free=30,out=4,pole=(.35,1,.2)); CO=dict(hip=(-.12,1.02),lean=6,chest=2,look=-14,foot=CF); cg=lambda:dict(axis=(0,0,1),flip=1)
CO=fixa(dict(CO,hand=dict(pend=(.0,.20),cima=1,cot=166,pole=(1,-.2,-.3),axis=(0,0,1),flip=1,dir=(-.5,1,0)))); CU=CO['hand']['at'][2]
def climb(t): return mix(dict(CO,hand2=dict(at=(0,.20,CU-.13),axis=(0,0,1),dir=(-.5,1,0),pole=(1,-.2,-.5),flip=1)),dict(hip=(-.07,1.46),lean=-2,chest=-6,look=-12,foot=CF,hand=dict(at=(0,.20,CU),axis=(0,0,1),dir=(-.5,1,0),pole=(1,-.35,-.8),flip=1),hand2=dict(at=(0,.20,CU-.13),axis=(0,0,1),dir=(-.5,1,0),pole=(1,-.35,-.8),flip=1)),t)
ex('corda',climb,lambda g,m,t:g.cyl(P(0,.20,.10),P(0,.20,2.50),.02,'band'),40,4)
BF=dict(FLX(.28)); BA=FLX(SU); PB=(.35,1,.1)
BCR=dict(hip=(-.06,.44),lean=74,chest=70,look=40,foot=dict(at=(.19,.06,pisa(30)),pitch=30,out=16,toe=-30,pole=PB),hand=FL(.34,.37)); BS=dict(hip=(-.12,.94),lean=30,chest=24,look=6,foot=dict(at=(.18,.04,F+.01),pitch=4,out=14,toe=-4,pole=PB),hand=dict(FL(.34,.34),at=(.33,.30,.72),dir=(0,.75,-.65)))
BJ=fixa(dict(hip=(0,1.32),lean=0,chest=-4,look=-6,foot=dict(at=(.14,-.03,.34),pitch=52,out=10,toe=-6,pole=PB),hand=cima(.25,.06,165,pole=(1,.2,-.6),dir=(0,0,1),curl=FLAT,thumb=(-10,0,0),off=.036)))
# na subida, as mãos passam pela frente do peito e do rosto até esticar
BU=lambda s,f,u,d,p:dict(FL(s,f),at=(s,f,u),dir=d,pole=p)
BS['hand']=BU(.27,.30,.66,(0,.55,-.84),(.6,-1,-.2))
BR_=dict(hip=(.0,1.085),lean=3,chest=0,look=-2,foot=dict(at=(.15,-.02,.148),pitch=34,out=12,toe=-34,pole=PB),hand=BU(.25,.34,1.52,(0,.45,.9),(.7,-.2,-1)))
# o pulo que traz os pés: o quadril sobe e as pernas passam por baixo dele, sem o joelho raspar o chão
BP=dict(hip=(-.10,.64),lean=98,chest=95,look=60,foot=dict(at=(.15,-.34,.20),pitch=58,out=8,toe=-34,pole=PB),hand=FL(.34,.37))
ex('burpee',liso(keys((0,BF),(.2,BA),(.34,BP),(.48,BCR),(.66,BS),(.84,BR_),(1,BJ))),None,58,8)

import mais,mais_costas,mais_bracos,mais_pernas # os outros exercícios
from quadros import CICLO,PARTES,DESCE
for k_,n_ in CICLO.items(): M[k_]['ciclo']=n_
quadros=lambda n:M[n].get('ciclo') or 15*PARTES.get(n,2)+1
