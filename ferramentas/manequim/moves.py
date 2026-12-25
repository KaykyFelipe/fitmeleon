"""Os exercícios: pose em função de t (0 a 1), aparelho e câmera. Medidas em metros; s para fora, f para a frente, u para cima."""
import math
from mathutils import Matrix, Vector
from gear import P
F=.08; HIP=1.055; SH=1.55; ARM=.65
S=lambda d:math.sin(math.radians(d)); C=lambda d:math.cos(math.radians(d))
def mix(a,b,t):
    if isinstance(a,dict): return {k:mix(a[k],b[k],t) if (k in a and k in b) else a.get(k,b.get(k)) for k in {**a,**b}}
    if isinstance(a,tuple): return tuple(mix(x,y,t) for x,y in zip(a,b))
    return a+(b-a)*t
def ab(a,b): return lambda t:mix(a,dict(a,**b),t)
def keys(*k):
    """Várias poses em sequência."""
    def f(t):
        for (t0,a),(t1,b) in zip(k,k[1:]):
            if t<=t1: x=(t-t0)/(t1-t0); return mix(a,b,x*x*(3-2*x) if len(k)>2 else x)
        return k[-1][1]
    return f
FOOT=dict(at=(.13,0,F),out=14); STAND=dict(hip=(0,HIP),lean=0,chest=0,look=0,foot=FOOT)
def bar(s,f,u,pole,flip=-1,**k): return dict(at=(s,f,u),axis=(1,0,0),pole=pole,flip=flip,**k)
def neu(s,f,u,pole,ax=(0,1,0),**k): return dict(at=(s,f,u),axis=ax,pole=pole,flip=1,**k)
def up(s,f,u,pole,**k): return dict(at=(s,f,u),axis=(0,0,1),pole=pole,flip=1,**k)
def rel(s,f,u,pole,axis=(1,0,0),flip=-1,**k): return dict(at=(s,f,u),axis=axis,pole=pole,flip=flip,rel=1,**k)
def hang(s=.33,f=.02,u=SH-ARM): return neu(s,f,u,(.3,-1,0))
OPEN=(12,14,10); FLAT=(4,4,4)
WAIST=dict(at=(.205,.07,1.10),axis=(0,1,.2),pole=(1,-.5,0),flip=1,dir=(-.6,.1,-.6),curl=OPEN,thumb=(0,0,0),off=.03)
M={}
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
            g.cyl(P(0,hip[0]+.10,hip[1]-.17),P(0,hip[0]+.10,.03),.03,'frame'); g.cyl(P(-.24,hip[0]+.10,.03),P(.24,hip[0]+.10,.03),.026,'frame')
            b=(c[0]-n[0]*.05,c[1]-n[1]*.05); g.cyl(P(0,b[0],b[1]-.10),P(0,hip[0]-.42,.03),.026,'frame'); g.cyl(P(-.24,hip[0]-.42,.03),P(.24,hip[0]-.42,.03),.026,'frame'); g.cyl(P(0,hip[0]-.42,.03),P(0,hip[0]+.10,.03),.024,'frame')
    return f
def RAILS(f,h=2.05,s=.68):
    def r(g,m,t):
        for x in(-s,s): g.cyl(P(x,f,.03),P(x,f,h),.022,'metal'); g.box(P(x,f,.03),(.08,.55,.05),None,'frame',.012); g.cyl(P(x,f-.10,.03),P(x,f-.10,h),.026,'frame')
        g.cyl(P(-s,f-.10,h),P(s,f-.10,h),.026,'frame')
    return r
def SMITH(f,back=False,h=2.05):
    def r(g,m,t):
        u=(m.barpos if back else m.gripfu)[1]; RAILS(f,h)(g,m,t); g.cyl(P(-1.0,f,u),P(1.0,f,u),.0145)
        for x in(-1,1): g.cyl(P(x*.64,f,u),P(x*.72,f,u),.04,'frame'); g.anilha(P(x*.80,f,u),(x,0,0),.19,.046)
    return r
def CABLE(tf,pu,att='bar',arm=.0,w=.22,h=2.1,s=0):
    """Torre em tf; a polia sai na altura pu, `arm` na direção da pessoa; att é o que se segura."""
    def r(g,m,t):
        l,q=Vector(m.grip['l']),Vector(m.grip['r']); c=(l+q)/2; g.tower(tf,s,h); pf=tf+arm; pp=P(s,pf,pu); g.pulley(pp)
        if abs(arm)>.12: g.cyl(P(s,tf,pu+.07 if pu>1.6 else pu),P(s,pf,pu+.07 if pu>1.6 else pu),.024,'frame')
        else: g.box(P(s,tf,pu),(.34,.09,.12),None,'frame',.015)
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
# ---- deitado no banco
LIE=dict(hip=(.12,.555),lean=-90,chest=-84,look=-86,foot=dict(at=(.30,.44,F),out=20)); OUT=(1,.45,-.7)
pr=lambda s0,s1,f0=-.27,f1=-.37,u1=1.16,**k:ab(dict(LIE,hand=bar(s0,f0,.735,OUT,**k)),dict(hand=bar(s1,f1,u1,OUT,**k)))
ex('supino-reto',pr(.42,.42),both(FLATB,BB()),48,16)
ex('supino-com-halteres',pr(.44,.24),both(FLATB,DB()),48,16)
ex('supino-reto-no-smith',pr(.42,.42,-.32,-.32),both(FLATB,SMITH(-.32,h=1.38)),42,14)
INC=dict(hip=(.12,.575),lean=-52,chest=-48,look=-44,foot=dict(at=(.26,.56,F),out=18))
inc=lambda s0,s1,f0=-.09,f1=-.20:ab(dict(INC,hand=bar(s0,f0,1.075,(1,.2,-.8))),dict(hand=bar(s1,f1,1.50,(1,.2,-.8))))
IB=BACKREST((.12,.575),-52,.86)
ex('supino-inclinado',inc(.42,.42),both(IB,BB()),42,10); ex('supino-inclinado-com-halteres',inc(.44,.24),both(IB,DB()),42,10); ex('supino-inclinado-no-smith',inc(.42,.42,-.14,-.14),both(IB,SMITH(-.14,h=1.72)),38,10)
SEAT=dict(hip=(0,.60),lean=-8,chest=-8,look=-4,foot=dict(at=(.18,.46,F),out=14)); SB=BACKREST((0,.60),-8,.80)
ex('supino-na-maquina',ab(dict(SEAT,hand=bar(.34,.20,1.00,(1,-.4,-.15))),dict(hand=bar(.27,.57,1.02,(1,-.4,-.15)))),both(SB,STACK(-.62),LEVERS((.48,-.30,1.62),(.50,.12,1.30),.12,-.62)),38,8)
fly=lambda t:dict(LIE,hand=dict(at=(.222+.62*S(4+78*(1-t))-.10*t,-.36,.60+.60*C(4+78*(1-t))),axis=(0,-1,0),pole=(.7,.1,-1),flip=1))
ex('crucifixo',fly,both(FLATB,DB((0,1,0))),30,18)
def deck(t): a=92-74*t; return dict(SEAT,hand=up(.222+.56*S(a)-.12*t,-.06+.56*C(a),1.04,(1,-.8,-.1)))
def deckg(g,m,t):
    SB(g,m,t); STACK(-.62,0,1.85)(g,m,t); g.cyl(P(0,-.62,1.85),P(0,-.06,1.85),.03,'frame'); g.cyl(P(-.25,-.06,1.85),P(.25,-.06,1.85),.03,'frame')
    for x,q in((1,'l'),(-1,'r')): h=Vector(m.grip[q]); g.tube([P(.24*x,-.06,1.85),Vector((h.x+.05*x,h.y,1.80)),h+Vector((.02*x,0,.35)),h+Vector((0,0,.09))],.02,'frame'); g.cyl(h-Vector((0,0,.09)),h+Vector((0,0,.09)),.019,'rubber')
ex('crucifixo-na-maquina',deck,deckg,30,8)
def rdeck(t): a=10+82*t; return dict(hip=(-.08,.60),lean=6,chest=6,look=0,foot=dict(at=(.20,.30,F),out=16),hand=up(.20+.58*S(a),.02+.58*C(a),1.09,(1,-.2,.1)))
def rdeckg(g,m,t):
    g.box(P(0,.17,.96),(.28,.075,.50),None,'pad',.03); g.box(P(0,-.06,.465),(.32,.40,.075),None,'pad',.03); g.cyl(P(0,-.06,.03),P(0,-.06,.43),.03,'frame'); g.cyl(P(0,.62,.8),P(0,.20,.9),.026,'frame'); STACK(.62,0,1.85)(g,m,t); g.cyl(P(0,.62,1.85),P(0,.02,1.85),.03,'frame'); g.cyl(P(-.25,.02,1.85),P(.25,.02,1.85),.03,'frame')
    for x,q in((1,'l'),(-1,'r')): h=Vector(m.grip[q]); g.tube([P(.24*x,.02,1.85),Vector((h.x+.05*x,h.y,1.80)),h+Vector((.02*x,0,.35)),h+Vector((0,0,.09))],.02,'frame'); g.cyl(h-Vector((0,0,.09)),h+Vector((0,0,.09)),.019,'rubber')
ex('crucifixo-invertido',rdeck,rdeckg,150,10)
XO=dict(hip=(0,1.03),lean=10,chest=14,look=4,foot=dict(at=(.12,.20,F),out=10),foot2=dict(at=(.12,-.26,F+.03),out=12,pitch=14,toe=-14))
def xog(g,m,t):
    for x,q in((1,'l'),(-1,'r')):
        h=Vector(m.grip[q]); p=P(.98*x,-.05,2.02); g.cyl(P(1.06*x,-.05,.03),P(1.06*x,-.05,2.12),.03,'frame'); g.box(P(1.06*x,-.05,.03),(.10,.45,.05),None,'frame',.012); g.box(P(1.06*x,-.05,2.02),(.09,.10,.14),None,'frame',.012); g.pulley(p,(0,1,0)); d=(p-h).normalized(); g.cable(h+d*.11,p); a=Vector((0,-.8,.55)).normalized(); g.cyl(h-a*.055,h+a*.055,.0165,'rubber'); g.tube([h-a*.055,h+d*.11,h+a*.055],.006,'wire')
XH=lambda s,f,u:dict(at=(s,f,u),axis=(0,.8,.55),pole=(1,-.6,.35),flip=1)
ex('crossover',ab(dict(XO,hand=XH(.70,.12,1.60)),dict(hand=XH(.05,.50,1.10))),xog,22,6)
PLANK=lambda su,**k:(lambda an:dict(hip=(-.92+.985*C(an),.13+.985*S(an)),lean=90-an,chest=90-an,look=58,foot=dict(at=(.09,-.92,.13),pitch=68,out=2,toe=-62,pole=(0,.2,-1)),**k))(math.degrees(math.asin((su-.13)/1.485)))
FL=lambda s,f:dict(at=(s,f,.0),axis=(1,0,0),pole=(.6,-1,.05),flip=-1,dir=(0,1,0),curl=FLAT,thumb=(-10,0,0),off=.036)
ex('flexao',lambda t:PLANK(.28+.35*t,hand=FL(.31,.50)),None,52,14)
# ---- ombros
ex('desenvolvimento',ab(dict(STAND,lean=-3,chest=-5,hand=bar(.35,.15,1.60,(.6,.6,-1))),dict(lean=0,chest=0,hand=bar(.35,.0,2.18,(.8,.5,-1)))),BB(),28,6)
ex('desenvolvimento-com-halteres',ab(dict(STAND,hand=bar(.46,.02,1.68,(1,.25,-1))),dict(hand=bar(.25,.0,2.17,(1,.25,-1)))),DB(),25,6)
ex('desenvolvimento-na-maquina',ab(dict(SEAT,hand=bar(.44,.05,1.17,(1,.1,-1))),dict(hand=bar(.36,.02,1.70,(1,.1,-1)))),both(SB,STACK(-.62),LEVERS((.52,-.52,1.35),None,.10,-.62)),32,8)
UP=dict(hip=(0,.60),lean=-6,chest=-6,look=-2,foot=dict(at=(.24,.46,F),out=18))
ex('desenvolvimento-no-smith',ab(dict(UP,hand=bar(.42,.13,1.18,(1,.3,-1))),dict(hand=bar(.42,.13,1.69,(1,.3,-1)))),both(BACKREST((0,.60),-6,.80),SMITH(.13,h=1.90)),32,8)
lat=lambda t,q=1:(lambda a:dict(at=(.235+.58*S(a),.06,1.545-.60*C(a)+.02),axis=(0,1,0),pole=(.1,-1,.35),flip=1))(9+80*t)
ex('elevacao-lateral',lambda t:dict(STAND,lean=3,chest=3,hand=lat(t)),DB((0,1,0)),18,6)
def latc(g,m,t):
    h=Vector(m.grip['l']); g.tower(.10,-.78,1.95); p=P(-.60,.10,.16); g.pulley(p,(0,1,0)); g.box(P(-.70,.10,.16),(.16,.08,.10),None,'frame',.012); d=(p-h).normalized(); g.cyl(h-Vector((0,.055,0)),h+Vector((0,.055,0)),.0165,'rubber'); g.tube([h-Vector((0,.055,0)),h+d*.10,h+Vector((0,.055,0))],.006,'wire'); g.cable(h+d*.10,p)
ex('elevacao-lateral-na-polia',lambda t:dict(STAND,hand=dict(lat(t),at=(lat(t)['at'][0]-.14*(1-t),.12,lat(t)['at'][2])),hand2=WAIST),latc,18,6)
ex('elevacao-lateral-com-elastico',lambda t:dict(STAND,hand=lat(t)),BAND((.13,.03,.03)),18,6)
fr=lambda t,f0=.02:(lambda a:bar(.27,f0+.62*S(a),1.545-.63*C(a),(1,-.3,-.2)))(12+76*t)
ex('elevacao-frontal',lambda t:dict(STAND,hand=fr(t)),DB(),48,6)
ex('elevacao-frontal-na-polia',lambda t:dict(STAND,foot=dict(at=(.22,0,F),out=16),hand=dict(fr(t),at=(.07,fr(t)['at'][1],fr(t)['at'][2]))),CABLE(-.72,.16,'bar',.12,.16,1.9),50,6)
ex('face-pull',ab(dict(STAND,lean=-5,chest=-5,hand=up(.09,.66,1.66,(1,-.2,.1))),dict(hand=up(.30,.17,1.70,(1,-.45,.25)))),CABLE(1.02,1.78,'rope',-.10),140,8)
ex('remada-alta',ab(dict(STAND,hand=bar(.17,.16,.93,(1,.1,.3))),dict(hand=bar(.17,.15,1.36,(1,.1,.7)))),BB(L=1.4,plate=.12),25,6)
shr=lambda h:(lambda t:dict(STAND,shrug=20*t,hand=dict(h,at=(h['at'][0],h['at'][1],h['at'][2]+.052*t))))
ex('encolhimento',shr(neu(.32,.03,.895,(.3,-1,0))),DB((0,1,0)),148,8); ex('encolhimento-com-barra',shr(bar(.29,.15,.905,(.5,-1,0))),BB(),152,10)
# ---- costas
PDN=dict(hip=(0,.60),lean=-3,chest=-4,look=-12,foot=dict(at=(.17,.44,F),out=12))
def pdg(g,m,t):
    f,u=m.gripfu; g.box(P(0,-.02,.465),(.34,.36,.08)); g.cyl(P(0,-.02,.03),P(0,-.02,.42),.03,'frame'); g.cyl(P(-.20,.26,.77),P(.20,.26,.77),.055,'pad',bev=.02); g.cyl(P(0,.26,.77),P(0,.62,.62),.02,'frame'); g.cyl(P(0,-.02,.06),P(0,.62,.06),.026,'frame')
    g.tower(.66,h=2.28); g.cyl(P(0,.66,2.27),P(0,.13,2.27),.028,'frame'); g.pulley(P(0,.13,2.20)); g.cable(P(0,.13,2.17),P(0,f,u+.06)); g.tube([P(-.60,f-.02,u-.11),P(-.47,f,u),P(-.2,f,u+.005),P(.2,f,u+.005),P(.47,f,u),P(.60,f-.02,u-.11)],.0155); g.cyl(P(0,f,u),P(0,f,u+.07),.012)
ex('puxada-na-frente',ab(dict(PDN,hand=bar(.42,.13,1.735,(1,.1,-.3))),dict(lean=-13,chest=-20,hand=bar(.42,.17,1.20,(1,-.35,-1)))),pdg,142,10)
ex('pulldown-com-braco-reto',lambda t:(lambda a:dict(hip=(-.10,1.045),lean=16,chest=18,look=4,foot=FOOT,hand=bar(.22,.04+.62*S(a),1.52-.62*C(a),(1,-.3,.1))))(108-90*t),CABLE(.92,1.95,'bar',-.10,.30),128,8)
def pull(f): return f
HG=dict(hip=(0,1.21),lean=0,chest=0,look=-8,foot=dict(at=(.06,-.20,.33),free=40,out=2),hand=bar(.38,0,2.32,(1,.15,-.4)))
ex('barra-fixa',ab(HG,dict(hip=(-.10,1.62),lean=-6,chest=-12,look=-10,foot=dict(at=(.06,-.34,.76),free=40,out=2),hand=bar(.38,0,2.32,(1,.1,-1)))),BAR(2.32,.70),150,4)
BENT=dict(hip=(-.28,.96),lean=62,chest=58,look=34,foot=dict(at=(.15,-.02,F),out=10))
ex('remada-curvada',ab(dict(BENT,hand=bar(.33,.18,.60,(.4,-1,.2))),dict(hand=bar(.33,-.02,.965,(.45,-1,.45)))),BB(plate=.17),128,12)
ex('remada-com-kettlebell',ab(dict(BENT,hand=neu(.24,.18,.60,(.2,-1,.2))),dict(hand=neu(.27,-.06,.98,(.25,-1,.5)))),KB,128,12)
UNI=dict(hip=(-.20,.97),lean=70,chest=68,look=44,foot=dict(at=(.24,-.10,F),out=8),foot2=dict(at=(.17,-.74,.60),free=70,pole=(0,.6,-1)),hand2=dict(at=(.18,.36,.52),axis=(1,0,0),pole=(.4,-1,0),flip=-1,dir=(0,1,0),curl=FLAT,thumb=(-10,0,0),off=.036))
def unig(g,m,t): g.box(P(-.17,-.16,.475),(.28,1.30,.085),None,'pad',.03); [(g.cyl(P(-.17,f,.44),P(-.17,f,.03),.026,'frame'),g.cyl(P(-.37,f,.03),P(.03,f,.03),.024,'frame')) for f in(-.65,.33)]; g.dumbbell(m.grip['l'],(0,1,0))
ex('remada-unilateral',ab(dict(UNI,hand=neu(.24,.20,.55,(.1,-1,.2))),dict(hand=neu(.27,-.12,.96,(.15,-1,.6)))),unig,60,12)
ROW=dict(hip=(0,.60),lean=2,chest=2,look=0,foot=dict(at=(.17,.44,F),out=12))
def mrow(g,m,t): g.box(P(0,.21,.98),(.26,.075,.42),None,'pad',.03); g.box(P(0,0,.465),(.32,.40,.075),None,'pad',.03); g.cyl(P(0,0,.03),P(0,0,.43),.03,'frame'); g.cyl(P(0,.95,.70),P(0,.25,.92),.026,'frame'); g.cyl(P(0,0,.06),P(0,.95,.06),.026,'frame'); STACK(.98)(g,m,t)
ex('remada-na-maquina',ab(dict(ROW,hand=up(.24,.60,1.03,(.35,-1,-.6))),dict(hand=up(.26,.17,1.00,(.35,-1,-.3)))),both(mrow,LEVERS((.38,.80,1.60),(.40,.62,1.28),.04,.98),HANDLES((0,0,1))),142,12)
CB=dict(hip=(0,.47),look=-2,foot=dict(at=(.14,.88,.42),pitch=-62,out=6,pole=(.15,.2,1)))
def crow(g,m,t): g.box(P(0,-.08,.335),(.36,.80,.08),None,'pad',.03); [g.cyl(P(0,f,.03),P(0,f,.30),.028,'frame') for f in(-.35,.25)]; g.cyl(P(0,-.35,.04),P(0,1.45,.04),.026,'frame'); [g.box(P(s,1.02,.42),(.13,.03,.30),Matrix.Rotation(math.radians(-24),3,'X'),'rubber',.01) for s in(-.15,.15)]
ex('remada-baixa',ab(dict(CB,lean=14,chest=16,hand=up(.055,.70,.84,(.3,-1,-.8))),dict(lean=-6,chest=-8,hand=up(.055,.17,.74,(.25,-1,-.5)))),both(crow,CABLE(1.45,.80,'v',-.10,h=1.75)),128,12)
BR=dict(hip=(0,.11),look=0,foot=dict(at=(.12,.93,.10),pitch=-78,out=6,pole=(.1,.1,1)))
ex('remada-com-elastico',ab(dict(BR,lean=8,chest=10,hand=up(.14,.62,.50,(.3,-1,-.6))),dict(lean=-4,chest=-6,hand=up(.19,.17,.47,(.2,-1,-.2)))),BAND((.10,1.0,.12)),128,14)
# ---- braços
def cu(t,s=.25,flip=1,f0=.03,**k): a=8+124*t; return bar(s,f0+.345*S(a),1.255-.345*C(a),(.05,-1,-.35),flip=flip,**k)
def ham(t,s=.27): a=8+124*t; return neu(s,.03+.345*S(a),1.255-.345*C(a),(.05,-1,-.35),ax=(0,C(a),S(a)))
CST=dict(STAND,lean=-1,chest=-2)
ex('rosca-direta',lambda t:dict(CST,hand=cu(t)),BB(L=1.4,plate=.12),34,6)
ex('rosca-alternada',lambda t:dict(CST,hand=cu(t,.27),hand2=cu(1-t,.27)),DB(),30,6)
ex('rosca-na-polia',lambda t:dict(CST,hand=cu(t,.20)),CABLE(.95,.16,'bar',-.10,.30,1.9),58,8)
ex('rosca-com-elastico',lambda t:dict(CST,hand=cu(t)),BAND((.13,.03,.03)),34,6)
ex('rosca-martelo',lambda t:dict(CST,hand=ham(t),hand2=ham(1-t)),DBE,34,6)
ex('rosca-martelo-na-polia',lambda t:dict(CST,hand=(lambda h:dict(h,axis=(.25,)+h['axis'][1:]))(ham(t,.09))),CABLE(.95,.16,'rope',-.10,h=1.9),58,8)
ex('rosca-inversa',lambda t:dict(CST,hand=cu(t,.25,-1)),BB(L=1.4,plate=.12),34,6); ex('rosca-inversa-na-polia',lambda t:dict(CST,hand=cu(t,.20,-1)),CABLE(.95,.16,'bar',-.10,.30,1.9),58,8)
PRE=dict(hip=(-.08,.66),lean=14,chest=16,look=16,foot=dict(at=(.24,.24,F),out=18))
def sc(t,s=.19): a=52+112*t; return bar(s,.27+.345*S(a),.915-.345*C(a),(0,.55,-1),flip=1)
def scg(g,m,t): g.box(P(0,.30,.78),(.52,.075,.46),Matrix.Rotation(math.radians(-42),3,'X'),'pad',.03); g.box(P(0,-.10,.525),(.34,.34,.08),None,'pad',.03); g.cyl(P(0,-.10,.03),P(0,-.10,.49),.03,'frame'); g.cyl(P(0,.30,.03),P(0,.30,.72),.03,'frame'); g.cyl(P(0,-.10,.05),P(0,.42,.05),.026,'frame'); g.cyl(P(-.24,.36,.03),P(.24,.36,.03),.026,'frame')
ex('rosca-scott',lambda t:dict(PRE,hand=sc(t)),both(scg,BB(L=1.2,plate=.11)),48,12); ex('rosca-scott-com-halter',lambda t:dict(PRE,hand=sc(t)),both(scg,DB()),48,12)
def scm(g,m,t):
    for x,q in((1,'l'),(-1,'r')): h=Vector(m.grip[q]); g.tube([P(.32*x,.27,.915),P(.32*x,.27,.915).lerp(Vector((.32*x,h.y,h.z)),.6),Vector((.32*x,h.y,h.z)),h],.019,'frame'); g.ball(P(.32*x,.27,.915),.045,'frame')
    g.cyl(m.grip['l'],m.grip['r'],.018,'rubber')
ex('rosca-scott-na-maquina',lambda t:dict(PRE,hand=sc(t)),both(scg,scm,STACK(.90,0,1.5)),48,12)
PSH=dict(hip=(-.06,1.05),lean=9,chest=10,look=6,foot=FOOT)
def pd(t,s=.17): a=112-104*t; return bar(s,.03+.345*S(a),1.235-.345*C(a),(.12,-1,.0))
ex('triceps-na-polia',lambda t:dict(PSH,hand=pd(t)),CABLE(.68,1.98,'bar',-.16,.26),118,8)
def bndt(g,m,t): BAR(2.12,.45,.42)(g,m,t); [g.cyl(m.grip[q],P(.06*x,.42,2.12),.0085,'band') for x,q in((1,'l'),(-1,'r'))]
ex('triceps-com-elastico',lambda t:dict(PSH,hand=neu(pd(t)['at'][0]-.02,pd(t)['at'][1],pd(t)['at'][2],(.12,-1,0))),bndt,118,8)
KBK=dict(hip=(-.30,.97),lean=68,chest=66,look=40,foot=dict(at=(.14,-.04,F),out=8))
def kk(t): a=-6-86*t; return neu(.27,-.10+.345*S(a),1.20-.345*C(a),(.15,-1,.9),ax=(0,C(a),S(a)))
ex('triceps-coice',lambda t:dict(KBK,hand=kk(t)),DBE,100,10)
def sk(t): a=-112+116*t; return bar(.16,-.42+.35*S(a),.845+.35*C(a),(.15,.5,1))
ex('triceps-testa',lambda t:dict(LIE,hand=sk(t)),both(FLATB,BB(L=1.2,plate=.11)),62,16)
ex('triceps-testa-com-halteres',lambda t:dict(LIE,hand=dict(sk(t),axis=(0,-1,0),flip=1,at=(.20,)+sk(t)['at'][1:])) if False else dict(LIE,hand=dict(at=(.20,)+sk(t)['at'][1:],axis=(1,0,0),pole=(.15,.5,1),flip=-1)),both(FLATB,DB()),62,16)
ex('triceps-testa-na-polia',lambda t:dict(LIE,hand=sk(t)),both(FLATB,CABLE(-1.50,.40,'bar',.12,.24,1.6)),62,16)
def ov(t,s=.045): a=-128+128*t; return dict(at=(s,-.0+.35*S(a)*.96,1.85+.35*C(a)),axis=(1,0,0),pole=(.55,.8,1),flip=-1)
def ovd(g,m,t): c=(Vector(m.grip['l'])+Vector(m.grip['r']))/2; a=(m.X['hand_l']+m.X['hand_r'])/2; d=Vector(m.grip['l'])-Vector(m.X['lowerarm_l']); d.x=0; d.normalize(); g.dumbbell(c+d*.09,d)
OVS=dict(STAND,lean=2,chest=-2,look=4)
ex('triceps-frances',lambda t:dict(OVS,hand=ov(t)),ovd,125,6); ex('triceps-frances-com-barra',lambda t:dict(OVS,hand=ov(t,.14)),BB(L=1.2,plate=.11),125,6)
ex('triceps-frances-na-polia',lambda t:dict(OVS,hand=dict(ov(t,.07),axis=(0,.3,1))),CABLE(-.85,.16,'rope',.12,h=1.9),118,6)
DIP=lambda su,le:dict(hip=(-.5*S(le)-.02,su-.5*C(le)),lean=le,chest=le,look=le*.4,foot=dict(at=(.08,-.42,su-.5*C(le)-.72),free=45,out=2),hand=neu(.30,.02,1.20,(.35,-1,.15)))
def dipg(g,m,t): [(g.cyl(P(x,-.42,1.20),P(x,.36,1.20),.02),g.cyl(P(x,-.42,1.20),P(x,-.42,.03),.026,'frame'),g.box(P(x,-.30,.03),(.08,.75,.05),None,'frame',.012)) for x in(-.30,.30)]
ex('mergulho',lambda t:mix(DIP(1.47,28),DIP(1.82,10),t),dipg,140,8)
# ---- pernas
SF=dict(at=(.20,0,F),out=22); BK=rel(.42,-.10,.0,(.5,-1,-1),bend=10)
SQ=dict(hip=(-.02,1.045),lean=8,chest=8,look=0,foot=SF); DN=dict(hip=(-.36,.55),lean=46,chest=38,look=8)
ex('agachamento-livre',ab(dict(SQ,hand=BK),DN),BACKBAR,42,8,down=1)
ex('agachamento-com-halteres',ab(dict(SQ,lean=2,chest=2,hand=hang(.36,.0,.90)),dict(hip=(-.33,.57),lean=40,chest=32,look=6,hand=hang(.38,.03,.34))),DB((0,1,0)),42,8)
SMQ=dict(hip=(-.02,1.035),lean=3,chest=3,look=0,foot=dict(at=(.20,.16,F),out=20),hand=BK)
ex('agachamento-no-smith',ab(SMQ,dict(hip=(-.22,.55),lean=24,chest=20,look=6)),SMITH(-.10,True),42,8)
gob=lambda **k:rel(.05,.25,-.10,(.5,.1,-1),axis=(0,0,1),flip=1,**k)
def gobd(g,m,t): c=(Vector(m.grip['l'])+Vector(m.grip['r']))/2; g.dumbbell(c+Vector((0,0,-.02)),(0,0,1),L=.17)
def gobk(g,m,t): c=(Vector(m.grip['l'])+Vector(m.grip['r']))/2; g.kettle(c+Vector((0,0,.06)),down=(0,0,-1))
GD=dict(hip=(-.28,.54),lean=30,chest=22,look=4)
ex('agachamento-goblet',ab(dict(SQ,lean=2,chest=2,hand=gob()),GD),gobk,38,8); ex('agachamento-goblet-com-halter',ab(dict(SQ,lean=2,chest=2,hand=gob()),GD),gobd,38,8)
BUL=dict(hip=(-.02,1.0),lean=6,chest=6,look=2,foot=dict(at=(.11,.26,F),out=8),foot2=dict(at=(.11,-.74,.56),free=62,pole=(0,.3,-1)))
def bulg(g,m,t): g.box(P(0,-.80,.43),(.95,.30,.08),None,'pad',.03); [(g.cyl(P(x,-.80,.40),P(x,-.80,.03),.026,'frame'),g.cyl(P(x,-1.0,.03),P(x,-.60,.03),.024,'frame')) for x in(-.35,.35)]
ex('agachamento-bulgaro',ab(dict(BUL,hand=hang(.34,.02,.85)),dict(hip=(-.10,.62),lean=18,chest=15,hand=hang(.34,.05,.48))),both(bulg,DB((0,1,0))),58,8)
ex('agachamento-bulgaro-com-barra',ab(dict(BUL,hand=BK),dict(hip=(-.10,.62),lean=18,chest=15)),both(bulg,BACKBAR),58,8)
LUN=dict(hip=(0,.985),lean=2,chest=2,look=0,foot=dict(at=(.11,.40,F),out=6),foot2=dict(at=(.11,-.52,.17),pitch=52,toe=-50,out=4)); LD=dict(hip=(-.02,.60),lean=5,chest=4,foot2=dict(at=(.11,-.56,.21),pitch=70,toe=-66,out=4,pole=(0,.7,-1)))
LUN['foot2']['pole']=(0,1,-.2)
ex('afundo-com-halteres',ab(dict(LUN,hand=hang(.33,.02,.84)),dict(LD,hand=hang(.33,.03,.455))),DB((0,1,0)),58,8); ex('afundo-com-barra',ab(dict(LUN,hand=BK),LD),BACKBAR,58,8)
ex('afundo',ab(dict(LUN,hand=WAISTR if False else dict(WAIST,at=(.205,.07,1.03))),dict(LD,hand=dict(WAIST,at=(.205,.07,.65)))),None,58,8)
hk=(-S(35),C(35))
def hack(t): b=(.40+.96*hk[0],.24+.96*hk[1]); d=.44*t; h=(b[0]-hk[0]*d,b[1]-hk[1]*d); return dict(hip=h,lean=-35,chest=-35,look=-22,foot=dict(at=(.17,.40,.24),pitch=-22,out=14,up=(0,S(22),C(22))),hand=rel(.33,.21,.10,(.5,.3,-1),axis=(.2,1,.2),flip=1))
def hackg(g,m,t):
    h=M['hack']['pose'](t)['hip']; n=(C(-35),-S(-35)); c=(h[0]+hk[0]*.28-n[0]*.165,h[1]+hk[1]*.28-n[1]*.165); R=Matrix.Rotation(math.radians(-35),3,'X'); g.box(P(0,*c),(.36,.08,.92),R,'pad',.03)
    for x in(-1,1): g.cyl(P(x*.27,.28-n[0]*.30+0,.10),P(x*.27,.28+hk[0]*1.95-n[0]*.30,.10+hk[1]*1.95),.024,'metal'); sp=(h[0]+hk[0]*.57,h[1]+hk[1]*.57); g.box(P(x*.17,sp[0]+n[0]*.0,sp[1]+.02),(.11,.20,.07),R,'pad',.025); [g.anilha(P(x*a_,h[0]+hk[0]*.3-n[0]*.22,h[1]+hk[1]*.3-n[1]*.22),(x,0,0),.17,.046) for a_ in(.32,.37,.42)]
    HANDLES((.2,1,.2),.06)(g,m,t); [g.tube([Vector(m.grip[q]),Vector(m.grip[q])+Vector((x*.03,.16,-.02)),P(x*.27,h[0]+hk[0]*.55-n[0]*.22,h[1]+hk[1]*.55-n[1]*.22)],.016,'frame') for x,q in((1,'l'),(-1,'r'))]
    g.box(P(0,.46,.15),(.62,.42,.035),Matrix.Rotation(math.radians(22),3,'X'),'frame',.01); g.cyl(P(0,.62,.22),P(0,.75,.03),.026,'frame'); g.box(P(0,.05,.03),(.60,1.3,.05),None,'frame',.012)
ex('hack',hack,hackg,48,8)
def legp(t): d=.94-.40*t; h=(-.10,.40); return dict(hip=h,lean=-52,chest=-50,look=-30,foot=dict(at=(.19,h[0]+.02+d*C(47),h[1]+d*S(47)),pitch=-137,out=10,up=(0,S(45),-C(45)),pole=(.35,-.7,.7)),hand=dict(at=(.33,.02,.33),axis=(0,1,0),pole=(1,-1,.2),flip=1))
def legpg(g,m,t):
    BACKREST((-.10,.40),-52,.88,False,False)(g,m,t); g.box(P(0,.05,.25),(.36,.36,.08),Matrix.Rotation(math.radians(14),3,'X'),'pad',.03); a=(m.ank['l']+m.ank['r'])/2; f,u=-a[1],a[2]; R=Matrix.Rotation(math.radians(-45),3,'X'); n=(C(45),S(45)); c=(f+n[0]*.10-.06,u+n[1]*.10+.06); g.box(P(0,*c),(.58,.035,.44),R,'frame',.01)
    for x in(-1,1):
        g.cyl(P(x*.40,.0,.12),P(x*.40,1.25,1.37),.026,'metal'); g.cyl(P(x*.40,1.25,1.37),P(x*.40,1.25,.03),.028,'frame'); g.cyl(P(x*.34,c[0]+.09,c[1]+.09),P(x*.62,c[0]+.09,c[1]+.09),.02); [g.anilha(P(x*a_,c[0]+.09,c[1]+.09),(x,0,0),.19,.044) for a_ in(.45,.50)]; g.cyl(P(x*.33,-.02,.33),P(x*.33,.08,.33),.018,'rubber'); g.cyl(P(x*.40,-.45,.05),P(x*.40,1.25,.05),.026,'frame')
    g.cyl(P(-.40,-.45,.05),P(.40,-.45,.05),.026,'frame'); g.cyl(P(-.40,1.25,1.37),P(.40,1.25,1.37),.026,'frame'); g.cyl(P(0,-.45,.05),P(0,-.42,.62),.03,'frame')
ex('leg-press',legp,legpg,103,10)
EX=dict(hip=(0,.66),lean=-12,chest=-12,look=-4,hand=dict(at=(.27,.02,.56),axis=(0,1,0),pole=(.6,-1,.1),flip=1)); KN=(.489,.665)
def exl(t,ext=True): a=(6+80*t) if ext else (86-84*t); return dict(EX,foot=dict(at=(.13,KN[0]+.495*S(a),KN[1]-.495*C(a)),free=8,out=4,pole=(.02,.5,1)))
def exg(ext):
    def r(g,m,t):
        BACKREST((0,.66),-12,.74,False,False)(g,m,t); g.box(P(0,.16,.525),(.42,.56,.085),None,'pad',.03); g.cyl(P(0,.05,.03),P(0,.05,.49),.035,'frame'); g.cyl(P(0,-.30,.05),P(0,.05,.05),.03,'frame'); g.cyl(P(0,-.22,.80),P(0,-.30,.05),.028,'frame'); g.cyl(P(-.28,.05,.03),P(.28,.05,.03),.026,'frame')
        a=m.ank['l']; f,u=-a[1],a[2]; d=(f-KN[0],u-KN[1]); L=math.hypot(*d); d=(d[0]/L,d[1]/L); n=(-d[1],d[0]) if ext else (d[1],-d[0]); c=(KN[0]+d[0]*(L-.06)+n[0]*.095,KN[1]+d[1]*(L-.06)+n[1]*.095)
        g.cyl(P(-.24,*c),P(.24,*c),.05,'pad',bev=.02); g.tube([P(.31,*KN),P(.31,KN[0]+d[0]*.3,KN[1]+d[1]*.3),P(.31,*c),P(.20,*c)],.022,'frame'); g.cyl(P(.26,*KN),P(.36,*KN),.06,'frame'); g.cyl(P(.31,.05,.52),P(.31,*KN),.024,'frame'); g.cyl(P(.05,.05,.50),P(.31,.05,.52),.024,'frame'); [g.cyl(P(x*.27,-.03,.56),P(x*.27,.08,.56),.018,'rubber') for x in(-1,1)]
        if not ext: g.cyl(P(-.22,.36,.785),P(.22,.36,.785),.045,'pad',bev=.02); g.cyl(P(.31,.36,.785),P(.22,.36,.785),.018,'frame'); g.cyl(P(.31,.36,.785),P(.31,.30,.56),.018,'frame')
    return r
ex('cadeira-extensora',lambda t:exl(t),exg(True),50,8); ex('cadeira-flexora',lambda t:exl(t,False),exg(False),62,2)
def lyc(t): a=2+104*t; k=(-.515,.60); return dict(hip=(-.03,.625),lean=88,chest=84,look=60,hand=dict(at=(.20,.66,.42),axis=(0,0,1),pole=(1,.2,-.6),flip=1),foot=dict(at=(.12,k[0]-.495*C(a),k[1]+.495*S(a)),free=6,out=2,pole=(0,.25,-1)))
def lycg(g,m,t):
    g.box(P(0,.27,.46),(.40,.86,.085),None,'pad',.03); g.box(P(0,-.32,.475),(.40,.40,.085),Matrix.Rotation(math.radians(4),3,'X'),'pad',.03); [(g.cyl(P(0,f,.42),P(0,f,.03),.03,'frame'),g.cyl(P(-.28,f,.03),P(.28,f,.03),.026,'frame')) for f in(-.40,.55)]; g.cyl(P(0,-.40,.05),P(0,.55,.05),.026,'frame'); k=(-.515,.60); a=m.ank['l']; f,u=-a[1],a[2]; d=(f-k[0],u-k[1]); L=math.hypot(*d); d=(d[0]/L,d[1]/L); n=(d[1],-d[0]); c=(k[0]+d[0]*(L-.05)+n[0]*.09,k[1]+d[1]*(L-.05)+n[1]*.09)
    if t<.02 or True: g.cyl(P(-.22,*c),P(.22,*c),.05,'pad',bev=.02); g.tube([P(.30,*k),P(.30,k[0]+d[0]*.3,k[1]+d[1]*.3),P(.30,*c),P(.18,*c)],.022,'frame'); g.cyl(P(.25,*k),P(.35,*k),.06,'frame'); g.cyl(P(.30,*k),P(.30,-.40,.05),.024,'frame'); g.cyl(P(0,-.40,.05),P(.30,-.40,.05),.024,'frame')
    HANDLES((0,0,1),.06)(g,m,t); [g.cyl(P(x*.20,.66,.37),P(x*.10,.60,.42),.016,'frame') for x in(-1,1)]
ex('mesa-flexora',lyc,lycg,118,14)
DL=dict(hip=(-.36,.73),lean=57,chest=52,look=26,foot=dict(at=(.13,-.02,F),out=10)); DU=dict(hip=(0,HIP),lean=0,chest=-3,look=0)
ex('levantamento-terra',ab(dict(DL,hand=bar(.30,.10,.37,(.5,-1,0))),dict(DU,hand=bar(.30,.135,.905,(.5,-1,0)))),BB(),125,10)
ex('levantamento-terra-com-halteres',ab(dict(DL,hand=neu(.33,.08,.36,(.3,-1,0))),dict(DU,hand=neu(.32,.03,.90,(.3,-1,0)))),DB((0,1,0)),125,10)
HN=dict(hip=(-.27,1.005),lean=80,chest=74,look=48)
ex('stiff',ab(dict(STAND,hand=bar(.30,.135,.905,(.5,-1,0))),dict(HN,hand=bar(.30,.20,.475,(.5,-1,0)))),BB(),122,10)
ex('stiff-com-halteres',ab(dict(STAND,hand=bar(.24,.14,.905,(.5,-1,0))),dict(HN,hand=bar(.22,.21,.475,(.5,-1,0)))),DB(),122,10)
ex('stiff-com-kettlebell',ab(dict(STAND,hand=bar(.045,.16,.93,(.7,-1,0))),dict(HN,hand=bar(.045,.24,.52,(.7,-1,0)))),KB1,122,10)
XC=dict(at=(-.13,.155,-.13),axis=(.3,0,1),pole=(1,.35,-1),flip=1,rel=1,dir=(-1,.1,.3),curl=OPEN,thumb=(0,0,0),off=.02)
def bex(t): h=(.06,1.0); return dict(hip=h,lean=126-80*t,chest=134-90*t,look=120-88*t,foot=dict(at=(.10,h[0]-.98*S(44),h[1]-.98*C(44)),free=0,out=4,pole=(0,1,-1)),hand=XC,hand2=dict(XC,at=(-.13,.185,-.09)))
def bexg(g,m,t): R=Matrix.Rotation(math.radians(45),3,'X'); [g.box(P(x*.12,.07,.80),(.19,.09,.24),R,'pad',.03) for x in(-1,1)]; g.cyl(P(0,.12,.74),P(0,.16,.03),.03,'frame'); g.cyl(P(0,.16,.05),P(0,-.85,.05),.028,'frame'); a=m.ank['l']; f,u=-a[1],a[2]; [g.cyl(P(-.24,f+x[0],u+x[1]),P(.24,f+x[0],u+x[1]),.045,'pad',bev=.02) for x in((-.07,.13),)]; g.cyl(P(0,f-.07,u+.13),P(0,-.80,.05),.024,'frame'); g.box(P(0,f+.10,u-.10),(.46,.24,.03),Matrix.Rotation(math.radians(45),3,'X'),'frame',.01); g.cyl(P(0,f+.1,u-.1),P(0,-.45,.05),.024,'frame'); g.cyl(P(-.26,.16,.03),P(.26,.16,.03),.026,'frame'); g.cyl(P(-.26,-.85,.03),P(.26,-.85,.03),.026,'frame')
ex('extensao-lombar',bex,bexg,128,14)
def hip(t):
    # as escápulas ficam apoiadas no banco e o corpo gira em volta delas
    a=-56-37*t; d=(-S(a),-C(a)); s=(-.43-.13*d[0]-.112*d[1],.432-.035*t-.13*d[1]+.112*d[0]); h=(s[0]+.5*d[0],s[1]+.5*d[1]); return dict(hip=h,lean=a,chest=mix(-62,-84,t),look=mix(-32,-46,t),foot=dict(at=(.17,.45,F),out=12),hand=bar(.34,h[0]+.02,h[1]+.145,(1,-1,.3)))
def hipb(g,m,t): g.box(P(0,-.50,.375),(.95,.30,.085),None,'pad',.03); [(g.cyl(P(x,-.50,.34),P(x,-.50,.03),.026,'frame'),g.cyl(P(x,-.70,.03),P(x,-.30,.03),.024,'frame')) for x in(-.35,.35)]
ex('elevacao-pelvica',hip,both(hipb,lambda g,m,t:(g.barbell(P(0,*m.gripfu)),g.cyl(P(-.17,*m.gripfu),P(.17,*m.gripfu),.045,'pad',bev=.015))),106,4)
def hipm(g,m,t):
    hipb(g,m,t); f,u=m.gripfu; g.cyl(P(-.24,f,u),P(.24,f,u),.055,'pad',bev=.02); g.cyl(P(-.44,f,u),P(.44,f,u),.016)
    for x in(-1,1): g.tube([P(x*.44,-.85,.32),P(x*.44,(f-.85)/2,(u+.32)/2+.04),P(x*.44,f,u)],.024,'frame'); g.ball(P(x*.44,-.85,.32),.045,'frame'); g.cyl(P(x*.44,-.85,.32),P(x*.44,-.85,.03),.028,'frame'); [g.anilha(P(x*a_,f-.10,u-.01),(x,0,0),.17,.046) for a_ in(.44,.49,.54)]
    g.cyl(P(-.44,-.85,.05),P(.44,-.85,.05),.026,'frame')
ex('elevacao-pelvica-na-maquina',hip,hipm,58,8)
def abd(t): a=6+36*t; k=.118+.489*S(a); f=.489*C(a); return dict(EX,hip=(0,.60),hand=dict(EX['hand'],at=(.27,-.10,.50)),foot=dict(at=(k,f+.10,.16),out=a*.55,pitch=-4,pole=(S(a)*1.0,C(a),.9)))
def abdg(inn):
    def r(g,m,t):
        SB(g,m,t); 
        for x,q in((1,'l'),(-1,'r')):
            k=Vector(m.knee[q]); o=Vector((x*(.085 if not inn else -.085),.07,0)); c=k+o; g.box(c,(.05,.20,.15),None,'pad',.022); g.tube([P(0,.02,.42),Vector((c.x*.7,c.y*.8,.40)),Vector((c.x,c.y,c.z-.06))],.02,'frame')
            g.box(P(x*abs(m.ank[q][0]),-m.ank[q][1]+.05,.06),(.12,.26,.03),None,'frame',.01)
        STACK(-.62)(g,m,t); [g.cyl(P(x*.27,-.15,.50),P(x*.27,-.05,.50),.018,'rubber') for x in(-1,1)]
    return r
ex('cadeira-abdutora',lambda t:abd(t),abdg(False),74,15); ex('cadeira-adutora',lambda t:abd(1-t),abdg(True),22,14)
def calf(t,lean=0,u0=.16,**k):
    p=-14+54*t; b=(.10,u0); an=(b[0]-.145*C(p)+.0,b[1]+.145*S(p)+.045+.0); return dict(hip=(an[0]*.5,an[1]+.975),lean=lean,chest=lean,look=0,foot=dict(at=(.12,*an),pitch=p,toe=-max(0,p),out=6),**k)
STEP=lambda g,m,t:g.box(P(0,.16,.06),(.62,.26,.115),None,'frame',.015)
def calfm(g,m,t):
    STEP(g,m,t); STACK(.72,0,1.95)(g,m,t); s=m.sh['l']; u=s[2]+.075
    for x in(-1,1): g.box(P(x*.17,-s[1]+.02,u),(.12,.26,.07),None,'pad',.028); g.tube([P(x*.17,-s[1]+.12,u),P(x*.17,.40,u+.02),P(x*.13,.70,1.45)],.022,'frame')
    g.cyl(m.grip['l'],m.grip['r'],.018,'rubber')
ex('panturrilha-em-pe',lambda t:calf(t,hand=dict(at=(.17,.36,1.60+.10*t),axis=(0,0,1),pole=(.7,.0,-1),flip=1)),lambda g,m,t:(STEP(g,m,t),STACK(.72,0,1.95)(g,m,t),[(g.box(P(x*.17,-m.sh['l'][1]+.02,m.sh['l'][2]+.085),(.12,.26,.07),None,'pad',.028),g.tube([P(x*.17,-m.sh['l'][1]+.12,m.sh['l'][2]+.085),P(x*.17,.42,m.sh['l'][2]+.09),P(x*.13,.70,1.50)],.022,'frame'),g.cyl(Vector(m.grip['l' if x>0 else 'r'])-Vector((0,0,.07)),Vector(m.grip['l' if x>0 else 'r'])+Vector((0,0,.09)),.018,'rubber')) for x in(-1,1)]),142,8)
ex('panturrilha-em-pe-com-halteres',lambda t:(lambda p:dict(p,hand=hang(.32,.02,p['hip'][1]+.495-ARM)))(calf(t)),both(STEP,DB((0,1,0))),142,8)
ex('panturrilha-em-pe-no-smith',lambda t:calf(t,3,hand=BK),both(STEP,SMITH(-.10,True)),142,8)
def scalf(t): p=-14+48*t; b=(.55,.16); an=(b[0]-.145*C(p),b[1]+.145*S(p)+.045); return dict(hip=(0,.60),lean=2,chest=2,look=6,foot=dict(at=(.12,*an),pitch=p,toe=-max(0,p),out=4),hand=dict(at=(.12,.40,an[1]+.63),axis=(1,0,0),pole=(1,-1,.0),flip=-1))
def scalfg(g,m,t):
    g.box(P(0,0,.465),(.34,.36,.08),None,'pad',.03); g.cyl(P(0,0,.03),P(0,0,.43),.03,'frame'); g.cyl(P(0,0,.05),P(0,.95,.05),.028,'frame'); g.box(P(0,.60,.09),(.52,.18,.10),None,'frame',.015); k=(m.knee['l']+m.knee['r'])/2; f,u=-k[1]-.09,k[2]+.105; g.cyl(P(-.24,f,u),P(.24,f,u),.05,'pad',bev=.02); h=m.gripfu; g.cyl(P(-.20,*h),P(.20,*h),.016); g.cyl(P(0,f,u),P(0,*h),.02,'frame'); g.tube([P(0,.95,.50),P(0,.72,.60),P(0,f,u)],.024,'frame'); g.cyl(P(0,.95,.05),P(0,.95,.50),.028,'frame'); g.cyl(P(-.30,.80,.62),P(.30,.80,.62),.016); [g.anilha(P(x*.17,.80,.62),(x,0,0),.15,.05) for x in(-1,1)]; g.cyl(P(-.26,.95,.03),P(.26,.95,.03),.026,'frame')
ex('panturrilha-sentada',scalf,scalfg,118,8)
# ---- abdômen
EAR=dict(at=(.115,.02,.20),axis=(.2,-.3,1),pole=(1,.25,.35),flip=1,rel=1,dir=(-.6,-.3,.5),curl=(22,28,18),thumb=(0,0,0),off=.015)
CR=dict(hip=(0,.115),lean=-90,chest=-86,look=-74,foot=dict(at=(.14,.52,F),out=8),hand=EAR)
ex('abdominal',ab(CR,dict(lean=-82,chest=-44,look=-26)),None,62,14); ex('sit-up',ab(CR,dict(lean=-22,chest=2,look=14)),None,62,14)
KNE=dict(hip=(-.06,.55),foot=dict(at=(.12,-.52,.085),free=85,out=2,pole=(0,.7,-1)))
CH=dict(at=(.085,.13,.20),axis=(0,.2,1),pole=(.6,.6,-1),flip=1,rel=1)
def ccg(g,m,t): CABLE(.88,1.95,'rope',-.30)(g,m,t)
ex('abdominal-na-polia',ab(dict(KNE,lean=6,chest=10,look=14,hand=CH),dict(hip=(-.14,.54),lean=34,chest=84,look=100)),ccg,68,10)
ex('elevacao-de-pernas',ab(dict(HG,foot=dict(at=(.07,.04,.24),free=35,out=2)),dict(hip=(.0,1.215),lean=-12,chest=-3,foot=dict(at=(.07,.90,1.36),free=35,out=2,pole=(0,.2,1)))),BAR(2.32,.62),58,4)
ex('prancha',lambda t:dict(PLANK(.335+.012*t),hand=dict(at=(.17,.76,.045),axis=(0,0,1),pole=(.12,-1,-.6),flip=1)),None,58,14)
# ---- funcionais
SQA=dict(SQ,lean=2,chest=2,hand=bar(.24,.10,.93,(.6,-1,0),curl=OPEN))
FWD=lambda u,f=.60:dict(at=(.17,f,u),axis=(1,0,0),pole=(1,-.2,-.6),flip=-1,curl=OPEN,thumb=(0,0,0))
ex('agachamento',ab(dict(SQ,lean=2,chest=2,hand=dict(at=(.24,.16,.94),axis=(1,0,0),pole=(.8,-1,-.1),flip=-1,curl=OPEN,thumb=(0,0,0))),dict(DN,lean=42,chest=34,hand=FWD(1.0,.52))),None,42,8)
JUP=dict(hip=(0,1.30),lean=0,chest=-4,look=-6,foot=dict(at=(.13,-.03,.33),pitch=52,out=8,toe=-6),hand=dict(at=(.34,-.18,1.22),axis=(0,1,0),pole=(.4,-1,.2),flip=1,curl=OPEN,thumb=(0,0,0)))
JDN=dict(hip=(-.36,.60),lean=50,chest=42,look=10,foot=dict(at=(.16,0,F),pitch=0,out=14,toe=0),hand=dict(at=(.34,-.34,.72),axis=(0,1,0),pole=(.4,-1,.2),flip=1,curl=OPEN,thumb=(0,0,0)))
ex('agachamento-com-salto',ab(JDN,JUP),None,42,8)
FK=lambda t:0
PX=dict(dir=(0,0,-1)); VR=dict(dir=(0,1,0)); AP=dict(dir=(0,-.5,.87)); AL=dict(dir=(0,-.25,1)); RK=bar(.30,.12,1.575,(.25,1,-.4),**AP)
THB=dict(hip=(-.32,.54),lean=30,chest=20,look=2,foot=SF,hand=bar(.30,.03,1.00,(.25,1,-.4),**AP)); THS=dict(hip=(0,1.045),lean=0,chest=-3,look=0,foot=SF,hand=dict(RK)); THP=dict(hip=(0,1.045),lean=0,chest=0,look=0,foot=SF,hand=bar(.36,.0,2.17,(.8,.5,-1),**AL))
ex('thruster',keys((0,THB),(.5,THS),(.75,dict(THS,hand=bar(.33,.14,1.84,(.6,.8,-.8),**AL))),(1,THP)),BB(),32,6)
BL=lambda f,u,s=.13:dict(at=(s,f,u),axis=(0,.3,1),pole=(.8,.1,-1),flip=1,curl=(26,28,20),thumb=(0,0,0),off=.0)
WB=dict(hip=(-.32,.54),lean=30,chest=20,look=0,foot=SF,hand=BL(.24,.92)); WS=dict(hip=(0,1.045),lean=0,chest=-3,look=-12,foot=SF,hand=BL(.26,1.46)); WU=dict(hip=(0,1.07),lean=0,chest=-4,look=-26,foot=dict(SF,at=(.20,0,.14),pitch=26,toe=-26),hand=BL(.16,2.13))
ex('wall-ball',keys((0,WB),(.55,WS),(1,WU)),lambda g,m,t:g.ball((Vector(m.grip['l'])+Vector(m.grip['r']))/2+Vector((0,-.03,.02)),.135,'rubber'),38,6)
ex('kettlebell-swing',keys((0,dict(hip=(-.32,.94),lean=64,chest=60,look=34,foot=dict(at=(.22,0,F),out=16),hand=bar(.035,-.20,.72,(.8,-.4,.1)))),(.5,dict(hip=(-.08,1.03),lean=16,chest=14,look=8,foot=dict(at=(.22,0,F),out=16),hand=bar(.035,.40,1.02,(.8,-.4,-.2)))),(1,dict(hip=(.02,1.045),lean=-4,chest=-6,look=0,foot=dict(at=(.22,0,F),out=16),hand=bar(.035,.63,1.50,(.8,-.2,-.6))))),lambda g,m,t:g.kettle((Vector(m.grip['l'])+Vector(m.grip['r']))/2,down=tuple((Vector(m.grip['l'])+Vector(m.grip['r'])-Vector(m.sh['l'])-Vector(m.sh['r'])).normalized())),70,8)
BX=lambda f,u,p=0:dict(at=(.14,f,u),pitch=p,out=8,toe=0)
ARMS=lambda s,f,u:dict(at=(s,f,u),axis=(0,1,0),pole=(.4,-1,-.2),flip=1,curl=OPEN,thumb=(0,0,0))
ex('box-jump',keys((0,dict(hip=(-.62,.70),lean=48,chest=40,look=6,foot=BX(-.28,F),hand=ARMS(.34,-.70,.84))),(.5,dict(hip=(-.05,1.42),lean=20,chest=14,look=6,foot=BX(.12,.74,18),hand=ARMS(.26,.42,1.72))),(1,dict(hip=(.30,1.10),lean=36,chest=28,look=4,foot=BX(.56,.58),hand=ARMS(.22,.84,1.46)))),lambda g,m,t:(g.box(P(0,.62,.25),(.62,.62,.50),None,'pad',.012),),62,8)
def rope(g,m,t):
    a=360*t*2-90; l,q=Vector(m.grip['l']),Vector(m.grip['r']); c=(l+q)/2; pts=[l]
    for k in range(1,12):
        x=math.cos(math.pi*k/12); r=.98*math.sin(math.pi*k/12)**.6; pts.append(Vector((x*.52,c.y-r*C(a),c.z+.02+r*S(a)*(1.0 if S(a)<0 else 1.05))))
    pts.append(q); g.tube(pts,.007,'band'); [g.cyl(Vector(m.grip[k])+Vector((0,.07,0)),Vector(m.grip[k])-Vector((0,.07,0)),.014,'rubber') for k in 'lr']
ex('double-under',lambda t:(lambda h:dict(hip=(0,1.02+h),lean=3,chest=3,look=0,foot=dict(at=(.07,-.01,.14+h),pitch=36,out=6,toe=-26*(1-h/.22)),hand=dict(at=(.42,.14,1.10+h*.6),axis=(0,1,0),pole=(.1,-1,-.2),flip=1)))(.22*S(180*t)),rope,30,6)
def ttb(t):
    """As pernas sobem em arco, quase esticadas, até o pé encostar na barra."""
    a=-6+166*t; b=math.sin(math.pi*t); h=(-.24*t,1.21+.15*t); r=.955-.065*t-.03*b
    return dict(HG,hip=h,lean=36*t,chest=12*t,look=-8+14*t,foot=dict(at=(.07,h[0]+r*S(a),h[1]-r*C(a)),free=40-20*t,out=2,pole=(0,C(a),S(a))))
ex('toes-to-bar',ttb,BAR(2.32,.80),48,4)
ex('muscle-up',keys((0,HG),(.55,dict(hip=(-.16,1.72),lean=6,chest=6,look=0,foot=dict(at=(.06,.10,.86),free=40,out=2),hand=bar(.34,0,2.32,(.7,-.6,-1)))),(1,dict(hip=(-.02,2.44),lean=12,chest=10,look=4,foot=dict(at=(.06,-.06,1.48),free=40,out=2),hand=bar(.30,0,2.32,(.5,-1,.1))))),BAR(2.32,.70),35,4)
HS=lambda su:dict(hip=(0,su+.5),lean=180,chest=180,look=196,foot=dict(at=(.07,.02,su+.5+.975),free=55,out=2,pole=(0,-1,.0)),hand=dict(at=(.30,-.06,.0),axis=(1,0,0),pole=(.6,.9,.2),flip=1,dir=(0,-1,0),curl=FLAT,thumb=(-10,0,0),off=.036))
ex('handstand-push-up',lambda t:mix(HS(.36),HS(.635),t),None,150,4)
FLR=dict(hip=(-.40,.66),lean=56,chest=50,look=20,foot=dict(at=(.15,-.02,F),out=16,pitch=0,toe=0)); EXTN=dict(hip=(.02,1.08),lean=-4,chest=-8,look=-2,foot=dict(at=(.15,-.03,.16),out=12,pitch=34,toe=-34))
ex('snatch',keys((0,dict(FLR,hand=bar(.52,.10,.30,(.6,-1,0),dir=(.35,0,-1)))),(.42,dict(EXTN,hand=bar(.52,.14,1.12,(1,-.2,.6),dir=(.3,0,-1)))),(.7,dict(hip=(-.06,.94),lean=6,chest=2,look=0,foot=dict(at=(.19,-.01,F),out=18,pitch=0,toe=0),hand=bar(.52,.24,1.50,(1,-.7,-.3),dir=(.3,1,.1)))),(1,dict(hip=(-.18,.72),lean=20,chest=12,look=0,foot=dict(at=(.22,0,F),out=22,pitch=0,toe=0),hand=bar(.52,-.02,1.76,(1,.2,-.6),dir=(.35,-.25,1))))),BB(),34,6)
CLN=dict(hip=(-.20,.72),lean=18,chest=10,look=0,foot=dict(at=(.22,0,F),out=22,pitch=0,toe=0),hand=bar(.31,.06,1.225,(.25,1,-.4),**AP)); PTR=lambda s,f=.10,u=.30:dict(FLR,hand=bar(s,f,u,(.5,-1,0),**PX))
ex('clean',keys((0,PTR(.31)),(.42,dict(EXTN,hand=bar(.31,.14,1.05,(1,-.4,.5),**PX))),(.72,dict(hip=(-.06,.92),lean=6,chest=2,look=0,foot=dict(at=(.19,-.01,F),out=18,pitch=0,toe=0),hand=bar(.31,.26,1.24,(1,-.6,-.35),**VR))),(1,CLN)),BB(),34,6)
JR=dict(hip=(0,1.045),lean=0,chest=-3,look=0,foot=dict(at=(.15,-.02,F),out=16,pitch=0,toe=0),foot2=dict(at=(.15,-.02,F),out=16,pitch=0,toe=0))
ex('clean-and-jerk',keys((0,dict(PTR(.33),foot2=dict(FLR['foot']))),(.25,dict(EXTN,foot2=dict(EXTN['foot']),hand=bar(.33,.14,1.05,(1,-.4,.5),**PX))),(.42,dict(JR,hip=(-.04,.99),lean=5,hand=bar(.33,.26,1.31,(1,-.6,-.35),**VR))),(.6,dict(JR,hand=bar(.32,.12,1.575,(.25,1,-.4),**AP))),(.78,dict(JR,hip=(0,1.0),foot=dict(at=(.13,.14,F),out=12,pitch=0,toe=0),foot2=dict(at=(.14,-.20,.10),out=11,pitch=18,toe=-18),hand=bar(.35,.13,1.80,(.6,.8,-.8),**AL))),(1,dict(hip=(0,.90),lean=0,chest=0,look=0,foot=dict(at=(.12,.36,F),out=8,pitch=0,toe=0),foot2=dict(at=(.12,-.50,.15),out=6,pitch=46,toe=-46),hand=bar(.38,.0,2.03,(.8,.4,-1),**AL)))),BB(),42,6)
M['deadlift']=dict(M['levantamento-terra']); 
def clm(t):
    p=PLANK(.62,hand=FL(.23,.50)); a=dict(p['foot']); b=dict(at=(.10,.02,.16),pitch=58,out=2,toe=-52,pole=(0,.5,-1)); p['hip']=(p['hip'][0],p['hip'][1]+.05); return dict(p,lean=p['lean']+6,foot=mix(a,b,t),foot2=mix(b,a,t))
ex('mountain-climber',clm,None,56,14)
JK=lambda s,f,u,p:dict(at=(s,f,u),axis=(0,1,0),pole=p,flip=1,curl=OPEN,thumb=(0,0,0))
def jack(t): a=12+150*t; h=.12*S(180*t); return dict(hip=(0,mix(1.05,1.0,t)+h),lean=0,chest=0,look=0,foot=dict(at=(.09+.36*t,0,F+.02+h),pitch=16,toe=-16,out=10+10*t),hand=JK(.225+.62*S(a),.04,1.55-.63*C(a)+h,(1,-.6,-.4+.4*t)))
ex('polichinelo',jack,None,12,4)
def ciclo(x,k):
    """Curva fechada que passa pelos pontos (fração do ciclo, valor), lisa nas emendas."""
    x%=1; n=len(k); i=max(j for j in range(-1,n) if (k[j][0]-(1 if j<0 else 0))<=x); P_=lambda j:(k[j%n][0]+(j//n),k[j%n][1])
    (x0,y0),(x1,y1),(x2,y2),(x3,y3)=(P_(i+d) for d in(-1,0,1,2)); m1,m2=(y2-y0)/(x2-x0),(y3-y1)/(x3-x1); h=x2-x1; u=(x-x1)/h
    return y1*(2*u**3-3*u*u+1)+h*m1*(u**3-2*u*u+u)+y2*(3*u*u-2*u**3)+h*m2*(u**3-u*u)
# corrida: ângulo da coxa, dobra do joelho e ponta do pé ao longo de uma passada; 0 é o pé tocando o chão
COXA=[(0,31),(.10,20),(.20,2),(.30,-17),(.38,-24),(.48,-12),(.60,20),(.72,46),(.80,52),(.90,43)]
JOELHO=[(0,16),(.11,36),(.20,31),(.30,18),(.36,17),(.46,52),(.58,98),(.66,106),(.76,84),(.88,36),(.95,17)]
PE=[(0,-6),(.12,-14),(.22,-8),(.32,22),(.38,30),(.50,18),(.70,4),(.88,-4)]
def run(t):
    LT,LC,LU,LL=.489,.497,.292,.286; u0=1.0+.030*C(720*(t-.40))
    def perna(x):
        th,k=ciclo(x,COXA),ciclo(x,JOELHO); g=th-k; f=LT*S(th)+LC*S(g); return dict(at=(.095-.02*max(0,S(th)),f,u0-LT*C(th)-LC*C(g)),pitch=-g+ciclo(x,PE),out=4,toe=-26*max(0,1-abs(x%1-.31)/.09),pole=(.04,1,.25),up=(0,S(g),C(g)))
    def braco(x):
        c=C(360*(x-.80)); al=-10+44*c; be=96+13*c; ff=al+be; s=.235+.03*(1-c)/2-.115*(1+c)/2; r=LL+.085
        return dict(at=(s,LU*S(al)+r*S(ff),-LU*C(al)-r*C(ff)),axis=(.12,C(ff),S(ff)),pole=(.55,-1,-.35),flip=1,rel=1,curl=(66,84,48),fist=1)
    return dict(hip=(0,u0),lean=7,chest=9,look=1,twist=-9*C(360*(t-.80)),face=0,foot=perna(t+.5),foot2=perna(t),hand=braco(t),hand2=braco(t+.5))
ex('corrida',run,None,64,5)
ERG=dict(look=2,foot=dict(at=(.12,.74,.32),pitch=-48,out=4,up=(0,S(48),C(48)),pole=(.15,.2,1)))
def ergg(g,m,t): h=M['remo']['pose'](t)['hip']; g.cyl(P(0,-.75,.20),P(0,1.12,.28),.03,'metal'); g.box(P(0,h[0],h[1]-.125),(.30,.26,.06),None,'pad',.025); g.cyl(P(0,1.10,.42),P(0,1.10,.42),.02) if False else None; g.cyl(P(-.05,1.14,.42),P(.05,1.14,.42),.24,'rubber',bev=.02); g.cyl(P(-.055,1.14,.42),P(.055,1.14,.42),.15,'frame',bev=.01); [g.box(P(x*.13,.84,.30),(.12,.03,.28),Matrix.Rotation(math.radians(-42),3,'X'),'rubber',.01) for x in(-1,1)]; f,u=m.gripfu; g.cyl(P(-.24,f,u),P(.24,f,u),.016); g.cable(P(0,f,u),P(0,1.06,.62)); g.cyl(P(-.25,-.72,.03),P(.25,-.72,.03),.026,'frame'); g.cyl(P(0,-.72,.03),P(0,-.72,.20),.026,'frame'); g.cyl(P(-.25,1.14,.05),P(.25,1.14,.05),.026,'frame'); g.cyl(P(0,1.14,.05),P(0,1.14,.20),.026,'frame')
ex('remo',keys((0,dict(ERG,hip=(.16,.40),lean=26,chest=26,hand=bar(.20,.88,.72,(.6,-.6,.1)))),(.6,dict(ERG,hip=(-.17,.40),lean=8,chest=8,hand=bar(.20,.50,.74,(.6,-.8,0)))),(1,dict(ERG,hip=(-.19,.40),lean=-18,chest=-16,hand=bar(.20,-.06,.74,(.6,-1,.1))))),ergg,58,10)
def climb(t):
    A=dict(at=(.0,.20,2.18),axis=(0,0,1),pole=(1,-.2,-.6),flip=1); B=dict(at=(.0,.20,1.72),axis=(0,0,1),pole=(1,-.2,-.8),flip=1); return dict(mix(dict(hip=(-.02,1.06),lean=4,chest=2,look=-10,foot=dict(at=(.07,.24,.40),free=35,out=2),hand=A,hand2=B),dict(hip=(-.06,1.30),lean=0,chest=-4,look=-12,foot=dict(at=(.07,.24,.98),free=35,out=2),hand=dict(A,at=(0,.20,2.18)),hand2=dict(B,at=(0,.20,2.02))),t))
ex('corda',climb,lambda g,m,t:g.cyl(P(0,.20,.10),P(0,.20,2.40),.02,'band'),40,4)
BPL=PLANK(.63,hand=FL(.28,.50)); BCR=dict(hip=(-.20,.50),lean=62,chest=62,look=30,foot=dict(at=(.17,.02,F+.03),pitch=22,out=14,toe=-22,pole=(.3,1,.2)),hand=dict(FL(.26,.50))); BJ=dict(hip=(0,1.30),lean=0,chest=-4,look=-6,foot=dict(at=(.13,-.03,.33),pitch=52,out=8,toe=-6,pole=(.3,1,0)),hand=dict(at=(.22,.04,2.42),axis=(1,0,0),pole=(1,.2,-.6),flip=-1,dir=(0,0,1),curl=FLAT,thumb=(-10,0,0),off=.036))
ex('burpee',keys((0,BPL),(.5,BCR),(1,BJ)),None,58,8)

# estes andam em círculo: o último quadro emenda no primeiro
CICLO={'corrida':24,'double-under':16}
for k_,n_ in CICLO.items(): M[k_]['ciclo']=n_
