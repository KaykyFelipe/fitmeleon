"""Mais exercícios: bíceps, antebraço, tríceps e abdômen."""
from mais_costas import *
def PUX(g,m,pp,q='l',pega='rubber'):
    """Puxador de uma mão, ligado à polia em pp."""
    h=Vector(m.grip[q]); d=(pp-h).normalized(); e=Vector(m.eixo[q]); e=(e-d*e.dot(d)).normalized(); g.cyl(h-e*.055,h+e*.055,.0165,pega); g.tube([h-e*.055,h+d*.11,h+e*.055],.006,'wire'); g.cable(h+d*.11,pp)
def UMPOLIA(tf,pu,arm=0,s=.20,h=1.9):
    def r(g,m,t):
        g.tower(tf,s,h); pp=P(s,tf+arm,pu); g.pulley(pp); g.box(P(s,tf,pu),(.40,.12,.13),None,'frame',.015); PUX(g,m,pp)
    return r
# ---- bíceps
def dobra(h): return h['flx']+180-h['cot'] # inclinação do antebraço: 0 pendurado, 90 para a frente
def ez(h,k=1,a=24):
    """A mão meio virada, como na dobra da barra W. k=1 com a palma para cima, -1 para baixo."""
    b=dobra(h); return dict(h,axis=(C(a),S(a)*C(b),S(a)*S(b)))
def BARRAW(sup=1,L=1.2,plate=.12):
    def r(g,m,t):
        c=(Vector(m.grip['l'])+Vector(m.grip['r']))/2; fa=Vector(m.X['hand_l'])-Vector(m.elbow['l']); fa.x=0; fa.normalize(); d=fa.cross(Vector((1,0,0)))*.022; h=L/2
        g.tube([c+Vector((s,0,0))+d*k for s,k in((-h+.24,0),(-.30,0),(-.22,.9),(-.13,-.9),(-.04,0),(.04,0),(.13,-.9),(.22,.9),(.30,0),(h-.24,0))],.0135)
        for s in(1,-1): e=c+Vector((s*(h-.22),0,0)); a=Vector((s,0,0)); g.cyl(e-a*.024,e,.028); g.anilha(e,a,plate,.034); g.anilha(e+a*.036,a,plate*.8,.03); g.cyl(e-a*.02,e+a*.22,.0225)
    return r
ex('rosca-direta-com-barra-w',vivo(lambda t:dict(CST,hand=ez(cu(t,.178))),bend=(-12,-2,10),**ROSCA),BARRAW(),34,6)
M['rosca-21']=dict(M['rosca-direta-com-barra-w'])
ex('rosca-simultanea-com-halteres',vivo(lambda t:dict(CST,hand=sup(t)),bend=(-8,0,8),**ROSCA),DBE,30,6)
def umolado(p,**k): return dict(p,hand2=WAIST,**k)
SAB=dict(hip=(.26,.60),lean=46,chest=46,look=30,foot=dict(at=(.34,.66,F),out=34,pole=(.55,1,.2)))
OS.solve(dict(SAB,hand=sag(0,170,2))); COX=OS.knee['l']; SAB=dict(SAB,hand2=joelho(dict(SAB,hand=sag(0,170,2)),s=.02,pole=(1,-.7,.2)))
ex('rosca-concentrada',vivo(lambda t:dict(SAB,hand=dict(sag(5+4*t,170-118*t,-3,para=(-.32,1,0),flip=1))),look=(3,-2),bend=(-10,0,10),twist=(-3,-5),reach=(4,4)),both(FLATB,lambda g,m,t:g.dumbbell(m.grip['l'],m.eixo['l'])),38,10)
INR=dict(INC,lean=-44,chest=-42,look=-30); IRB=BACKREST((.12,.575),-44,.86)
ex('rosca-inclinada-com-halteres',vivo(lambda t:dict(INR,hand=dict(cu(t,c1=56),abd=9)),bend=(-12,0,12),chest=(-2,1),look=(4,-1),shrug=(-3,2)),both(IRB,DB()),46,10)
SPH=(-.36,.90); SP=dict(hip=SPH,lean=44,chest=46,look=36,foot=dict(at=(.17,-.86,pisa(48)),pitch=48,toe=-48,out=4,pole=(.1,1,-.2)))
def SPIDB(g,m,t):
    q=lambda x,y=.215:no(SPH,44,x,y); g.box(P(0,*q(.15,.158)),(.30,.075,.56),Matrix.Rotation(math.radians(44),3,'X'),'pad',.03); g.viga(P(0,*q(.36)),P(0,*q(-.08)),.07,.05); a,b=q(.30),q(-.02)
    g.viga(P(0,*a),P(0,a[0]-.16,.05),.055,.075); g.viga(P(0,*b),P(0,b[0]-.22,.05),.055,.075); g.viga(P(0,b[0]-.22,.05),P(0,a[0]-.16,.05),.05,.07,'frame'); [g.viga(P(-.24,f,.035),P(.24,f,.035),.055,.07,'frame') for f in(a[0]-.16,b[0]-.22)]
SPC=lambda t,**k:sag(7+3*t,170-112*t,4,para=(0,1,0),flip=1,**k)
ex('rosca-spider',vivo(lambda t:dict(SP,hand=ez(SPC(t,s=.178))),bend=(-12,0,10),look=(-2,2),shrug=(-2,2)),both(SPIDB,BARRAW()),56,10)
ex('rosca-spider-com-halteres',vivo(lambda t:dict(SP,hand=SPC(t)),bend=(-12,0,10),look=(-2,2),shrug=(-2,2)),both(SPIDB,DB()),56,10)
ex('rosca-arrastada',vivo(firme(dict(CST,hand=pend(.25,.185,flip=1,pole=(.2,-1,0))),dict(hand=bar(.25,.185,1.27,(.15,-1,-.25),1))),chest=(1,-3),look=(5,0),shrug=(-3,4),hu=(-.005,-.003)),BB(L=1.4,plate=.12),40,6)
def ZOT(t):
    """Sobe com a palma para cima, gira em cima e desce com a palma para baixo; embaixo, gira de volta."""
    x=ciclo(t,[(0,0),(.05,.02),(.22,.55),(.40,.98),(.47,1),(.55,.98),(.74,.5),(.92,.02)]); x=min(1,max(0,x)); g_=180*(curva(t,[(0,.08),(.05,0),(.41,0),(.55,1),(.91,1),(1,.08)]) if t<.91 else curva(t,[(.91,1),(1,.08)])); h=cu(x,c1=62); b=dobra(h); return dict(CST,lean=-1+1.5*S(180*x),chest=-3+2*S(180*x),hand=dict(h,abd=12,axis=(C(g_),S(g_)*C(b),S(g_)*S(b))))
ex('rosca-zottman',ZOT,DBE,30,6)
CRZ=lambda t:dict(sag(4+16*t,171-112*t,6-4*t,para=(-.75*t,1,0)),neutro=1,flip=1)
ex('rosca-martelo-cruzada',vivo(lambda t:dict(CST,hand=CRZ(max(0,1-2*t)),hand2=CRZ(max(0,2*t-1))),lean=(-2,1,-2),chest=(-3,2,-3),look=(-1,4,-1),hf=(.010,-.004,.010),twist=(-4,0,4),hu=(-.005,-.004,-.003)),DBE,26,6)
def BANDH(g,m,t): BAND((.13,.03,.03))(g,m,t); [g.cyl(Vector(m.grip[q])-Vector(m.eixo[q])*.055,Vector(m.grip[q])+Vector(m.eixo[q])*.055,.0165,'rubber') for q in 'lr']
ex('rosca-martelo-com-elastico',vivo(lambda t:dict(CST,hand=cu(t,neutro=1)),**ROSCA),BANDH,34,6)
ex('rosca-unilateral-na-polia',vivo(lambda t:umolado(CST,hand=cu(t)),bend=(-12,-2,12),**ROSCA),UMPOLIA(.95,.16,-.10,.24),56,8)
def ALTAP(t): return dict(STAND,hand=dict(alt=87+3*t,frt=6,cot=168-116*t,para=(0,.10,1),axis=(0,-1,0),flip=1))
ex('rosca-na-polia-alta',vivo(ALTAP,chest=(-2,2),look=(0,-2),bend=(-10,0,12),shrug=(2,-2)),TORRES(1.62,-.02,punho=lambda t,x:(0,1,0)),14,6)
BAY=dict(hip=(.02,1.035),lean=5,chest=3,look=2,foot=dict(at=(.13,.20,F),out=8),foot2=dict(at=(.13,-.24,pisa(16)),pitch=16,toe=-16,out=10))
ex('rosca-bayesiana',vivo(lambda t:umolado(BAY,hand=sag(-30+14*t,170-112*t,6,para=(0,1,0),flip=1)),lean=(2,0,-1),chest=(3,0,-3),look=(3,0),bend=(-12,0,12),reach=(-6,8)),UMPOLIA(-1.05,.16,.10,.24),60,6)
ex('rosca-com-anilha',vivo(lambda t:dict(CST,hand=dict(sag(15+9*t,168-104*t,5,para=(0,1,0),s=.172,neutro=1,flip=1),curl=(26,30,24),thumb=(4,4,4))),**ROSCA),ANMAO(.155),34,6)
ex('rosca-com-kettlebell',vivo(lambda t:dict(CST,hand=dict(cu(t),abd=9)),bend=(-10,0,6),**ROSCA),lambda g,m,t:[g.kettle(m.grip[q],axis=(1,0,0),down=(0,-.25*t,-1)) for q in 'lr'],34,6)
RBI=lambda t:dict(sag(curva(t,[(0,90),(1,99)]),curva(t,[(0,170),(.5,112),(1,56)]),3,para=(0,0,1),axis=(1,0,0),flip=1),rel=1)
OS.solve(dict(SUPINO(1.12,.62),hand=RBI(0))); FBI=longe((0,*A2))
ex('rosca-na-fita',vivo(suspenso(RBI,FBI,.80,1.53,lambda su:SUPINO(su,.62),A2,-1),chest=(2,-2),look=(12,6),bend=(-6,8)),TRX(A2),52,8)
ex('rosca-inversa-com-halteres',vivo(lambda t:dict(CST,hand=dict(cu(t,None,-1,60),abd=9)),bend=(-8,0,6),**ROSCA),DB(),34,6)
# ---- antebraço
PUN=dict(hip=(.26,.60),lean=32,chest=34,look=32,foot=dict(at=(.17,.68,F),out=8)); PUA=lambda flip,**k:sag(10,84,2,flip=flip,s=.165,**k)
ex('rosca-de-punho',lambda t:dict(PUN,hand=PUA(1,bend=-46+92*t),look=32+2*t),both(FLATB,BB(L=1.2,plate=.11)),62,10)
ex('rosca-de-punho-inversa',lambda t:dict(PUN,hand=PUA(-1,bend=48-92*t),look=32+2*t),both(FLATB,BB(L=1.2,plate=.11)),62,10)
ex('rosca-de-punho-atras-do-corpo',vivo(lambda t:dict(STAND,lean=2,chest=2,hand=pend(.25,-.185,bend=-10+62*t)),chest=(1,-1)),BB(L=1.4,plate=.12),140,8)
def ROLO(t): b=30*S(360*2*t); f=lambda k:dict(sag(80,164,1,s=.105),bend=k*b); return dict(STAND,lean=-2,chest=-3,look=12,hand=f(1),hand2=f(-1))
def rolog(g,m,t): f,u=m.gripfu; g.cyl(P(-.20,f,u),P(.20,f,u),.0185,'rubber'); b=.32+.72*t; g.cyl(P(0,f+.018,u),P(0,f+.018,b),.006,'band'); [g.anilha(P(0,f+.018,b-.045*k),(0,0,1),.105,.036) for k in(0,1)]; g.cyl(P(-.02,f,u),P(.02,f,u),.020+.012*t,'band')
ex('rolinho-de-punho',liso(ROLO,.4),rolog,52,6)
# ---- tríceps
ex('triceps-na-corda',vivo(lambda t:dict(PSH,hand=pd(t,s=.055+.13*max(0,(t-.45)/.55)**1.3,neutro=1,flip=1)),**EMPURRA),CABLE(.68,1.98,'rope',-.16),118,8)
ex('triceps-na-polia-inversa',vivo(lambda t:dict(PSH,hand=pd(t,s=.17,flip=1)),bend=(10,0,-8),**EMPURRA),CABLE(.68,1.98,'bar',-.16,.26),118,8)
ex('triceps-unilateral-na-polia',vivo(lambda t:umolado(PSH,hand=pd(t)),bend=(-12,0,10),**EMPURRA),UMPOLIA(.68,1.98,-.16,.22,2.1),112,8,claro=1)
COI=dict(KBK,foot=dict(at=(.12,.10,F),out=6),foot2=dict(at=(.12,-.16,F),out=8),hand=sag(0,170,2)); COI=dict(COI,hand2=joelho(COI))
ex('triceps-coice-na-polia',vivo(lambda t:dict(COI,hand=kk(t)),chest=(3,0,-3),look=(-4,4),reach=(6,-12)),UMPOLIA(1.05,.86,-.10,.24),62,10)
ex('triceps-frances-unilateral',OVS(lambda t:umolado(OVP,hand=dict(ov(t,.13,46,axis=(1,0,0)),abd=4))),lambda g,m,t:g.dumbbell(m.grip['l'],m.eixo['l']),50,6)
OVSS=lambda f:vivo(f,chest=(-6,-4,-1),look=(12,7,2),shrug=(0,2,7))
ex('triceps-frances-sentado',OVSS(lambda t:dict(UP,hand=ov(t,axis=(-.95,.3,0),flip=1,dir=(-.3,-.95,0),curl=(18,22,18),thumb=(0,0,0),off=.0))),both(BACKREST((0,.60),-6,.66),ovd),64,8)
def TMQ(t): return dict(SEAT,lean=-4,chest=-2,hand=sag(52,58+112*t,3,para=(0,C(52),S(52)),neutro=1,flip=1))
def tmqg(g,m,t):
    SB(g,m,t); e=(Vector(m.elbow['l'])+Vector(m.elbow['r']))/2; f,u=-e.y,e.z; R=Matrix.Rotation(math.radians(-38),3,'X'); g.box(P(0,f-.05,u-.10),(.46,.075,.32),R,'pad',.03); g.viga(P(0,f-.02,u-.17),P(0,.62,.30),.05,.07,'frame'); g.viga(P(0,.62,.42),P(0,.62,.05),.06,.08); g.viga(P(0,.10,.05),P(0,.78,.05),.06,.07,'frame'); g.viga(P(-.24,.74,.035),P(.24,.74,.035),.055,.07,'frame')
    for x,q in((1,'l'),(-1,'r')): h=Vector(m.grip[q]); p=P(.31*x,f,u); g.ball(p,.042,'frame'); g.tube([p,p.lerp(Vector((.31*x,h.y,h.z)),.6),Vector((.31*x,h.y,h.z)),h],.019,'frame'); a=Vector(m.eixo[q]); g.cyl(h-a*.06,h+a*.06,.018,'rubber'); g.viga(P(.31*x,f,u),P(.31*x,f-.04,u-.14),.04,.05,'frame'); g.viga(P(.31*x,f-.04,u-.14),P(.20*x,f-.04,u-.14),.04,.05,'frame')
    STACK(-.62,0,1.6)(g,m,t)
ex('triceps-na-maquina',vivo(TMQ,chest=(-1,2),look=(3,-1),shrug=(3,-2)),tmqg,104,8)
def MQD(t): return ab(dict(SEAT,lean=-3,chest=-3,hand=neu(.29,.05,.98,(.45,-1,.1))),dict(hand=neu(.27,.06,.70,(.45,-1,.1))))(t)
ex('mergulho-na-maquina',vivo(MQD,chest=(2,-2),look=(2,0),shrug=(9,-5)),both(SB,STACK(-.62),LEVERS((.40,-.40,1.02),(.47,-.10,1.0),.11,-.62),HANDLES((0,1,0),.06)),112,8)
MBH=dict(at=(.235,-.13,.485),axis=(1,0,0),pole=(.25,-1,.2),flip=-1,dir=(0,1,-.12),curl=OPEN,thumb=(0,0,0),off=.036)
MBK=lambda h,**k:dict(hip=(.075+.02*(.6-h),h),lean=-4,chest=-3,look=2,foot=dict(at=(.12,.93,.105),free=10,out=8,pole=(0,.2,1)),hand=MBH)
MB1=acha(lambda x:MBK(x),168,.40,.75); MB0=.335
ex('mergulho-no-banco',vivo(lambda t:MBK(MB0+(MB1-MB0)*t),chest=(4,0,-2),look=(-4,4),shrug=(9,-5),reach=(-16,-8)),CAIXA(-.30,.47,.34,.95),60,10)
RTR=lambda t:dict(sag(curva(t,[(0,118),(1,96)]),curva(t,[(0,62),(1,170)]),2,para=(0,0,1),axis=(1,0,0),flip=-1),rel=1)
OS.solve(dict(FR(1.18),hand=RTR(1))); FTR=longe((0,*ANC))
ex('triceps-na-fita',vivo(suspenso(RTR,FTR,.70,1.46,FR,ANC,-1),look=(-24,-24),chest=(-2,2)),TRX(ANC),58,10)
ex('triceps-cruzado-na-polia',vivo(lambda t:dict(STAND,lean=3,chest=3,look=0,hand=dict(sag(6-2*t,62+110*t,24,para=(-1,.45,0)),neutro=1,flip=1)),chest=(-2,2),look=(-2,3),shrug=(3,-3)),TORRES(1.98,.05,cruza=True,s=1.10),162,8)
def TATE(t): g_=curva(t,[(0,106),(1,24)]); return dict(LIE,hand=dict(ua=(S(74)*C(56),S(74)*S(56),-C(74)),fa=(-S(g_),C(g_),0),axis=(C(g_),S(g_),0),flip=-1,rel=1,reach=-4))
ex('triceps-tate',vivo(TATE,chest=(-3,0,1)),both(FLATB,DBE),40,18)
ex('supino-fechado',prx(LIE,.20,.20,-.235,.785,-.35,(.22,.7,-1)),both(FLATB,RACK,BB()),48,16)
# ---- abdômen
DEIT=dict(hip=(0,.115),lean=-90,chest=-86,look=-78); MAOCHAO=dict(at=(.27,-.02,.0),axis=(1,0,0),pole=(1,-.2,.3),flip=-1,dir=(.1,1,0),curl=FLAT,thumb=(-10,0,0),off=.034)
def PRN(a,h=(0,.115),s=.07,free=18,r=.972): return dict(at=(s,h[0]+r*C(a),h[1]+r*S(a)),free=free,out=2,pole=(0,-S(a),C(a))) # perna esticada, a graus do chão
CRP=dict(CR,hand=dict(XD,at=(-.12,.255,-.13)),hand2=dict(XD,at=(-.12,.275,-.10)))
ex('abdominal-com-carga',keys((0,CRP),(.45,dict(CRP,lean=-89,chest=-66,look=-44)),(1,dict(CRP,lean=-82,chest=-42,look=-22))),ANPEITO,62,24)
def ABM(t):
    le=curva(t,[(0,-8),(1,28)]); p=dict(SEAT,lean=le,chest=curva(t,[(0,-8),(.5,18),(1,44)]),look=curva(t,[(0,2),(1,48)]),foot=dict(at=(.16,.40,F),out=8)); return dict(p,hand=dict(at=(.235,.19,-.05),rel=1,axis=(1,0,0),pole=(.7,-.2,-1),flip=-1))
def abmg(g,m,t):
    h=SEAT['hip']; c,a=frente(m,.0,.082); g.cyl(c-Vector((.20,0,0)),c+Vector((.20,0,0)),.060,'pad',bev=.015); g.cyl(m.grip['r'],m.grip['l'],.0165,'rubber'); BACKREST((0,.60),-8,.56)(g,m,t); STACK(-.62)(g,m,t)
    for x,q in((1,'l'),(-1,'r')): p=P(x*.335,h[0]-.10,h[1]+.28); g.came(p,.085); k=Vector((x*.335,c.y,c.z)); g.tube([p,(p+k)/2+Vector((0,.02,.10)),k],.022,'frame'); g.cyl(Vector((x*.20,c.y,c.z)),k,.016,'metal'); g.cyl(m.grip[q],k,.014,'frame'); g.viga(p,P(x*.335,h[0]-.10,.05),.05,.07,'frame'); g.viga(P(x*.335,-.60,.035),P(x*.335,.30,.035),.055,.07,'frame')
    g.viga(P(-.335,-.40,.05),P(.335,-.40,.05),.05,.06,'frame')
ex('abdominal-na-maquina',ABM,abmg,56,8)
DAB=dict(DEC,hand=EAR); DAB={**DAB,'hip':DEC['hip']}
ex('abdominal-declinado',keys((0,dict(DAB,lean=-106,chest=-102,look=-90)),(.40,dict(DAB,lean=-100,chest=-66,look=-46)),(1,dict(DAB,lean=-46,chest=-10,look=6))),DECB,62,12)
def onda(x): return (1-math.cos(2*math.pi*x))/2 # 0 no começo, 1 no meio do ciclo, sem parar de repente
def BICI(t):
    def pe(x): k=onda(x); return dict(at=(.09,mix(.93,.30,k),mix(.30,.60,k)),free=24,out=2,pole=(.05,-.5,1))
    return dict(CR,lean=-88,chest=-52,look=-34,torce=-30*math.cos(2*math.pi*t),foot=pe(t),foot2=pe(t+.5))
ex('abdominal-bicicleta',BICI,None,62,22)
def INFRA(t):
    k=curva(t,[(0,0),(.55,.62),(1,1)]); return dict(DEIT,hip=(-.075*k,.115+.115*max(0,k-.35)/.65),lean=-90-42*max(0,k-.25)/.75,chest=-86-4*k,look=-74,foot=dict(at=(.08,mix(.50,-.02,k),mix(.56,.90,k)),free=20,out=2,pole=(.02,mix(.3,-1,k),mix(1,.5,k))),hand=MAOCHAO)
ex('abdominal-infra',liso(INFRA),None,62,20)
ex('abdominal-obliquo',keys((0,CR),(.45,dict(CR,lean=-89,chest=-64,look=-44,torce=-14)),(1,dict(CR,lean=-84,chest=-44,look=-26,torce=-34))),None,48,26)
VUP=lambda a,**k:dict(sag(a,168,5,**SOLTA),neutro=1,flip=1,**k)
def CANI(t): le=curva(t,[(0,-89),(1,-40)]); return dict(hip=(.0,.115+.005*t),lean=le,chest=curva(t,[(0,-87),(.4,-58),(1,-18)]),look=curva(t,[(0,-78),(1,0)]),foot=PRN(curva(t,[(0,1),(1,58)])),hand=dict(VUP(curva(t,[(0,176),(1,88)])),rel=1))
ex('abdominal-canivete',liso(CANI,.5),None,70,16)
ex('abdominal-tesoura',lambda t:dict(DEIT,chest=-76,look=-58,foot=PRN(12+28*t),foot2=PRN(40-28*t),hand=MAOCHAO),None,62,18)
ex('elevacao-de-pernas-deitado',vivo(lambda t:dict(DEIT,hip=(0,.115+.02*t*t),lean=-90-7*t*t,foot=PRN(5+82*t,(0,.115+.02*t*t)),hand=MAOCHAO),look=(4,0)),None,66,14)
def REMAD(t): le=curva(t,[(0,-89),(.35,-80),(1,-24)]); k=curva(t,[(0,0),(1,1)]); return dict(hip=(0,.115),lean=le,chest=curva(t,[(0,-87),(.35,-62),(1,8)]),look=curva(t,[(0,-78),(1,14)]),foot=dict(at=(.09,mix(.965,.42,k),mix(.095,F+.01,k)+.05*S(180*k)),free=mix(24,6,k),out=mix(3,8,k),pole=(.05,.1,1)),hand=dict(sag(curva(t,[(0,264),(.5,190),(1,92)]),168,10,**SOLTA),neutro=1,flip=1))
ex('abdominal-remador',liso(REMAD,.5),None,64,16)
def JOB(t):
    a=curva(t,[(0,2),(1,104)]); le=-16*curva(t,[(0,0),(.4,.15),(1,1)]); h=(-.02*t,HG['hip'][1]); c=a-curva(t,[(0,8),(.5,82),(1,100)]); return dict(HG,hip=h,lean=le,chest=le*.4,look=-6,foot=dict(at=(.07,h[0]+.489*S(a)+.497*S(c),h[1]-.489*C(a)-.497*C(c)),free=30,out=2,pole=(0,C(a),S(a))))
ex('elevacao-de-joelhos-na-barra',ergue(vivo(JOB,chest=(-1,3),look=(-2,8),shrug=(4,-2))),BAR(2.50,.62),52,4)
# cadeira de apoio: antebraços nas almofadas e costas no encosto
APU=1.36; CAD=dict(hip=(0,APU-.145),lean=0,chest=0,look=2,hand=sag(3,92,9,para=(0,1,0),axis=(0,0,1),flip=1))
def cadg(g,m,t):
    z=float(m.elbow['l'][2])-.055; f=-float(m.elbow['l'][1])
    for x,q in((1,'l'),(-1,'r')):
        s=abs(float(m.elbow[q][0])); g.box(P(x*s,f+.12,z-.035),(.12,.40,.065),None,'pad',.022); h=Vector(m.grip[q]); g.cyl(h-Vector((0,0,.09)),h+Vector((0,0,.07)),.0175,'rubber'); g.tube([P(x*s,f+.26,z-.075),P(x*s,-h.y,z-.075),h-Vector((0,0,.08))],.015,'frame'); g.viga(P(x*s,f+.22,z-.085),P(x*s,-.36,z-.085),.045,.06,'frame'); g.viga(P(x*s,-.36,.05),P(x*s,-.36,z-.05),.06,.08); g.viga(P(x*s,-.62,.035),P(x*s,.42,.035),.055,.07,'frame')
    s=abs(float(m.elbow['l'][0])); g.box(P(0,-.165,z+.02),(.26,.075,.62),None,'pad',.03); g.viga(P(-s,-.36,z+.02),P(s,-.36,z+.02),.05,.07); g.viga(P(0,-.36,z+.02),P(0,-.20,z+.02),.05,.07,'frame'); [g.viga(P(-s,f_,.05),P(s,f_,.05),.05,.06,'frame') for f_ in(-.60,-.36)]
def PCAD(a,c): h=CAD['hip']; return dict(at=(.07,h[0]+.486*S(a)+.489*S(c),h[1]-.486*C(a)-.489*C(c)),free=30,out=2,pole=(0,C(a),S(a)))
CA=lambda t:dict(CAD,lean=-9*curva(t,[(0,0),(.5,.2),(1,1)]),chest=0)
ex('elevacao-de-joelhos-na-paralela',vivo(lambda t:(lambda a:dict(CA(t),foot=PCAD(a,a-curva(t,[(0,6),(.5,78),(1,98)]))))(curva(t,[(0,2),(1,98)])),look=(2,6),shrug=(6,1)),cadg,48,6)
ex('elevacao-de-pernas-na-paralela',vivo(lambda t:(lambda a:dict(CA(t),foot=PCAD(a,a-6)))(curva(t,[(0,2),(1,92)])),look=(2,6),shrug=(6,1)),cadg,48,6)
def RODA(t):
    K=(-.46,.085); a=curva(t,[(0,82),(1,35)]); h=(K[0]+.489*C(a),K[1]+.489*S(a)); le=curva(t,[(0,60),(.5,76),(1,85)]); ch=curva(t,[(0,72),(1,84)]); sh=(h[0]+.245*S(le)+.25*S(ch),h[1]+.245*C(le)+.25*C(ch)); d=.625; u=.105; f=sh[0]+.02+math.sqrt(max(.0,d*d-(sh[1]-u)**2)); return dict(hip=h,lean=le,chest=ch,look=ch-16,foot=dict(at=(.10,K[0]-.465,.085),free=70,out=2,pole=(0,.4,-1)),hand=dict(at=(.095,f,u),axis=(1,0,0),pole=(.6,-.3,.4),flip=-1))
def rodag(g,m,t): f,u=m.gripfu; g.cyl(P(-.165,f,u),P(.165,f,u),.0165,'rubber'); g.cyl(P(-.022,f,u),P(.022,f,u),.100,'rubber',bev=.012); g.cyl(P(-.026,f,u),P(.026,f,u),.058,'frame',bev=.006)
ex('roda-abdominal',vivo(RODA),rodag,66,10)
# de lado: o corpo em pé, deitado inteiro para a esquerda
LD_=74; v_=(S(LD_),-C(LD_))
PLAT=dict(hip=(0,HIP),lean=0,chest=0,look=0,roll=(LD_,.105,0),foot=dict(at=(.045,.03,F),out=4),foot2=dict(at=(.045,-.03,F),out=4),hand=dict(ua=(v_[0],0,v_[1]),fa=(0,1,0),axis=(-v_[0],0,-v_[1]),flip=1),hand2=dict(WAIST,at=(.205,.05,1.10)))
ex('prancha-lateral',lambda t:dict(PLAT,tomba=curva(t,[(0,-1.5),(1,1.5)]),shrug=4-3*t),None,14,12)
PRA=M['prancha']['pose']
ex('prancha-com-carga',PRA,DORSO,58,20)
REVH=dict(at=(.24,-.50,.0),axis=(1,0,0),pole=(.4,-1,.2),flip=-1,dir=(.2,1,0),curl=FLAT,thumb=(-10,0,0),off=.036)
RVS=lambda x:dict(SUPINO(.80-x,.95),hand=dict(REVH,at=(.23,-.50,0)),look=-20); RV1=RVS(acha(RVS,168,.45,.0))
ex('prancha-reversa',vivo(ab(dict(RV1,hip=(RV1['hip'][0]-.02,.17),lean=-54,chest=-46,look=-6),dict(RV1)),chest=(0,-4),look=(0,-6)),None,58,10)
RUS=dict(hip=(0,.115),lean=-44,chest=-30,look=-6,foot=dict(at=(.07,.62,.27),free=18,out=3,pole=(.1,.0,1)))
def GIRO(mao): return vivo(lambda t:dict(RUS,torce=-48+96*t,hand=mao,hand2=mao),chest=(0,-3,0))
ex('giro-russo',GIRO(dict(at=(.028,.36,-.17),rel=1,axis=(0,.4,1),pole=(1,-.3,-.8),flip=1,dir=(-.35,1,0),curl=(30,40,30))),None,30,14)
ex('giro-russo-com-carga',GIRO(dict(at=(.152,.37,-.11),rel=1,axis=(0,0,1),pole=(1,-.3,-.8),flip=1,dir=(-.1,1,0),curl=(26,30,24),thumb=(4,4,4),off=.012)),lambda g,m,t:(lambda c,R:g.anilha(c-R@Vector((0,0,.02)),R@Vector((0,0,1)),.15,.040))((Vector(m.grip['l'])+Vector(m.grip['r']))/2,Matrix(m.R['spine_03'].tolist())),30,14)
def DEAD(t):
    mesa=(.47,.60); reta=(.945,.27); f=lambda k:dict(at=(.09,mix(mesa[0],reta[0],k),mix(mesa[1],reta[1],k)),free=16,out=2,pole=(0,-.3,1)); b=lambda k:dict(sag(curva(k,[(0,0),(1,74)])+90,170,4,**SOLTA),neutro=1,flip=1,rel=1)
    e=curva(t,[(0,1),(.5,0),(1,0)]); d=curva(t,[(0,0),(.5,0),(1,1)]); return dict(DEIT,chest=-88,look=-80,hand=b(e),foot2=f(e),hand2=b(d),foot=f(d))
ex('dead-bug',liso(DEAD,.6),None,64,18)
def QUAT(**k): return dict(dict(hip=(-.06,.555),lean=88,chest=87,look=62,foot=dict(at=(.10,-.555,.085),free=70,out=2,pole=(0,.4,-1)),hand=FD(.17,.45,(.5,-1,.1),.04)),**k)
QF=fixa(QUAT(hand=dict(sag(178,170,4,rel=1,neutro=1,flip=1,**SOLTA))))
def BIRD(t):
    e=curva(t,[(0,1),(.5,0),(1,0)]); d=curva(t,[(0,0),(.5,0),(1,1)]); a=QUAT(); pe=lambda k:dict(at=(.10,mix(-.555,-1.025,k),mix(.085,.56,k)),free=mix(70,26,k),out=2,pole=(0,.4,-1)); m_=lambda k:mix(a['hand'],dict(a['hand'],at=QF['hand']['at'],axis=QF['hand']['axis'],dir=(0,1,.05),pole=(.6,-.4,-.7)),k); return dict(a,hand=m_(e),foot2=pe(e),hand2=m_(d),foot=pe(d))
ex('bird-dog',liso(BIRD,.6),None,62,12)
ex('hollow-hold',lambda t:dict(hip=(0,.115),lean=-86+3*t,chest=-68+3*t,look=-54+3*t,foot=PRN(13+3*t),hand=dict(sag(172,170,5,rel=1,neutro=1,flip=1,**SOLTA))),None,66,12)
def DRAG(t):
    a=curva(t,[(0,74),(1,10)]); s=(-.36,.60); b=a-6*(1-t)+2*t; h=(s[0]+.4885*C(a),s[1]+.4885*S(a)); le=-(90+a); return dict(hip=h,lean=le,chest=-(90+a*.80),look=-84,foot=dict(at=(.06,h[0]+.972*C(b),h[1]+.972*S(b)),free=36,out=2,pole=(0,-S(b),C(b))),hand=dict(at=(.165,-.76,.55),axis=(0,1,0),pole=(.7,.1,1),flip=1))
ex('dragon-flag',DRAG,lambda g,m,t:g.bench(-.20,.46,L=1.25),64,10)
ex('toque-nos-calcanhares',lambda t:dict(CR,foot=dict(CR['foot'],at=(.15,.44,F)),lean=-88,chest=-60,look=-44,tomba=-22+44*t,hand=dict(sag(8,172,9,rel=1,neutro=1,flip=1,**SOLTA))),None,24,34)
ex('toque-nos-pes',vivo(lambda t:dict(DEIT,lean=-89+3*t,chest=curva(t,[(0,-84),(1,-44)]),look=curva(t,[(0,-70),(1,-18)]),foot=PRN(88),hand=dict(sag(curva(t,[(0,186),(1,176)]),170,3,**SOLTA),neutro=1,flip=1)),reach=(6,26)),None,66,14)
def DUASMAOS(x,f,u,p=(1,-.3,-.7)): return dict(hand=dict(at=(x+.028,f,u),axis=(.0,.25,1),pole=p,flip=1),hand2=dict(at=(-x+.028,f,u),axis=(0,.25,1),pole=p,flip=1))
def TORRE2(s0,f,u,h=2.05):
    def r(g,m,t):
        k=1 if s0<0 else -1; c=(Vector(m.grip['l'])+Vector(m.grip['r']))/2; g.tower(f,s0,h); p=P(s0+.18*k,f,u); g.pulley(p,(0,1,0)); g.box(P(s0+.08*k,f,u),(.16,.08,.10),None,'frame',.012); d=(p-c).normalized(); a=Vector((0,-.25,1)); a=(a-d*a.dot(d)).normalized(); g.cyl(c-a*.075,c+a*.075,.0165,'rubber'); g.tube([c-a*.075,c+d*.12,c+a*.075],.006,'wire'); g.cable(c+d*.12,p)
    return r
LEN=dict(hip=(-.02,1.02),lean=6,chest=6,look=2,foot=dict(at=(.24,0,F),out=18,pole=(.24,1,0)))
def LENHA(a,b,uh=(0,0)): return lambda t:(lambda q:dict(LEN,hip=(-.03,1.02+mix(uh[0],uh[1],t)),torce=mix(-44,44,t),look=2,**DUASMAOS(*q)))(tuple(curva(t,[(0,a[i]),(.5,(a[i]+b[i])/2+(.12 if i==1 else 0)),(1,b[i])]) for i in range(3)))
ex('lenhador-na-polia-alta',vivo(LENHA((-.27,.36,1.64),(.27,.38,.94),(.02,-.04)),lean=(-2,8),chest=(-3,12)),TORRE2(-1.15,.24,1.92),16,8)
ex('lenhador-na-polia-baixa',vivo(LENHA((-.26,.38,.88),(.27,.38,1.60),(-.07,.02)),lean=(10,-2),chest=(14,-3)),TORRE2(-1.15,.24,.20),16,8)
PAL_=lambda f,u:DUASMAOS(0,f,u,(1,-.4,-.8))
ex('pallof',vivo(lambda t:dict(LEN,**{**LEN,**PAL_(.225+.40*t,1.30+.02*t)}),chest=(1,-1),reach=(-6,14)),TORRE2(-1.15,.24,1.28,1.95),24,8)
GMQ=dict(at=(.245,.24,.03),rel=1,axis=(0,0,1),pole=(1,-.3,-.7),flip=1)
def GMAQ(t): return dict(SEAT,lean=-1,chest=0,look=0,torce=-46+92*t,hand=GMQ)
def gmqg(g,m,t):
    R=Matrix(m.R['spine_03'].tolist()); c=Vector(m.X['spine_03']); v=lambda s,f,u:c+R@Vector((s,-f,u)); g.box(P(0,.06,.465),(.36,.42,.08),None,'pad',.03); g.viga(P(0,.02,.42),P(0,.02,.05),.08,.10); 
    g.box(v(0,-.175,.05),(.30,.07,.36),R.copy(),'pad',.03)
    for x,q in((1,'l'),(-1,'r')): h=Vector(m.grip[q]); g.cyl(h-Vector((0,0,.08)),h+Vector((0,0,.08)),.018,'rubber'); g.tube([v(x*.10,-.225,.05),v(x*.36,-.20,.05),v(x*.40,.10,.05),h],.021,'frame')
    e=v(0,-.225,.05); g.viga(P(0,-.32,1.02),P(0,-.32,.05),.07,.09); g.tube([P(0,-.32,e.z),e],.024,'frame'); g.came(P(0,-.32,1.06),.10,(0,0,1)); g.viga(P(0,-.70,.05),P(0,.45,.05),.06,.07,'frame'); g.viga(P(-.32,.42,.035),P(.32,.42,.035),.055,.07,'frame'); g.viga(P(-.32,-.40,.035),P(.32,-.40,.035),.055,.07,'frame'); g.tower(-.86,0,1.70); g.rolo(-.21,.21,.34,.735,.045); g.viga(P(0,.22,.44),P(0,.34,.735),.04,.05,'frame')
ex('rotacao-de-tronco-na-maquina',GMAQ,gmqg,30,10)
def INCL(t): return dict(STAND,foot=dict(at=(.15,0,F),out=12),tomba=24-44*t,hand=dict(sag(1,174,5),neutro=1,flip=1),hand2=dict(EAR,rel=1))
def INCLP(t):
    p=INCL(t); OS.solve(p); s=float(OS.sh['l'][0]); return dict(p,hand=dict(pend(max(.23,s+.08),.0,axis=(0,1,0),flip=1)))
ex('inclinacao-lateral',INCLP,lambda g,m,t:g.dumbbell(m.grip['l'],(0,1,0)),10,6)
LMP=(0,2.0,.05)
def LMR(t):
    x=curva(t,[(0,-1),(1,1)]); s=.29*S(82*x); u=1.03+.52*C(82*x); f=2.0-math.sqrt(2.08**2-(u-.05)**2-s*s); e=n1((s,f-2.0,u-.05)); h=lambda k,d:dict(at=(s*k+e[0]*d*k,f+e[1]*d,u+e[2]*d),axis=(e[0]*k,e[1],e[2]),pole=(1,-.5,-.5),flip=1); return dict(LEN,lean=4,chest=2,look=0,torce=44*x,hand=h(1,.045),hand2=h(-1,-.045))
def lmrg(g,m,t): q=P(*LMP); a,b=Vector(m.grip['l']),Vector(m.grip['r']); c=(a+b)/2; d=(q-c).normalized(); g.cyl(c-d*.12,c+d*.34,.0245); g.cyl(c+d*.32,q,.0145); g.anilha(c+d*.20,d,.17,.044); g.cyl(q-Vector((0,0,.05)),q+Vector((0,0,.03)),.045,'aco'); g.box((q.x,q.y,.02),(.30,.30,.035),None,'frame',.01)
ex('rotacao-na-landmine',LMR,lmrg,-30,10)
def FITAPE(anc):
    """A fita segura os pés, perto do chão."""
    def r(g,m,t):
        a=P(0,*anc); g.viga(P(-.70,anc[0],anc[1]+.05),P(.70,anc[0],anc[1]+.05),.06,.08); [(g.viga(P(x*.70,anc[0],.04),P(x*.70,anc[0],anc[1]+.02),.06,.08),g.viga(P(x*.70,anc[0]-.35,.035),P(x*.70,anc[0]+.35,.035),.055,.07,'frame')) for x in(-1,1)]; g.ball(a+Vector((0,0,-.01)),.022,'metal')
        for x,q in((1,'l'),(-1,'r')): k=Vector(m.X['foot_'+q]); R=Matrix(m.R['foot_'+q].tolist()); b=k+R@Vector((0,-.07,-.03)); w=.05; g.tube([b+R@Vector((w,0,.0)),b+R@Vector((w*.8,0,-.045)),b+R@Vector((-w*.8,0,-.045)),b+R@Vector((-w,0,0)),b+R@Vector((0,-.02,.055)).lerp(Vector((0,0,.09)),.3)],.007,'band',True); g.cyl(b+Vector((0,0,.05)),a+Vector((x*.012,0,0)),.0085,'band')
    return r
def CNF(t):
    k=curva(t,[(0,0),(1,1)]); h0=RETO(.565,-.92,.36,86); h=(h0['hip'][0]+.06*k,h0['hip'][1]+.20*k); le=mix(h0['lean'],104,k); return dict(h0,hip=h,lean=le,chest=mix(h0['chest'],98,k),look=mix(62,84,k),foot=dict(at=(.09,mix(-.93,-.34,k),.36+.03*k),pitch=88,out=2,toe=0,pole=(0,.35,-1)),hand=FD(.20,.36,(.6,-1,.05),.06))
ex('canivete-na-fita',liso(CNF,.4),FITAPE((-.62,1.55)),58,10)
