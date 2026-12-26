"""Mais exercícios: ombros, trapézio, costas e lombar."""
from mais import *
n1=lambda v:tuple(x/math.sqrt(sum(y*y for y in v)) for x in v)
def linha(t,*k): return tuple(curva(t,[(a,v[i]) for a,v in k]) for i in range(3)) # direção que muda ao longo do movimento
def frente(m,x=0,y=0): R=m.R['spine_03']; return Vector(m.X['spine_03']+R@np.array([0,-.115-y,x])),Vector(R@np.array([0,-1.,0]))
def TORRE1(s0,f,u,h=1.95,eixo=(0,1,0),q='l'):
    """Uma torre só, ao lado, com um puxador na mão."""
    def r(g,m,t):
        k=1 if s0<0 else -1; h_=Vector(m.grip[q]); g.tower(f,s0,h); p=P(s0+.18*k,f,u); g.pulley(p,(0,1,0)); g.box(P(s0+.08*k,f,u),(.16,.08,.10),None,'frame',.012); d=(p-h_).normalized(); a=Vector((eixo[0],-eixo[1],eixo[2])); a=(a-d*a.dot(d)).normalized(); g.cyl(h_-a*.055,h_+a*.055,.0165,'rubber'); g.tube([h_-a*.055,h_+d*.10,h_+a*.055],.006,'wire'); g.cable(h_+d*.10,p)
    return r
def firme(a,b):
    """Das duas poses, a mão vai em linha reta de um lugar ao outro."""
    A,B=fixa(a),fixa(dict(a,**b)); return lambda t:mix(A,B,t)
def joelho(p,q='r',s=0,f=0,u=.055,**k):
    """A mão apoiada em cima do joelho."""
    OS.solve(p); v=OS.knee[q]; return dict(at=(abs(float(v[0]))+s,-float(v[1])+f,float(v[2])+u),axis=(1,0,0),flip=-1,dir=(0,1,-.35),curl=OPEN,thumb=(0,0,0),off=.03,**dict(dict(pole=(.8,-.6,.3)),**k))
# ---- ombros
UPB=BACKREST((0,.60),-6,.80)
def ARN(t):
    k=curva(t,[(0,0),(.12,.04),(.62,.96),(1,1)]); return dict(UP,hand=dict(ua=linha(t,(0,(.26,.84,-.42)),(.40,(.84,.40,-.16)),(1,(.30,.05,.95))),fa=linha(t,(0,(-.02,-.10,1)),(.40,(.02,0,1)),(1,(-.16,0,1))),axis=(-C(180*k),-S(180*k),0),flip=-1))
ex('desenvolvimento-arnold',vivo(ARN,chest=(-1,-4,-1),look=(-1,-3,2),shrug=(-3,0,7)),both(UPB,DBE),30,8)
ex('desenvolvimento-sentado-com-halteres',vivo(ab(dict(UP,hand=dict(alt=62,frt=22,fa=(.04,0,1),axis=(1,0,0),flip=-1)),dict(hand=dict(alt=166,frt=5,fa=(-.16,0,1),axis=(1,0,0),flip=-1))),chest=(-2,-4,-1),look=(-2,-4,2),shrug=(-2,0,7),bend=(6,-2)),both(UPB,DB()),28,8)
DEVS=keys((0,dict(UP,chest=-9,look=-8,shrug=-2,hand=via((.24,.40,-.89),(-.40,.18,.90),(0,-.05,1),reach=12,off=.02)(.31))),(.42,dict(UP,chest=-10,look=-9,shrug=-1,hand=via((.74,.50,-.45),(-.40,.12,.91),(0,0,1))(.32))),(.72,dict(UP,chest=-8,look=-4,shrug=2,hand=via((.80,.42,.42),(-.32,-.06,.95),(0,-.1,1))(.32))),(1,solto(dict(UP,shrug=5,hand=cima(.32,.02)),.32)))
ex('desenvolvimento-sentado',liso(DEVS,.75),both(UPB,BB()),30,8)
def KBOMBRO(g,m,t):
    """A bola encosta atrás do antebraço."""
    for x,q in((1,'l'),(-1,'r')): fa=(Vector(m.X['hand_'+q])-Vector(m.elbow[q])).normalized(); o=Vector((x*(.85-.45*t),.35+.65*t,0)); o=(o-fa*o.dot(fa)).normalized(); g.kettle(m.grip[q],down=tuple(o*.80-fa*.60),axis=tuple(m.eixo[q]))
ex('desenvolvimento-com-kettlebell',vivo(lambda t:dict(STAND,hand=dict(ua=linha(t,(0,(.34,.50,-.80)),(.45,(.84,.42,-.05)),(1,(.24,.05,.97))),fa=linha(t,(0,(-.26,.10,.95)),(.45,(-.10,.04,1)),(1,(-.12,0,1))),axis=linha(t,(0,(.55,-.83,0)),(.5,(.95,-.3,0)),(1,(1,0,0))),flip=-1)),lean=(-1,-2,0),chest=(-3,-5,-1),look=(-2,-4,2),shrug=(-3,0,7),hu=(-.005,-.004,-.003)),KBOMBRO,28,6)
PV=(.10,1.95,.05); RL=math.dist(PV,(.20,.20,1.34))
def LAND(t): f=.20+.40*t; s=.20-.06*t; u=.05+math.sqrt(RL**2-(1.95-f)**2-(s-.10)**2); e=n1((s-PV[0],f-PV[1],u-PV[2])); return dict(hip=(-.05,1.035),lean=7,chest=5,look=0,foot=dict(at=(.14,.14,F),out=8),foot2=dict(at=(.14,-.30,pisa(16)),pitch=16,toe=-16,out=10),hand=dict(at=(s,f,u),axis=e,pole=(.45,-.4,-1),flip=1),hand2=WAIST)
ex('desenvolvimento-na-landmine',vivo(LAND,lean=(-2,2),chest=(-3,4),reach=(-10,14),shrug=(-3,6)),MINA(PV,.20,.03),-48,8)
JP=dict(JR,foot=dict(PE_,at=(.15,-.02,F)),foot2=dict(PE_,at=(.15,-.02,F))); JPT=dict(PE_,at=(.15,-.02,pisa(18)),pitch=18,toe=-18)
ex('push-press',liso(keys((0,OMBRO(dict(JP,look=-7),.31)),(.22,OMBRO(dict(JP,hip=(-.03,.95),lean=2,chest=-3,look=-8),.31)),(.40,dict(JP,hip=(0,1.05),chest=-4,look=-3,hand=QUEIXO(.31))),(.52,dict(JP,hip=(.005,1.075),chest=-5,look=-4,foot=JPT,foot2=JPT,hand=SAI(.32))),(.74,dict(JP,hip=(0,1.05),chest=-4,look=-3,hand=TESTA(.32))),(1,solto(dict(JP,hip=(0,HIP-.01),chest=0,hand=cima(.33,.035)),.33,(0,-.25,1))))),BB(),32,6)
SENT=dict(hip=(.26,.60),lean=2,chest=2,look=0,foot=dict(at=(.18,.66,F),out=14))
ex('elevacao-lateral-sentado',vivo(lambda t:dict(SENT,hand=lat(t)),**{k:v for k,v in LEVA.items() if k not in('hf','hu')}),both(FLATB,DB((0,1,0))),24,8)
def latm(t): return dict(SEAT,hand=dict(alt=12+76*t,frt=10,cot=92,para=(0,1,0),axis=(0,0,1),flip=1))
def latmg(g,m,t):
    SB(g,m,t); STACK(-.62)(g,m,t); z=float(m.sh['l'][2])
    for x,q in((1,'l'),(-1,'r')):
        e,w,s=(Vector(v) for v in(m.elbow[q],m.X['hand_'+q],m.sh[q])); d=(e-s).normalized(); fo=(w-e).normalized(); n=fo.cross(d).normalized(); n=n if n.x*x+n.z>0 else -n; c=e+n*.088-d*.05; p=P(.24*x,-.26,z+.02); a,b=c-fo*.10,c+fo*.17
        g.cyl(a,b,.046,'pad',bev=.016); k=Vector((a.x+n.x*.02,p.y,a.z+n.z*.02)); g.tube([p,k,a],.021,'frame'); g.ball(p,.045,'frame'); h=Vector(m.grip[q]); g.cyl(h-n*.02+Vector((0,0,-.05)),h+Vector((0,0,.05)),.016,'rubber')
    g.viga(P(-.26,-.28,z+.02),P(.26,-.28,z+.02),.06,.07,'frame'); g.viga(P(0,-.28,z+.02),P(0,-.60,z+.02),.05,.06,'frame')
ex('elevacao-lateral-na-maquina',vivo(latm,chest=(2,-3),look=(3,-1),shrug=(-3,5)),latmg,24,8)
ex('elevacao-frontal-com-barra',vivo(lambda t:dict(STAND,hand=fr(t,16,s=.24)),bend=(-10,0,8),**FRENTE),BB(L=1.4,plate=.12),48,6)
def ANMAO(R=.17):
    """Anilha segura pelos lados, na linha do antebraço."""
    def r(g,m,t): l,q=Vector(m.grip['l']),Vector(m.grip['r']); a=Vector(m.eixo['l'])+Vector(m.eixo['r']); a.x=0; a=a.normalized() if a.length>.1 else Vector((0,1,0)); g.anilha((l+q)/2-a*.021,a,R,.042)
    return r
ex('elevacao-frontal-com-anilha',vivo(lambda t:dict(STAND,hand=dict(fr(t,14,s=.185),neutro=1,flip=1,curl=(26,30,24),thumb=(4,4,4))),**FRENTE),ANMAO(),48,6)
ex('elevacao-frontal-com-elastico',vivo(lambda t:dict(STAND,hand=fr(t)),bend=(-10,0,8),**FRENTE),BAND((.13,.03,.03)),48,6)
def APOIO(hip,lean,L=.74):
    """Banco inclinado para apoiar o peito."""
    def r(g,m,t):
        q=lambda x,y=.215:no(hip,lean,x,y); g.box(P(0,*q(.36,.158)),(.28,.075,L),Matrix.Rotation(math.radians(lean),3,'X'),'pad',.03); g.viga(P(0,*q(.68)),P(0,*q(.04)),.07,.05); a,b=q(.60),q(.12)
        g.viga(P(0,*a),P(0,a[0]+.12,.05),.055,.075); g.viga(P(0,*b),P(0,b[0]-.02,.05),.055,.075); g.viga(P(0,b[0]-.02,.05),P(0,a[0]+.12,.05),.05,.07,'frame'); [g.viga(P(-.24,f,.035),P(.24,f,.035),.055,.07,'frame') for f in(a[0]+.12,b[0]-.02)]
    return r
APH=(-.30,.88); AP5=dict(hip=APH,lean=50,chest=50,look=34,foot=dict(at=(.17,-.80,pisa(50)),pitch=50,toe=-50,out=4,pole=(.1,1,-.2))); AP5G=APOIO(APH,50)
PRONO=dict(chest=(3,0,-6),look=(-2,4))
ex('elevacao-em-y',vivo(lambda t:dict(AP5,hand=dict(sag(50+126*t,curva(t,[(0,168),(.5,162),(1,166)]),5+24*t,para=(.3,1,0),neutro=1,flip=1),rel=1)),shrug=(2,-2),reach=(10,0),**PRONO),both(AP5G,DBE),52,10)
INVH=vivo(lambda t:dict(BENT,lean=74,chest=74,look=48,hip=(-.33,.95),hand=dict(alt=74+10*t,frt=88-88*t,cot=156,para=(-S(88-88*t),C(88-88*t),0),axis=(0,0,1),flip=1,rel=1)),reach=(12,-4,-20),chest=(5,0,-5),look=(-3,4),bend=(-6,6))
ex('crucifixo-invertido-com-halteres',INVH,DBE,28,10)
ex('crucifixo-invertido-no-banco',vivo(lambda t:dict(AP5,hand=dict(alt=52+34*t,frt=88-90*t,cot=156,para=(-S(88-90*t),C(88-90*t),0),axis=(0,0,1),flip=1,rel=1)),reach=(12,-4,-20),bend=(-6,6),**PRONO),both(AP5G,DBE),46,10)
ex('crucifixo-invertido-na-polia',vivo(lambda t:dict(STAND,lean=2,chest=2,hand=arco(91,103-107*t,160),hand2=arco(84,103-107*t,160)),reach=(10,-4,-20),chest=(4,0,-5),look=(2,-2),bend=(-6,6)),TORRES(1.50,-.02,cruza=True,punho=lambda t,x:(0,0,1)),156,8)
def BANDA2(g,m,t): l,q=Vector(m.grip['l']),Vector(m.grip['r']); e=(l-q).normalized(); g.cyl(l+e*.05,q-e*.05,.010,'band')
ex('abertura-com-elastico',vivo(lambda t:dict(STAND,hand=arco(90,96-82*t,168,axis=(S(96-82*t),-C(96-82*t),0))),reach=(10,-4,-18),chest=(3,0,-5),look=(2,-2)),BANDA2,34,8)
RA_=dict(lean=(2,0,-2),chest=(3,0,-4),look=(5,0),shrug=(-4,0,9),hf=(-.006,.010),bend=(0,-10),hu=(-.005,-.004,-.003))
ex('remada-alta-com-halteres',preso(dict(STAND,hand=pend(.22,.20,pole=(1,-.2,0))),dict(hand=bar(.25,.20,1.265,(1,.12,.35))),**RA_),DB(),28,6)
ex('remada-alta-na-polia',preso(dict(STAND,hand=pend(.22,.20,pole=(1,-.2,0))),dict(hand=bar(.22,.20,1.29,(1,.12,.35))),**RA_),CABLE(.72,.16,'bar',-.12,.30,1.9),130,8)
ex('remada-alta-com-kettlebell',preso(dict(STAND,hand=pend(.045,.26,pole=(1,-.2,0))),dict(hand=bar(.045,.265,1.31,(1,.12,.30))),**RA_),KB1,28,6)
def MUNDO(t): al=12+152*t; return dict(LIE,hand=dict(alt=al,frt=1,cot=160,para=(-.2*C(al),1,.0),axis=(C(al),0,S(al)),flip=1,rel=1,reach=-8))
ex('volta-ao-mundo',vivo(MUNDO,chest=(-2,-3,-6),look=(1,-1),shrug=(-2,6)),both(FLATB,DBE),34,34)
ROT=lambda g_:dict(STAND,hand=dict(alt=9,frt=16,fa=(S(g_),C(g_),0),axis=(0,0,1),flip=1),hand2=WAIST)
ex('rotacao-externa-na-polia',vivo(lambda t:ROT(-42+100*t),twist=(-2,2),chest=(1,-2)),TORRE1(-1.0,.20,1.06,eixo=(0,0,1)),20,8)
ex('rotacao-interna-na-polia',vivo(lambda t:ROT(58-100*t),twist=(2,-2),chest=(-1,1)),TORRE1(1.05,.20,1.06,eixo=(0,0,1)),-16,8)
ex('encolhimento-no-smith',shr(pend(.29,.185)),SMITH(.185),150,10)
ex('encolhimento-na-polia',shr(pend(.24,.20)),CABLE(.80,.16,'bar',-.12,.32,1.9),140,8)
ex('encolhimento-na-maquina',shr(pend(.33,.02,axis=(0,1,0),flip=1)),ARTIC((.40,-.80,.80),(.42,-.40,.80),.30,.17),142,8)
def ALTO(su,s=.21,fs=.13,**k): p=RETO(su,hand=FD(s,.36,(.5,-1,.05),.06)); p['foot']=dict(p['foot'],at=(fs,)+p['foot']['at'][1:]); return dict(p,**k)
PLU=acha(lambda x:ALTO(x,fs=.24),163,.50,.76); TOCA=dict(at=(-.13,.13,-.03),rel=1,axis=(.2,0,1),pole=(.9,.2,-1),flip=1,dir=(-1,.05,.35),curl=OPEN,thumb=(0,0,0),off=.02)
PLA=ALTO(PLU,fs=.24); PLA=dict(PLA,hand2=dict(PLA['hand'])); PLT=fixa(dict(PLA,hand=TOCA,twist=3)); 
ex('toque-no-ombro',liso(keys((0,dict(PLT,twist=3)),(.42,dict(PLA,twist=0)),(.58,dict(PLA,twist=0)),(1,dict(PLT,hand=PLT['hand2'],hand2=PLT['hand'],twist=-3)))),None,50,14)
ex('parada-de-mao',vivo(lambda t:HS(HT-.004*t),look=(0,3),chest=(0,1)),None,150,4)
# ---- costas: puxadas
def PSENTA(g,m,t): g.box(P(0,-.02,.465),(.34,.36,.08),None,'pad',.03); g.cyl(P(0,-.02,.03),P(0,-.02,.42),.03,'frame'); g.cyl(P(-.20,.26,.77),P(.20,.26,.77),.055,'pad',bev=.02); g.cyl(P(0,.26,.77),P(0,.62,.62),.02,'frame'); g.cyl(P(0,-.02,.06),P(0,.62,.06),.026,'frame')
def PDG(att):
    def r(g,m,t):
        PSENTA(g,m,t); g.tower(.66,h=2.28); g.cyl(P(0,.66,2.27),P(0,.13,2.27),.028,'frame'); pp=P(0,.13,2.20); g.pulley(pp); l,q=Vector(m.grip['l']),Vector(m.grip['r'])
        if att=='v': c=(l+q)/2; d=(pp-c).normalized(); k=c+d*.15; g.tube([l,k,q],.012); [g.cyl(x+Vector((0,.055,0)),x-Vector((0,.055,0)),.0165,'rubber') for x in(l,q)]; g.cable(k,pp)
        elif att=='u': d=(pp-l).normalized(); e=Vector(m.eixo['l']); e=(e-d*e.dot(d)).normalized(); g.cyl(l-e*.055,l+e*.055,.0165,'rubber'); g.tube([l-e*.055,l+d*.11,l+e*.055],.006,'wire'); g.cable(l+d*.11,pp)
        else: f,u=m.gripfu; g.cyl(P(-.34,f,u),P(.34,f,u),.0155); g.cyl(P(0,f,u),P(0,f,u+.07),.012); g.cable(P(0,f,u+.06),pp)
    return r
PX_=dict(lean=(2,0,-1),chest=(4,-2,-3),look=(-8,-4,4),shrug=(9,1,-6),reach=(0,-14))
ex('puxada-fechada',preso(dict(PDN,hand=cima(.062,.15,pole=(1,.4,-.6),axis=(0,1,0),flip=1)),dict(lean=-16,chest=-22,hand=neu(.062,.17,1.12,(.55,-.6,-1))),**PX_),PDG('v'),142,10)
ex('puxada-supinada',preso(dict(PDN,hand=cima(.21,.13,pole=(.5,.6,-1),flip=1)),dict(lean=-14,chest=-20,hand=bar(.21,.15,1.12,(.25,-.5,-1),1)),**PX_),PDG('b'),142,10)
ex('puxada-unilateral',preso(dict(PDN,hand=cima(.12,.13,pole=(1,.4,-.6),axis=(0,1,0),flip=1),hand2=dict(at=(.17,.20,.735),axis=(1,0,0),pole=(1,-.6,.2),flip=-1,dir=(0,1,-.1),curl=OPEN,thumb=(0,0,0),off=.03)),dict(lean=-10,chest=-15,hand=neu(.17,.10,1.10,(.5,-.8,-1))),**{**PX_,'twist':(6,0,-7)}),PDG('u'),142,10)
def PMAQ(g,m,t): PSENTA(g,m,t); STACK(.80,0,1.95)(g,m,t); g.cyl(P(0,.62,.62),P(0,.80,.62),.02,'frame'); LEVERS((.34,.62,1.86),None,.05,.80)(g,m,t)
ex('puxada-na-maquina',preso(dict(PDN,hand=cima(.33,.17,pole=(.8,.3,-1),axis=(0,1,0),flip=1)),dict(lean=-7,chest=-12,hand=neu(.31,.17,1.20,(.5,-.5,-1))),**PX_),PMAQ,142,10)
JO=dict(hip=(.0,.55),lean=6,chest=4,look=-6,foot=dict(at=(.13,-.44,.075),free=68,out=2,pole=(0,1,-.4)))
def POSTEA(f,u): return lambda g,m,t:(g.viga(P(-.55,f,.05),P(-.55,f,u),.06,.08),g.viga(P(.55,f,.05),P(.55,f,u),.06,.08),g.viga(P(-.58,f,u),P(.58,f,u),.06,.08),[g.viga(P(x,f-.30,.035),P(x,f+.30,.035),.055,.07,'frame') for x in(-.55,.55)])
ex('puxada-com-elastico',preso(dict(JO,hand=cima(.20,.22,pole=(.8,.3,-1),axis=(1,0,0))),dict(JO,lean=-2,chest=-8,hand=bar(.25,.14,1.02,(.6,-.5,-1))),**PX_),both(POSTEA(.36,2.02),lambda g,m,t:([g.cyl(m.grip[q],P(.05*x,.36,2.0),.0085,'band') for x,q in((1,'l'),(-1,'r'))],HANDLES((1,0,0),.055)(g,m,t))),132,8)
# ---- barra fixa
BX=2.36; TOPO=dict(hip=(-.08,1.70),lean=-8,chest=-16,look=-16)
PB_=lambda h,f=-.34:dict(at=(.06,h[0]+f,h[1]-.82),free=42,out=2)
def PEN(h0,h1,topo=TOPO,cot=171,f0=0,pe=PB_,le=0):
    x=acha(lambda x:dict(HGG,hip=(f0,1.46-x),lean=le,chest=le,hand=h0),cot,.0,.48); a=(f0,1.46-x); return vivo(ab(dict(HGG,hip=a,lean=le,chest=le,hand=h0,foot=pe(a)),dict(topo,hand=h1,foot=dict(pe(topo['hip']),at=(pe(topo['hip'])['at'][0],pe(topo['hip'])['at'][1]-.05,pe(topo['hip'])['at'][2]+.06)))),chest=(2,0,-3),look=(4,-4),reach=(0,-14))
SUPB=(bar(.20,0,BX,(.7,.5,-.6),1),bar(.20,0,BX,(.25,.45,-1),1)); PROB=(bar(.37,0,BX,(1,.15,-.6)),bar(.37,0,BX,(.5,-.1,-1)))
ex('barra-fixa-supinada',PEN(*SUPB,dict(TOPO,hip=(-.13,1.72))),BAR(BX,.70),150,4)
ex('barra-fixa-aberta',PEN(bar(.52,0,BX,(1,.1,-.5)),bar(.52,0,BX,(.7,-.1,-1)),dict(TOPO,hip=(-.08,1.67))),BAR(BX,.80),150,4)
def NEUB(g,m,t): BAR(BX,.70)(g,m,t); [(g.cyl(P(x*.11,-.20,BX),P(x*.11,.20,BX),.0165,'rubber'),g.cyl(P(x*.11,0,BX),P(x*.11,0,BX),.017)) for x in(-1,1)]
ex('barra-fixa-neutra',PEN(neu(.11,.02,BX,(1,.5,-.4)),neu(.11,.02,BX,(.6,.1,-1)),dict(TOPO,hip=(-.12,1.70),lean=-10,chest=-20)),NEUB,150,4)
ex('barra-fixa-com-carga',PEN(*PROB),both(BAR(BX,.70),CINTO),36,4)
def GRAVB(g,m,t): GRAV(g,m,t); g.cyl(P(-.60,0,BX),P(.60,0,BX),.017); [g.tube([P(x*.42,.62,BX+.06),P(x*.42,.30,BX+.06),P(x*.42,0,BX)],.022,'frame') for x in(-1,1)]
ex('barra-fixa-assistida',PEN(*PROB,pe=ajoelha),GRAVB,142,8)
def FXB(h): return dict(at=(.075,h[0]+.42,h[1]-.83),free=10,out=2)
def LACO(g,m,t):
    a=Vector(m.X['foot_l']); b=a+Vector((0,-.05,-.085)); BAR(BX,.70)(g,m,t); [g.tube([P(.012*k,0,BX+.01),b+Vector((.034*k,0,.12)),b+Vector((.030*k,0,0))],.0085,'band') for k in(-1,1)]; g.cyl(b+Vector((-.03,0,0)),b+Vector((.03,0,0)),.0085,'band')
ex('barra-fixa-com-elastico',PEN(*PROB,dict(TOPO,hip=(-.17,1.70),lean=-4,chest=-12),f0=-.12,pe=FXB),LACO,128,4)
ex('barra-fixa-nas-argolas',PEN(neu(.26,0,BX,(1,.3,-.5)),neu(.22,0,BX,(.6,.1,-1)),dict(TOPO,hip=(-.11,1.70),lean=-10,chest=-18)),ARGOLAS(2.92),142,4)
ESC=dict(HG,look=-6)
ex('barra-fixa-escapular',lambda t:(lambda h:dict(ESC,hip=(-.03*t,h),lean=-3*t,chest=-10*t,look=-6-6*t,shrug=14-24*t,reach=0,foot=PB_((-.03*t,h),-.34)))(HG['hip'][1]-.035+.075*t),BAR(BX,.70),150,4)
M['barra-fixa-negativa']=dict(M['barra-fixa'])
def KI(f,le,fp,up,**k): x=acha(lambda x:dict(HGG,hip=(f,1.46-x),lean=le,chest=le),171,.0,.48); h=(f,1.46-x); return dict(HGG,hip=h,lean=le,chest=k.get('ch',le),look=le*.5,foot=dict(at=(.06,h[0]+fp,h[1]-up),free=40,out=2))
ex('barra-fixa-com-kipping',liso(keys((0,KI(.10,-10,-.50,.76,ch=-18)),(.36,KI(-.14,14,.46,.82,ch=20)),(.68,dict(HGG,hip=(-.20,1.50),lean=-20,chest=-22,look=-16,foot=dict(at=(.06,.10,.60),free=50,out=2),hand=bar(.37,0,BX,(.8,.1,-.9)))),(1,dict(HGG,hip=(-.09,1.70),lean=-6,chest=-12,look=-14,foot=dict(at=(.06,-.22,.78),free=50,out=2),hand=bar(.37,0,BX,(.5,-.1,-1)))))),BAR(BX,.70),58,4)
ex('suspensao-na-barra',vivo(lambda t:dict(HG,foot=PB_(HG['hip'])),shrug=(10,4),look=(3,-3),chest=(1,-1)),BAR(BX,.70),150,4)
def LEV(t):
    le=-89*t; ps=36*t; sh=(-.625*S(ps),BX-.012-.625*C(ps)); a=(S(le),C(le)); h=(sh[0]-.4885*a[0],sh[1]-.4885*a[1]); return dict(hip=h,lean=le,chest=le,look=le*.9,foot=dict(at=(.06,h[0]-.972*a[0],h[1]-.972*a[1]),free=42,out=2,pole=(0,a[1],-a[0])),hand=bar(.27,0,BX,(1,.2,-.4)))
ex('front-lever',liso(LEV),BAR(BX,.70),62,4)
# ---- costas: remadas
BI=1.05
def INVE(su,h): return SUPINO(su,1.27,hand=bar(.40,0,BI,(1,.3,-.6) if h else (.6,.3,-1)))
IV0=acha(lambda x:INVE(.80-x,1),172,.0,.50); ex('remada-invertida',vivo(lambda t:mix(INVE(.80-IV0,1),INVE(.835,0),t),chest=(3,-6),look=(4,-4),reach=(12,-20)),BAR(BI,.75),118,12)
REMA=dict(lean=(2,0,-3),look=(-4,5),chest=(6,0,-6),reach=(16,-2,-24),shrug=(3,-4)); PUXA=lambda abd=17,flx=-84,**k:dict(dict(flx=flx,abd=abd,fa=(0,.18,-1),neutro=1,flip=1),**k)
BTG=dict(BENT,foot=dict(at=(.12,-.02,F),out=6))
ex('remada-curvada-com-halteres',preso(dict(BTG,hand=pend(.27,.20,axis=(0,1,0),flip=1)),dict(BTG,hand=PUXA(20)),**REMA),DB((0,1,0)),128,12)
ex('remada-curvada-supinada',preso(dict(BENT,lean=54,chest=50,hand=pend(.24,.19,flip=1)),dict(hand=bar(.24,.10,.96,(.35,-1,.2),1)),**{**REMA,'bend':(0,-6)}),BB(plate=.17),128,12)
PDL=pega(dict(BENT,hip=(-.38,.9),lean=84,chest=82,look=52,hand=pend(.36,.12)),.205,.55,1.0)
ex('remada-pendlay',preso(PDL,dict(hand=bar(.36,PDL['hip'][0]+.30,PDL['hip'][1]-.09,(.8,-1,.5))),chest=(0,-3),look=(0,4),reach=(10,-20)),BB(),128,12)
BTT=dict(BENT,hip=(-.36,.90),lean=48,chest=44,look=24,foot=dict(at=(.24,-.05,F),out=14,pole=(.25,1,0)))
def TBAR(g,m,t):
    c=(Vector(m.grip['l'])+Vector(m.grip['r']))/2; q=P(0,-1.75,.05); d=(q-c).normalized(); b=c+Vector((0,0,-.06)); d=(q-b).normalized(); g.cyl(b-d*.42,q,.0145); g.cyl(b-d*.50,b-d*.16,.0245); g.anilha(b-d*.26,-d,.17,.044); g.anilha(b-d*.31,-d,.17,.044); g.tube([Vector(m.grip['l'])+Vector((0,0,0)),b,Vector(m.grip['r'])],.012); [g.cyl(Vector(m.grip[k])-Vector((0,.05,0)),Vector(m.grip[k])+Vector((0,.05,0)),.0165,'rubber') for k in 'lr']; g.box((q.x,q.y,.02),(.30,.30,.035),None,'frame',.01); g.cyl(q-Vector((0,0,.04)),q+Vector((0,0,.03)),.045,'aco')
ex('remada-cavalinho',preso(dict(BTT,hand=pend(.062,.16,axis=(0,1,0),flip=1)),dict(BTT,hand=dict(flx=-58,abd=16,fa=(-.42,.55,-.75),s=.062,axis=(0,1,0),flip=1)),**REMA),TBAR,58,12)
MEA=dict(hip=(-.26,.90),lean=62,chest=60,look=40,foot=dict(at=(.10,-.42,pisa(20)),pitch=20,toe=-20,out=8,pole=(.1,1,0)),foot2=dict(at=(.14,.10,F),out=6),hand=pend(.2,.1)); MEA=dict(MEA,hand2=joelho(MEA))
ex('remada-meadows',preso(dict(MEA,hand=sag(-2,170,8)),dict(MEA,hand=dict(flx=-74,abd=40,fa=(0,.10,-1),axis=(1,0,0),flip=-1)),chest=(3,-3),look=(-3,3),reach=(16,-20),twist=(4,0,-6)),MINA((.56,-1.75,.05),.26,.06,.17),62,12)
ex('remada-com-apoio-no-banco',preso(dict(AP5,hand=pend(.23,.09,axis=(0,1,0),flip=1)),dict(AP5,hand=PUXA(22,-78)),look=(-2,4),chest=(3,0,-5),reach=(14,-2,-24),shrug=(3,-4)),both(AP5G,DB((0,1,0))),56,10)
RBX=dict(lean=(2,0,0),look=(5,-2),chest=(6,0,-6),reach=(16,-2,-24),shrug=(3,-4))
ex('remada-baixa-aberta',preso(dict(CB,lean=14,chest=16,hand=sag(81,170,2,s=.36)),dict(CB,lean=-6,chest=-8,hand=dict(flx=-22,abd=48,fa=(-.30,1,.05),s=.36,axis=(1,0,0),flip=-1)),**RBX),both(crow,CABLE(1.50,.80,'bar',-.10,.46,1.75)),128,12)
ex('remada-unilateral-na-polia',preso(dict(CB,lean=12,chest=14,hand=sag(80,170,0,s=.12,axis=(0,.1,1),flip=1),hand2=dict(at=(.17,.24,.60),axis=(1,0,0),pole=(1,-.6,.2),flip=-1,dir=(0,1,-.1),curl=OPEN,thumb=(0,0,0),off=.03)),dict(CB,lean=-4,chest=-5,hand=dict(flx=-26,abd=12,fa=(-.10,1,.02),axis=(0,-.06,1),flip=1)),twist=(8,0,-8),**RBX),both(crow,lambda g,m,t:(g.tower(1.50,0,1.75),g.pulley(P(0,1.40,.80)),g.box(P(0,1.50,.80),(.44,.12,.13),None,'frame',.015),(lambda h,p:(lambda d:(g.cyl(h-Vector((0,0,.055)),h+Vector((0,0,.055)),.0165,'rubber'),g.tube([h-Vector((0,0,.055)),h+d*.11,h+Vector((0,0,.055))],.006,'wire'),g.cable(h+d*.11,p)))((p-h).normalized()))(Vector(m.grip['l']),P(0,1.40,.80)))),58,12)
def MROWB(g,m,t): g.box(P(0,.21,.98),(.26,.075,.42),None,'pad',.03); g.box(P(0,0,.465),(.32,.40,.075),None,'pad',.03); g.cyl(P(0,0,.03),P(0,0,.43),.03,'frame'); g.viga(P(0,.30,.96),P(0,.86,.80),.05,.06,'frame'); g.viga(P(0,.86,.80),P(0,.86,.05),.06,.08); g.viga(P(0,-.20,.05),P(0,.95,.05),.055,.07,'frame'); g.viga(P(-.46,.86,.05),P(.46,.86,.05),.055,.07,'frame'); g.viga(P(-.30,-.18,.035),P(.30,-.18,.035),.055,.07,'frame')
def ALAV(piv,mid,d=.45,R=.17):
    """Alavancas com anilha, presas em duas colunas na frente do banco."""
    def r(g,m,t):
        for x,q in((1,'l'),(-1,'r')):
            h=Vector(m.grip[q]); p=P(piv[0]*x,*piv[1:]); k=P(mid[0]*x,*mid[1:]); g.cyl(h-Vector((0,0,.06)),h+Vector((0,0,.06)),.018,'rubber'); e=h+Vector((.05*x,0,0)); g.tube([p,k,e],.024,'frame'); g.cyl(e,h,.014,'frame'); g.ball(p,.045,'frame'); c=p.lerp(k,d)+Vector((.03*x,0,0)); [g.anilha(c+Vector((x*j,0,0)),(x,0,0),R,.044) for j in(.02,.066)]; g.cyl(c,c+Vector((x*.16,0,0)),.02); g.viga(P(piv[0]*x,piv[1],.05),p,.06,.08); g.viga(P(piv[0]*x,piv[1]-.30,.035),P(piv[0]*x,piv[1]+.30,.035),.055,.07,'frame')
        g.viga(P(-piv[0],piv[1],max(.05,piv[2]-.25)),P(piv[0],piv[1],max(.05,piv[2]-.25)),.05,.07,'frame')
    return r
def ISO(flx,fa,piv,mid): return preso(dict(ROW,hand=sag(flx,170,4,axis=(0,.1,1),flip=1)),dict(ROW,hand=dict(flx=-24,abd=20,fa=fa,axis=(0,-.1,1),flip=1)),lean=(1,-1),look=(3,-2),chest=(6,0,-6),reach=(16,-2,-24),shrug=(3,-4)),both(MROWB,ALAV(piv,mid))
for n_,k_ in(('remada-articulada',(77,(-.12,1,.10),(.42,1.02,1.62),(.46,.74,1.40))),('remada-articulada-alta',(116,(-.12,.80,.62),(.42,1.02,2.00),(.46,.70,1.86))),('remada-articulada-baixa',(52,(-.12,1,-.38),(.42,1.02,.62),(.46,.78,.72)))): ex(n_,*ISO(*k_),142,12)
HRE=lambda f,pole=(.4,-1,.1):dict(at=(.21,f,.058),axis=(0,1,0),pole=pole,flip=1)
RNP=lambda su,**k:(lambda p:dict(p,foot=dict(p['foot'],at=(.26,)+p['foot']['at'][1:]),**k))(RETO(su)); RNU=acha(lambda x:RNP(x,hand=HRE(.42)),160,.45,.80)
ex('remada-renegada',vivo(firme(RNP(RNU,hand=HRE(.42),hand2=HRE(.42)),dict(hand=dict(flx=-96,abd=12,fa=(0,.10,-1),neutro=1,flip=1))),twist=(0,-3,-8),look=(-3,3)),DB((0,1,0)),52,14)
GOR=pega(dict(BENT,hip=(-.40,.8),lean=70,chest=68,look=40,foot=dict(at=(.34,-.04,F),out=24,pole=(.35,1,0)),hand=pend(.13,.10,axis=(0,1,0),flip=1)),.262,.45,.95); GOR=dict(GOR,hip=(GOR['hip'][0],GOR['hip'][1]-.012),hand=fixa(GOR)['hand']); GOR=dict(GOR,hand2=GOR['hand'])
ex('remada-gorila',vivo(firme(GOR,dict(hand=dict(flx=-86,abd=0,fa=(-.06,.12,-1),neutro=1,flip=1))),twist=(0,-2,-5),look=(-3,4)),KB,56,12)
A2=(1.05,2.35); RTX=lambda t:dict(sag(curva(t,[(0,92),(.5,40),(1,-20)]),curva(t,[(0,172),(.5,112),(1,72)]),4+12*t,axis=(0,.0,1),flip=1),rel=1,neutro=1)
OS.solve(dict(SUPINO(1.06,.62),hand=RTX(0))); FITA=longe((0,*A2))
ex('remada-na-fita',vivo(suspenso(RTX,FITA,.80,1.52,lambda su:SUPINO(su,.62),A2,-1),chest=(4,-5),reach=(12,-18),look=(12,6)),TRX(A2),52,8)
ex('pulldown-com-corda',vivo(lambda t:(lambda a:dict(hip=(-.12,1.04),lean=22,chest=24,look=8,foot=FOOT,hand=sag(a,curva(t,[(0,168),(.5,160),(1,166)]),2+6*t,para=(-.5,C(a),S(a)),s=.08+.10*t,neutro=1,flip=1)))(126-128*t),lean=(5,0,-8),chest=(10,0,-12),look=(-4,2,-2),shrug=(9,0,-6),hf=(-.02,0,.014)),CABLE(.98,1.95,'rope',-.10),128,8)
def PULM(t): a=168-140*t; return dict(SEAT,chest=-8,hand=sag(a,curva(t,[(0,104),(.5,96),(1,92)]),2,para=(0,C(a),S(a)),s=.15))
def pulmg(g,m,t):
    SB(g,m,t); STACK(-.62,0,1.85)(g,m,t); f,u=m.gripfu; g.cyl(P(-.36,f,u),P(.36,f,u),.0165,'rubber'); s=m.sh['l']; pf,pu=-float(s[1]),float(s[2])
    for x,q in((1,'l'),(-1,'r')):
        p=P(.36*x,pf,pu); g.came(p,.12); g.tube([p,P(.36*x,pf+(f-pf)*.55,pu+(u-pu)*.55),P(.36*x,f,u)],.022,'frame'); g.viga(P(.36*x,pf-.14,pu),P(.36*x,-.62,pu),.05,.06,'frame'); e=Vector(m.elbow[q]); d=(e-Vector(m.sh[q])).normalized(); w=(Vector(m.X['hand_'+q])-e).normalized(); g.cyl(e-w*.07+Vector((-.07,0,0)),e-w*.07+Vector((.07,0,0)),.038,'pad',bev=.012)
    g.viga(P(-.36,-.62,pu),P(.36,-.62,pu),.05,.06,'frame')
ex('pullover-na-maquina',vivo(PULM,chest=(-4,0,5),look=(-3,5),shrug=(6,-4)),pulmg,58,8)
# ---- lombar
def SUPH(t): return dict(hip=(0,.155),lean=90-2*t,chest=89-20*t,look=66-20*t,foot=dict(at=(.10,-.978,.105+.24*t),free=62,out=2,pole=(0,.2,-1)),hand=dict(sag(174+4*t,168,14,rel=1),neutro=1,flip=1,**SOLTA))
ex('superman',vivo(SUPH,reach=(6,0)),None,122,14)
def LOMB(t): le=curva(t,[(0,50),(1,-14)]); return dict(SEAT,lean=le,chest=curva(t,[(0,58),(1,-16)]),look=curva(t,[(0,40),(1,-10)]),foot=dict(at=(.16,.52,.14),out=8),hand=XC,hand2=dict(XC,at=(-.13,.185,-.09)))
def lombg(g,m,t):
    le=LOMB(t)['lean']; h=SEAT['hip']; c=no(h,le,.40,-.175); g.box(P(0,h[0]+.06,h[1]-.135),(.34,.44,.08),None,'pad',.03); g.viga(P(0,.04,.44),P(0,.04,.06),.07,.10); g.rolo(-.21,.21,*c,.062); g.box(P(0,-.155,.60),(.30,.07,.20),None,'pad',.025); g.viga(P(0,-.20,.60),P(0,-.62,.60),.05,.06,'frame'); STACK(-.72)(g,m,t)
    for x in(-1,1): g.came(P(x*.29,h[0],h[1]),.085); q=no(h,le,.40,-.175); g.viga(P(x*.33,*h),P(x*.33,*q),.035,.06); g.cyl(P(x*.20,*q),P(x*.33,*q),.016,'metal'); g.viga(P(x*.29,-.02,h[1]-.06),P(x*.29,-.02,.05),.05,.07,'frame'); g.viga(P(x*.29,-.75,.035),P(x*.29,.80,.035),.055,.07,'frame')
    g.box(P(0,.56,.055),(.52,.34,.035),None,'aco',.01); g.viga(P(-.29,.10,.05),P(.29,.10,.05),.05,.06,'frame'); g.viga(P(-.29,.78,.05),P(.29,.78,.05),.05,.06,'frame')
ex('extensao-lombar-na-maquina',LOMB,lombg,138,12)
XD=dict(XC,at=(-.12,.270,-.02))
def ANPEITO(g,m,t): c,a=frente(m,.08,.100); z=Vector(m.R['spine_03']@np.array([0,0,1.])); a=(a+z*.28).normalized(); g.anilha(c-a*.02,a,.19,.04) # paralela ao peito
ex('extensao-lombar-com-carga',lambda t:dict(bex(t),hand=XD,hand2=dict(XD,at=(-.12,.290,.01))),both(bexg,ANPEITO),40,4)
def REV(t): a=10+84*t; h=(-.02,1.19); return dict(hip=h,lean=90,chest=90,look=64,foot=dict(at=(.09,h[0]-.970*S(a),h[1]-.970*C(a)),free=30,out=2,pole=(0,C(a),-S(a))),hand=dict(at=(.235,.52,.96),axis=(0,0,1),pole=(1,-.3,.1),flip=1))
def revg(g,m,t):
    g.box(P(0,.36,1.035),(.40,.90,.09),None,'pad',.035); [g.viga(P(x*.17,.10,.97),P(x*.17,.78,.97),.045,.06) for x in(-1,1)]; [g.viga(P(x*.17,f,.96),P(x*.26,f,.05),.055,.075) for x in(-1,1) for f in(.17,.70)]; [g.viga(P(x*.26,-.10,.035),P(x*.26,.86,.035),.055,.07,'frame') for x in(-1,1)]; g.viga(P(-.24,.70,.25),P(.24,.70,.25),.05,.06,'frame'); g.viga(P(-.26,.86,.035),P(.26,.86,.035),.055,.07,'frame'); [(g.cyl(P(x*.235,.52,.88),P(x*.235,.52,1.04),.017,'rubber'),g.cyl(P(x*.17,.52,.96),P(x*.235,.52,.96),.014,'frame')) for x in(-1,1)]
ex('hiperextensao-reversa',vivo(REV,look=(4,-6)),revg,122,10)
BD=vivo(ab(dict(STAND,foot=dict(at=(.17,0,F),out=12),lean=4,chest=4,hand=BK),dict(hip=(-.27,.975),lean=72,chest=68,look=42)),hf=(0,-.022,0),chest=(-1,-2,2),look=(0,4,0))
ex('bom-dia',BD,BACKBAR,122,10)
BLOCO=lambda h:lambda g,m,t:[g.box(P(x*.78,.11,h/2),(.26,.42,h-.01),None,'pad',.012) for x in(-1,1)]
ex('rack-pull',vivo(ab(pega(dict(DM,hip=(-.26,.9),lean=46,chest=42,look=22,hand=pend(.285,.125,pole=(.3,-1,0))),.52,.7,1.05),dict(DU,hand=pend(.285,.185,pole=(.3,-1,0)))),hu=(0,.0,-.003)),both(BLOCO(.315),BB()),125,10)
SUF=dict(at=(.43,0,F),out=40,pole=(.9,.62,0)); SUU=.08+math.sqrt(.980**2-(.43-.118)**2)
SMO=lambda f:pend(.17,f,pole=(.3,-1,0))
ex('levantamento-terra-sumo',keys((0,pega(dict(hip=(-.24,.55),lean=48,chest=43,look=16,foot=SUF,hand=SMO(.07)),CHAO,.35,.85)),(.5,dict(hip=(-.17,.82),lean=36,chest=32,look=14,foot=SUF,hand=SMO(.11))),(1,dict(hip=(0,SUU),lean=-1,chest=-4,look=0,foot=SUF,hand=SMO(.185)))),BB(),36,10)
ROM=dict(hip=(-.29,.955),lean=66,chest=60,look=36)
romeno=lambda peg,f0,f1:vivo(ab(dict(STAND,hand=peg(f0)),dict(ROM,hand=peg(f1))),hf=(0,-.018,0),hu=(-.004,0,0),chest=(-3,-2,2),look=(0,4,0),shrug=(-3,-5))
ex('levantamento-terra-romeno',romeno(lambda f:pend(.285,f),.185,.135),BB(),122,10)
ex('levantamento-terra-romeno-com-halteres',romeno(lambda f:pend(.21,f),.225,.17),DB(),122,10)
def HEXA(g,m,t):
    u=float(m.grip['l'][2]); f=-float(m.grip['l'][1]); q=lambda s,y:P(s,f+y,u); g.tube([q(.60,0),q(.34,.37),q(-.34,.37),q(-.60,0),q(-.34,-.37),q(.34,-.37)],.0165,'metal',True)
    for x in(-1,1): g.cyl(q(.31*x,.36),q(.31*x,-.36),.0145,'metal'); g.cyl(q(.31*x,.07),q(.31*x,-.07),.017,'rubber'); g.cyl(q(.58*x,0),q(.98*x,0),.0245); g.anilha(q(.64*x,0),(x,0,0),.205,.05); g.anilha(q(.70*x,0),(x,0,0),.205,.05)
HX=lambda f:pend(.31,f,axis=(0,1,0),flip=1,pole=(.3,-1,0))
ex('levantamento-terra-com-barra-hexagonal',keys((0,pega(dict(hip=(-.30,.6),lean=48,chest=43,look=16,foot=DF,hand=HX(.0)),CHAO,.40,.90)),(.45,dict(hip=(-.24,.86),lean=42,chest=37,look=18,foot=DF,hand=HX(.01))),(1,dict(DU,hand=HX(.015)))),HEXA,125,10)
ex('levantamento-terra-no-smith',keys((0,pega(dict(DL,hand=pend(.285,.125,pole=(.3,-1,0))),.235)),(.45,dict(DM,hand=pend(.285,.125,pole=(.3,-1,0)))),(1,dict(DU,hip=(-.03,HIP),hand=pend(.285,.125,pole=(.3,-1,0))))),SMITH(.125),125,10,claro=1)
ex('levantamento-terra-com-elastico',romeno(lambda f:pend(.17,f),.225,.16),BAND((.13,.03,.03)),122,10)
def STU(t):
    le=2+80*t; h=(-.17*t,HIP-.05*t); a=4+84*t; return dict(hip=h,lean=le,chest=le-3*t,look=le*.6,foot=dict(at=(.09,0,F),out=6,pole=(.05,1,0)),foot2=dict(at=(.11,h[0]-.968*S(a)-.02,h[1]-.968*C(a)),free=22*t,out=2,pole=(0,C(a),-S(a))),hand=pend(.255,.20-.07*t))
ex('stiff-unilateral',vivo(STU,chest=(-2,-1,2),shrug=(-3,-5)),DB(),112,8)
