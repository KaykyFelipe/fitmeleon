"""Cardio e supinos na máquina. Aqui a peça que se mexe é uma só: o braço da máquina gira no eixo sem esticar, e a mão vai com ele."""
from mais_pernas import *
def giro(a,w,v): a=math.radians(a); return (w*math.cos(a)-v*math.sin(a),w*math.sin(a)+v*math.cos(a))
class Alavanca:
    """Braço que gira em um eixo e passa pelos dois pontos da mão, `h0` e `h1` (lado, frente, altura). `r` é o comprimento, e o eixo fica acima do caminho.
    Se a mão chega mais para dentro do que saiu, o plano inteiro do giro fica virado para dentro, como nas máquinas articuladas."""
    def __init__(self,h0,h1,r,fora=.12):
        ds,df=h1[0]-h0[0],h1[1]-h0[1]; H=math.hypot(ds,df); self.e=(ds/H,df/H); self.k=(df/H,-ds/H); du=h1[2]-h0[2]; c=math.hypot(H,du); n=(-du/c,H/c); q=math.sqrt(r*r-c*c/4)
        w,v=H/2+n[0]*q,du/2+n[1]*q; self.o=(h0[0]+self.e[0]*w,h0[1]+self.e[1]*w,h0[2]+v); self.a0=math.degrees(math.atan2(-w,v)); self.a1=math.degrees(math.atan2(H-w,v-du)); self.r=r; self.fora=fora
    def pt(self,t,w,v,l=0,x=1):
        """Um ponto preso ao braço: `w` à frente e `v` acima do eixo, com o braço pendurado; `l` para fora."""
        w,v=giro(self.a0+(self.a1-self.a0)*t,w,v); return P(x*(self.o[0]+self.e[0]*w+self.k[0]*l),self.o[1]+self.e[1]*w+self.k[1]*l,self.o[2]+v)
    def eixo(self,x=1): return Vector((x*self.k[0],-self.k[1],0))
    def mao(self,t,pole,**k): p=self.pt(t,0,-self.r); return dict(at=(p.x,-p.y,p.z),axis=(self.k[0],self.k[1],0),pole=pole,flip=-1,**k)
    def pega(self,g,t,x): a=self.eixo(x); h=self.pt(t,0,-self.r,0,x); g.cyl(h-a*.075,h+a*self.fora,.0185,'rubber'); g.cyl(h+a*(self.fora-.05),h+a*(self.fora+.02),.022,'metal')

# ---- supinos na máquina
def EMPURRA(A,hip,lean,foot,p0,p1): return lambda t:dict(hip=hip,lean=lean,chest=lean,look=lean*.5,foot=foot,hand=A.mao(t,mix(p0,p1,t),**RT))
def TORRE(A,tf,h):
    """Com torre de pesos: uma viga sai do alto dela até o eixo, em cima da pessoa; do disco do eixo, o cabo volta para a torre."""
    def r(g,m,t):
        g.tower(tf,0,h); s=A.pt(t,0,0,A.fora).x; f,u=A.o[1],A.o[2]
        g.viga(P(0,tf,h-.09),P(0,f-.02,u),.07,.10); g.viga(P(0,tf+.02,h-.42),P(0,mix(tf,f,.55),mix(h-.09,u,.55)-.03),.05,.06); g.cyl(P(-s,f,u),P(s,f,u),.026,'metal'); g.cyl(P(-.07,f,u),P(.07,f,u),.055,'frame'); g.came(P(.11,f,u),.085); g.cable(P(.11,f-.02,u+.085),P(.055,tf,h+.115))
        for x in(-1,1):
            k=A.eixo(x)*A.fora; a=A.pt(t,0,0,0,x)+k; b=A.pt(t,.02,-A.r*.55,0,x)+k; c=A.pt(t,0,-A.r,0,x)+k; g.cyl(a-A.eixo(x)*.035,a+A.eixo(x)*.035,.045,'frame'); g.viga(a,b,.045,.065); g.viga(b,c,.040,.055); A.pega(g,t,x)
    return r
def ANILHAS(A,tf,h,R=.17,frente=.62):
    """De anilhas, um braço para cada lado: colunas atrás do banco, vigas no alto até o eixo e a anilha no próprio braço, à frente do eixo, que sobe quando se empurra."""
    def r(g,m,t):
        S_=A.o[0]+A.k[0]*A.fora+.055; f,u=A.o[1],A.o[2]
        for x in(-1,1):
            g.viga(P(x*S_,tf,.05),P(x*S_,tf,h),.06,.09); g.viga(P(x*S_,tf-.03,h),P(x*S_,f+.05,u+.035),.055,.085); g.viga(P(x*S_,tf,h-.42),P(x*S_,mix(tf,f,.55),mix(h,u,.55)),.045,.06); g.viga(P(x*S_,tf-.16,.035),P(x*S_,frente,.035),.06,.07,'frame')
            e=A.eixo(x); k=e*A.fora; a=A.pt(t,0,0,0,x)+k; b=A.pt(t,.37,-.27,0,x)+k; c=A.pt(t,.015,-A.r*.68,0,x)+k; d=A.pt(t,0,-A.r,0,x)+k
            g.cyl(a-e*.04,P(x*(S_+.03),f,u),.036,'metal'); g.viga(a,c,.042,.062); g.viga(c,d,.038,.052); g.viga(a,b,.038,.05); g.viga(b,c,.036,.045); A.pega(g,t,x)
            [g.anilha(b+e*j,e,R,.044) for j in(.048,.094)]; g.cyl(b,b+e*.19,.019)
        for q,v in((tf,h-.03),(tf,.62),(tf-.12,.035)): g.viga(P(-S_,q,v),P(S_,q,v),.05,.07,'aco' if v>.1 else 'frame')
    return r
VMAQ=dict(chest=(-3,0,2),look=(2,0),bend=(6,0))
PE=dict(at=(.18,.46,F),out=14)
RETO=Alavanca((.39,.17,.98),(.35,.60,1.07),.80,.13)
ex('supino-na-maquina',vivo(EMPURRA(RETO,(0,.60),-8,PE,(1,-1.1,-.5),(1,-.2,-.6)),**VMAQ),both(BACKREST((0,.60),-8,.80),TORRE(RETO,-.66,1.92)),38,10)
INCL=Alavanca((.42,-.02,1.23),(.34,.265,1.54),.74,.12)
ex('supino-inclinado-na-maquina',vivo(EMPURRA(INCL,(0,.60),-25,PE,(1,-.9,-.9),(1,.2,-.6)),**VMAQ),both(BACKREST((0,.60),-25,.80),TORRE(INCL,-.80,1.98)),38,10)
DECL=Alavanca((.43,.06,.96),(.28,.435,.87),.84,.12)
ex('supino-declinado-na-maquina',vivo(EMPURRA(DECL,(0,.60),-25,PE,(1,-1,-.2),(1,-.3,-.2)),**VMAQ),both(BACKREST((0,.60),-25,.80),ANILHAS(DECL,-.66,1.86)),68,8)
ARTI=Alavanca((.44,.17,.98),(.27,.60,1.07),.80,.12)
ex('supino-articulado',vivo(EMPURRA(ARTI,(0,.60),-8,PE,(1,-1.1,-.5),(1,-.2,-.6)),**VMAQ),both(BACKREST((0,.60),-8,.80),ANILHAS(ARTI,-.60,1.90)),70,8)

# ---- bicicletas
PEDC=(.10,.37); PEDR=.165; BIH=(-.20,1.03)
def pedal(x,r=PEDR,c=PEDC): a=360*x; return (c[0]+r*S(a),c[1]+r*C(a))
def PEDALA(t,hip=BIH,le=24,mao=None,c=PEDC):
    def pe(x): q=pedal(x,c=c); p=ciclo(x,[(0,10),(.25,4),(.5,20),(.75,30)]); return dict(at=(.125,q[0]-.115*C(p),q[1]+.075+.10*S(p)),pitch=p,out=3,toe=0,pole=(.04,1,.2))
    return dict(hip=hip,lean=le,chest=le+2,look=le*.30,foot=pe(t),foot2=pe(t+.5),hand=mao or dict(at=(.20,.43,1.17),axis=(0,.75,.65),pole=(1,-.7,-.8),flip=1))
def SELIM(g,hip,pe):
    """Selim com a mola e o canote, que desce por dentro do tubo do quadro até o ponto `pe`."""
    f,u=hip[0]-.01,hip[1]-.135; g.box(P(0,f-.03,u),(.21,.20,.062),None,'pad',.03); g.box(P(0,f+.11,u+.002),(.085,.20,.052),None,'pad',.025); g.viga(P(0,f-.09,u-.045),P(0,f+.12,u-.045),.045,.022,'metal')
    a=P(0,f,u-.05); b=P(0,*pe); k=a.lerp(b,.34); g.cyl(a,a.lerp(b,.5),.019,'metal'); g.viga(k,b,.055,.075); g.cyl(k+(a-b).normalized()*.012,k-(a-b).normalized()*.03,.040,'rubber'); g.cyl(k+Vector((.03,0,-.012)),k+Vector((.065,0,-.012)),.016,'metal')
def PEDIV(g,t,c=PEDC):
    for x,d in((1,0),(-1,.5)): q=pedal(t+d,c=c); g.viga(P(x*.068,*c),P(x*.068,*q),.018,.034,'metal'); g.cyl(P(x*.062,*q),P(x*.17,*q),.0095,'metal'); g.box(P(x*.125,q[0],q[1]),(.095,.10,.026),None,'rubber',.008); g.cyl(P(x*.056,*c),P(x*.082,*c),.028,'metal')
def BIKEG(g,m,t):
    c=PEDC; V=(.62,.34); SELIM(g,BIH,(c[0]-.02,c[1]+.02)); PEDIV(g,t)
    # base no chão, presa ao eixo dos pedais e ao garfo; o quadro fecha um triângulo entre selim, pedais e guidão
    g.viga(P(0,-.50,.045),P(0,.86,.045),.07,.06,'frame'); [g.viga(P(-.27,f,.035),P(.27,f,.035),.07,.07,'frame') for f in(-.50,.86)]
    g.viga(P(0,-.36,.06),P(0,c[0]-.02,c[1]),.055,.085); g.viga(P(0,-.055,.66),P(0,.55,.72),.045,.07); g.viga(P(0,c[0],c[1]),P(0,.56,.66),.055,.085)
    for x in(-1,1): g.viga(P(x*.052,.565,.66),P(x*.052,.665,.05),.022,.062)
    g.viga(P(0,.575,.62),P(0,.475,.98),.065,.085); g.cyl(P(0,.485,.95),P(0,.425,1.115),.022,'metal'); g.cyl(P(0,.480,.965),P(0,.470,.995),.044,'rubber')
    g.cyl(P(-.024,*V),P(.024,*V),.235,'metal',bev=.006); g.cyl(P(-.030,*V),P(.030,*V),.185,'frame',bev=.006); g.cyl(P(-.07,*V),P(.07,*V),.022,'metal')
    g.placa([(.015,.30),(.015,.445),(.075,.475),(.62,.412),(.675,.375),(.675,.300),(.62,.268),(.075,.268)],-.050,-.031,'aco'); g.cyl(P(-.054,*c),P(-.030,*c),.082,'frame')
    # guidão: do alto da mesa sai para os lados e sobe para a frente, dentro das mãos
    d=Vector((0,-.75,.65)).normalized(); g.ball(P(0,.425,1.115),.032,'frame')
    for x,q in((1,'l'),(-1,'r')): h=Vector(m.grip[q]); a=h-d*.085; g.tube([P(0,.425,1.115),P(x*.10,.415,1.115),a+Vector((-x*.012,.012,-.012)),a,h,h+d*.10],.0155,'metal'); g.cyl(h-d*.065,h+d*.11,.0195,'rubber')
    g.viga(P(0,.425,1.115),P(0,.500,1.200),.030,.030,'frame'); g.box(P(0,.520,1.225),(.17,.032,.115),Matrix.Rotation(math.radians(-32),3,'X'),'rubber',.01)
ex('bicicleta-ergometrica',PEDALA,BIKEG,62,6)
AIH=(-.24,1.02); AIP=(.36,.445); AIL=.735; AIM=.42 # eixo dos braços, comprimento e onde a mão fica
def AIA(x): return -4+12*S(360*x+20)
def AIP_(x,w,v): w,v=giro(AIA(x),w,v); return (AIP[0]+w,AIP[1]+v)
def ARB(t): h=lambda x:(lambda q:dict(at=(.235,*q),axis=(1,0,0),pole=(1,-.7,-.7),flip=-1))(AIP_(x,0,AIL)); return PEDALA(t,AIH,12,h(t+.5))|dict(hand2=h(t))
def AIRG(g,m,t):
    c=PEDC; V=(.80,.60); R=.34; SELIM(g,AIH,(c[0]-.02,c[1]+.02)); PEDIV(g,t)
    g.viga(P(0,-.52,.045),P(0,1.08,.045),.07,.06,'frame'); [g.viga(P(-.28,f,.035),P(.28,f,.035),.07,.07,'frame') for f in(-.52,1.08)]
    g.viga(P(0,-.38,.06),P(0,c[0]-.02,c[1]),.055,.085); g.viga(P(0,c[0],c[1]),P(0,.50,.50),.06,.095); g.viga(P(0,.50,.52),P(0,.44,.05),.055,.085)
    # ventoinha: as pás giram dentro da grade, e o garfo segura o eixo dos dois lados
    for x in(-1,1): g.viga(P(x*.095,.47,.50),P(x*.095,*V),.020,.05); g.viga(P(x*.095,*V),P(x*.095,1.00,.05),.020,.05); [g.tube([P(x*.075,V[0]+r*C(a),V[1]+r*S(a)) for a in range(0,360,20)],b,'frame',True) for r,b in((R,.013),(R*.66,.006))]; [g.cyl(P(x*.078,V[0]+.05*C(a),V[1]+.05*S(a)),P(x*.075,V[0]+R*C(a),V[1]+R*S(a)),.0055,'frame') for a in range(0,360,45)]
    [g.cyl(P(-.075,V[0]+R*C(a),V[1]+R*S(a)),P(.075,V[0]+R*C(a),V[1]+R*S(a)),.007,'frame') for a in range(0,360,45)]
    g.cyl(P(-.105,*V),P(.105,*V),.030,'metal'); g.cyl(P(-.05,*V),P(.05,*V),.065,'frame'); [g.box(P(0,V[0]+.175*C(a),V[1]+.175*S(a)),(.10,.024,.235),Matrix.Rotation(math.radians(-(90-a)),3,'X'),'metal',.004) for a in [k*45-360*t for k in range(8)]]
    g.cyl(P(-.225,*AIP),P(.225,*AIP),.022,'metal')
    for x,q,d in((1,'l',.5),(-1,'r',0)): L=lambda w,v,s=.205:P(x*s,*AIP_(t+d,w,v)); g.tube([L(0,0),L(.0,.22),L(.075,.50),L(.05,.68),L(0,AIL)],.019,'frame'); g.cyl(L(0,0,.180),L(0,0,.230),.036,'frame'); g.cyl(L(0,AIL,.185),L(0,AIL,.30),.0205,'rubber')
    g.viga(P(0,.50,.50),P(0,.47,1.02),.045,.06); g.box(P(0,.475,1.07),(.18,.034,.12),Matrix.Rotation(math.radians(-28),3,'X'),'rubber',.01)
ex('air-bike',ARB,AIRG,60,6)

# ---- elíptico: a roda de trás gira a barra do pedal, e a ponta da frente da barra balança no braço móvel. As medidas não mudam: cada ponta sai do encontro de dois círculos
ELC=(-.98,.36); ELR=.185; ELB=1.40; ELP=(.545,1.02); ELD=.72; ELF=.40 # centro e raio da manivela, barra, eixo do braço, parte de baixo do braço, onde fica o pedal
def elo(x):
    """Manivela, ponta da frente da barra, inclinação da barra e quanto o braço balançou."""
    a=360*x; b=(ELC[0]+ELR*S(a),ELC[1]+ELR*C(a)); d=(ELP[0]-b[0],ELP[1]-b[1]); D=math.hypot(*d); q=(ELB*ELB-ELD*ELD+D*D)/(2*D); h=math.sqrt(ELB*ELB-q*q); k=(b[0]+d[0]/D*q+d[1]/D*h,b[1]+d[1]/D*q-d[0]/D*h)
    return b,k,math.degrees(math.atan2(b[1]-k[1],k[0]-b[0])),math.degrees(math.atan2(k[0]-ELP[0],ELP[1]-k[1]))
BOLA=.141 # do tornozelo à bola do pé
def ELI(t):
    def pe(x):
        b,k,i,_=elo(x); p=ciclo(x,[(0,10),(.25,3),(.5,10),(.75,24)]); n=(S(i),C(i)); e=(C(i),-S(i)); w,v=ELF-.075+BOLA*C(p),.052+pisa(p); return dict(at=(.13,k[0]-e[0]*w+n[0]*v+0,k[1]-e[1]*w+n[1]*v),pitch=p+i,toe=-p,out=3,pole=(.04,1,.1))
    def h(x): a=elo(x)[3]; w,v=giro(a,-.09,.40); d=giro(a,-.02,1); return dict(at=(.255,ELP[0]+w,ELP[1]+v),axis=(0,*d),pole=(1,-.7,-.7),flip=1)
    return dict(hip=(-.03,1.335+.010*C(720*t)),lean=5,chest=5,look=0,foot=pe(t),foot2=pe(t+.5),hand=h(t),hand2=h(t+.5))
def ELIG(g,m,t):
    for x,d in((1,0),(-1,.5)):
        b,k,i,a=elo(t+d); e=(C(i),-S(i)); n=(S(i),C(i)); X=x*.13; Q=lambda w,v:P(X,k[0]-e[0]*w+n[0]*v,k[1]-e[1]*w+n[1]*v); L=lambda s,w,v:(lambda q:P(x*s,ELP[0]+q[0],ELP[1]+q[1]))(giro(a,w,v))
        g.viga(P(x*.088,*ELC),P(x*.088,*b),.022,.050,'metal'); g.cyl(P(x*.080,*b),P(x*.165,*b),.016,'metal'); g.cyl(P(x*.080,*ELC),P(x*.108,*ELC),.036,'metal') # manivela e pino
        g.viga(P(X,*b),P(X,*k),.045,.062,'aco'); g.box(Q(ELF,.040),(.155,.37,.024),Matrix.Rotation(math.radians(i),3,'X'),'rubber',.010); g.box(Q(ELF-.19,.066),(.155,.022,.055),Matrix.Rotation(math.radians(i),3,'X'),'rubber',.008)
        g.cyl(P(x*.095,*k),P(x*.235,*k),.017,'metal'); g.viga(L(.215,0,-ELD),L(.215,0,0),.034,.055,'aco'); g.cyl(L(.185,0,0),L(.245,0,0),.044,'frame')
        g.tube([L(.215,0,-.02),L(.222,.0,.12),L(.252,-.080,.26),L(.255,-.092,.36),L(.255,-.088,.50)],.0175,'frame'); g.cyl(L(.255,-.092,.30),L(.255,-.088,.515),.0210,'rubber')
    g.cyl(P(-.062,*ELC),P(.062,*ELC),.27,'frame',bev=.012); g.cyl(P(-.066,*ELC),P(.066,*ELC),.205,'aco',bev=.008); g.viga(P(0,ELC[0],.22),P(0,ELC[0],.05),.10,.16)
    g.viga(P(0,-1.22,.045),P(0,.86,.045),.08,.07,'frame'); [g.viga(P(-.29,f,.035),P(.29,f,.035),.07,.07,'frame') for f in(-1.22,.86)]
    g.viga(P(0,.70,.05),P(0,.52,1.36),.075,.10); g.cyl(P(-.235,*ELP),P(.235,*ELP),.021,'metal'); g.cyl(P(-.06,*ELP),P(.06,*ELP),.050,'frame'); g.box(P(0,.50,1.41),(.24,.045,.17),Matrix.Rotation(math.radians(-22),3,'X'),'rubber',.012)
ex('eliptico',ELI,ELIG,60,6)

# ---- simulador de escada: os degraus saem da coluna da frente, descem entre as laterais e somem na base
DG=(.25,.20); ED=(.24,.62) # um degrau, para a frente e para cima; a quina do degrau mais alto em que se pisa
def ESC_(t):
    A0=(ED[0]+.045,ED[1]); DU=.62
    def pe(x):
        x%=1; k=min(1,x/DU); a=A0; b=(a[0]-DG[0]*2*DU,a[1]-DG[1]*2*DU)
        if x<=DU: f,u=mix(a[0],b[0],k),mix(a[1],b[1],k); p=curva(k,[(0,0),(.55,2),(1,38)]); r=0
        else: r=(x-DU)/(1-DU); e=r*r*(3-2*r); f=mix(b[0],a[0],e)-.05*S(180*r); u=mix(b[1],a[1],1-(1-r)**1.7)+.06*S(180*r); p=curva(r,[(0,38),(.5,30),(1,0)])
        return dict(at=(.11,f,u+pisa(p)),pitch=p,toe=-p*(1 if r==0 else 1-r),out=4,pole=(.04,1,.1))
    return dict(hip=(-.05,1.34+.015*C(720*(t-.10))),lean=13,chest=12,look=4,foot=pe(t),foot2=pe(t+.5),hand=dict(at=(.31,.32,1.43),axis=(0,1,.22),pole=(1,-.7,-.6),flip=1))
def ESCG(g,m,t):
    s=(2*t)%1; L=.245; dentro=lambda f:ED[1]+(f-ED[0])*DG[1]/DG[0]-DG[1] # a linha do fundo dos degraus
    for k in range(-3,4):
        f,u=ED[0]+(k-s)*DG[0],ED[1]+(k-s)*DG[1]
        if u<.125 or f>.60: continue
        if u-DG[1]>.045: g.placa([(0,0),(0,-DG[1]+.006),(DG[0],0)],-L,L,'frame',(f,u),.004)
        else: g.box(P(0,f+DG[0]/2,(u+.045)/2),(2*L-.002,DG[0],u-.045),None,'frame',.004) # os de baixo já estão dentro da base: um bloco reto não vaza para o chão
        g.box(P(0,f+DG[0]/2-.014,u+.006),(2*L,DG[0]+.028,.024),None,'rubber',.006)
    g.placa([(-.56,.03),(-.56,.125),(-.10,.125),(.58,dentro(.58)),(.58,1.02),(.62,1.06),(.84,1.06),(.90,.98),(.94,.03)],-L-.004,L+.004,'aco',bev=.012)
    for x in(-1,1):
        a,b=sorted((x*(L+.006),x*(L+.050))); g.placa([(-.60,.02),(-.60,.15),(-.55,.17),(-.10,.17),(.55,dentro(.55)+.045),(.55,1.06),(.60,1.10),(.85,1.10),(.92,1.01),(.97,.02)],a,b,'frame',bev=.012)
        g.viga(P(x*.272,.72,1.06),P(x*.272,.62,1.50),.045,.075); h=Vector(m.grip['l' if x>0 else 'r']); d=Vector((0,-1,.22)).normalized()
        g.tube([P(x*.272,.625,1.485),h+d*.16,h,h-d*.16,P(x*.31,-.06,1.31),P(x*.30,-.17,1.12),P(x*.272,-.22,.60),P(x*.272,-.24,.12)],.0185,'metal'); g.cyl(h-d*.10,h+d*.10,.0225,'rubber')
    g.viga(P(-.30,.62,1.49),P(.30,.62,1.49),.055,.075); g.box(P(0,.60,1.60),(.34,.05,.21),Matrix.Rotation(math.radians(-20),3,'X'),'rubber',.014); g.box(P(0,.95,.05),(.62,.10,.05),None,'rubber',.012)
ex('escada',ESC_,ESCG,114,10)
