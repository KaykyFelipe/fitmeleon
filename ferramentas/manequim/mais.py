"""Mais exercícios, no mesmo jeito de escrever de moves.py: peito, ombros, costas, braços, pernas, abdômen e funcionais."""
from moves import *
import moves, numpy as np
def dirs(lean): return (S(lean),C(lean)),(C(lean),-S(lean)) # ao longo do tronco, para a cabeça; e para a frente do peito
def no(hip,lean,x,y): a,n=dirs(lean); return hip[0]+a[0]*x+n[0]*y,hip[1]+a[1]*x+n[1]*y # ponto medido a partir do quadril
def cresce(f,alvo,lo,hi,med,N=6):
    """Em cada ponto do movimento, acha o x em que a medida chega ao alvo, e liga tudo com uma curva lisa."""
    v=[(i/N,acha(lambda x:f(i/N,x),alvo,lo,hi,med=med)) for i in range(N+1)]; return lambda t:f(t,curva(t,v))
def longe(p,q='l'): g=OS.grip[q]; return math.dist((float(g[0]),-float(g[1]),float(g[2])),p)
# ---- peças novas
def POSTE(f,u,s=0): return lambda g,m,t:(g.viga(P(s,f,.05),P(s,f,u+.12),.07,.09),g.viga(P(s-.30,f,.035),P(s+.30,f,.035),.055,.07,'frame'),g.viga(P(s,f-.30,.035),P(s,f+.30,.035),.055,.07,'frame'),g.cyl(P(s-.05,f,u),P(s+.05,f,u),.028,'metal'))
def ELAST(f,u,s=.04): return both(POSTE(f,u),lambda g,m,t:[g.cyl(m.grip[q],P(s*x,f,u),.0085,'band') for x,q in((1,'l'),(-1,'r'))],lambda g,m,t:HANDLES((1,0,0),.055)(g,m,t))
def TORRES(u,f=-.06,cruza=False,s=1.27,punho=None,so=None,h=2.18):
    """Duas torres de polia, uma de cada lado. `cruza`: o cabo de um lado vai para a mão do outro."""
    def r(g,m,t):
        g.viga(P(-s,f,h+.06),P(s,f,h+.06),.06,.09)
        for x,q in((1,'l'),(-1,'r')):
            g.tower(f,s*x,h,.30,True,topo=False); p=P((s-.17)*x,f+.01,u); g.box(P((s-.045)*x,f,u),(.07,.40,.15),None,'frame',.012); g.box(P((s-.12)*x,f+.01,u),(.10,.05,.07),None,'aco',.01); g.pulley(p,(0,1,0))
            if so and q!=so: continue
            hq={'l':'r','r':'l'}[q] if cruza else q; hh=Vector(m.grip[hq]); d=(p-hh).normalized(); a=Vector(punho(t,x)) if punho else Vector(m.eixo[hq]); a=(a-d*a.dot(d)).normalized(); g.cable(hh+d*.11,p); g.cyl(hh-a*.055,hh+a*.055,.0165,'rubber'); g.tube([hh-a*.055,hh+d*.11,hh+a*.055],.006,'wire')
    return r
def EZB(g,m,t,L=1.2,plate=.12):
    """Barra W: as duas dobras ficam onde a mão segura."""
    c=(Vector(m.grip['l'])+Vector(m.grip['r']))/2; h=L/2; d=Vector((0,0,.022)); pts=[c+Vector((s,0,0))+d*k for s,k in((-h+.24,0),(-.30,0),(-.22,.9),(-.13,-.9),(-.04,0),(.04,0),(.13,-.9),(.22,.9),(.30,0),(h-.24,0))]; g.tube(pts,.0135)
    for s in(1,-1): e=c+Vector((s*(h-.22),0,0)); a=Vector((s,0,0)); g.cyl(e-a*.024,e,.028); g.anilha(e,a,plate,.034); g.anilha(e+a*.036,a,plate*.8,.03); g.cyl(e-a*.02,e+a*.22,.0225)
def DISCO(c,a,R=.19,L=.042): return lambda g:g.anilha(Vector(c)-Vector(a).normalized()*L/2,a,R,L)
def costas(m,x=0,y=0): # ponto nas costas, x para a cabeça e y para trás
    R=m.R['spine_03']; return Vector(m.X['spine_03']+R@np.array([0,.115+y,x])),Vector(R@np.array([0,1.,0]))
def cintura(m): # frente da bacia
    R=m.R['pelvis']; return Vector(m.X['pelvis']+R@np.array([0,-.13,.03]))
def CINTO(g,m,t):
    """Cinto com corrente e anilha pendurada."""
    c=cintura(m); b=c+Vector((0,-.045,-.40)); [g.tube([c+Vector((x*.13,.03,.02)),c+Vector((x*.05,-.06,-.16)),b+Vector((0,0,.02))],.007,'metal') for x in(-1,1)]; g.anilha(b+Vector((-.021,0,-.13)),(1,0,0),.155,.042); g.cyl(b+Vector((0,0,.03)),b+Vector((0,0,-.13)),.006,'metal')
def TRX(anc,s=.10,ponta='l r'):
    """Fita de suspensão: duas tiras do gancho até as mãos (ou os pés)."""
    def r(g,m,t):
        a=P(0,*anc); g.viga(P(-.75,anc[0],anc[1]+.05),P(.75,anc[0],anc[1]+.05),.06,.08); [g.viga(P(x*.75,anc[0],.04),P(x*.75,anc[0],anc[1]+.02),.06,.08) for x in(-1,1)]; [g.viga(P(x*.75,anc[0]-.35,.035),P(x*.75,anc[0]+.35,.035),.055,.07,'frame') for x in(-1,1)]; g.ball(a+Vector((0,0,-.01)),.022,'metal')
        for x,q in((1,'l'),(-1,'r')):
            if q not in ponta: continue
            h=Vector(m.grip[q]); d=(a-h).normalized(); e=Vector(m.eixo[q]); e=(e-d*e.dot(d)).normalized(); k=h+d*.15; g.cyl(h-e*.06,h+e*.06,.0165,'rubber'); g.tube([h-e*.06,h-e*.055+d*.05,k,h+e*.055+d*.05,h+e*.06],.006,'band'); g.cyl(k,a+Vector((x*.012,0,0)),.0085,'band')
    return r
def ARGOLAS(u=2.65,s=None):
    """Argolas penduradas por fitas."""
    def r(g,m,t):
        g.viga(P(-.80,0,u+.05),P(.80,0,u+.05),.06,.08); [(g.viga(P(x*.80,0,.04),P(x*.80,0,u+.02),.06,.08),g.viga(P(x*.80,-.35,.035),P(x*.80,.35,.035),.055,.07,'frame')) for x in(-1,1)]
        for x,q in((1,'l'),(-1,'r')):
            h=Vector(m.grip[q]); e=Vector(m.eixo[q]).normalized(); z=Vector((0,0,1)); r_=.095; c=h+z*r_; k=[c+(e*math.sin(a)-z*math.cos(a))*r_ for a in[2*math.pi*i/14 for i in range(14)]]; g.tube(k,.0145,'pad',True); g.cyl(c+z*r_,P((s or abs(h.x))*x,0,u+.02),.009,'band')
    return r
def MINA(piv,disco=.16,sai=.05,R=.17):
    """Barra presa no chão por uma ponta. `disco` é a distância da mão até a anilha."""
    def r(g,m,t):
        q=P(*piv); h=(Vector(m.grip['l'])+Vector(m.grip['r']))/2 if piv[0]==0 or len(piv)>3 else Vector(m.grip['l']); d=(q-h).normalized(); g.cyl(h-d*sai,h+d*.30,.0245); g.cyl(h+d*.28,q,.0145); g.anilha(h+d*disco,d,R,.044); g.cyl(q-Vector((0,0,.05)),q+Vector((0,0,.03)),.045,'aco'); g.box((q.x,q.y,.02),(.30,.30,.035),None,'frame',.01)
    return r
# ---- corpo reto, apoiado nos pés
def RETO(su,ff=-.92,fu=.171,pitch=68,**k):
    an=math.degrees(math.asin((su-fu)/1.485)); return dict(hip=(ff+.985*C(an),fu+.985*S(an)),lean=90-an,chest=90-an,look=58,foot=dict(at=(.09,ff,fu),pitch=pitch,out=2,toe=-pitch,pole=(0,.2,-1)),**k)
def SUPINO(su,ff,fu=.10,**k):
    """De barriga para cima, com o corpo reto e os calcanhares no chão, à frente."""
    an=math.degrees(math.asin((su-fu)/1.485)); return dict(hip=(ff-.985*C(an),fu+.985*S(an)),lean=an-90,chest=an-90,look=an-78,foot=dict(at=(.10,ff,fu),free=12,out=6,pole=(0,.3,1)),**k)
# ---- peito
def prx(base,s0,s1,f0,u0,f1,pole=PO,**k): return deitado(ab(dict(base,hand=bar(s0,f0,u0,pole,bend=10,**RT)),dict(hand=fixa(dict(base,hand=cima(s1,f1,pole=pole,bend=4,reach=-1)))['hand'])),**k)
DEC=dict(hip=(.14,.66),lean=-107,chest=-101,look=-100,foot=dict(at=(.13,.86,.33),free=8,out=4,pole=(0,.4,1)))
def DECB(g,m,t):
    """Banco declinado, com os rolos que prendem as pernas."""
    a,n=dirs(-105); c=no((.14,.66),-105,.40,-.165); g.box(P(0,*c),(.30,.075,1.02),Matrix.Rotation(math.radians(-105),3,'X'),'pad',.03); q=lambda x,y=-.215:no((.14,.66),-105,x,y); g.viga(P(0,*q(.86)),P(0,*q(-.04)),.09,.045,'frame')
    g.viga(P(0,*q(.72)),P(0,q(.72)[0],.05),.055,.075); g.viga(P(0,*q(.04)),P(0,q(.04)[0],.05),.055,.075); [g.viga(P(-.26,q(x)[0],.035),P(.26,q(x)[0],.035),.055,.07,'frame') for x in(.72,.04)]; g.viga(P(0,q(.72)[0],.05),P(0,.62,.05),.05,.06,'frame')
    k=Vector(m.knee['l']); an=Vector(m.ank['l']); kf,ku,af,au=-k.y,k.z,-an.y,an.z; d=((af-kf)/.497,(au-ku)/.497); g.rolo(-.24,.24,kf-.045,ku-.125,.05); r_=(af-d[0]*.075-d[1]*.10,au-d[1]*.075+d[0]*.10); g.rolo(-.24,.24,*r_,.05); g.viga(P(0,.20,.44),P(0,kf-.035,ku-.115),.05,.06,'frame'); g.viga(P(0,kf-.035,ku-.13),P(0,af-.06,.06),.05,.07); g.viga(P(-.20,af-.06,.035),P(.20,af-.06,.035),.055,.07,'frame'); g.cyl(P(0,kf-.01,ku-.20),P(0,*r_),.016,'metal')
ex('supino-declinado',prx(DEC,.40,.40,*no(DEC['hip'],-104,.35,.235),-.315),both(DECB,lambda g,m,t:g.cavalete(-.66,.50,.92),BB()),48,14)
ex('supino-declinado-com-halteres',prh(DEC,(58,-28),(79,80),(0,.98,-.17),(-.10,.98,-.17)),both(DECB,DB()),48,14)
ex('supino-declinado-no-smith',prx(DEC,.40,.40,-.29,no(DEC['hip'],-104,.35,.235)[1],-.29),both(DECB,SMITH(-.29,h=1.44)),44,14)
maq=lambda a0,w0,a1,w1:ab(fixa(dict(SEAT,hand=dict(alt=a0,frt=-22,fa=w0,axis=(1,0,0),flip=-1,rel=1,**RT))),dict(hand=fixa(dict(SEAT,hand=dict(alt=a1,frt=80,cot=166,para=(-1,0,.2),axis=(1,0,0),flip=-1,rel=1,**RT)))['hand']))
VM=dict(chest=(-3,0,2),look=(2,0))
ex('supino-inclinado-na-maquina',vivo(maq(74,(-.10,1,.42),112,0),**VM),both(SB,STACK(-.62),LEVERS((.48,-.30,1.02),(.68,.06,1.06),.17,-.62)),62,8)
ex('supino-declinado-na-maquina',vivo(maq(52,(-.10,1,-.42),55,0),**VM),both(SB,STACK(-.62),LEVERS((.48,-.30,1.62),(.52,.10,1.22),.12,-.62)),62,8)
def ARTIC(piv,mid,d=.42,R=.17):
    """Máquina articulada: cada braço tem o próprio eixo e leva anilhas."""
    def r(g,m,t):
        for x,q in((1,'l'),(-1,'r')):
            h=Vector(m.grip[q]); p=P(piv[0]*x,*piv[1:]); k=P(mid[0]*x,*mid[1:]); e=h+Vector((.12*x,0,0)); g.cyl(h-Vector((.06*x,0,0)),e,.018,'rubber'); g.tube([p,k,e],.024,'frame'); g.ball(p,.045,'frame'); c=p.lerp(k,d)+Vector((.03*x,0,0)); [g.anilha(c+Vector((x*j,0,0)),(x,0,0),R,.044) for j in(.02,.066)]; g.cyl(c,c+Vector((x*.16,0,0)),.02); g.viga(P(piv[0]*x,piv[1],.05),p,.06,.08); g.viga(P(piv[0]*x,piv[1]-.25,.035),P(piv[0]*x,.45,.035),.055,.07,'frame')
        g.viga(P(-piv[0],piv[1],piv[2]),P(piv[0],piv[1],piv[2]),.05,.07,'frame'); g.viga(P(-piv[0],piv[1]-.1,.035),P(piv[0],piv[1]-.1,.035),.05,.06,'frame')
    return r
ex('supino-articulado',vivo(M['supino-na-maquina']['pose'],**VM),both(SB,ARTIC((.50,-.42,1.62),(.54,.02,1.36))),62,8)
ex('supino-com-pegada-aberta',prx(LIE,.54,.54,-.30,.79,-.36,(.8,.05,-1)),both(FLATB,RACK,BB()),48,16)
UPF=dict(LIE,foot=dict(at=(.10,.60,1.02),free=5,out=4,pole=(.05,-.3,1)))
ex('supino-com-pes-elevados',prx(UPF,.40,.40,-.275,.79,-.355),both(FLATB,RACK,BB()),48,16)
CHAO_=dict(hip=(.12,.115),lean=-90,chest=-86,look=-84,foot=dict(at=(.17,.62,F),out=12,pole=(.10,.1,1)))
ex('supino-no-chao',prx(CHAO_,.40,.40,-.30,.42,-.355,(1,.35,-.5),chest=(-2,0,0)),BB(),50,18)
ex('supino-no-chao-com-halteres',deitado(ab(dict(CHAO_,hand=dict(alt=52,frt=1,fa=(-.02,1,0),axis=(1,0,0),flip=-1,rel=1,**RT)),dict(hand=dict(alt=92,frt=80,fa=(-.10,1,.04),axis=(1,0,0),flip=-1,rel=1,reach=-1))),bend=(6,4,-3)),DB(),50,18)
ex('supino-na-polia',prh(LIE,(64,-26),(92,82),(.12,1,.02),(-.06,1,.03)),both(FLATB,TORRES(.30,-.32,h=1.75)),24,16)
ELP=dict(hip=(-.05,1.03),lean=8,chest=8,look=2,foot=XO['foot'],foot2=XO['foot2'])
ex('supino-com-elastico',vivo(ab(dict(ELP,hand=dict(alt=66,frt=-20,fa=(-.05,1,.05),axis=(1,0,0),flip=-1,rel=1)),dict(hand=dict(alt=84,frt=82,fa=(-.10,1,.04),axis=(1,0,0),flip=-1,rel=1))),lean=(-2,0,2),chest=(-5,-1,4),reach=(-14,0,10)),ELAST(-.95,1.32),52,8)
ex('supino-com-halteres-juntos',deitado(ab(dict(LIE,hand=neu(.064,-.30,.85,(1,.35,-.8),**RT)),dict(hand=fixa(dict(LIE,hand=cima(.064,-.355,axis=(0,1,0),flip=1,reach=6)))['hand']))),both(FLATB,DB((0,1,0))),48,16)
abre=lambda t,c0=150,c1=160:dict(alt=81+88*t,frt=2,cot=curva(t,[(0,c0-4),(.5,c0),(1,c1)]),para=(-S(88*t-9),0,C(88*t-9)),axis=(0,-1,0),flip=1,reach=-12)
AB2=dict(chest=(-3,0,2),bend=(12,5,-4))
ex('crucifixo-inclinado',vivo(lambda t:dict(INC,hand=abre(t)),**AB2),both(IB,DB((0,1,0))),30,14)
ex('crucifixo-declinado',vivo(lambda t:dict(DEC,hand=abre(t)),**AB2),both(DECB,DB((0,1,0))),30,16)
ex('crucifixo-na-polia',vivo(lambda t:dict(SEAT,hand=arco(88,-10+98*t,curva(t,[(0,148),(.5,151),(1,157)]),**RT)),**ABRE),both(SB,TORRES(1.16,-.30,punho=lambda t,x:(0,0,1),h=1.95)),24,10)
ex('crucifixo-com-elastico',vivo(lambda t:dict(ELP,hand=arco(88,-10+98*t,curva(t,[(0,150),(.5,152),(1,158)]))),lean=(-2,0,2),chest=(-5,-1,4),reach=(-18,-4,10)),both(POSTE(-.95,1.36),lambda g,m,t:([g.cyl(m.grip[q],P(.04*x,-.95,1.36),.0085,'band') for x,q in((1,'l'),(-1,'r'))],HANDLES((0,0,1),.055)(g,m,t))),40,8)
# na fita, a tira não estica: o corpo desce e sobe até a mão ficar sempre à mesma distância do gancho
ANC=(.30,2.35)
def suspenso(mao,L,lo,hi,corpo,anc=ANC,s=1): return cresce(lambda t,x:dict(corpo(x),hand=mao(t)),s*L,lo,hi,med=lambda:s*longe((0,*anc)))
FR=lambda su:RETO(su,-.95,pisa(52),52)
ex('crucifixo-na-fita',vivo(suspenso(lambda t:arco(88,4+84*t,curva(t,[(0,152),(1,164)]),reach=0),1.46,.75,1.45,FR,s=-1),look=(-20,-20),chest=(-3,3)),TRX(ANC),58,10)
XOB=lambda t:lado(14+62*t,curva(t,[(0,-6),(.4,34),(1,86)]),curva(t,[(0,158),(.5,154),(1,156)]),para=(-1,.3,.35),axis=(.25,-.9,.35),flip=-1)
ex('crossover-na-polia-baixa',vivo(lambda t:dict(XO,lean=6,chest=6,look=2,hip=(-.03,1.04),hand=XOB(t)),lean=(2,0,-2),chest=(-4,0,3),reach=(-12,0,14),shrug=(0,4)),TORRES(.20),22,6)
ex('crossover-unilateral',vivo(lambda t:dict(XO,hand=arco(104-50*t,-9+112*t,curva(t,[(0,146),(.5,150),(1,152)]),axis=(0,.75,.65-.1*t)),hand2=WAIST),lean=(-2,0,2),chest=(-5,0,4),twist=(3,-6),reach=(-20,-4,14)),TORRES(2.02,so='l'),22,6)
FLP=lambda hand,ff=-.92,fu=.171,su0=.275,su1=None,pitch=68:(lambda s1:vivo(lambda t:RETO(su0+(s1-su0)*t,ff,fu,pitch,hand=hand),chest=(-3,0,3),look=(-6,2),reach=(-22,-6,8)))(su1 or acha(lambda x:RETO(x,ff,fu,pitch,hand=hand),167,su0+.08,su0+.62))
FD=lambda s,f,pole,u=0,dir=(0,1,0),**k:dict(at=(s,f,u),axis=(1,0,0),pole=pole,flip=-1,dir=dir,curl=FLAT,thumb=(-10,0,0),off=.036,**k)
ex('flexao-diamante',FLP(FD(.075,.40,(.75,-1,.05),dir=(-.55,1,0))),None,52,14)
ex('flexao-fechada',FLP(FD(.19,.36,(.12,-1,.10))),None,52,14)
def CAIXA(f,u,L=.42,w=.80): return lambda g,m,t:(g.box(P(0,f,u-.04),(w,L,.08),None,'pad',.025),[g.viga(P(x*(w/2-.08),f+y,u-.08),P(x*(w/2-.08),f+y,.04),.05,.06) for x in(-1,1) for y in(-L*.34,L*.34)],[g.viga(P(x*(w/2-.08),f-L*.5,.035),P(x*(w/2-.08),f+L*.5,.035),.055,.07,'frame') for x in(-1,1)])
ex('flexao-inclinada',FLP(FD(.33,.29,(.6,-1,.05),.45),su0=.70,fu=pisa(56),pitch=56),CAIXA(.40,.45,.36,.95),52,12)
ex('flexao-declinada',FLP(FD(.36,.42,(.6,-1,.05)),fu=.62,su0=.285,pitch=74),CAIXA(-.98,.45,.36,.70),52,12)
def JOE(su,hand):
    an=math.degrees(math.asin((su-.06)/.989)); kf=-.42; return dict(hip=(kf+.489*C(an),.06+.489*S(an)),lean=90-an,chest=90-an,look=58,foot=dict(at=(.10,kf-.40,.36),free=60,out=2,pole=(0,.2,-1)),hand=hand)
JH=FD(.36,.40,(.6,-1,.05)); JT=acha(lambda x:JOE(x,JH),167,.40,.75)
ex('flexao-de-joelhos',vivo(lambda t:JOE(.275+(JT-.275)*t,JH),chest=(-3,0,3),look=(-6,2),reach=(-22,-6,8)),None,52,14)
def DORSO(g,m,t): c,a=costas(m,.02); g.anilha(c,a,.19,.042)
ex('flexao-com-carga',M['flexao']['pose'],DORSO,52,20)
PAL=lambda f,u:dict(at=(.03,f,u),axis=(0,1,0),pole=(1,-.4,-.1),flip=1,dir=(0,.5,-.85),curl=FLAT,thumb=(-10,0,0),off=.03)
FA_=acha(FLX,168,.45,.72); PALMA=FD(.33,.37,(.6,-1,.05),.12)
ex('flexao-com-palma',liso(keys((0,FLX(.275)),(.50,FLX(FA_)),(.66,dict(FLX(FA_+.10),hand=PALMA)),(1,dict(FLX(FA_+.17),hand=PAL(.37,.36))))),None,52,14)
UB=lambda su:dict(RETO(su,hand=FD(.20,.38,(.5,-1,.1)),hand2=dict(at=(.05,-.155,-.40),rel=1,axis=(.2,0,1),pole=(1,-.5,.1),flip=1,dir=(-1,0,.25),curl=OPEN,thumb=(0,0,0),off=.02)),foot=dict(at=(.34,-.90,.171),pitch=68,out=8,toe=-68,pole=(0,.2,-1)),side=.03)
UT=acha(UB,167,.45,.74); ex('flexao-de-um-braco',vivo(lambda t:UB(.31+(UT-.31)*t),look=(-6,2),reach=(-16,8)),None,52,16)
RG=dict(neu(.31,.36,.24,(.5,-1,.1)))
ex('flexao-nas-argolas',FLP(RG,su0=.44),ARGOLAS(1.75),52,12)
def ARAN(t):
    p=FLX(SU-(SU-.29)*t); b=dict(at=(.40,-.10,.30)); a=p['foot']; k=curva(t,[(0,0),(1,1)])
    return dict(p,foot2=dict(at=(lambda q:(q[0]+.10*S(180*k),q[1],q[2]+.06*S(180*k)))(mix(a['at'],b['at'],k)),pitch=68-50*k,out=2+34*k,toe=-68+58*k,pole=(1.6*min(1,2*k),.2+.6*k,-1+1.3*min(1,2*k))))
ex('flexao-homem-aranha',vivo(ARAN,look=(0,-6),reach=(6,-16)),None,-52,16)
def PIKE(t): p=mix(dict(hip=(.04,.82),lean=146),dict(hip=(-.10,.94),lean=138),t); return dict(p,chest=p['lean'],look=p['lean']+18-14*t,foot=dict(at=(.12,-.62,.17),pitch=62,out=4,toe=-62,pole=(0,.6,1)),hand=FD(.30,.46,(1,-.5,.3)))
ex('flexao-pike',vivo(PIKE,reach=(6,16)),None,62,8)
ex('paralelas',vivo(lambda t:mix(DIP(DB_-.03,38),DIP(DA-.02,20),t),chest=(3,0,-3),look=(-8,-2,4),shrug=(9,0,-6),reach=(-10,4)),dipg,50,6)
ex('paralelas-com-carga',vivo(lambda t:mix(DIP(DB_-.03,36),DIP(DA-.02,18),t),chest=(3,0,-3),look=(-8,-2,4),shrug=(9,0,-6),reach=(-10,4)),both(dipg,CINTO),50,6)
RDIP=lambda su,le:dict(DIP(su,le),hand=neu(.255,.02,1.20,(.35,-1,.15))); RA=acha(lambda x:RDIP(x,6),170,1.5,1.95)
ex('paralelas-nas-argolas',vivo(lambda t:mix(RDIP(DB_-.02,28),RDIP(RA,6),t),chest=(3,0,-3),look=(-8,-2,4),shrug=(9,0,-6),reach=(-10,0)),ARGOLAS(2.60),46,4)
def GRAV(g,m,t):
    """Máquina assistida: a plataforma sobe e desce com os joelhos."""
    k=m.knee['l']; f,u=-k[1],k[2]; g.box(P(0,f-.12,u-.095),(.46,.44,.07),None,'pad',.03); g.viga(P(0,f+.10,u-.15),P(0,.60,u-.15),.06,.08,'frame'); g.tower(.72,0,2.10,.44); [(g.viga(P(x*.42,.62,.04),P(x*.42,.62,2.45 if m.gripfu[1]>1.8 else 1.55),.06,.08),g.viga(P(x*.42,-.60,.035),P(x*.42,.85,.035),.055,.07,'frame')) for x in(-1,1)]; g.viga(P(-.42,-.55,.035),P(.42,-.55,.035),.05,.06,'frame'); g.viga(P(-.42,.62,.30),P(.42,.62,.30),.05,.06,'frame')
def ajoelha(h): return dict(at=(.11,h[0]-.44,h[1]-.47),free=70,out=2,pole=(0,1,-.35))
def ASSD(su,le): p=DIP(su,le); return dict(p,foot=ajoelha(p['hip']))
def assdg(g,m,t): GRAV(g,m,t); [(g.cyl(P(x*.30,-.16,1.20),P(x*.30,.40,1.20),.0195,'rubber'),g.tube([P(x*.30,.38,1.20),P(x*.34,.58,1.20),P(x*.42,.62,1.20)],.02,'frame')) for x in(-1,1)]
ex('paralelas-assistidas',vivo(lambda t:mix(ASSD(DB_,20),ASSD(DA,8),t),chest=(3,0,-3),look=(-8,-2,4),shrug=(9,0,-6),reach=(-8,-10)),assdg,128,8)
SVE=lambda f,u,p:dict(at=(.052,f,u),axis=(0,0,1),pole=p,flip=1,curl=FLAT,thumb=(-10,0,0),dir=(0,1,.25),off=.03)
ex('supino-com-anilha',vivo(ab(dict(STAND,hand=SVE(.275,1.30,(1,-.2,-.25))),dict(hand=SVE(.60,1.36,(1,-.1,-.5)))),lean=(1,-1),chest=(-2,2),reach=(0,22),look=(6,2)),lambda g,m,t:g.anilha((-.021,(m.grip['l'][1]+m.grip['r'][1])/2-.02,m.grip['l'][2]),(1,0,0),.15,.042),46,8)
def pull_(t): x=258-74*t; return sag(x,curva(t,[(0,150),(.5,154),(1,160)]),6,para=(0,-.2,1),s=.055,axis=(-.95,0,.3),flip=1,dir=(-.35,S(x),-C(x)),curl=(18,22,18),thumb=(0,0,0),off=.0,reach=-6)
def pullg(g,m,t):
    c=(Vector(m.grip['l'])+Vector(m.grip['r']))/2; d=(c-(Vector(m.elbow['l'])+Vector(m.elbow['r']))/2); d.x=0; d=d.normalized(); g.dumbbell(c+d*.085,d,L=.16,r=.064)
ex('pullover-com-halter',vivo(lambda t:dict(LIE,hand=pull_(t)),chest=(-8,-3,1),look=(0,0)),both(FLATB,pullg),66,14)
