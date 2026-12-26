"""Mais exercícios: pernas, glúteos, panturrilha, funcionais e aeróbicos."""
from mais_bracos import *
def arc(h,a,r=.968,s=.10,free=14,b=0,d=0): # perna esticada a partir do quadril: a para trás, b para o lado
    return dict(at=(s+r*S(b),h[0]-r*S(a)*C(b)+d,h[1]-r*C(a)*C(b)),free=free,out=3,pole=(0,C(a),-S(a)))
def ponta(s,f,p,out=6,**k): return dict(at=(s,f,pisa(p)),pitch=p,toe=-p,out=out,**k)
# ---- agachamentos
ex('agachamento-frontal',liso(keys((0,OMBRO(dict(EMP,foot=SF),.30)),(.5,OMBRO(dict(mix(EMP,dict(FS,foot=SF),.5),hip=(-.16,.82)),.30)),(1,OMBRO(dict(FS,foot=SF),.30))),.4),BB(),42,8)
SU0=dict(hip=(0,SUU),lean=2,chest=2,look=0,foot=SUF); SU1=dict(hip=(-.13,.60),lean=16,chest=10,look=2,foot=SUF); AGS=dict(hf=(0,-.012,0),chest=(0,3,0),look=(0,-2,1))
def HALTP(g,m,t): c=(Vector(m.grip['l'])+Vector(m.grip['r']))/2; g.dumbbell(c+Vector((0,0,-.085)),(0,0,1),L=.16,r=.064)
ex('agachamento-sumo-com-halter',vivo(ab(dict(SU0,hand=pend(.055,.19,axis=(0,1,0),flip=1)),dict(SU1,hand=pend(.055,.10,axis=(0,1,0),flip=1))),**AGS),HALTP,30,8)
ex('agachamento-sumo-com-kettlebell',vivo(ab(dict(SU0,hand=pend(.045,.20)),dict(SU1,hand=pend(.045,.10))),**AGS),KB1,30,8)
ex('agachamento-sumo',vivo(ab(dict(SU0,hand=sag(6,164,8,neutro=1,flip=1,**SOLTA)),dict(SU1,hand=sag(82,166,0,neutro=1,flip=1,**SOLTA))),**AGS),None,30,8)
CXB=lambda f,h,L=.42,w=.60:lambda g,m,t:g.box(P(0,f,h/2),(w,L,h),None,'pad',.02)
ex('agachamento-no-banco',prumo(dict(SQ,hand=BK),dict(SQ,hand=BK,hip=(-.30,.60),lean=40,chest=34,look=8),(.012,.03),f0=-.034),both(CXB(-.47,.465),BACKBAR),42,8)
M['agachamento-pausado']=dict(M['agachamento-livre'])
OHS=lambda p,f=.045:solto(dict(p,foot=AG,hand=cima(.50,f,pole=(.8,.2,-.6))),.50)
ex('agachamento-overhead',liso(keys((0,OHS(dict(STAND,lean=1,chest=1))),(.5,OHS(dict(hip=(-.155,.84),lean=22,chest=15,look=4))),(1,OHS(dict(hip=(-.25,.54),lean=33,chest=22,look=6)))),.4),BB(),34,6)
ZER=dict(sag(30,64,3,para=(-.45,.55,.9)),neutro=1,flip=1,fist=1)
def ZERG(g,m,t): e=(Vector(m.elbow['l'])+Vector(m.elbow['r']))/2; a=(Vector(m.X['hand_l'])-Vector(m.elbow['l'])).normalized(); g.barbell(e+Vector((0,-.055,.045)),L=2.0)
ex('agachamento-zercher',vivo(ab(dict(SQ,lean=2,chest=2,hand=ZER),dict(hip=(-.25,.55),lean=30,chest=20,look=6)),**AGACHA),ZERG,40,8)
def ELOMB(g,m,t):
    for x,q in((1,'l'),(-1,'r')): h=Vector(m.grip[q]); g.cyl(h,P(x*.20,.03,.03),.0085,'band'); g.cyl(h-Vector((.05,0,0)),h+Vector((.05,0,0)),.0165,'rubber')
    g.cyl(P(-.20,.03,.03),P(.20,.03,.03),.0085,'band')
ex('agachamento-com-elastico',vivo(ab(dict(SQ,lean=2,chest=2,hand=rel(.255,.13,.02,(.6,.2,-1))),dict(hip=(-.25,.55),lean=32,chest=24,look=6)),**AGACHA),ELOMB,42,8)
A3=(1.25,2.25)
ex('agachamento-na-fita',vivo(ab(dict(hip=(-.10,1.05),lean=-6,chest=-6,look=0,foot=dict(SF,at=(.17,.06,F)),hand=neu(.13,.44,1.18,(.5,-.4,-1))),dict(hip=(-.36,.50),lean=17,chest=12,look=2)),chest=(0,3,0),reach=(0,14)),TRX(A3),46,8)
def SIS(t):
    a=curva(t,[(0,4),(1,42)]); b=curva(t,[(0,2),(1,50)]); p=curva(t,[(0,18),(1,52)]); k=(-.02+.497*S(a),pisa(p)+.497*C(a)); h=(k[0]-.486*S(b),k[1]+.486*C(b)); return dict(hip=h,lean=-b,chest=-b*.94,look=-b*.7,foot=dict(ponta(.10,-.02,p,4),pole=(0,1,.1)),hand=dict(at=(.20,.10,-.10),rel=1,axis=(0,.2,1),pole=(1,-.5,-.8),flip=1,dir=(-1,0,.4),curl=OPEN,thumb=(0,0,0),off=.02))
ex('agachamento-sissy',SIS,None,70,6)
def PIS(t):
    k=curva(t,[(0,0),(1,1)]); h=(-.245*k,mix(1.055,.44,k)); a=curva(t,[(0,18),(.35,52),(1,80)]); return dict(hip=h,side=.05*k+.03,lean=34*k,chest=30*k,look=8*k,foot2=dict(at=(.05,0,F),out=6,pole=(.06,1,0)),foot=dict(at=(.09,h[0]+.968*S(a),h[1]-.968*C(a)),free=12,out=2,pole=(0,C(a),S(a))),hand=dict(sag(curva(t,[(0,30),(1,88)]),168,4,**SOLTA),neutro=1,flip=1))
ex('agachamento-pistola',PIS,None,58,8)
WALL=lambda g,m,t:(g.box(P(0,-.20,.95),(1.10,.06,1.90),None,'frame',.01),)
ex('cadeirinha-na-parede',lambda t:dict(hip=(-.02,.56-.004*t),lean=0,chest=-1,look=0,foot=dict(at=(.17,.47,F),out=8),hand=dict(sag(4,170,8,**SOLTA),neutro=1,flip=1)),WALL,58,8)
# ---- afundos: o passo começa com os pés juntos
def PASSADA(mao,mao1=None):
    A_=dict(hip=(0,HIP),lean=1,chest=1,look=0,foot=dict(at=(.11,0,F),out=6),foot2=dict(at=(.11,0,F),out=6),hand=mao); B_=dict(hip=(.30,.985),lean=3,chest=2,look=0,foot=dict(at=(.11,.44,F+.12),out=6,pitch=-10,toe=0),foot2=ponta(.11,0,26),hand=mao); C1=dict(hip=(.36,.60),lean=5,chest=4,look=2,foot=dict(at=(.11,.72,F),out=6),foot2=dict(ponta(.11,-.20+.02,68,4),pole=(0,.7,-1)),hand=mao1 or mao)
    B_=dict(B_,hip=(.22,.98)); C1['foot2']['at']=(.11,-.17,pisa(68)); return liso(keys((0,A_),(.42,B_),(.62,dict(mix(B_,C1,.45),foot=dict(at=(.11,.71,F+.012),out=6,pitch=0,toe=0))),(1,C1)),.6)
MAOL=dict(sag(3,166,9,**SOLTA),neutro=1,flip=1); CINT=lambda p:dict(p,hand=WAIST)
ex('passada',PASSADA(MAOL),None,62,8)
ex('passada-com-halteres',PASSADA(sob(.31)),DB((0,1,0)),62,8)
def REVERSO(mao,cruza=0):
    A_=dict(hip=(0,HIP),lean=1,chest=1,look=0,foot=dict(at=(.11,0,F),out=6),foot2=dict(at=(.11,0,F),out=6),hand=mao); s2=.11-.40*cruza; C1=dict(hip=(-.35,.60),lean=9,chest=7,look=3,foot=dict(at=(.11,0,F),out=6),foot2=dict(ponta(s2,-.92+.10*cruza,68,4-22*cruza),pole=(0,.7,-1)),hand=mao); m1=dict(hip=(-.10,.97),lean=5,chest=4,look=1,foot=A_['foot'],foot2=dict(ponta(mix(.11,s2,.35),-.42,40),pole=(0,1,-.2)),hand=mao); m1['foot2']['at']=(m1['foot2']['at'][0],-.42,pisa(40)+.07)
    return liso(keys((0,A_),(.38,m1),(.66,dict(mix(m1,C1,.5),foot2=dict(C1['foot2'],at=(s2,-.90+.10*cruza,pisa(68)+.004)))),(1,C1)),.6)
ex('afundo-reverso',REVERSO(MAOL),None,62,8)
ex('afundo-reverso-com-halteres',REVERSO(sob(.31)),DB((0,1,0)),62,8)
ex('afundo-reverso-com-barra',REVERSO(BK),BACKBAR,58,8)
ex('afundo-cruzado',REVERSO(sob(.31),1),DB((0,1,0)),30,8)
def LATE(t):
    k=curva(t,[(0,0),(1,1)]); return dict(hip=(-.24*k,mix(.945,.56,k)),side=.30*k,lean=4+34*k,chest=4+26*k,look=2+4*k,foot=dict(at=(.47,0,F),out=22,pole=(.45,1,0)),foot2=dict(at=(.47,0,F),out=10,pole=(.2,1,0)),hand=dict(sag(curva(t,[(0,18),(1,82)]),160,4,**SOLTA),neutro=1,flip=1))
ex('afundo-lateral',LATE,None,20,8)
def ASAL(t):
    B1=lambda f:dict(hip=(0,.62),lean=6,chest=5,look=0,foot=dict(at=(.11,.40,F),out=6) if f else dict(ponta(.11,-.50,68,4),pole=(0,.7,-1)),foot2=dict(ponta(.11,-.50,68,4),pole=(0,.7,-1)) if f else dict(at=(.11,.40,F),out=6),hand=dict(sag(-28 if f else 48,96,8,para=(0,1,0),**SOLTA),neutro=1,flip=1),hand2=dict(sag(48 if f else -28,96,8,para=(0,1,0),**SOLTA),neutro=1,flip=1))
    ar=dict(hip=(0,1.22),lean=2,chest=0,look=0,foot=dict(at=(.11,.04,.30),pitch=40,toe=-10,out=6),foot2=dict(at=(.11,-.04,.30),pitch=40,toe=-10,out=6),hand=MAOL,hand2=MAOL); so=lambda f:(lambda b:dict(mix(b,ar,.45),foot=dict(ponta(.11,.30 if f else -.34,30),pole=(0,1,-.1)),foot2=dict(ponta(.11,-.34 if f else .30,30),pole=(0,1,-.1)),hip=(0,.96)))(B1(f))
    return keys((0,B1(1)),(.28,so(1)),(.5,ar),(.72,so(0)),(1,B1(0)))(t)
ex('afundo-com-salto',liso(ASAL,.7),None,62,8)
CXS=CXB(.44,.42,.44,.62)
def SOBE1(mao):
    A_=dict(hip=(.06,.93),lean=24,chest=20,look=4,foot=dict(at=(.12,.40,.42+F),out=6),foot2=dict(ponta(.12,-.12,12),pole=(0,1,0)),hand=mao); B_=dict(hip=(.30,1.24),lean=14,chest=12,look=2,foot=A_['foot'],foot2=dict(at=(.12,.02,.44),pitch=46,toe=-20,out=6,pole=(0,1,.1)),hand=mao); C1=dict(hip=(.38,HIP+.415),lean=1,chest=1,look=0,foot=A_['foot'],foot2=dict(at=(.12,.38,.42+F),pitch=0,toe=0,out=6,pole=(0,1,0)),hand=mao); return liso(keys((0,A_),(.55,B_),(.86,dict(C1,hip=(.375,HIP+.40),foot2=dict(C1['foot2'],at=(.12,.35,.42+F+.03)))),(1,C1)),.6)
ex('subida-no-banco',SOBE1(MAOL),CXS,82,8)
ex('subida-no-banco-com-halteres',SOBE1(sob(.31)),both(CXS,DB((0,1,0))),82,8)
# ---- máquinas de perna
LPU=lambda t:dict(legp(t),foot=dict(legp(t)['foot'],at=(.13,)+legp(t)['foot']['at'][1:]),foot2=dict(at=(.24,.42,.36),pitch=-20,out=12,pole=(.35,.2,1)))
ex('leg-press-unilateral',vivo(LPU,look=(-2,4,8),chest=(0,2)),lambda g,m,t:LPUG(g,m,t),103,10)
def LPUG(g,m,t): a=m.ank['r']; m.ank['r']=m.ank['l']*np.array([-1,1,1]); legpg(g,m,t); m.ank['r']=a; g.box(P(-.24,.50,.27),(.16,.30,.03),Matrix.Rotation(math.radians(20),3,'X'),'aco',.01); g.cyl(P(-.24,.48,.26),P(-.24,.44,.05),.02,'frame')
LPH=(-.10,.50)
def lph(t): f=.96-.36*t; return dict(hip=LPH,lean=-30,chest=-28,look=-14,foot=dict(at=(.16,LPH[0]+f,.66),pitch=-84,out=6,pole=(.18,.0,1)),hand=dict(at=(.27,LPH[0]+.02,.44),axis=(0,1,0),pole=(1,-1,.2),flip=1))
def lphg(g,m,t):
    BACKREST(LPH,-30,.80)(g,m,t); f=-float(m.ank['l'][1])+.120; g.box(P(0,f,.70),(.62,.04,.50),None,'aco',.01); [g.box(P(0,f-.021,.70+k*.09),(.52,.010,.012),None,'rubber',.003) for k in(-2,-1,0,1,2)]; g.viga(P(0,f+.02,.70),P(0,f+.16,.40),.06,.08); g.box(P(0,f+.16,.36),(.34,.24,.08),None,'frame',.015)
    for x in(-1,1): g.cyl(P(x*.12,.55,.30),P(x*.12,1.48,.30),.022,'metal'); g.cyl(P(x*.27,-.12,.44),P(x*.27,.0,.44),.018,'rubber'); g.tube([P(x*.16,.02,.38),P(x*.27,.02,.40),P(x*.27,.0,.44)],.014,'frame')
    g.viga(P(0,-.40,.05),P(0,1.60,.05),.07,.08,'frame'); [g.viga(P(-.20,f_,.30),P(.20,f_,.30),.06,.07) for f_ in(.55,1.48)]; [g.viga(P(0,f_,.28),P(0,f_,.05),.06,.08) for f_ in(.55,1.48)]; g.viga(P(-.30,1.46,.035),P(.30,1.46,.035),.055,.07,'frame'); g.tower(1.72,0,1.55)
ex('leg-press-horizontal',vivo(lph,look=(-1,3),chest=(0,2)),lphg,68,8)
ex('cadeira-extensora-unilateral',vivo(lambda t:dict(exl(t),foot2=exl(0)['foot']),lean=(1,-1),chest=(4,-2),look=(8,-3),shrug=(-2,3)),exg(True),50,8)
FEH=(-.02,1.145)
def FEP(t): a=curva(t,[(0,5),(1,106)]); k=(FEH[0]-.486*S(2),FEH[1]-.486*C(2)); return dict(hip=FEH,lean=16,chest=14,look=8,foot=dict(at=(.10,k[0]-.495*S(a),k[1]-.495*C(a)),free=4-8*t,out=2,pole=(0,1,.05)),foot2=dict(at=(.12,.02,F+.09),out=6),hand=dict(at=(.24,.36,1.29),axis=(0,.3,1),pole=(1,-.6,-.6),flip=1))
def fepg(g,m,t):
    k=Vector(m.knee['l']); a=Vector(m.ank['l']); d=(a-k).normalized(); n=Vector((1,0,0)).cross(d); n=n if (k+n-a).length>0 else n; b=a-d*.055; back=d.cross(Vector((1,0,0))); back=back if back.y>0 or abs(back.z)>.5 and back.z<0 else -back; c=b+back*.095; X=.30
    g.rolo(.0,.22,-c.y,c.z,.052); q=k+d*.30; g.came(Vector((X,k.y,k.z)),.10); g.viga(Vector((X+.045,k.y,k.z)),Vector((X+.045,q.y,q.z)),.035,.055); g.viga(Vector((X+.045,q.y,q.z)),Vector((X+.045,c.y,c.z)),.025,.04,'metal'); g.cyl(Vector((.20,c.y,c.z)),Vector((X+.05,c.y,c.z)),.015,'metal')
    g.box(P(-.12,.0,.045),(.20,.40,.09),None,'frame',.012); g.box(P(0,.135,.79),(.46,.075,.20),None,'pad',.03); g.box(P(0,.30,1.11),(.34,.075,.22),Matrix.Rotation(math.radians(16),3,'X'),'pad',.03); g.viga(P(0,.52,.05),P(0,.44,1.19),.07,.10); g.viga(P(0,.48,.79),P(0,.17,.79),.05,.07,'frame'); g.viga(P(0,.45,1.11),P(0,.33,1.11),.05,.07,'frame'); g.viga(P(X,.46,.66),P(X,-float(k.y)+.02,k.z),.045,.07); g.viga(P(0,.47,.66),P(X,.46,.66),.05,.07)
    HANDLES((0,.3,1),.07)(g,m,t); [g.tube([P(0,.45,1.19),P(x*.24,.44,1.19),Vector(m.grip[q_])+Vector((0,-.0,-.07))],.016,'frame') for x,q_ in((1,'l'),(-1,'r'))]; g.viga(P(0,-.35,.035),P(0,1.0,.035),.07,.07,'frame'); g.viga(P(-.30,-.30,.035),P(.30,-.30,.035),.055,.07,'frame'); g.tower(1.0,0,1.60); g.viga(P(0,.50,.90),P(0,.96,.90),.05,.06,'frame')
ex('flexora-em-pe',vivo(FEP,look=(2,-1)),fepg,118,8)
def NORD(t,a0=2,a1=57):
    a=curva(t,[(0,a0),(1,a1)]); K=(-.02,.098); h=(K[0]+.489*S(a),K[1]+.489*C(a)); return dict(hip=h,lean=a+2,chest=a+1,look=a*.72,foot=dict(at=(.10,K[0]-.47,.105),free=70,out=2,pole=(0,.8,-1)),hand=dict(at=(.17,.24,-.06),rel=1,axis=(1,0,0),pole=(1,-.4,-.8),flip=-1,dir=(-.1,.5,1),curl=OPEN,thumb=(0,0,0),off=.02))
def nordg(g,m,t): g.box(P(0,-.03,.018),(.44,.60,.034),None,'pad',.008); g.rolo(-.24,.24,-.415,.185,.05); [g.viga(P(x*.27,-.415,.185),P(x*.27,-.415,.05),.05,.07) for x in(-1,1)]; g.viga(P(-.27,-.415,.035),P(.27,-.415,.035),.055,.08,'frame'); [g.viga(P(x*.27,-.75,.035),P(x*.27,-.10,.035),.055,.07,'frame') for x in(-1,1)]; g.cyl(P(-.27,-.415,.185),P(.27,-.415,.185),.014,'metal')
ex('flexao-nordica',vivo(NORD,chest=(0,-1)),nordg,66,8)
GH=.80
def ghrg(g,m,t):
    g.rolo(-.25,.25,.125,GH-.115,.105); g.rolo(-.22,.22,-.405,GH+.185,.05); g.rolo(-.22,.22,-.405,GH-.035,.045); g.box(P(0,-.725,GH+.10),(.46,.03,.32),None,'aco',.01)
    for x in(-1,1): g.viga(P(x*.24,-.73,GH-.04),P(x*.24,-.66,GH-.22),.05,.07,'frame'); g.viga(P(x*.28,.125,GH-.115),P(x*.28,.16,.05),.06,.08); g.viga(P(x*.28,.12,GH-.20),P(x*.28,-.70,GH-.20),.06,.08); g.viga(P(x*.28,-.62,GH-.20),P(x*.28,-.70,.05),.06,.08); g.viga(P(x*.28,-.95,.035),P(x*.28,.45,.035),.055,.07,'frame'); g.viga(P(x*.28,-.405,GH-.18),P(x*.28,-.405,GH+.185),.04,.05,'metal')
    g.viga(P(-.28,.12,.18),P(.28,.12,.18),.05,.06,'frame'); g.viga(P(-.28,-.69,.18),P(.28,-.69,.18),.05,.06,'frame')
ex('elevacao-de-tronco-no-banco-romano',vivo(ergue(lambda t:NORD(1-t,3,88),GH-.098),chest=(1,-2)),ghrg,66,8)
# ---- glúteos
def PON(t,a1=33,u0=.115): a=a1*t; s=(-.485,.125); h=(s[0]+.4885*C(a)+.0,s[1]+.4885*S(a)-.01*(1-t)); return dict(hip=h,lean=-90-a,chest=-88-a*.86,look=-80+2*t,foot=dict(at=(.14,.40,F),out=8,pole=(.05,.1,1)),hand=MAOCHAO)
ex('ponte-de-gluteos',vivo(PON),None,66,10)
ex('ponte-de-gluteos-unilateral',vivo(lambda t:(lambda p:dict(p,foot2=dict(at=(.10,p['hip'][0]+.965*C(34+4*t),p['hip'][1]+.965*S(34+4*t)),free=14,out=2,pole=(0,-.6,1))))(PON(t))),None,66,12)
ex('ponte-de-gluteos-com-barra',vivo(lambda t:(lambda p:dict(p,hand=bar(.31,p['hip'][0]+.02,p['hip'][1]+.150,(1,-1,.3))))(PON(t))),lambda g,m,t:(g.barbell(P(0,*m.gripfu)),g.cyl(P(-.17,*m.gripfu),P(.17,*m.gripfu),.045,'pad',bev=.015)),62,10)
ex('ponte-sapo',vivo(lambda t:dict(PON(t,26),foot=dict(at=(.035,.36,.085),out=68,pitch=0,pole=(1,.12,.32)))),None,40,14)
ex('elevacao-pelvica-no-smith',vivo(lambda t:(lambda p:dict(p,hand=dict(p['hand'],at=(.34,HTF,p['hip'][1]+.145))))(hip(t)),look=(4,0,-2)),lambda g,m,t:(hipb(g,m,t),SMITH(HTF,h=1.44)(g,m,t),g.cyl(P(-.17,*m.gripfu),P(.17,*m.gripfu),.045,'pad',bev=.015)),66,8)
HTF=(hip(0)['hip'][0]+hip(1)['hip'][0])/2+.02
UNP=lambda t:(lambda p:dict(p,hand=dict(at=(.33,-.40,.44),axis=(1,0,0),pole=(1,-.6,.4),flip=-1,dir=(.4,1,0),curl=FLAT,thumb=(-10,0,0),off=.034),foot=dict(at=(.12,.45,F),out=6),foot2=dict(at=(.10,p['hip'][0]+.36,p['hip'][1]-.02+.10*t),free=20,out=2,pole=(.05,-.2,1))))(hip(t))
ex('elevacao-pelvica-unilateral',vivo(UNP,look=(4,0,-2)),hipb,66,8)
HPH=lambda t:(lambda p:dict(p,hand=neu(.135,p['hip'][0]+.02,p['hip'][1]+.165,(1,-.8,.3),(1,0,0))))(hip(t))
ex('elevacao-pelvica-com-halter',vivo(lambda t:(lambda p:dict(p,hand=bar(.045,p['hip'][0]+.015,p['hip'][1]+.212,(1,-.6,.3))))(hip(t)),look=(4,0,-2)),both(hipb,lambda g,m,t:g.dumbbell((Vector(m.grip['l'])+Vector(m.grip['r']))/2,(1,0,0),L=.26,r=.075)),66,8)
def CANELA(g,m,q='l'):
    a,k=Vector(m.ank[q]),Vector(m.knee[q]); d=(k-a).normalized(); g.cyl(a+d*.045,a+d*.105,.056,'pad',bev=.012); return a+d*.075
def PEPOLIA(pp,tw):
    """Torre com o cabo preso na caneleira. tw: lugar da torre (s,f), de lado ou de frente."""
    def r(g,m,t):
        c=CANELA(g,m); p=P(*pp); d=(p-c).normalized(); g.ball(c+d*.066,.012,'metal'); g.cable(c+d*.06,p); g.pulley(p,(0,1,0) if abs(tw[0])>.5 else (1,0,0)); g.tower(tw[1],tw[0],1.95); q=P(tw[0],tw[1],pp[2]); e=(p-q); g.box(q+e*.45,(max(.08,abs(e.x)),max(.08,abs(e.y)),.10),None,'frame',.012)
    return r
def GLP(t): a=curva(t,[(0,-16),(1,34)]); h=(-.10,1.045); return dict(hip=h,lean=24+6*t,chest=22+3*t,look=10,foot=arc(h,a,.90,.09,-4),foot2=dict(at=(.10,.02,F),out=6),hand=dict(at=(.15,.60,1.24),axis=(0,0,1),pole=(1,-.4,-.7),flip=1))
ex('gluteo-na-polia',vivo(GLP,look=(0,2)),PEPOLIA((.06,.66,.14),(0,.80)),66,8)
def GLM(t):
    h=(-.12,1.02); k=curva(t,[(0,0),(1,1)]); return dict(hip=h,lean=40,chest=38,look=20,foot2=dict(at=(.12,-.04,F),out=6),foot=dict(at=(.10,mix(.02,-.70,k),mix(.42,.40,k)),pitch=mix(18,62,k),toe=0,out=3,pole=(0,1,-.05)),hand=dict(at=(.20,.46,1.12),axis=(0,.6,1),pole=(1,-.5,-.5),flip=1))
def glmg(g,m,t):
    R=Matrix(m.R['foot_l'].tolist()); a=Vector(m.ank['l']); c=a+R@Vector((0,-.055,-.105)); g.box(c,(.16,.26,.03),R.copy(),'aco',.01); p=P(.10,.30,.98); e=c+R@Vector((.10,0,0)); g.tube([p+Vector((.12,0,0)),(p+Vector((.12,0,0))+e)/2+Vector((.03,.0,-.02)),e],.024,'frame'); g.cyl(e,c,.016,'metal'); g.came(p+Vector((.12,0,0)),.09)
    q=no((-.12,1.02),40,.40,.165); g.box(P(0,*q),(.30,.075,.40),Matrix.Rotation(math.radians(40),3,'X'),'pad',.03); g.viga(P(0,.42,.05),P(0,.40,1.06),.07,.10); g.viga(P(0,.41,.98),P(.20,.31,.98),.05,.07,'frame'); g.viga(P(0,q[0]+.03,q[1]-.05),P(0,.40,.86),.05,.07,'frame'); HANDLES((0,.6,1),.06)(g,m,t); [g.tube([P(0,.40,1.05),P(x*.20,.44,1.02),Vector(m.grip[q_])-Vector((0,-.03,.05))],.016,'frame') for x,q_ in((1,'l'),(-1,'r'))]
    g.viga(P(0,-.45,.035),P(0,1.0,.035),.07,.07,'frame'); g.viga(P(-.32,-.40,.035),P(.32,-.40,.035),.055,.07,'frame'); g.box(P(-.13,-.02,.012),(.26,.40,.022),None,'aco',.006); g.tower(1.0,0,1.6); g.viga(P(0,.42,.80),P(0,.96,.80),.05,.06,'frame')
ex('gluteo-na-maquina',vivo(GLM),glmg,66,8)
def GQA(t): a=curva(t,[(0,4),(1,98)]); p=QUAT(); h=p['hip']; k=(h[0]-.489*S(a),h[1]-.489*C(a)); return dict(p,foot2=dict(p['foot']),foot=dict(at=(.10,k[0]-.497*C(a+4),k[1]+.497*S(a+4)-.0),free=26,out=2,pole=(0,.35*C(a)-S(a)*.0,-1)))
ex('gluteo-quatro-apoios',GQA,None,62,12)
def PTH(t): k=curva(t,[(0,1),(1,0)]); return dict(hip=(.03-.27*k,1.055-.07*k),lean=-3+68*k,chest=-4+66*k,look=38*k,foot=dict(at=(.21,0,F),out=14),hand=dict(pend(.055,mix(.22,-.11,k),axis=(0,.3,1),flip=1,pole=(.6,-1,0)),cot=172))
def pthg(g,m,t):
    g.tower(-1.18,0,1.95); pp=P(0,-1.06,.20); g.pulley(pp); g.box(P(0,-1.18,.20),(.44,.12,.13),None,'frame',.015); l,q=Vector(m.grip['l']),Vector(m.grip['r']); k=(l+q)/2+Vector((0,.13,-.06)); g.ball(k,.020,'metal'); g.cable(k,pp)
    for x in(l,q): e=(x-k).normalized(); g.tube([k,k+(x-k)*.5,x,x+e*.06],.0135,'band'); g.ball(x+e*.07,.021,'rubber')
ex('pull-through',vivo(PTH,chest=(0,3,-1)),pthg,58,8)
def ABP(b0,b1,f): 
    def r(t): b=curva(t,[(0,b0),(1,b1)]); h=(0,1.055); return dict(hip=h,lean=2,chest=2,look=0,tomba=-.10*b,foot=dict(arc(h,0,.925,.105,0,b),at=(.105+.925*S(b),f,h[1]-.925*C(b)),out=4,pole=(0,1,0)),foot2=dict(at=(.09,-.02,F),out=6),hand=WAIST)
    return r
ex('abducao-na-polia',ABP(-4,33,.09),PEPOLIA((-.98,.10,.16),(-1.16,.10)),166,8)
ex('aducao-na-polia',ABP(27,-13,.13),PEPOLIA((1.06,.12,.16),(1.24,.12)),-12,8)
LADO=dict(hip=(0,HIP),lean=0,chest=0,look=0,tomba=-7,roll=(90,.225,0),hand=dict(ua=(.10,.12,1),fa=(-.55,.05,.80),axis=(0,1,0),flip=1,**SOLTA),hand2=dict(WAIST,at=(.205,.06,1.10)))
def ABD(t): b=curva(t,[(0,1),(1,40)]); return dict(LADO,tomba=-7-.06*b,foot=dict(at=(.10,.0,F+.005),out=2),foot2=dict(at=(.10+.965*S(b),.0,HIP-.965*C(b)),free=4,out=2,pole=(0,1,0)))
ex('abducao-deitado',ABD,None,168,14)
def OST(t): b=curva(t,[(0,0),(1,1)]); fo=dict(at=(.095,.02,HIP-.70),free=20,out=2,pole=(0,1,0)); return dict(LADO,foot=fo,foot2=dict(fo,at=(.075,.02,HIP-.70),pole=(1.5*b,1,0)))
ex('ostra',OST,None,168,20)
def CLA(t):
    """Um passo para o lado: o pé sai, o corpo vai junto e o elástico estica."""
    k=curva(t,[(0,0),(1,1)]); return dict(hip=(-.17,.86-.012*S(180*t)),side=mix(-.10,.03,k),lean=26,chest=22,look=6,foot=dict(at=(mix(.055,.35,k),0,F+.045*S(180*t)),out=8,pole=(.16,1,0)),foot2=dict(at=(.255,0,F),out=8,pole=(.16,1,0)),hand=dict(at=(.075,.28,1.13),rel=0,axis=(0,.3,1),pole=(1,-.4,-.6),flip=1,curl=(40,50,40)))
def CLAG(g,m,t):
    p=[]
    for x,q in((1,'l'),(-1,'r')): a,k=Vector(m.ank[q]),Vector(m.knee[q]); d=(k-a).normalized(); c=a+d*.07; p+=[c+Vector((x*.052,0,0)),c]
    l,_,q,_=p; z=Vector((0,.052,0)); g.tube([l-z*.6,l+z*.6,(l+q)/2+z,q+z*.6,q-z*.6,(l+q)/2-z],.012,'band',True)
ex('caminhada-lateral-com-elastico',CLA,CLAG,162,8)
# ---- panturrilha
ex('panturrilha-com-barra',vivo(lambda t:calf(t,3,hand=BK),look=(5,-4)),both(STEP,BACKBAR),142,6)
ex('panturrilha-livre',vivo(lambda t:calf(t,hand=dict(WAIST,at=(.205,.06+.0,1.17+.10*t))),chest=(2,-2),look=(5,-4)),STEP,142,8)
ex('panturrilha-unilateral',vivo(lambda t:(lambda p:dict(p,side=.05,foot2=dict(at=(.12,p['hip'][0]-.30,p['hip'][1]-.72),free=40,out=2,pole=(0,1,0)),hand=pend(.30,.03,axis=(0,1,0),flip=1),hand2=dict(WAIST,at=(.205,.05,p['hip'][1]+.04))))(calf(t)),chest=(2,-2),look=(5,-4)),both(STEP,lambda g,m,t:g.dumbbell(m.grip['l'],(0,1,0))),142,8)
def PLP(t):
    q=-14+46*t; p0=legp(.06); b=(p0['foot']['at'][1]+.145*C(-137),p0['foot']['at'][2]-.145*S(-137)); p=-137+q; an=(b[0]-.145*C(p),b[1]+.145*S(p)); return dict(p0,foot=dict(p0['foot'],at=(.15,an[0],an[1]),pitch=p,toe=-max(0,q)))
LPF=legp(.06)['foot']['at']
def PLPG(g,m,t): a={q:m.ank[q] for q in 'lr'}; m.ank['l'],m.ank['r']=np.array([.15,-LPF[1],LPF[2]]),np.array([-.15,-LPF[1],LPF[2]]); legpg(g,m,t); m.ank.update(a)
ex('panturrilha-no-leg-press',vivo(PLP,look=(-1,3)),PLPG,103,10)
# ---- levantamentos olímpicos
def puxah(s,tc,depois):
    """Como puxa, mas a barra sai da altura do joelho."""
    a=keys((0,dict(DM,hip=(-.25,.95),lean=48,chest=43,look=22,foot=PE_,hand=LG(s,.125))),(1,dict(EXTN,hand=LG(s,.17)))); b=keys((0,estica(s)),*[((t-tc)/(1-tc),p) for t,p in depois]); return lambda t:a(t/tc) if t<=tc else b((t-tc)/(1-tc))
def recebe(h,f,le,ch,s=.30):
    """A barra sobe, passa por baixo dela e pousa nos ombros com o quadril na altura h."""
    q=lambda x:mix(1.0,h,x); g=lambda x:mix(-.05,f,x); return lambda t0:[(t0+(1-t0)*k,p) for k,p in((.27,dict(hip=(-.05,1.0),lean=6,chest=2,look=0,foot=dict(AG,at=(.18,-.01,F+.02)),hand=ALTA(s))),(.48,dict(hip=(g(.35),q(.35)),lean=mix(6,le,.4),chest=mix(2,ch,.4),look=0,foot=AG,hand=VOLTA_(s))),(.67,dict(hip=(g(.65),q(.65)),lean=mix(6,le,.7),chest=mix(2,ch,.7),look=0,foot=AG,hand=BAIXO(s))),(.77,dict(hip=(g(.82),q(.82)),lean=mix(6,le,.85),chest=mix(2,ch,.85),look=0,foot=AG,hand=CHEGA(s))),(.88,OMBRO(dict(hip=(g(.93),q(.93)),lean=le,chest=ch,look=1,foot=AG),s)),(1,OMBRO(dict(hip=(f,h),lean=le,chest=ch,look=2,foot=AG),s)))]
PWR=recebe(.88,-.13,14,5); FULL=recebe(.57,-.25,26,16)
ex('power-clean',liso(puxa(.30,.40,PWR(.40))),BB(),34,6)
ex('hang-clean',liso(puxah(.30,.30,FULL(.30))),BB(),34,6)
def SNA(t0,h,f,le,ch): k=lambda x:t0+(1-t0)*x; return [(k(.28),dict(hip=(-.05,1.0),lean=6,chest=3,look=0,foot=dict(AG,at=(.18,-.01,F+.02)),hand=via((1,-.10,-.10),(.02,.45,-.9),(0,.5,-.85))(.50))),(k(.48),dict(hip=(mix(-.05,f,.35),mix(1.0,h,.32)),lean=mix(6,le,.3),chest=mix(3,ch,.35),look=1,foot=AG,hand=via((1,.02,-.12),(.05,.75,.62),(0,.5,.85))(.50))),(k(.71),dict(hip=(mix(-.05,f,.7),mix(1.0,h,.7)),lean=mix(6,le,.7),chest=mix(3,ch,.7),look=4,foot=AG,hand=via((.95,.10,.32),(-.05,.05,1),(0,-.1,1))(.50))),(1,solto(dict(hip=(f,h),lean=le,chest=ch,look=5,foot=AG,hand=cima(.50,.05,pole=(.8,.2,-.6))),.50))]
ex('power-snatch',liso(puxa(.50,.42,SNA(.42,.88,-.13,15,8))),BB(),34,6)
ex('hang-snatch',liso(puxah(.50,.30,SNA(.30,.53,-.25,33,22))),BB(),34,6)
def SOBRE(lst,ti,p,s=.31): # do ombro para cima da cabeça, entre ti e 1
    k=lambda x:ti+(1-ti)*x; return lst+[(k(.0),OMBRO(dict(p),s)),(k(.30),dict(p,chest=-4,look=-3,hand=QUEIXO(s))),(k(.52),dict(p,chest=-5,look=-4,hand=SAI(s+.01))),(k(.76),dict(p,chest=-4,look=-3,hand=TESTA(s+.01))),(1,solto(dict(p,chest=0,hand=cima(s+.02,.035)),s+.02,(0,-.25,1)))]
CP=PWR(.32); CP=[(.32+(t-.32)*.53,p) for t,p in CP]
ex('clean-and-press',liso(puxa(.30,.32,SOBRE(CP,.70,dict({k:v for k,v in JR.items() if k!='foot2'},hip=(0,1.055),chest=-3),.30))),BB(),34,6)
ex('clean-pull',liso(lambda t:(lambda p:dict(p,shrug=14*max(0,(t-.6)/.4)))(keys((0,pega(dict(FLR,hand=LG(.30,.085)))),(.5,dict(DM,hip=(-.27,.90),lean=50,chest=45,foot=PE_,hand=LG(.30,.125))),(1,dict(EXTN,hand=LG(.30,.17))))(t)),.5),BB(),60,8)
ex('high-pull',liso(puxa(.30,.62,[(.84,dict(EXTN,hip=(.02,1.095),lean=-4,chest=-6,hand=via((.80,-.05,-.55),(-.55,.42,-.72),(0,.5,-.85))(.30))),(1,dict(EXTN,hip=(.0,1.09),lean=-2,chest=-4,hand=ALTA(.30)))])),BB(),34,6)
JSA=dict(EXTN,hip=(.02,1.235),foot=dict(at=(.15,-.04,.30),out=12,pitch=52,toe=-8,pole=(.24,1,0)))
ex('jump-shrug',liso(lambda t:(lambda p:dict(p,shrug=16*curva(t,[(0,0),(.45,0),(1,1)])))(keys((0,dict(DM,hip=(-.24,.95),lean=46,chest=42,look=22,foot=PE_,hand=LG(.30,.125))),(.55,dict(EXTN,hand=LG(.30,.17))),(1,dict(JSA,hand=LG(.30,.17))))(t)),.6),BB(),34,6)
JKD=lambda f1,f2=None:dict(JP,foot=f1,foot2=f2 or f1)
ex('push-jerk',liso(keys((0,OMBRO(dict(JP,look=-7),.31)),(.20,OMBRO(dict(JP,hip=(-.03,.95),lean=2,chest=-3,look=-8),.31)),(.34,dict(JP,hip=(0,1.05),chest=-4,look=-3,hand=QUEIXO(.31))),(.42,dict(JP,hip=(.005,1.075),chest=-5,look=-4,foot=JPT,foot2=JPT,hand=SAI(.32))),(.54,dict(JP,hip=(-.05,.985),lean=4,chest=-2,look=-3,hand=TESTA(.32))),(.68,solto(dict(JP,hip=(-.09,.93),lean=8,chest=3,look=0,hand=cima(.33,.035)),.33,(0,-.25,1))),(1,solto(dict(JP,hip=(0,HIP-.01),chest=0,hand=cima(.33,.035)),.33,(0,-.25,1))))),BB(),32,6)
SPL=[(.0,OMBRO(dict(JR,look=-7),.31)),(.20,OMBRO(dict(JR,hip=(-.03,.95),lean=2,chest=-3,look=-8),.31)),(.38,dict(JR,hip=(-.01,1.04),chest=-4,look=-3,hand=QUEIXO(.31))),(.50,dict(JR,hip=(0,1.045),chest=-5,look=-4,foot=dict(PE_,at=(.13,.10,F)),foot2=dict(PE_,at=(.14,-.14,.119),pitch=18,toe=-18),hand=SAI(.32))),(.72,dict(JR,hip=(0,.98),chest=-4,look=-3,foot=dict(PE_,at=(.12,.24,F)),foot2=dict(PE_,at=(.13,-.34,.144),pitch=32,toe=-32),hand=TESTA(.32))),(1,solto(dict(hip=(0,.90),lean=0,chest=0,look=0,foot=dict(at=(.12,.36,F),out=8,pitch=0,toe=0,pole=(.1,1,0)),foot2=dict(at=(.12,-.50,.162),out=6,pitch=46,toe=-46,pole=(.1,1,0)),hand=cima(.33,.035)),.33,(0,-.25,1)))]
ex('split-jerk',liso(keys(*SPL)),BB(),50,6)
# ---- com um braço só
SOLTO2=dict(sag(-6,160,14,**SOLTA),neutro=1,flip=1)
def KBQ(g,m,q='l',tras=.55):
    """O kettlebell pendurado enquanto a mão está embaixo; em cima, a bola descansa atrás do antebraço."""
    fa=(Vector(m.X['hand_'+q])-Vector(m.elbow[q])).normalized(); x=1 if q=='l' else -1; k=min(1,max(0,(fa.z+.35)/.9)); z=max(0,min(1,(m.grip[q][2]-1.5)/.5)); o=Vector((x*(.85-.45*z),tras,0)); o=(o-fa*o.dot(fa)).normalized(); d=(Vector((fa.x*.6,fa.y*.8,fa.z)).normalized()*(1-k)+(o*.80-fa*.60)*k).normalized(); a=Vector(m.eixo[q]); a=(a-d*a.dot(d)).normalized(); g.kettle(m.grip[q],down=tuple(d),axis=tuple(a))
def VIA1(ua,fa,ax,s=None,**k): return dict(ua=ua,fa=fa,axis=ax,flip=-1,**({'s':s} if s else {}),**k)
SN0=dict(hip=(-.31,.64),lean=52,chest=47,look=20,foot=dict(at=(.22,0,F),out=18,pole=(.24,1,0)))
def SNUM(u,PS=.07,PF=.21):
    b=pega(dict(SN0,hand=pend(.03,.08)),u,.35,.95); E=dict(EXTN,foot=dict(EXTN['foot'],at=(.20,-.03,.147))); st=dict(STAND,foot=dict(at=(.20,0,F),out=14)); V=lambda **k:dict(**k,hand2=SOLTO2)
    A1=OS.solve(dict(E,hand=pend(PS,PF))); w=OS.sh['l']; v=n1((0,.0,0.0001+1)); ua0=n1((float((OS.elbow['l']-w)[0]),-float((OS.elbow['l']-w)[1]),float((OS.elbow['l']-w)[2]))); fa0=n1(tuple(float(q)*y for q,y in zip(OS.X['hand_l']-OS.elbow['l'],(1,-1,1))))
    p1=dict(E,hand=VIA1(ua0,fa0,(1,0,0),dir=(0,0,-1)))
    a=keys((0,dict(b,hand2=SOLTO2)),(.55,dict(DM,hip=(-.22,.93),lean=42,chest=38,look=18,foot=SN0['foot'],hand=pend(.045,.16),hand2=SOLTO2)),(1,dict(E,hand=pend(PS,PF),hand2=SOLTO2)))
    c=keys((0,dict(p1,hand2=SOLTO2)),(.34,dict(E,hip=(-.01,1.04),lean=0,chest=0,hand=VIA1((.95,.10,.05),(-.50,.45,-.74),(1,0,0),dir=(0,.5,-.86)),hand2=SOLTO2)),(.58,dict(st,hip=(-.06,.99),lean=6,chest=4,hand=VIA1((.90,.30,.30),(-.35,.45,.82),(1,0,0),dir=(0,.45,.9)),hand2=SOLTO2)),(.80,dict(st,hip=(-.05,1.0),lean=5,chest=3,hand=VIA1((.60,.20,.78),(-.22,.10,1),(1,0,0),dir=(0,0,1)),hand2=SOLTO2)),(1,dict(st,hand=VIA1((.24,.04,.97),(-.08,0,1),(1,0,0),dir=(0,0,1)),hand2=SOLTO2)))
    return liso(lambda t:a(t/.42) if t<=.42 else c((t-.42)/.58))
ex('snatch-com-halter',SNUM(.075),lambda g,m,t:g.dumbbell(m.grip['l'],m.eixo['l']),30,6)
ex('snatch-com-kettlebell',SNUM(.262,.10,.30),lambda g,m,t:KBQ(g,m),30,6)
RKB=dict(ua=n1((.34,.50,-.80)),fa=n1((-.30,.10,.95)),axis=n1((.55,-.83,0)),flip=-1)
RK1=dict(ua=n1((.46,.66,-.62)),fa=n1((-.24,.26,.94)),axis=n1((.55,-.83,0)),flip=-1)
def KCL():
    b=dict(hip=(-.27,.93),lean=56,chest=52,look=28,foot=dict(at=(.22,0,F),out=16)); st=dict(STAND,foot=dict(at=(.22,0,F),out=16)); w=lambda x,y,z,**k:VIA1(n1(x),n1(y),n1(z),**k)
    return liso(keys((0,dict(b,hand=dict(sag(-30,168,0),s=.05),hand2=SOLTO2)),(.42,dict(st,hip=(.01,1.05),lean=0,chest=0,hand=w((.12,.10,-1),(-.10,.42,-.9),(1,-.1,0),dir=(0,.42,-.9)),hand2=SOLTO2)),(.66,dict(st,hand=w((.42,.02,-.90),(-.38,.80,.10),(1,-.2,0)),hand2=SOLTO2)),(.84,dict(st,hand=w((.44,.40,-.80),(-.32,.60,.70),(.8,-.6,0)),hand2=SOLTO2)),(1,dict(st,hand=RK1,hand2=SOLTO2))))
ex('clean-com-kettlebell',KCL(),lambda g,m,t:KBQ(g,m,tras=-.10),32,6)
def THR(rack,topo): return liso(keys((0,dict(FS,hand=rack)),(.50,dict(EMP,hand=rack)),(.70,dict(EMP,chest=-4,look=-3,hand=dict(rack,ua=n1((.80,.42,.05)),fa=n1((-.12,.04,1)),axis=n1((.95,-.25,0))))),(1,dict(EMP,chest=-1,hand=topo))),.8)
TOPH=dict(ua=n1((.24,.05,.97)),fa=n1((-.12,0,1)),axis=(1,0,0),flip=-1); RHB=dict(ua=n1((.42,.62,-.66)),fa=n1((-.12,-.14,1)),axis=n1((.80,-.6,0)),flip=-1)
ex('thruster-com-halteres',THR(RHB,TOPH),DBE,32,6)
ex('thruster-com-kettlebell',THR(RKB,TOPH),lambda g,m,t:[KBQ(g,m,q) for q in 'lr'],32,6)
SLA=dict(hip=(.0,1.085),lean=-4,chest=-8,look=-14,foot=ponta(.17,0,24,12,pole=(.2,1,0)),hand=dict(BL(.10,2.03),pole=(1,.3,.1))); SLB=dict(hip=(-.30,.72),lean=62,chest=66,look=52,foot=dict(at=(.19,0,F),pitch=0,toe=0,out=16,pole=(.24,1,0)),hand=dict(BL(.36,.30),pole=(1,-.5,.2))); SLM=dict(hip=(-.12,.98),lean=24,chest=26,look=16,foot=ponta(.18,0,6,14,pole=(.22,1,0)),hand=dict(BL(.52,1.30),pole=(1,-.2,-.3)))
ex('ball-slam',liso(keys((0,SLA),(.5,SLM),(1,SLB)),.5),lambda g,m,t:g.ball((Vector(m.grip['l'])+Vector(m.grip['r']))/2+Vector((0,-.03,-.01)),.125,'rubber'),50,8)
BRP=dict(hip=(-.20,.84),lean=30,chest=26,look=8,foot=dict(at=(.22,0,F),out=18,pole=(.24,1,0)))
def NAVAL(t): h=lambda x:dict(at=(.22,.40,.98+.20*math.sin(2*math.pi*x)),axis=(.1,-.35,1),pole=(1,-.6,-.4),flip=1); return dict(BRP,hip=(-.20,.84+.012*math.cos(4*math.pi*t)),hand=h(t),hand2=h(t+.5))
def NAVG(g,m,t):
    for x,q,d in((1,'l',0),(-1,'r',.5)):
        h=Vector(m.grip[q]); n=16; L=1.75; pts=[h+Vector((0,.09,.05)),h]
        for k in range(1,n+1): v=k/n; f=.40+L*v; amp=.17*(1-v)**.8*min(1,v*4+.0)+0; base=mix(.98,.035,min(1,v*1.25)**.75); pts.append(P(x*mix(.22,.05,v),f,max(.03,base+(h.z-.98)*max(0,1-v*5)+amp*math.sin(2*math.pi*(t+d-v*2.0)))))
        g.tube(pts,.019,'band')
    g.box(P(0,.40+1.75+.06,.09),(.16,.12,.18),None,'frame',.015)
ex('corda-naval',NAVAL,NAVG,52,10)
# ---- andar, pedalar e subir: ciclos
PSO=[(0,-14),(.08,0),(.34,4),(.46,24),(.60,52),(.72,44),(.86,4),(.95,-16)] # inclinação do pé em uma passada de caminhada
def ANDA(t,mao=None,balanca=1,hu=1.0,pas=.32,**k):
    def pe(x):
        x%=1; f=ciclo(x,[(0,pas),(.15,pas*.5),(.30,0),(.45,-pas*.5),(.60,-pas*.98),(.70,-pas*.72),(.80,pas*.05),(.90,pas*.78)]); p=ciclo(x,PSO); v=.055*math.sin(math.pi*max(0,min(1,(x-.60)/.40)))**1.0; return dict(at=(.095,f,pisa(p)+v),pitch=p,toe=-max(0,p)*min(1,max(0,(.74-x)/.12)),out=6,pole=(.06,1,.0))
    c=C(360*t); b=lambda q:dict(sag(2+24*q*balanca,162-10*q,8,**SOLTA),neutro=1,flip=1); return dict(dict(hip=(0,hu+.012*C(720*(t-.05))),lean=3,chest=3,look=0,twist=-4*c*balanca,face=0,foot=pe(t),foot2=pe(t+.5),hand=mao or b(-c),hand2=mao or b(c)),**k)
ex('caminhada-do-fazendeiro',lambda t:ANDA(t,sob(.30),.4,.995,.27),DB((0,1,0)),46,6)
ex('caminhada',lambda t:ANDA(t),None,58,6)
def TRENO(t):
    def pe(x):
        x%=1; f=ciclo(x,[(0,.02),(.18,-.20),(.36,-.44),(.54,-.66),(.66,-.62),(.80,-.22),(.92,.0)]); p=ciclo(x,[(0,14),(.18,22),(.36,40),(.54,62),(.66,58),(.80,30),(.92,14)]); return dict(at=(.11,f,pisa(p)+.07*math.sin(math.pi*max(0,min(1,(x-.56)/.44)))),pitch=p,toe=-p*min(1,max(0,(.72-x)/.12)) if x<.72 else 0,out=4,pole=(.05,1,.1))
    return dict(hip=(-.30,.80+.010*C(720*t)),lean=56,chest=54,look=30,foot=pe(t),foot2=pe(t+.5),hand=dict(at=(.24,.52,1.02),axis=(0,.15,1),pole=(1,-.5,-.6),flip=1))
def TRENG(g,m,t):
    for x in(-1,1): g.viga(P(x*.24,.55,.08),P(x*.24,.51,1.16),.05,.05,'metal'); g.viga(P(x*.24,.40,.04),P(x*.24,1.42,.04),.07,.07,'frame')
    [g.viga(P(-.24,f,.08),P(.24,f,.08),.07,.07) for f in(.56,.95,1.30)]; g.cyl(P(0,.95,.10),P(0,.95,.55),.025); [g.anilha(P(0,.95,.13+k*.048),(0,0,1),.21,.044) for k in range(4)]
ex('treno',TRENO,TRENG,58,8)
def ALTO_J(t):
    def pe(x): th=ciclo(x,[(0,4),(.12,2),(.26,14),(.50,96),(.72,30),(.88,6)]); k=ciclo(x,[(0,12),(.12,10),(.26,58),(.50,98),(.72,44),(.88,12)]); g_=th-k; h=(0,1.055+.018*C(720*(t-.25))); u=h[1]-.489*C(th)-.497*C(g_); p=max(0,min(46,(pisa(26)-u+.0)*0+26 if u<.17 else 34)); return dict(at=(.10,h[0]+.489*S(th)+.497*S(g_),max(u,pisa(24))),pitch=26,toe=-26*min(1,max(0,(.24-u)/.06)),out=4,pole=(.04,1,.25))
    def br(x): c=C(360*x); return dict(dict(sag(-6-38*c,92+10*c,8,para=(-.10,1,.2)),neutro=1,flip=1),fist=1)
    return dict(hip=(0,1.055+.018*C(720*(t-.25))),lean=2,chest=2,look=0,foot=pe(t),foot2=pe(t+.5),hand=br(t+.5),hand2=br(t))
ex('joelho-alto',ALTO_J,None,58,6)
def PULA(t): h=.075*max(0,math.sin(2*math.pi*t))**.9; k=max(0,-math.sin(2*math.pi*t)); return dict(hip=(0,1.075+h-.045*k),lean=3+3*k,chest=3+2*k,look=0,foot=dict(at=(.07,-.01,pisa(30)+h),pitch=30+14*min(1,h/.05),out=6,toe=-30),hand=sag(-2,108,10,para=(.38,1,0),axis=(0,1,0),flip=1))
CORDAP=lambda g,m,t:corda_(g,m,360*t+180)
ex('pular-corda',PULA,CORDAP,30,6)
PEDC=(.10,.37); PEDR=.165; BIH=(-.20,1.03)
def pedal(x,r=PEDR,c=PEDC): a=360*x; return (c[0]+r*S(a),c[1]+r*C(a))
def PEDALA(t,hip=BIH,le=34,mao=None,c=PEDC):
    def pe(x): q=pedal(x,c=c); p=ciclo(x,[(0,10),(.25,4),(.5,20),(.75,30)]); return dict(at=(.115,q[0]-.115*C(p)+.0,q[1]+.075+.10*S(p)),pitch=p,out=3,toe=0,pole=(.04,1,.2))
    return dict(hip=hip,lean=le,chest=le+2,look=le*.35,foot=pe(t),foot2=pe(t+.5),hand=mao or dict(at=(.20,.44,1.20),axis=(0,.75,.65),pole=(1,-.7,-.5),flip=1))
def SELIM(g,hip): g.box(P(0,hip[0]-.02,hip[1]-.135),(.19,.26,.06),None,'pad',.028); g.box(P(0,hip[0]+.12,hip[1]-.135),(.07,.14,.05),None,'pad',.022)
def PEDIV(g,t,c=PEDC):
    for x,d in((1,0),(-1,.5)): q=pedal(t+d,c=c); g.viga(P(x*.055,*c),P(x*.055,*q),.018,.035,'metal'); g.box(P(x*.115,q[0],q[1]),(.10,.10,.025),None,'rubber',.008)
    g.cyl(P(-.065,*c),P(.065,*c),.025)
def BIKEG(g,m,t):
    SELIM(g,BIH); g.viga(P(0,BIH[0],BIH[1]-.17),P(0,-.02,.42),.045,.06,'metal'); PEDIV(g,t); g.viga(P(0,PEDC[0],PEDC[1]),P(0,-.38,.06),.06,.09); g.viga(P(0,PEDC[0],PEDC[1]),P(0,.62,.42),.06,.09); g.viga(P(0,.62,.42),P(0,.46,1.12),.055,.08); g.viga(P(0,.62,.42),P(0,.74,.06),.06,.09); [g.viga(P(-.26,f,.035),P(.26,f,.035),.06,.07,'frame') for f in(-.40,.76)]
    g.cyl(P(-.022,.62,.33),P(.022,.62,.33),.235,'metal',bev=.006); g.cyl(P(-.03,.62,.33),P(.03,.62,.33),.06,'frame'); [g.tube([P(0,.46,1.12),P(x*.20,.40,1.13),Vector(m.grip[q])+Vector((0,-.06,.055))],.016,'frame') for x,q in((1,'l'),(-1,'r'))]; [g.cyl(Vector(m.grip[q])-Vector((0,.045,-.04))*1.0,Vector(m.grip[q])+Vector((0,.045,-.04)),.018,'rubber') for q in 'lr']; g.box(P(0,.50,1.21),(.16,.03,.11),Matrix.Rotation(math.radians(-28),3,'X'),'rubber',.01)
ex('bicicleta-ergometrica',PEDALA,BIKEG,62,6)
AIH=(-.24,1.02)
def ARB(t): h=lambda x:(lambda c:dict(at=(.235,.36+.15*c,1.16+.02*c),axis=(1,0,0),pole=(1,-.7,-.7),flip=-1))(S(360*x+20)); return PEDALA(t,AIH,14,h(t+.5))|dict(hand2=h(t))
def AIRG(g,m,t):
    SELIM(g,AIH); g.viga(P(0,AIH[0],AIH[1]-.17),P(0,-.10,.42),.045,.06,'metal'); PEDIV(g,t); g.viga(P(0,PEDC[0],PEDC[1]),P(0,-.42,.06),.06,.09); g.viga(P(0,PEDC[0],PEDC[1]),P(0,.70,.40),.06,.09); g.viga(P(0,.62,.40),P(0,.82,.06),.06,.09); [g.viga(P(-.27,f,.035),P(.27,f,.035),.06,.07,'frame') for f in(-.44,.84)]
    c=(.72,.62); g.cyl(P(-.05,*c),P(.05,*c),.06,'frame'); [g.tube([P(x*.07,c[0]+.34*C(a),c[1]+.34*S(a)) for a in range(0,360,20)],.011,'frame',True) for x in(-1,1)]; [g.box(P(0,c[0]+.17*C(a),c[1]+.17*S(a)),(.09,.03,.26),Matrix.Rotation(math.radians(-(90-a)),3,'X'),'metal',.004) for a in [k*45-360*t*1.0 for k in range(8)]]; g.viga(P(0,.70,.40),P(0,.72,.62),.05,.07)
    for x,q in((1,'l'),(-1,'r')): h=Vector(m.grip[q]); p=P(x*.17,.30,.50); g.tube([p,p.lerp(Vector((x*.17,h.y,h.z)),.75),Vector((x*.17,h.y,h.z)),h+Vector((x*.05,0,0))],.018,'frame'); g.cyl(h-Vector((.05,0,0)),h+Vector((.05,0,0)),.0195,'rubber'); g.ball(p,.032,'frame'); g.cyl(P(0,.30,.50),p,.018,'metal')
ex('air-bike',ARB,AIRG,60,6)
def ELI(t):
    def pe(x): a=360*x; f,u=-.02+.25*S(a),.34+.075*C(a); p=ciclo(x,[(0,8),(.25,4),(.5,12),(.75,26)]); return dict(at=(.13,f,u+pisa(p)),pitch=p,toe=-p,out=3,pole=(.04,1,.1))
    h=lambda x:dict(at=(.255,.40+.14*S(360*x),1.42),axis=(0,.12,1),pole=(1,-.7,-.7),flip=1); return dict(hip=(-.02,1.300+.012*C(720*t)),lean=5,chest=5,look=0,foot=pe(t),foot2=pe(t+.5),hand=h(t+.5),hand2=h(t))
def ELIG(g,m,t):
    for x,q,d in((1,'l',0),(-1,'r',.5)):
        a=360*(t+d); f,u=-.02+.25*S(a),.34+.075*C(a); g.box(P(x*.13,f+.05,u-.018),(.15,.36,.035),None,'rubber',.012); b=(-.95+.20*S(a),.36+.20*C(a)); h=Vector(m.grip[q]); p=P(x*.255,.52,1.0); k=P(x*.255,.52+(.52-(-h.y))*.75,.36); g.viga(P(x*.13,f+.20,u-.045),P(x*.13,b[0]+.05,b[1]),.045,.06,'frame'); g.viga(P(x*.13,f+.20,u-.045),k,.035,.05,'frame'); g.tube([k,p,h-Vector((0,0,.10)),h+Vector((0,0,.10))],.018,'frame'); g.cyl(h-Vector((0,.0,.09)),h+Vector((0,.0,.09)),.0205,'rubber'); g.ball(p,.036,'frame'); g.viga(P(x*.10,-.95,.36),P(x*.10,*b),.022,.04,'metal'); g.cyl(P(0,.52,1.0),p,.02,'metal')
    g.cyl(P(-.06,-.95,.36),P(.06,-.95,.36),.24,'metal',bev=.01); g.viga(P(0,-.95,.36),P(0,-.95,.05),.10,.12); g.viga(P(0,-1.15,.045),P(0,.85,.045),.08,.08,'frame'); [g.viga(P(-.28,f,.035),P(.28,f,.035),.06,.07,'frame') for f in(-1.12,.82)]; g.viga(P(0,.62,.05),P(0,.50,1.35),.07,.09); g.box(P(0,.48,1.42),(.22,.04,.16),Matrix.Rotation(math.radians(-20),3,'X'),'rubber',.012)
ex('eliptico',ELI,ELIG,60,6)
DG=(.25,.20) # um degrau: para a frente e para cima
def ESC_(t):
    def pe(x):
        x%=1; k=min(1,x/.62); a=(.26,.40+.40); b=(a[0]-DG[0]*2*.62,a[1]-DG[1]*2*.62)
        if x<=.62: f,u=mix(a[0],b[0],k),mix(a[1],b[1],k); p=curva(k,[(0,0),(.55,2),(1,38)]); r=0
        else: r=(x-.62)/.38; e=r*r*(3-2*r); f=mix(b[0],a[0],e)-.03*S(180*r); u=mix(b[1],a[1],1-(1-r)**1.7)+.05*S(180*r); p=curva(r,[(0,38),(.5,30),(1,0)])
        return dict(at=(.11,f,u+pisa(p)),pitch=p,toe=-p*(1 if r==0 else 1-r),out=4,pole=(.04,1,.1))
    return dict(hip=(-.05,1.52+.015*C(720*(t-.10))),lean=13,chest=12,look=4,foot=pe(t),foot2=pe(t+.5),hand=dict(at=(.30,.34,1.62),axis=(0,1,.35),pole=(1,-.7,-.6),flip=1))
def ESCG(g,m,t):
    s=(2*t)%1
    for k in range(-1,4): f,u=.26+(k-s)*DG[0]-.02,.80-.40+.40+(k-s)*DG[1]; f+=.0; (g.box(P(0,f+.045,u-.022),(.46,.27,.044),None,'rubber',.008),g.box(P(0,f+.17,u+.08),(.46,.02,.18),None,'aco',.005)) if -.42<f<.78 else None
    for x in(-1,1): g.viga(P(x*.27,-.40,.16),P(x*.27,.72,1.06),.05,.16,'frame'); g.viga(P(x*.30,-.42,.05),P(x*.30,.95,.05),.06,.09,'frame'); g.viga(P(x*.30,.80,.05),P(x*.30,.62,1.72),.06,.09); g.tube([P(x*.30,.62,1.72),P(x*.30,.34,1.62),P(x*.30,-.16,1.40),P(x*.30,-.24,.45)],.020,'metal'); g.cyl(Vector(m.grip['l' if x>0 else 'r'])-Vector((0,.06,-.022)),Vector(m.grip['l' if x>0 else 'r'])+Vector((0,.06,-.022)),.024,'rubber')
    g.viga(P(-.30,.64,1.66),P(.30,.64,1.66),.06,.09); g.box(P(0,.62,1.78),(.30,.05,.20),Matrix.Rotation(math.radians(-18),3,'X'),'rubber',.012); [g.viga(P(-.30,f,.05),P(.30,f,.05),.06,.08,'frame') for f in(-.40,.92)]
ex('escada',ESC_,ESCG,60,6)
def ESTG(g,m,t):
    g.box(P(0,.05,.10),(.56,1.75,.11),None,'frame',.03); g.box(P(0,.03,.160),(.44,1.66,.016),None,'rubber',.006); g.box(P(0,.98,.15),(.66,.34,.22),None,'aco',.05)
    for x in(-1,1): g.box(P(x*.265,.0,.165),(.06,1.62,.03),None,'metal',.008); g.viga(P(x*.33,.92,.14),P(x*.33,.72,1.28),.06,.09); g.tube([P(x*.33,.74,1.16),P(x*.33,.48,1.14),P(x*.33,.36,1.08)],.020,'rubber')
    g.viga(P(-.33,.72,1.26),P(.33,.72,1.26),.07,.10); g.box(P(0,.74,1.40),(.46,.05,.26),Matrix.Rotation(math.radians(-20),3,'X'),'rubber',.02)
ex('esteira',ergue(run,.168),ESTG,66,6)
# ---- mais agachamentos
def HACKB(t):
    k=curva(t,[(0,0),(1,1)]); return dict(hip=(.01-.21*k,1.055-.475*k),lean=2+22*k,chest=1+16*k,look=2*k,foot=dict(at=(.17,.02,F),out=16,pole=(.24,1,0)),hand=pend(.31,curva(t,[(0,-.17),(.5,-.155),(1,-.02)]),flip=-1,pole=(.6,-1,0)))
ex('agachamento-hack-com-barra',vivo(HACKB,**AGACHA),BB(plate=.215),62,8)
def MAQB(pose,pl,arco=None):
    """Máquina de agachamento: encosto, apoio nos ombros e plataforma. Com `arco`, o encosto balança preso em um braço."""
    def r(g,m,t):
        p=pose(t); h,L=p['hip'],p['lean']; v,n=(S(L),C(L)),(C(L),-S(L)); q=lambda a,b:(h[0]+v[0]*a+n[0]*b,h[1]+v[1]*a+n[1]*b); R=Matrix.Rotation(math.radians(L),3,'X'); g.box(P(0,*q(.27,-.165)),(.36,.08,.90),R,'pad',.03); g.viga(P(0,*q(-.10,-.225)),P(0,*q(.70,-.225)),.05,.08)
        for x,k in((1,'l'),(-1,'r')): g.box(P(x*.17,*q(.575,.0)),(.11,.22,.07),R,'pad',.025); g.viga(P(x*.17,*q(.60,-.05)),P(x*.17,*q(.60,-.225)),.04,.05); e=Vector(m.grip[k]); g.tube([e,e+Vector((x*.02,.14,-.01)),P(x*.20,*q(.50,-.22))],.016,'frame')
        g.viga(P(-.22,*q(.60,-.225)),P(.22,*q(.60,-.225)),.05,.07); HANDLES((.2,1,.2),.06)(g,m,t); g.box(P(0,pl[0],pl[1]),(.70,.46,.035),Matrix.Rotation(math.radians(pl[2]),3,'X'),'aco',.01); [g.cyl(P(-.29,pl[0]+k*.08,pl[1]+.020+k*.08*S(pl[2])),P(.29,pl[0]+k*.08,pl[1]+.020+k*.08*S(pl[2])),.006,'rubber') for k in(-2,-1,0,1,2)]
        [g.viga(P(x*.30,pl[0]+.02,pl[1]-.03),P(x*.30,pl[0]+.02,.05),.05,.07) for x in(-1,1)] if pl[1]>.12 else None
        if arco:
            for x in(-1,1): g.viga(P(x*.27,*q(.30,-.225)),P(x*.27,*arco),.055,.08,'frame'); g.viga(P(x*.33,arco[0],arco[1]+.04),P(x*.33,arco[0]-.05,.05),.06,.09); g.viga(P(x*.33,-1.75,.035),P(x*.33,.40,.035),.06,.08,'frame'); [g.anilha(P(x*a_,*q(.05,-.34)),(x,0,0),.17,.046) for a_ in(.33,.38)]; g.viga(P(x*.27,*q(.30,-.225)),P(x*.27,*q(.05,-.34)),.04,.05,'frame')
            g.viga(P(-.27,*q(.30,-.225)),P(.27,*q(.30,-.225)),.05,.07); g.cyl(P(-.36,*arco),P(.36,*arco),.030,'metal'); g.viga(P(-.33,arco[0]-.045,.40),P(.33,arco[0]-.045,.40),.05,.07,'frame'); g.viga(P(-.33,.38,.035),P(.33,.38,.035),.05,.07,'frame')
        else:
            z=pose(0); hz=z['hip']; w=lambda u,b:(hz[0]+v[0]*u+n[0]*b,hz[1]+v[1]*u+n[1]*b); tp,ba=w(.98,-.30),w(-(hz[1]-.06)/v[1]*1.0,-.30)
            for x in(-1,1): g.cyl(P(x*.25,*ba),P(x*.25,*tp),.022,'metal'); g.viga(P(x*.25,tp[0]-.05,tp[1]+.02),P(x*.25,-.85,.05),.06,.08); g.viga(P(x*.30,-.95,.035),P(x*.30,.55,.035),.06,.08,'frame'); [g.anilha(P(x*a_,*q(.18,-.30)),(x,0,0),.17,.046) for a_ in(.33,.38)]; g.viga(P(x*.25,*q(.50,-.225)),P(x*.25,*q(.0,-.225)),.045,.06,'frame'); g.cyl(P(x*.25,*q(.18,-.30)),P(x*.43,*q(.18,-.30)),.022,'metal'); [g.cyl(P(x*.25,*q(a_,-.30)),P(x*.25,*q(a_+.08,-.30)),.034,'aco') for a_ in(.0,.44)]
            g.viga(P(-.27,*tp),P(.27,*tp),.06,.08); [g.viga(P(-.25,*q(a_,-.225)),P(.25,*q(a_,-.225)),.045,.06) for a_ in(.04,.48)]; [g.viga(P(-.30,f,.05),P(.30,f,.05),.05,.07,'frame') for f in(-.85,.50)]
    return r
AMQ=lambda t:(lambda v:dict(hip=(-.12-v[0]*.45*t,1.055-v[1]*.45*t),lean=-9,chest=-9,look=-3,foot=dict(at=(.17,.26,F+.10),out=14,pitch=-6,pole=(.24,1,0)),hand=rel(.30,.20,.08,(.5,.3,-1),axis=(.2,1,.2),flip=1)))((S(-9),C(-9)))
ex('agachamento-na-maquina',vivo(AMQ,look=(0,5,1),chest=(0,1)),MAQB(AMQ,(.32,.105,6)),50,8)
def PEN_(t):
    L=-27+22*t; R=1.12; pv=(-1.30,.66); n,v=(C(L),-S(L)),(S(L),C(L)); return dict(hip=(pv[0]+R*n[0]-.10*v[0],pv[1]+R*n[1]-.10*v[1]),lean=L,chest=L,look=L*.5+4,foot=dict(at=(.17,.10,.285),out=12,pitch=-14,pole=(.24,1,0)),hand=rel(.30,.20,.08,(.5,.3,-1),axis=(.2,1,.2),flip=1))
ex('agachamento-pendulo',vivo(PEN_,look=(0,4,1)),MAQB(PEN_,(.16,.215,14),(-1.30,.66)),58,8)
def CINTG(g,m,t):
    c=cintura(m); b=Vector((0,-.02,c.z-.40)); [g.tube([c+Vector((x*.13,.03,.02)),c+Vector((x*.05,-.06,-.14)),b+Vector((0,0,.02))],.007,'metal') for x in(-1,1)]; [g.anilha(b+Vector((0,0,-.05-k*.046)),(0,0,1),.150,.042) for k in(0,1)]; g.cyl(b+Vector((0,0,.03)),b+Vector((0,0,-.12)),.012,'metal'); [g.box(P(x*.36,.06,.15),(.30,.50,.30),None,'pad',.015) for x in(-1,1)]
ACI=lambda h,le,mao:dict(hip=h,lean=le,chest=le*.75,look=2,foot=dict(at=(.30,0,F+.30),out=22,pole=(.40,1,0)),hand=mao)
ex('agachamento-com-cinto',vivo(ab(ACI((.0,1.335),4,rel(.09,.24,-.22,(1,-.5,-.6),axis=(0,.3,1),flip=1)),ACI((-.24,.88),30,rel(.09,.26,-.14,(1,-.5,-.6),axis=(0,.3,1),flip=1))),**AGACHA),CINTG,34,8)
def PISF(t):
    k=curva(t,[(0,0),(1,1)]); p=PIS(t); p=dict(p,hip=(-.05-.27*k,mix(1.05,.45,k)),lean=mix(-3,22,k),chest=mix(-3,18,k)); h=p['hip']; a=curva(t,[(0,18),(.35,52),(1,80)]); p['foot']=dict(p['foot'],at=(.09,h[0]+.968*S(a),h[1]-.968*C(a))); return dict(p,hand=neu(.13,.46,1.16-.06*k,(.5,-.4,-1)))
ex('agachamento-pistola-na-fita',vivo(PISF,reach=(0,14)),TRX(A3),50,8)
SSB=dict(hip=(-.24,.44),lean=50,chest=44,look=30,foot=dict(ponta(.24,0,16,24),pole=(.5,1,0)),hand=dict(at=(.10,.18,.30),axis=(1,.2,0),pole=(.5,-1,-.1),flip=1,dir=(0,.3,-1),curl=OPEN,thumb=(0,0,0),off=.0))
SSM=dict(hip=(-.12,.80),lean=28,chest=22,look=6,foot=dict(ponta(.22,0,14,20),pole=(.35,1,0)),hand=sag(10,140,9,neutro=1,flip=1,**SOLTA)); SSU=dict(JUP,hip=(0,1.36),foot=dict(at=(.20,-.03,.38),pitch=52,out=14,toe=-6,pole=(.24,1,0)))
ex('salto-sapo',liso(keys((0,SSB),(.32,SSM),(.62,dict(JEX,foot=dict(JEX['foot'],at=(.20,-.02,.148),out=14))),(1,SSU)),.5),None,40,8)
def BJL():
    X=.62; b=lambda s,u,p=0,o=6:dict(at=(s,0,u+pisa(p)) if p else (s,0,u+F),pitch=p,toe=-p if u in(0,.42) else -8,out=o,pole=(.0,1,0)); d=dict(hip=(-.24,.66),lean=38,chest=32,look=8,foot=b(.15,0),foot2=b(.15,0),hand=ARMS(-42,150))
    return liso(keys((0,d),(.27,dict(hip=(-.02,1.06),side=.05,lean=6,chest=4,look=0,foot=b(.15,0,32),foot2=b(.15,0,32),hand=ARMS(24,150))),(.6,dict(hip=(-.06,1.36),side=.40,lean=12,chest=8,look=2,foot=dict(b(.52,.50,18)),foot2=dict(b(-.24,.42,28)),hand=ARMS(74,112))),(.86,dict(hip=(-.14,1.30),side=.60,lean=22,chest=18,look=3,foot=dict(b(X+.15,.42),at=(X+.15,0,.42+F+.02)),foot2=dict(b(.15-X,.42),at=(.15-X,0,.42+F+.03)),hand=ARMS(66,108))),(1,dict(hip=(-.23,1.10),side=X,lean=36,chest=30,look=4,foot=b(X+.15,.42),foot2=b(.15-X,.42),hand=ARMS(52,104)))),.6)
ex('box-jump-lateral',BJL(),lambda g,m,t:g.box(P(.66,0,.21),(.62,.62,.42),None,'pad',.012),24,8)
def BSB():
    X=.38; f=lambda s,u,p=52:dict(at=(s,-.03,u),pitch=p,out=8,toe=-6,pole=PB); BJ2=dict(hip=(-.03,1.27),side=X,lean=10,chest=6,look=0,foot=dict(f(X+.13,.42)),foot2=dict(f(.13-X,.42)),hand=ARMS(46,116)); return liso(keys((0,BF),(.2,BA),(.34,BP),(.48,BCR),(.66,BS),(.80,dict(hip=(-.03,1.05),side=.05,lean=8,chest=5,look=0,foot=dict(at=(.15,-.02,.148),pitch=34,out=12,toe=-34,pole=PB),foot2=dict(at=(.15,-.02,.148),pitch=34,out=12,toe=-34,pole=PB),hand=BU(.27,.32,1.05,(0,.8,.3),(.8,-.6,-.6)))),(1,BJ2)))
ex('burpee-sobre-a-barra',BSB(),lambda g,m,t:g.barbell(P(.62,-.10,.215),(0,1,0),plate=.215,L=1.7),50,8)
LMS=lambda h,le,u,f,ch,p,**k:dict(hip=h,lean=le,chest=ch,look=2,foot=SF,hand=dict(at=(.045,f,u),axis=n1((0,f-2.15,u-.05)),pole=p,flip=1),**k)
def LMK():
    r_=math.dist((2.15,.05),(.30,1.30)); F_=lambda u:2.15-math.sqrt(r_**2-(u-.05)**2); return liso(keys((0,LMS((-.24,.56),28,.88,F_(.88),20,(1,-.5,-1))),(.52,LMS((-.03,1.05),7,1.32,F_(1.32),4,(1,-.5,-1))),(1,LMS((.02,1.045),15,1.87,F_(1.87),13,(.8,-.2,-1)))),.6)
ex('agachamento-com-desenvolvimento-na-landmine',LMK(),MINA((0,2.15,.05),.20,.03),-48,8)
OVA=dict(cima(.24,.02,axis=(1,0,0)))
ex('afundo-com-halteres-acima-da-cabeca',vivo(ab(dict(LUN,hand=OVA),LD),lean=(0,3,0),chest=(-1,3,1),look=(0,4,-1),hf=(0,-.012,0)),DBE,52,8)
def HID(t): a=curva(t,[(0,0),(1,64)]); p=QUAT(); h=p['hip']; k=(.10+.489*S(a),h[0]-.02,h[1]-.489*C(a)); return dict(p,tomba=0,foot2=dict(p['foot']),foot=dict(at=(k[0]+.02,k[1]-.49,k[2]+.02*S(a)),free=70-40*t,out=2,pole=(S(a)*2,.35,-C(a)*2-.1)))
ex('abducao-quatro-apoios',vivo(HID),None,128,12)
LSH=lambda t:dict(hip=(-.03,.772+.006*t),lean=2,chest=0,look=0,foot=dict(at=(.08,.93,.80+.012*t),free=18,out=2,pole=(0,.0,1)),hand=neu(.29,.02,.63,(.3,-1,.1)))
def LSG(g,m,t):
    for x,q in((1,'l'),(-1,'r')): h=m.grip[q]; g.cyl((h[0],h[1]-.16,h[2]),(h[0],h[1]+.16,h[2]),.020); [(g.cyl((h[0],h[1]+k*.15,h[2]),(h[0],h[1]+k*.15,.03),.019,'frame'),g.box((h[0],h[1]+k*.15,.018),(.30,.05,.03),None,'frame',.01)) for k in(-1,1)]
ex('l-sit',LSH,LSG,62,8)
def PNEU():
    """Levanta o pneu do chão com as pernas, encosta o peito e empurra até ele ficar em pé."""
    piv=(1.46,.0); D=1.20; W=.28; 
    def ang(t): return curva(t,[(0,0),(.40,32),(.68,58),(1,84)])
    def edge(t): a=ang(t); return (piv[0]-D*C(a),D*S(a))
    def pose(t):
        a=ang(t); e=edge(t); n=(-S(a),-C(a)); q=(e[0]+.05*C(a)+n[0]*.02,e[1]-.05*S(a)+n[1]*.02+.05*(1-t)**3); b=curva(t,[(0,0),(.40,.20),(.68,.55),(1,1.0)])
        le=curva(t,[(0,78),(.40,48),(.68,30),(1,22)]); hu=curva(t,[(0,.52),(.40,.82),(.68,.93),(1,1.0)]); hf=curva(t,[(0,-.28),(.40,-.10),(.68,.25),(1,.66)])
        f1=curva(t,[(0,0),(.36,0),(.60,.44),(1,.86)]); f2=curva(t,[(0,0),(.45,0),(1,.30)]); up1=.06*S(180*min(1,max(0,(t-.36)/.24))) if t<.6 else .05*S(180*(t-.6)/.4); p2=curva(t,[(0,0),(.40,6),(.68,30),(1,34)])
        up=dict(axis=(1,0,0),dir=n1((0,mix(.7,.35,t),mix(-.15,1,t))),flip=1)
        return dict(hip=(hf,hu),lean=le,chest=le*.85,look=mix(24,2,t),foot=dict(at=(.17,f1,F+up1),out=10,pole=(.22,1,0)),foot2=dict(ponta(.17,f2,p2,10),pole=(.22,1,0)),hand=dict(at=(.26,q[0],q[1]),pole=(1,-.7,-.7),curl=(30,30,20),off=.03,**up))
    def g_(g,m,t):
        a=ang(t); c=(piv[0]-D/2*C(a)+W/2*S(a),D/2*S(a)+W/2*C(a)); ax=tuple(P(0,S(a),C(a))); g.torno(P(0,*c),ax,[(-W/2,.33),(-W/2+.02,.50),(-W/2+.05,.585),(-.06,.60),(.06,.60),(W/2-.05,.585),(W/2-.02,.50),(W/2,.33),(W/2-.03,.30),(-W/2+.03,.30),(-W/2,.33)],'rubber')
        A=Vector(ax); u1=Vector((1,0,0)); u2=A.cross(u1); [g.box(P(0,*c)+(u1*C(k)+u2*S(k))*.598,(.05,.05,W*.86),Matrix((u1*C(k)+u2*S(k),(u2*C(k)-u1*S(k)),A)).transposed(),'rubber',.008) for k in range(0,360,15)]
    return pose,g_
_p,_g=PNEU(); ex('virada-de-pneu',liso(_p,.6),_g,72,8)
# ---- os que faltavam em cada grupo
ex('jm-press',vivo(lambda t:dict(LIE,hand=sag(curva(t,[(0,128),(.5,152),(1,181)]),curva(t,[(0,58),(.5,112),(1,171)]),4,para=(0,-1,0),s=.19)),chest=(-3,0,1),reach=(0,-12)),both(FLATB,RACK,BB()),58,16)
def SUBIDA():
    """Do antebraço para as mãos, um braço de cada vez."""
    b=dict(PLANK(.402),hand=sag(0,90,2,para=(-.1,1,0),axis=(0,0,1),flip=1)); b['foot']=dict(b['foot'],at=(.16,)+b['foot']['at'][1:]); p0=fixa(b); p0['hand2']=dict(p0['hand']); ch=lambda u=0:FD(.21,.36,(.6,-1,.05),u); q=lambda su,tw,a,b_:dict(PLANK(su),foot=p0['foot'],twist=tw,hand=a,hand2=b_)
    m=lambda a,b_,u:dict(mix(a,b_,.5),at=tuple((x+y)/2 for x,y in zip(a['at'][:2],b_['at'][:2]))+(u,)); return liso(keys((0,p0),(.18,q(.425,-3,m(p0['hand'],ch(),.07),p0['hand2'])),(.36,q(.47,-5,ch(),p0['hand2'])),(.56,q(.53,-3,ch(),m(p0['hand2'],ch(),.09))),(.74,q(.57,0,ch(),ch())),(1,q(PLU,0,ch(),ch()))),.6)
ex('prancha-com-subida',SUBIDA(),None,52,14)
ex('elevacao-com-anilha-acima-da-cabeca',vivo(lambda t:dict(STAND,hand=dict(sag(14+162*t,160+6*t,3,s=.185),neutro=1,flip=1,curl=(26,30,24),thumb=(4,4,4))),**FRENTE),ANMAO(),52,6)
def JDEI(t): a=curva(t,[(0,9),(1,104)]); h=(0,.115+.02*t*t); return dict(DEIT,hip=h,lean=-90-9*t*t,foot=dict(at=(.08,h[0]+.489*C(a)+.485,h[1]+.489*S(a)+.03),free=16,out=2,pole=(0,-S(a)*.2-.1,1)),hand=MAOCHAO)
ex('elevacao-de-joelhos-deitado',vivo(JDEI,look=(4,0)),None,66,14)
MCH=lambda x:dict(hip=(.02,.42-x),lean=-50,chest=-46,look=-14,foot=dict(at=(.15,.60,F),out=8,pole=(.05,.1,1)),hand=dict(REVH,at=(.23,-.44,0),pole=(.35,-1,.1))); MC1=acha(MCH,170,.26,.0)
ex('mergulho-no-chao',vivo(lambda t:MCH(MC1+.08*(1-t)),look=(-4,4),shrug=(8,-4)),None,60,10)
def ROCK(t): r=-13+26*t; return dict(hip=(0,.115+.085*max(0,-r/13)),lean=-86+r,chest=-68+r,look=-54+r*.7,foot=PRN(15-r,(0,.115+.085*max(0,-r/13))),hand=dict(sag(172-r,170,5,rel=1,neutro=1,flip=1,**SOLTA)))
ex('hollow-rock',ROCK,None,66,12)
NV=lambda s,f,u,p:neu(s,f,u,p,(0,.1,1))
ex('agachamento-com-remada-na-polia',liso(keys((0,dict(hip=(-.30,.60),lean=22,chest=18,look=6,foot=SF,hand=dict(sag(76,170,0,s=.055,axis=(0,.1,1),flip=1)))),(.5,dict(hip=(-.13,.93),lean=10,chest=8,look=3,foot=SF,hand=dict(sag(60,160,0,s=.055,axis=(0,.1,1),flip=1)))),(1,dict(hip=(-.02,1.055),lean=-1,chest=-5,look=0,foot=SF,hand=dict(flx=-24,abd=10,fa=(-.62,.78,.06),s=.055,axis=(0,-.06,1),flip=1)))),.7),CABLE(1.45,.86,'v',-.10,h=1.95),66,8)
